import type { PortfolioService, SnapshotInput } from './services/portfolioService';

/**
 * Submits portfolio totals for the value history. `version` counts the user's
 * edits, so each edit is reported as a change once and not again on later visits.
 */
export function createSnapshotRecorder(service: Pick<PortfolioService, "submitSnapshot">) {
  let recordedVersion = 0;

  return {
    /** Resolves to whether a new point was added to the history. */
    async record(totals: Omit<SnapshotInput, "reason">, version: number): Promise<boolean> {
      try {
        const reason = version > recordedVersion ? "portfolio-change" : "daily";
        const result = await service.submitSnapshot({ ...totals, reason });
        recordedVersion = Math.max(recordedVersion, version);
        return result.ok === true;
      } catch {
        // The version stays unrecorded, so the next attempt reports the change again.
        return false;
      }
    },
  };
}
