import { ApiClientError } from './services/httpClient';

export type PortfolioError = "save" | "load" | "session";

/** An expired session needs a different remedy than a failed save or load. */
export function toPortfolioError(failed: "save" | "load", error: unknown): PortfolioError {
  return error instanceof ApiClientError && error.status === 401 ? "session" : failed;
}
