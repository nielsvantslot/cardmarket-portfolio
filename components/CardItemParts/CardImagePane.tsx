"use client";

import type { CSSProperties } from 'react';

import Image from 'next/image';

interface CardImagePaneProps {
  image?: string;
  name: string;
  price: number | null;
  currency: string | null;
  graded?: boolean;
  gradingLabel?: string;
}

function NoImage({ color }: { color: string }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "column",
        gap: "0.5rem",
        color,
      }}
    >
      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
        <rect x="2" y="3" width="20" height="14" rx="2" />
        <path d="m8 21 4-4 4 4" />
        <path d="M12 17v4" />
      </svg>
      <span style={{ fontSize: "0.65rem", fontFamily: "var(--font-mono)" }}>NO IMAGE</span>
    </div>
  );
}

export function CardImagePane({ image, name, price, currency, graded = false, gradingLabel }: CardImagePaneProps) {
  const wrapperStyle: CSSProperties = graded
    ? {
        position: "relative",
        background: "linear-gradient(165deg, #313847 0%, #242b37 45%, #3a4150 100%)",
        aspectRatio: "2.5/3.5",
        overflow: "hidden",
        flexShrink: 0,
        padding: "0.24rem",
        boxShadow: "inset 0 0 0 1px rgba(160, 176, 209, 0.2), inset 0 10px 20px rgba(255, 255, 255, 0.05)",
      }
    : {
        position: "relative",
        background: "var(--bg-3)",
        aspectRatio: "2.5/3.5",
        overflow: "hidden",
        flexShrink: 0,
      };

  return (
    <div style={wrapperStyle}>
      {graded ? (
        <div
          style={{
            position: "relative",
            width: "100%",
            height: "100%",
            borderRadius: 7,
            overflow: "hidden",
            background: "linear-gradient(180deg, #1b212c 0%, #161c27 100%)",
            boxShadow: "inset 0 0 0 1px rgba(173, 189, 220, 0.2), inset 0 12px 18px rgba(255, 255, 255, 0.04)",
          }}
        >
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              height: 18,
              background: "linear-gradient(180deg, #2a3242 0%, #222a38 100%)",
              borderBottom: "1px solid rgba(182, 198, 228, 0.24)",
              color: "#f2d77b",
              fontFamily: "var(--font-mono)",
              fontSize: "0.53rem",
              fontWeight: 700,
              letterSpacing: "0.05em",
              textTransform: "uppercase",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "0 0.3rem",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {gradingLabel ?? "graded"}
          </div>

          <div
            style={{
              position: "absolute",
              inset: 0,
              background: "linear-gradient(130deg, rgba(255, 255, 255, 0.12) 0%, rgba(255, 255, 255, 0) 40%)",
              pointerEvents: "none",
            }}
          />

          <div style={{ position: "absolute", top: 18, right: 0, bottom: 0, left: 0 }}>
            {image ? (
              <Image
                src={image}
                alt={name}
                fill
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
                style={{ objectFit: "contain", objectPosition: "center bottom", padding: "0.4rem" }}
                unoptimized
              />
            ) : (
              <NoImage color="#8390aa" />
            )}
          </div>
        </div>
      ) : image ? (
        <Image
          src={image}
          alt={name}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
          style={{ objectFit: "contain", objectPosition: "center bottom", padding: "0.5rem" }}
          unoptimized
        />
      ) : (
        <NoImage color="var(--text-3)" />
      )}

      {price != null && (
        <div
          style={{
            position: "absolute",
            bottom: 6,
            right: 6,
            background: graded ? "rgba(25, 31, 42, 0.92)" : "rgba(10,10,15,0.85)",
            backdropFilter: "blur(4px)",
            border: graded ? "1px solid rgba(242, 215, 123, 0.45)" : "1px solid var(--border-light)",
            borderRadius: 6,
            padding: "2px 6px",
            fontSize: "0.7rem",
            fontFamily: "var(--font-mono)",
            fontWeight: 500,
            color: graded ? "#f2d77b" : "var(--green)",
          }}
        >
          {currency === "USD" ? "$" : "€"}
          {price.toFixed(2)}
        </div>
      )}
    </div>
  );
}
