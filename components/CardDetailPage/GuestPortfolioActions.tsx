import Link from 'next/link';

export function GuestPortfolioActions() {
  return (
    <section style={{ border: '1px solid var(--border)', borderRadius: 12, background: 'var(--bg-2)', padding: '0.9rem', display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
      <h2 style={{ margin: 0, fontSize: '1rem' }}>Portfolio Actions</h2>
      <div style={{ color: 'var(--text-3)', fontFamily: 'var(--font-mono)', fontSize: '0.78rem' }}>
        Sign in to add this card to your portfolio or manage graded lots.
      </div>
      <div>
        <Link href="/login" style={{ color: 'var(--accent)', textDecoration: 'none', fontFamily: 'var(--font-mono)', fontSize: '0.78rem' }}>
          Go to login
        </Link>
      </div>
    </section>
  );
}
