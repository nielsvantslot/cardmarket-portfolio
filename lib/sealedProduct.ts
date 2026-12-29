import type {
  SealedInput,
  SealedProduct,
} from './types';

export const SEALED_TYPES: { value: SealedProduct["type"]; label: string; emoji: string }[] = [
  { value: "booster-box", label: "Booster Box", emoji: "📦" },
  { value: "booster-pack", label: "Booster Pack", emoji: "🎴" },
  { value: "etb", label: "Elite Trainer Box", emoji: "🎁" },
  { value: "tin", label: "Tin", emoji: "🥫" },
  { value: "collection-box", label: "Collection Box", emoji: "🗃️" },
  { value: "blister", label: "Blister Pack", emoji: "📋" },
  { value: "other", label: "Other", emoji: "✨" },
];

export const CURRENCY_SYMBOLS: Record<string, string> = { EUR: "€", USD: "$", GBP: "£" };

export const MAX_NAME_LENGTH = 120;
export const MAX_NOTES_LENGTH = 500;
export const MAX_QUANTITY = 9999;
export const MAX_PRICE = 1_000_000;

/** Checks a complete product; returns a message when something is wrong with it. */
export function parseSealedInput(body: unknown): { input: SealedInput } | { error: string } {
  const value = (body ?? {}) as Record<string, unknown>;
  const text = (key: string) => (typeof value[key] === "string" ? value[key].trim() : "");

  const name = text("name");
  const setName = text("setName");
  const notes = text("notes");
  if (!name) return { error: "Name is required." };
  if (name.length > MAX_NAME_LENGTH || setName.length > MAX_NAME_LENGTH) {
    return { error: `Name and set can be ${MAX_NAME_LENGTH} characters at most.` };
  }
  if (notes.length > MAX_NOTES_LENGTH) return { error: `Notes can be ${MAX_NOTES_LENGTH} characters at most.` };

  const type = SEALED_TYPES.find((option) => option.value === value.type)?.value;
  if (!type) return { error: "Unknown type." };
  const condition = (["sealed", "opened"] as const).find((option) => option === value.condition);
  if (!condition) return { error: "Unknown condition." };
  const { quantity } = value;
  if (typeof quantity !== "number" || !Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) {
    return { error: `Quantity must be a whole number from 1 to ${MAX_QUANTITY}.` };
  }

  const base = { name, setName: setName || null, type, condition, quantity, notes: notes || null };
  const { purchasePrice, currency } = value;
  if (purchasePrice == null) return { input: { ...base, purchasePrice: null, currency: null } };
  if (typeof purchasePrice !== "number" || !(purchasePrice >= 0 && purchasePrice <= MAX_PRICE)) {
    return { error: `Price must be from 0 to ${MAX_PRICE}.` };
  }
  if (typeof currency !== "string" || !Object.hasOwn(CURRENCY_SYMBOLS, currency)) return { error: "Unknown currency." };
  return { input: { ...base, purchasePrice: Number(purchasePrice.toFixed(2)), currency } };
}

type SealedRow = Omit<SealedProduct, "type" | "condition" | "addedAt"> & { type: string; condition: string; createdAt: Date };

/** The product as sent to the browser. */
export function toSealedProduct(row: SealedRow): SealedProduct {
  return {
    id: row.id,
    name: row.name,
    setName: row.setName,
    type: row.type as SealedProduct["type"],
    condition: row.condition as SealedProduct["condition"],
    quantity: row.quantity,
    purchasePrice: row.purchasePrice,
    currency: row.currency,
    notes: row.notes,
    addedAt: row.createdAt.getTime(),
  };
}

export function formatPrice(value: number, currency: string | null): string {
  return `${CURRENCY_SYMBOLS[currency ?? ""] ?? ""}${value.toFixed(2)}`;
}

/** What was paid in total, per currency, such as "€120.50 + $30.00"; null when no prices are known. */
export function formatTotalPaid(items: SealedProduct[]): string | null {
  const totals = new Map<string | null, number>();
  for (const { purchasePrice, currency, quantity } of items) {
    if (purchasePrice != null) totals.set(currency, (totals.get(currency) ?? 0) + purchasePrice * quantity);
  }
  if (totals.size === 0) return null;
  return [...totals].map(([currency, total]) => formatPrice(total, currency)).join(" + ");
}
