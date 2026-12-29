"use client";

import { useState } from 'react';

import styles from '@/components/forms/forms.module.css';
import {
  CURRENCY_SYMBOLS,
  MAX_NAME_LENGTH,
  MAX_NOTES_LENGTH,
  MAX_PRICE,
  MAX_QUANTITY,
  parseSealedInput,
  SEALED_TYPES,
} from '@/lib/sealedProduct';
import type {
  SealedInput,
  SealedProduct,
} from '@/lib/types';

interface SealedFormProps {
  /** The product to edit; leave out to add a new one. */
  item?: SealedProduct;
  /** Resolves to whether it was saved. The form stays open when it wasn't. */
  onSave: (input: SealedInput) => Promise<boolean>;
  onClose: () => void;
}

export function SealedForm({ item, onSave, onClose }: SealedFormProps) {
  const [name, setName] = useState(item?.name ?? "");
  const [setNameValue, setSetNameValue] = useState(item?.setName ?? "");
  const [type, setType] = useState<string>(item?.type ?? "booster-box");
  const [condition, setCondition] = useState<string>(item?.condition ?? "sealed");
  const [quantity, setQuantity] = useState(String(item?.quantity ?? 1));
  const [price, setPrice] = useState(item?.purchasePrice?.toFixed(2) ?? "");
  const [currency, setCurrency] = useState(item?.currency ?? "EUR");
  const [notes, setNotes] = useState(item?.notes ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const parsed = parseSealedInput({
      name,
      setName: setNameValue,
      type,
      condition,
      quantity: Number(quantity),
      purchasePrice: price === "" ? null : Number(price),
      currency,
      notes,
    });
    if ("error" in parsed) {
      setError(parsed.error);
      return;
    }

    setError(null);
    setSaving(true);
    const saved = await onSave(parsed.input);
    setSaving(false);
    if (saved) onClose();
    else setError("Couldn't be saved. Try again.");
  }

  return (
    <form onSubmit={onSubmit} className={styles.formCard}>
      <h2 style={{ fontWeight: 700, fontSize: "1rem", letterSpacing: "-0.02em" }}>
        {item ? "Edit sealed product" : "Add sealed product"}
      </h2>

      <label>
        <span className={styles.formLabel}>Product name</span>
        <input
          className={styles.formInput}
          placeholder="e.g. Scarlet & Violet Booster Box"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={MAX_NAME_LENGTH}
          required
          autoFocus
        />
      </label>

      <label>
        <span className={styles.formLabel}>Set / series</span>
        <input
          className={styles.formInput}
          placeholder="e.g. Celebrations"
          value={setNameValue}
          onChange={(e) => setSetNameValue(e.target.value)}
          maxLength={MAX_NAME_LENGTH}
        />
      </label>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
        <label>
          <span className={styles.formLabel}>Type</span>
          <select className={styles.formInput} value={type} onChange={(e) => setType(e.target.value)}>
            {SEALED_TYPES.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </label>
        <label>
          <span className={styles.formLabel}>Condition</span>
          <select className={styles.formInput} value={condition} onChange={(e) => setCondition(e.target.value)}>
            <option value="sealed">Sealed</option>
            <option value="opened">Opened</option>
          </select>
        </label>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "0.75rem", alignItems: "end" }}>
        <label>
          <span className={styles.formLabel}>Quantity</span>
          <input
            type="number"
            min={1}
            max={MAX_QUANTITY}
            className={styles.formInput}
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            required
          />
        </label>
        <label>
          <span className={styles.formLabel}>Paid per item</span>
          <input
            type="number"
            min={0}
            max={MAX_PRICE}
            step={0.01}
            className={styles.formInput}
            placeholder="0.00"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />
        </label>
        <label>
          <span className={styles.formLabel}>Currency</span>
          <select className={styles.formInput} value={currency} onChange={(e) => setCurrency(e.target.value)}>
            {Object.keys(CURRENCY_SYMBOLS).map((code) => <option key={code} value={code}>{code}</option>)}
          </select>
        </label>
      </div>

      <label>
        <span className={styles.formLabel}>Notes</span>
        <input
          className={styles.formInput}
          placeholder="e.g. language or condition details"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          maxLength={MAX_NOTES_LENGTH}
        />
      </label>

      {error && <div className={styles.formError} role="alert">{error}</div>}

      <div style={{ display: "flex", gap: "0.5rem", justifyContent: "flex-end" }}>
        <button type="button" onClick={onClose} className={styles.btnSecondary}>Cancel</button>
        <button type="submit" disabled={saving} className={styles.btnPrimary}>
          {saving ? "Saving..." : item ? "Save changes" : "Add product"}
        </button>
      </div>
    </form>
  );
}
