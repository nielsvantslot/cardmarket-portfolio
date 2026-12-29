"use client";

import Link from 'next/link';

import { useAuth } from '@/lib/authContext';
import { usePortfolioContext } from '@/lib/portfolioContext';
import type { PortfolioError } from '@/lib/portfolioError';

import styles from './PortfolioErrorBanner.module.css';

const MESSAGES: Record<PortfolioError, string> = {
  save: "A change couldn't be saved. Check your portfolio and try again.",
  load: "Your portfolio couldn't be loaded, so what you see may be out of date. Refresh the page to try again.",
  session: "You've been signed out, so changes aren't being saved.",
};

export function PortfolioErrorBanner() {
  const { user } = useAuth();
  const { error, dismissError } = usePortfolioContext();

  if (!user || !error) return null;

  return (
    <div className={styles.banner} role="alert">
      <span className={styles.message}>
        {MESSAGES[error]}
        {error === "session" && <> <Link href="/login" className={styles.link}>Sign in</Link></>}
      </span>
      <button type="button" className={styles.dismiss} onClick={dismissError}>
        Dismiss
      </button>
    </div>
  );
}
