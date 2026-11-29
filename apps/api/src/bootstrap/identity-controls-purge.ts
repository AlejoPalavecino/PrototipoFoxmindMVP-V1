import type { IdentityStore } from '../modules/identity/accounts/infrastructure/persistence.ts';

const DAY_SECONDS = 86400;
const BATCH = 1000;
const MAX_BATCHES = 5;
/** Steps such as the Foxy conversation purge remove a whole graph per unit, one transaction each. */
const STEP_BATCH = 50;

/**
 * Periodic, nonoverlapping, bounded retention for account_action_controls and, when the store provides it,
 * the data retention rules of platform/database/retention.ts (S8). Never blocks requests or shutdown.
 */
export class IdentityControlsPurge {
  private timer?: ReturnType<typeof setInterval>;
  private inFlight?: Promise<void>;
  private stopped = false;
  constructor(private readonly store: Pick<IdentityStore, 'purgeExpiredControls'> & Partial<Pick<IdentityStore, 'purgeRetainedRows'>>,
    private readonly security: { readonly rateLimits?: unknown },
    private readonly options: {
      readonly intervalMs?: number;
      /** Further bounded retention steps (each returns how many rows it removed), run after the rules. */
      readonly steps?: readonly ((limit: number) => Promise<number>)[];
    } = {}) {}
  /** Rows are kept for 24 h after the longest configured window or cooldown could have ended. */
  retentionSeconds(): number {
    let longest = 0;
    for (const rule of Object.values((this.security.rateLimits ?? {}) as Record<string, Record<string, unknown>>)) {
      for (const value of Object.values(rule)) {
        if (typeof value === 'number') longest = Math.max(longest, value);
        else if (value && typeof value === 'object') longest = Math.max(longest, Number((value as { windowSeconds?: number }).windowSeconds) || 0);
      }
    }
    return DAY_SECONDS + longest;
  }
  start(): void {
    if (this.stopped || this.timer) return;
    this.timer = setInterval(() => {
      if (this.inFlight) return;
      this.inFlight = this.run().finally(() => { this.inFlight = undefined; });
    }, this.options.intervalMs ?? 600000);
    this.timer.unref();
  }
  // Retention is best effort: never surface driver errors or crash the host. Each part fails on its own, so a
  // failing step never keeps the others from running.
  private async run(): Promise<void> {
    try {
      const retention = this.retentionSeconds();
      for (let batch = 0; batch < MAX_BATCHES && !this.stopped; batch++) {
        if (await this.store.purgeExpiredControls(retention, BATCH) < BATCH) break;
      }
    } catch { /* see above */ }
    try {
      for (let batch = 0; this.store.purgeRetainedRows && batch < MAX_BATCHES && !this.stopped; batch++) {
        const removed = await this.store.purgeRetainedRows(BATCH);
        if (Object.values(removed).every(count => count < BATCH)) break;
      }
    } catch { /* see above */ }
    for (const step of this.options.steps ?? []) {
      try {
        for (let batch = 0; batch < MAX_BATCHES && !this.stopped; batch++) if (await step(STEP_BATCH) < STEP_BATCH) break;
      } catch { /* see above */ }
    }
  }
  async stop(): Promise<void> {
    this.stopped = true;
    if (this.timer) { clearInterval(this.timer); this.timer = undefined; }
    await this.inFlight;
  }
}
