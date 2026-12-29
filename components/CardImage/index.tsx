"use client";

import {
  type CSSProperties,
  type ReactNode,
  useState,
} from 'react';

import Image from 'next/image';

interface CardImageProps {
  src?: string;
  alt: string;
  sizes?: string;
  style?: CSSProperties;
  /** Shown when there is no image or it doesn't load. */
  fallback: ReactNode;
}

export function CardImage({ src, alt, sizes, style, fallback }: CardImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (!src || src === failedSrc) return fallback;
  return <Image src={src} alt={alt} fill sizes={sizes} style={style} unoptimized onError={() => setFailedSrc(src)} />;
}
