"use client";

import {
  usePathname,
  useRouter,
  useSearchParams,
} from 'next/navigation';

import { CardItemFooter } from '@/components/CardItem/CardItemFooter';
import { CardItemMeta } from '@/components/CardItem/CardItemMeta';
import { CardImagePane } from '@/components/CardItemParts';
import { useAppNavigation } from '@/lib/appNavigationContext';
import { useAuth } from '@/lib/authContext';
import { usePortfolioContext } from '@/lib/portfolioContext';
import type { NormalizedCard } from '@/lib/types';

interface CardItemProps {
  card: NormalizedCard;
  mode?: "search" | "portfolio" | "public";
  quantity?: number;
  gradingKey?: string;
  grading?: { company: string; grade: string };
  manualPriceOverride?: number | null;
  onQuantityChange?: (qty: number) => void;
  onRemove?: () => void;
  style?: React.CSSProperties;
  animateIn?: boolean;
}

export function CardItem({
  card,
  mode = "search",
  quantity,
  gradingKey = "",
  grading,
  manualPriceOverride,
  onQuantityChange,
  onRemove,
  style,
  animateIn = true,
}: CardItemProps) {
  const { addCard, entries, hydrated, updateQuantity } = usePortfolioContext();
  const { setCardDetailState } = useAppNavigation();
  const { user } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  // The search controls only edit the raw lot, so graded copies must not be counted.
  const searchQty = entries.find((entry) => entry.cardId === card.id && entry.gradingKey === "")?.quantity ?? 0;
  const isGraded = Boolean(grading);
  const isClickable = mode === "search" || mode === "portfolio" || mode === "public";

  function openDetailPage() {
    if (!isClickable) return;

    const currentQuery = searchParams.toString();
    const returnTo = currentQuery ? `${pathname}?${currentQuery}` : pathname;

    if (mode === "portfolio") {
      setCardDetailState(card.id, {
        returnTo,
        highlightKey: gradingKey,
      });
    } else if (mode === "search") {
      setCardDetailState(card.id, {
        returnTo,
        intent: "add-graded",
      });
    } else {
      setCardDetailState(card.id, {
        returnTo,
      });
    }

    router.push(`/cards/${encodeURIComponent(card.id)}`);
  }

  const effectiveUnitPrice = manualPriceOverride ?? card.price;
  const totalValue = effectiveUnitPrice != null && quantity != null ? effectiveUnitPrice * quantity : null;

  return (
    <div
      className={animateIn ? "card-hover animate-fade-up" : "card-hover"}
      role={isClickable ? "button" : undefined}
      tabIndex={isClickable ? 0 : undefined}
      onClick={openDetailPage}
      onKeyDown={(event) => {
        if (!isClickable) return;
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          openDetailPage();
        }
      }}
      style={{
        background: isGraded
          ? "linear-gradient(160deg, rgba(58, 66, 84, 0.34) 0%, rgba(39, 47, 63, 0.26) 55%, rgba(68, 76, 92, 0.28) 100%), var(--bg-2)"
          : "var(--bg-2)",
        border: isGraded ? "1px solid rgba(242, 215, 123, 0.48)" : "1px solid var(--border)",
        borderRadius: isGraded ? 14 : 12,
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        minWidth: 0,
        boxShadow: isGraded
          ? "0 0 0 1px rgba(242, 215, 123, 0.16), 0 12px 26px rgba(6, 8, 12, 0.42), inset 0 1px 0 rgba(255, 255, 255, 0.05)"
          : undefined,
        cursor: isClickable ? "pointer" : "default",
        ...style,
      }}
    >
      <CardImagePane
        image={card.image}
        name={card.name}
        price={effectiveUnitPrice}
        currency={card.currency}
        graded={isGraded}
        gradingLabel={grading ? `${grading.company} ${grading.grade}` : undefined}
      />

      <div style={{
        padding: "0.75rem",
        flex: 1,
        display: "flex",
        flexDirection: "column",
        gap: "0.3rem",
        minWidth: 0,
      }}>
        <CardItemMeta card={card} />

        <div style={{ flex: 1 }} />

        <CardItemFooter
          mode={mode}
          quantity={quantity}
          totalValue={totalValue}
          currency={card.currency}
          // Before the portfolio loads, owned cards look unowned and a click could overwrite them.
          userPresent={Boolean(user) && hydrated}
          searchQty={searchQty}
          onQuantityChange={onQuantityChange}
          onRemove={onRemove}
          onSearchDecrement={() => void updateQuantity(card.id, "", searchQty - 1)}
          onSearchIncrement={() => void updateQuantity(card.id, "", searchQty + 1)}
          onSearchAdd={() => void addCard(card.id)}
        />
      </div>
    </div>
  );
}
