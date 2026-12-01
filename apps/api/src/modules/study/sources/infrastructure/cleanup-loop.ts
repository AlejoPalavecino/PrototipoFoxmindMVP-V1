/**
 * Study's background cleanup (D6: the scheduler leaves the host). Every minute, unless the previous pass is still
 * running: chat attachments first, then what deleted folders still hold (REQ-001). Failures are reported generically
 * and the next tick retries. The timer never keeps the process alive.
 */
export interface StudyCleanupLoop {
  /** Stops the timer; resolves when a pass in progress ends. */
  stop(): Promise<void>;
}
export function startStudyCleanupLoop(steps: {
  attachments: () => Promise<unknown>;
  deletedFolders: () => Promise<{ failed: number }>;
}): StudyCleanupLoop {
  let cleanup: Promise<void> | undefined;
  const timer = setInterval(() => {
    if (!cleanup) cleanup = steps.attachments()
      .catch(() => console.warn('Chat attachment cleanup unavailable'))
      .then(() => steps.deletedFolders())
      .then(result => { if (result.failed) console.warn('Study folder cleanup unavailable'); })
      .catch(() => console.warn('Study folder cleanup unavailable'))
      .finally(() => { cleanup = undefined; });
  }, 60000);
  timer.unref();
  return { async stop() { clearInterval(timer); await cleanup; } };
}
