interface SaveQueueOptions {
  /** Fetches the portfolio and returns a function that puts it on screen. */
  reload: () => Promise<() => void>;
  /** False while the screen may differ from the server, true once they match again. */
  onSettledChange: (settled: boolean) => void;
  /** Called when a save or load fails, and with null when a new change starts. */
  onError: (failed: "save" | "load" | null, error?: unknown) => void;
}

export type SaveQueue = ReturnType<typeof createSaveQueue>;

/**
 * Sends changes one at a time, so a slow request can't overwrite a newer one. When
 * a save fails, the server's version is loaded once nothing is left to send.
 */
export function createSaveQueue({ reload, onSettledChange, onError }: SaveQueueOptions) {
  let queue: Promise<void> = Promise.resolve();
  let pending = 0;
  let needsReload = false;

  function enqueue(send: () => Promise<unknown>): Promise<void> {
    pending += 1;
    onSettledChange(false);
    const sent = queue.then(send).then(() => undefined);

    const settle = async () => {
      pending -= 1;
      if (pending > 0) return;
      if (needsReload) {
        const apply = await reload();
        // A change made during the reload isn't in its result; its own settle reloads again.
        if (pending > 0) return;
        needsReload = false;
        apply();
      }
      onSettledChange(true);
    };

    queue = sent
      .catch((error: unknown) => {
        needsReload = true;
        onError("save", error);
      })
      .then(settle)
      // Keep the queue going if the reload fails; needsReload makes the next change retry it.
      .catch((error: unknown) => onError("load", error));
    return sent;
  }

  return {
    /** Resolves to whether the change was saved; failures are reported through onError. */
    save(send: () => Promise<unknown>): Promise<boolean> {
      onError(null);
      return enqueue(send).then(() => true, () => false);
    },

    /** Loads the portfolio from the server, after any changes still being sent. */
    refresh(): Promise<void> {
      needsReload = true;
      void enqueue(async () => undefined);
      return queue;
    },
  };
}
