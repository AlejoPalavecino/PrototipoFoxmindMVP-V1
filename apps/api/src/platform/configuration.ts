export interface ApiBaseConfiguration {
  readonly databaseUrl: string;
  readonly port: number;
  /** NODE_ENV=production: startup also requires a least-privilege database role. */
  readonly production?: boolean;
}

export class ConfigurationError extends Error {}

const loopbackHosts = new Set(['127.0.0.1', 'localhost', '[::1]', '::1']);

/**
 * NC1 of the 2026-12-13 audit: a remote database is only reached over TLS that verifies the server's certificate and
 * name. `verify-full` is the only mode that means that both in pg's default parsing and with `uselibpqcompat=true`.
 * The `host` parameter overrides the URL authority in pg, so it is the one checked; a socket path counts as local.
 */
function verifiedTlsOrLoopback(url: URL): boolean {
  const hosts = url.searchParams.getAll('host'), modes = url.searchParams.getAll('sslmode');
  if (hosts.length > 1 || modes.length > 1) return false;
  const host = hosts[0] ?? url.hostname;
  if (loopbackHosts.has(host) || host.startsWith('/')) return true;
  return modes[0] === 'verify-full';
}

export function readBaseConfiguration(environment: NodeJS.ProcessEnv = process.env): ApiBaseConfiguration {
  const databaseUrl = environment.DATABASE_URL;
  let url: URL;
  try {
    if (!databaseUrl) throw new Error();
    url = new URL(databaseUrl);
    if (!['postgres:', 'postgresql:'].includes(url.protocol) || !url.hostname || url.pathname.length < 2) throw new Error();
  } catch {
    throw new ConfigurationError('Invalid configuration: DATABASE_URL must be a PostgreSQL connection URL.');
  }
  const production = environment.NODE_ENV === 'production';
  if (production && !verifiedTlsOrLoopback(url)) {
    throw new ConfigurationError('Invalid configuration: DATABASE_URL must use sslmode=verify-full for a non-loopback host in production.');
  }
  const rawPort = environment.API_PORT ?? '3001';
  if (!/^(0|[1-9][0-9]{0,4})$/.test(rawPort) || Number(rawPort) > 65535) {
    throw new ConfigurationError('Invalid configuration: API_PORT must be an integer from 0 to 65535.');
  }
  return { databaseUrl, port: Number(rawPort), production };
}
