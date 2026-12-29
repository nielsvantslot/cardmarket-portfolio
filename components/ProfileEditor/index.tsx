"use client";

import {
  useEffect,
  useMemo,
  useState,
} from 'react';

import { useRouter } from 'next/navigation';

import { useAuth } from '@/lib/authContext';
import { MAX_BIO_LENGTH } from '@/lib/profile';
import { accountService } from '@/lib/services/accountService';
import type { AuthUser } from '@/lib/types';
import styles from '@/components/forms/forms.module.css';

interface ProfileEditorProps {
  mode: "onboarding" | "settings";
  initialUser: AuthUser;
  title: string;
  description: string;
}

function normalizeSlug(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function ProfileEditor({ mode, initialUser, title, description }: ProfileEditorProps) {
  const router = useRouter();
  const { refreshAuth } = useAuth();

  const [name, setName] = useState(initialUser.name ?? "");
  const [username, setUsername] = useState(initialUser.username ?? "");
  const [publicSlug, setPublicSlug] = useState(initialUser.publicSlug ?? "");
  const [isPublic, setIsPublic] = useState(initialUser.isPublic);
  const [bio, setBio] = useState(initialUser.bio ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);

  // Set after mount: the server doesn't know the origin.
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);

  const previewUrl = useMemo(() => {
    const slug = normalizeSlug(publicSlug);
    if (!slug) return "";
    return `${origin}/u/${slug}`;
  }, [origin, publicSlug]);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSaved(false);
    setLoading(true);

    try {
      await accountService.updateProfile({
        name,
        username,
        bio,
        isPublic,
        // Left alone while private, so turning sharing back on restores the same URL.
        ...(isPublic && { publicSlug }),
      });

      await refreshAuth();
      setSaved(true);

      if (mode === "onboarding") {
        router.push("/portfolio");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save profile");
    } finally {
      setLoading(false);
    }
  }

  async function copyShareUrl() {
    if (!previewUrl) return;
    try {
      await navigator.clipboard.writeText(previewUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  }

  return (
    <form
      onSubmit={onSubmit}
      className={styles.formCard}
      style={{ maxWidth: 640, margin: "0 auto" }}
    >
      <h1 style={{
        fontSize: "clamp(1.75rem, 4vw, 2.5rem)",
        fontWeight: 800,
        letterSpacing: "-0.04em",
        lineHeight: 1,
        marginBottom: "0.4rem",
      }}>{title}</h1>
      <p style={{ margin: 0, color: "var(--text-3)", fontFamily: "var(--font-mono)", fontSize: "0.78rem" }}>
        {description}
      </p>

      <label className={styles.formLabel}>Display Name</label>
      <input value={name} onChange={(e) => setName(e.target.value)} className={styles.formInput} placeholder="Your display name" />

      <label className={styles.formLabel}>Username</label>
      <input
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        className={styles.formInput}
        placeholder="e.g. cardhunter"
        required
      />

      <label style={{ display: "flex", alignItems: "flex-start", gap: "0.6rem", cursor: "pointer" }}>
        <input
          type="checkbox"
          checked={isPublic}
          onChange={(e) => setIsPublic(e.target.checked)}
          style={{ marginTop: "0.2rem" }}
        />
        <span>
          <span style={{ display: "block", fontSize: "0.875rem", fontWeight: 600 }}>Share my portfolio</span>
          <span style={{ display: "block", color: "var(--text-2)", fontSize: "0.78rem", lineHeight: 1.4 }}>
            Anyone with the link can see your cards, quantities and prices.
          </span>
        </span>
      </label>

      {isPublic && <label className={styles.formLabel}>Public URL</label>}
      {isPublic && (
        <input
          value={publicSlug}
          onChange={(e) => setPublicSlug(e.target.value)}
          className={styles.formInput}
          placeholder="e.g. cardhunter"
          required
        />
      )}

      {isPublic && previewUrl && (
        <div style={{
          fontSize: "0.76rem",
          fontFamily: "var(--font-mono)",
          color: "var(--text-2)",
          border: "1px solid var(--border)",
          borderRadius: 8,
          padding: "0.5rem 0.65rem",
          background: "var(--bg-3)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "0.5rem",
        }}>
          <span>{previewUrl}</span>
          <button type="button" onClick={() => void copyShareUrl()} style={{
            border: "1px solid var(--border)",
            borderRadius: 6,
            padding: "0.25rem 0.5rem",
            background: "var(--bg-2)",
            color: "var(--text)",
            cursor: "pointer",
            fontSize: "0.75rem",
          }}>{copied ? "Copied" : "Copy"}</button>
        </div>
      )}

      <label className={styles.formLabel}>Bio</label>
      <textarea
        value={bio}
        onChange={(e) => setBio(e.target.value)}
        className={styles.formInput}
        style={{ minHeight: 90, resize: "vertical" }}
        placeholder="Tell people what you collect"
        maxLength={MAX_BIO_LENGTH}
      />
      <span style={{ color: "var(--text-2)", fontSize: "0.78rem" }}>
        Shown on your public portfolio when you share it. {MAX_BIO_LENGTH} characters at most.
      </span>

      {error && <div className={styles.formError}>{error}</div>}
      {saved && !error && mode === "settings" && (
        <div className={styles.formSuccess}>Profile saved.</div>
      )}

      <button type="submit" disabled={loading} className={styles.btnPrimary} style={{ marginTop: "0.4rem" }}>
        {loading ? "Saving..." : mode === "onboarding" ? "Finish setup" : "Save changes"}
      </button>
    </form>
  );
}
