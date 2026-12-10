import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:net';
import { randomBytes } from 'node:crypto';
import { existsSync, readdirSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';
import pg from 'pg';
import { withP4Services } from './p4-services.mjs';
import { withMailpit } from './mailpit-test-runtime.mjs';
import { identityTestEnvironment } from './p33-identity-test-env.mjs';
import { readIntegrationOptions, createOwnedServiceControls } from './p9-runtime-controls.mjs';

// Synthetic only: no request leaves the machine and the key is a placeholder the provider override never uses.
const syntheticAiEnvironment = {
  AI_ENABLED: 'true', AI_BACKEND: 'gemini-developer', AI_MODEL: 'synthetic-grading', AI_API_KEY: 'synthetic-only',
  AI_DAILY_ACTOR_REQUESTS: '100', AI_DAILY_GLOBAL_REQUESTS: '200', AI_DAILY_BUDGET_USD: '10',
  AI_MAX_INPUT_TOKENS: '100000', AI_MAX_OUTPUT_TOKENS: '16384', AI_INPUT_USD_PER_MILLION: '1', AI_OUTPUT_USD_PER_MILLION: '2',
  AI_DEADLINE_MS: '90000', AI_MAX_CONCURRENCY: '2', AI_MAX_DISPATCHES: '2', AI_MAX_JOB_AGE_MS: '300000',
};
const refuseProvider = new Proxy({}, { get: () => async () => { throw Object.assign(new Error('Synthetic provider unavailable'), { code: 'AI_UNAVAILABLE' }); } });

async function freePort() {
  const server = createServer();
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
  const port = server.address().port; await new Promise(resolve => server.close(resolve)); return port;
}
/** Real persisted P3 identity plus owned private services; optional integrated classrooms. */
export async function withP4IntegrationRuntime(callback, options = {}) {
  // Reject ignored/unsafe options before allocating any Docker or filesystem resources.
  const { classrooms, classroomQuotaBytes, gradingProvider } = readIntegrationOptions(options);
  return withP4Services(async runtime => {
    let db, api, web, failure, result;
    async function stopOwnedApi() {
      if (!api) return;
      // A simulated process restart disconnects long-lived quota streams from open browser tabs.
      const server = api.getHttpServer();
      const closing = api.close();
      server.closeAllConnections();
      await closing;
      api = undefined;
    }
    const controls = createOwnedServiceControls(runtime);
    try {
      db = new pg.Client({ connectionString: runtime.databaseUrl, connectionTimeoutMillis: 2000, query_timeout: 5000 });
      await db.connect();
      const migrations = readdirSync('prisma/migrations', { withFileTypes: true })
        .filter(entry => entry.isDirectory()).map(entry => entry.name).sort();
      if (!migrations.length || migrations.some(name => !/^\d+_[a-z0-9_]+$/.test(name)
        || !existsSync(`prisma/migrations/${name}/migration.sql`)))
        throw new Error('Unexpected combined migration inventory');
      const prisma = command => {
        const result = spawnSync(process.execPath, ['node_modules/prisma/build/index.js', ...command], {
          env: { ...process.env, DATABASE_URL: runtime.databaseUrl }, encoding: 'utf8', windowsHide: true, timeout: 60000,
        });
        if (result.status !== 0) throw new Error(`Combined Prisma ${command[0]} unavailable (${result.error?.code ?? result.status})`);
        console.log(`Combined Prisma ${command[0]}: exit 0`);
      };
      prisma(['migrate', 'deploy']);
      prisma(['migrate', 'diff', '--from-config-datasource', '--to-schema', 'prisma/schema.prisma', '--exit-code']);
      const applied = await db.query('SELECT migration_name FROM _prisma_migrations WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL ORDER BY migration_name');
      if (JSON.stringify(applied.rows.map(row => row.migration_name)) !== JSON.stringify(migrations)) throw new Error('Combined migration history mismatch');
      result = await withMailpit(async mail => {
        const { smtpPort, httpOrigin } = mail;
        const port = await freePort(), origin = `http://127.0.0.1:${port}`, infra = runtime.infrastructure;
        const { createApplication } = await import('../.build/api/apps/api/src/application.js');
        const { readConfiguration } = await import('../.build/api/apps/api/src/configuration.js');
        // Scripted multi-actor journeys share 127.0.0.1 and send far more requests per minute than a person, so the
        // general-identity budget (240/min per IP, 120/min per session) starves them. As in the P33 identity suites,
        // raise only that budget here; p33-identity-http keeps covering the real one, and every other limit stays real.
        const configuration = readConfiguration({ ...identityTestEnvironment(), DATABASE_URL: runtime.databaseUrl,
          AUTH_RATE_LIMITS_JSON: JSON.stringify({ 'general-identity': { ip: { limit: 1000 }, session: { limit: 1000 } } }),
          APP_ORIGIN: origin, MAIL_SMTP_PORT: String(smtpPort), FILES_ENABLED: '1', FILES_S3_ENDPOINT: infra.endpoint,
          FILES_S3_REGION: infra.region, FILES_S3_BUCKET: infra.bucket, FILES_S3_ACCESS_KEY_ID: infra.accessKeyId,
          FILES_S3_SECRET_ACCESS_KEY: infra.secretAccessKey, FILES_SCANNER_HOST: infra.scannerHost,
          FILES_SCANNER_PORT: String(infra.scannerPort), FILES_DRAFT_QUOTA_BYTES: '500000',
          ...(classrooms ? { CLASSROOMS_ENABLED: '1', CLASSROOMS_QUOTA_BYTES: String(classroomQuotaBytes),
            CLASSROOMS_SIGNING_KEY: randomBytes(32).toString('base64url'),
            CLASSROOMS_DELIVERY_KEY: randomBytes(32).toString('base64url') } : {}),
          ...(gradingProvider ? syntheticAiEnvironment : {}) });
        // Only the grading runtime gets a provider; every other AI capability stays off with a synthetic override.
        const applicationOptions = gradingProvider ? { ai: { provider: refuseProvider, gradingProvider } } : {};
        api = await createApplication(configuration, applicationOptions);
        await api.listen(0, '127.0.0.1');
        const apiPort = api.getHttpServer().address().port;
        web = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', 'apps/web', '--hostname', '127.0.0.1', '--port', String(port)], {
          env: { ...process.env, NODE_ENV: 'production', NEXT_TELEMETRY_DISABLED: '1', FOXMIND_API_ORIGIN: `http://127.0.0.1:${apiPort}` },
          windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'],
        });
        web.on('error', () => {});
        // Drain process output without retaining request bodies or credential-bearing configuration.
        web.stdout.resume(); web.stderr.resume();
        const deadline = Date.now() + 30000; let ready = false;
        while (Date.now() < deadline) {
          if (web.exitCode !== null) throw new Error('Owned integration web process exited');
          try { const result = await fetch(`${origin}/sign-in`, { signal: AbortSignal.timeout(1000) }); await result.arrayBuffer(); if (result.ok) { ready = true; break; } } catch {}
          await delay(100);
        }
        if (!ready) throw new Error('Owned integration web readiness unavailable');
        return await callback({ origin, inbox: httpOrigin, get db() { return db; }, migrations,
          get classroomQuotaBytes() { return configuration.classrooms?.classroomQuotaBytes; },
          inspectServices: controls.inspectServices,
          inspectServiceBindings: controls.inspectBindings,
          pauseDatabase: controls.pauseDatabase, resumeDatabase: controls.resumeDatabase,
          pauseStorage: controls.pauseStorage, resumeStorage: controls.resumeStorage,
          pauseScanner: controls.pauseScanner, resumeScanner: controls.resumeScanner,
          inspectMail: mail.inspect, pauseMail: mail.pause, resumeMail: mail.resume,
          inspectMailBindings: mail.inspectBindings,
          async stopLibraryDeletion() {
            if (!classrooms) throw new Error('Classroom host not enabled');
            const { LibraryCleanupWorker } = await import("../.build/api/apps/api/src/modules/materials/library/infrastructure/library-cleanup.js");
            await api.get(LibraryCleanupWorker).onModuleDestroy();
          },
          async privateFileBytes(fileId) {
            const { FileService } = await import("../.build/api/apps/api/src/modules/files/custody/infrastructure/service.js");
            const [file] = (await db.query('SELECT storage_key,size_bytes FROM files WHERE id=$1::uuid', [fileId])).rows;
            if (!file) throw new Error('Owned fixture file missing');
            return api.get(FileService).storage.get(file.storage_key, Number(file.size_bytes));
          },
          async stopInvitationDelivery() {
            if (!classrooms) throw new Error('Classroom host not enabled');
            const { InvitationDeliveryWorker } = await import("../.build/api/apps/api/src/bootstrap/academic-delivery-composition.js");
            await api.get(InvitationDeliveryWorker).onModuleDestroy();
          },
          async restartApi() { await stopOwnedApi(); api = await createApplication(configuration, applicationOptions); await api.listen(apiPort, '127.0.0.1'); },
          async restartData() {
            await stopOwnedApi(); await db.end(); db = undefined;
            await runtime.restartData();
            db = new pg.Client({ connectionString: runtime.databaseUrl, connectionTimeoutMillis: 2000, query_timeout: 5000 }); await db.connect();
            prisma(['migrate', 'diff', '--from-config-datasource', '--to-schema', 'prisma/schema.prisma', '--exit-code']);
            api = await createApplication(configuration, applicationOptions); await api.listen(apiPort, '127.0.0.1');
          },
        });
      });
    } catch (error) {
      failure = error;
    } finally {
      const failures = [];
      const clean = async operation => { try { await operation(); } catch (error) { failures.push(error); } };
      await clean(() => controls.restore());
      await clean(async () => {
        if (!web || web.exitCode !== null) return;
        const exited = new Promise(resolve => web.once('exit', resolve)); web.kill();
        await Promise.race([exited, delay(5000)]);
        if (web.exitCode === null && web.signalCode === null) throw new Error('Owned integration web shutdown unavailable');
      });
      await clean(stopOwnedApi);
      await clean(async () => { await db?.end(); });
      console.log(`P4 integrated process cleanup failures: ${failures.length}`);
      if (failures.length) failure = new AggregateError([...(failure ? [failure] : []), ...failures], 'P4 integration process cleanup failed');
    }
    if (failure) throw failure;
    return result;
  }, { persistent: true });
}
