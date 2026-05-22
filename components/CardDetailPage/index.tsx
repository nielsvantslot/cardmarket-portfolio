"use client";

import {
  useEffect,
  useMemo,
  useState,
} from 'react';

import { useRouter } from 'next/navigation';

import {
  AddGradedLotSection,
} from '@/components/CardDetailPage/AddGradedLotSection';
import { DetailHero } from '@/components/CardDetailPage/DetailHero';
import {
  GuestPortfolioActions,
} from '@/components/CardDetailPage/GuestPortfolioActions';
import {
  PortfolioPositionsSection,
} from '@/components/CardDetailPage/PortfolioPositionsSection';
import {
  getCard,
  normalizeCard,
} from '@/lib/api';
import {
  type CardDetailViewState,
  useAppNavigation,
} from '@/lib/appNavigationContext';
import { useAuth } from '@/lib/authContext';
import { usePortfolioContext } from '@/lib/portfolioContext';
import type {
  CardFull,
  NormalizedCard,
} from '@/lib/types';

const GRADING_COMPANIES = ["PSA", "BGS", "CGC", "SGC", "ACE"] as const;
const GRADE_OPTIONS = ["10", "9.5", "9", "8.5", "8", "7.5", "7", "6.5", "6", "5.5", "5", "4.5", "4", "3.5", "3", "2.5", "2", "1.5", "1"] as const;

interface CardDetailPageProps {
  cardId: string;
}

const DEFAULT_NAVIGATION_CONTEXT: CardDetailViewState = {
  returnTo: "/search",
  intent: "",
  highlightKey: "",
};

function parseManualPrice(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  return Number(parsed.toFixed(2));
}

function buildGradingKey(gradingCompany: string, gradingGrade: string) {
  return `${gradingCompany.trim().toUpperCase()}:${gradingGrade.trim().toUpperCase()}`;
}

export function CardDetailPage({ cardId }: CardDetailPageProps) {
  const { consumeCardDetailState } = useAppNavigation();
  const { user } = useAuth();
  const router = useRouter();
  const {
    entries,
    hydrated,
    addCard,
    addGradedCard,
    updateQuantity,
    removeCard,
    updateManualPriceOverride,
  } = usePortfolioContext();

  const [cardFull, setCardFull] = useState<CardFull | null>(null);
  const [loadingCard, setLoadingCard] = useState(true);

  const [company, setCompany] = useState("PSA");
  const [grade, setGrade] = useState("10");
  const [manualPriceInput, setManualPriceInput] = useState("");
  const [addQty, setAddQty] = useState(1);
  const [addingGraded, setAddingGraded] = useState(false);

  const [manualDrafts, setManualDrafts] = useState<Record<string, string>>({});
  const [navigationContext, setNavigationContext] = useState<CardDetailViewState>(DEFAULT_NAVIGATION_CONTEXT);

  const intent = navigationContext.intent ?? "";
  const highlightKey = navigationContext.highlightKey ?? "";
  const backHref = navigationContext.returnTo || "/search";

  function handleBack() {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
      return;
    }

    router.push(backHref);
  }

  useEffect(() => {
    const nextContext = consumeCardDetailState(cardId);
    setNavigationContext(nextContext ?? DEFAULT_NAVIGATION_CONTEXT);
  }, [cardId, consumeCardDetailState]);

  useEffect(() => {
    let active = true;
    setLoadingCard(true);

    void getCard(cardId)
      .then((full) => {
        if (!active) return;
        if (!full) {
          setCardFull(null);
          return;
        }
        setCardFull(full);
      })
      .finally(() => {
        if (!active) return;
        setLoadingCard(false);
      });

    return () => {
      active = false;
    };
  }, [cardId]);

  const card = useMemo<NormalizedCard | null>(() => {
    if (!cardFull) return null;
    return normalizeCard(cardFull);
  }, [cardFull]);

  const lots = useMemo(() => {
    return entries
      .filter((entry) => entry.cardId === cardId)
      .sort((left, right) => {
        if (left.gradingKey === right.gradingKey) return 0;
        if (!left.gradingKey) return -1;
        if (!right.gradingKey) return 1;
        return left.gradingKey.localeCompare(right.gradingKey);
      });
  }, [cardId, entries]);

  useEffect(() => {
    const next: Record<string, string> = {};
    lots.forEach((lot) => {
      next[lot.gradingKey] = lot.manualPriceOverride == null ? "" : String(lot.manualPriceOverride);
    });
    setManualDrafts(next);
  }, [lots]);

  const hasInvalidNewManualPrice = manualPriceInput.trim().length > 0 && parseManualPrice(manualPriceInput) == null;

  if (!hydrated) {
    return <div style={{ color: "var(--text-3)", fontFamily: "var(--font-mono)" }}>Loading portfolio...</div>;
  }

  return (
    <div className="portfolio-shell" style={{ gap: "1.2rem" }}>
      <div>
        <button
          type="button"
          onClick={handleBack}
          style={{
            color: "var(--accent)",
            textDecoration: "none",
            fontFamily: "var(--font-mono)",
            fontSize: "0.78rem",
            background: "none",
            border: "none",
            padding: 0,
            cursor: "pointer",
          }}
        >
          ← back
        </button>
      </div>

      <DetailHero card={card} cardId={cardId} loadingCard={loadingCard} />

      {user ? (
        <>
          <PortfolioPositionsSection
            cardId={cardId}
            card={card}
            lots={lots}
            highlightKey={highlightKey}
            manualDrafts={manualDrafts}
            onAddRaw={() => void addCard(cardId)}
            onQuantityChange={(gradingKey, quantity) => void updateQuantity(cardId, gradingKey, quantity)}
            onRemove={(gradingKey) => void removeCard(cardId, gradingKey)}
            onManualDraftChange={(gradingKey, value) => setManualDrafts((prev) => ({ ...prev, [gradingKey]: value }))}
            onManualOverrideSave={(gradingKey, manualPriceOverride) => void updateManualPriceOverride(cardId, gradingKey, manualPriceOverride)}
            onManualOverrideClear={(gradingKey) => {
              setManualDrafts((prev) => ({ ...prev, [gradingKey]: '' }));
              void updateManualPriceOverride(cardId, gradingKey, null);
            }}
            parseManualPrice={parseManualPrice}
          />

          <AddGradedLotSection
            gradingCompanies={GRADING_COMPANIES}
            gradeOptions={GRADE_OPTIONS}
            intent={intent}
            company={company}
            grade={grade}
            addQty={addQty}
            manualPriceInput={manualPriceInput}
            addingGraded={addingGraded}
            hasInvalidNewManualPrice={hasInvalidNewManualPrice}
            onCompanyChange={setCompany}
            onGradeChange={setGrade}
            onQuantityChange={setAddQty}
            onManualPriceChange={setManualPriceInput}
            onAddGraded={() => {
              const parsedManual = parseManualPrice(manualPriceInput);
              if (manualPriceInput.trim().length > 0 && parsedManual == null) return;

              setAddingGraded(true);
              void addGradedCard({
                cardId,
                gradingCompany: company,
                gradingGrade: grade,
                manualPriceOverride: parsedManual,
                quantity: addQty,
              }).finally(() => {
                setAddingGraded(false);
                setNavigationContext((current) => ({
                  returnTo: current.returnTo,
                  intent: '',
                  highlightKey: buildGradingKey(company, grade),
                }));
              });
            }}
          />
        </>
      ) : (
        <GuestPortfolioActions />
      )}
    </div>
  );
}
