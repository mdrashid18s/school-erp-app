// Small shared helpers for money, names and phone numbers (the same rules as the website and the server).

/** Paise → "₹3,201" (or "₹3,201.50" when there are paise), Indian digit grouping. */
export const rupees = (paise: number | null | undefined) => {
  const p = Math.round(paise ?? 0);
  const whole = p % 100 === 0;
  return `₹${(p / 100).toLocaleString("en-IN", { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 })}`;
};

/** A name as typed: letters (English and Hindi), spaces, dot, hyphen and apostrophe only; no double spaces. */
export const cleanName = (v: string) => v.replace(/[^\p{L}\p{M}\s.\-'ऀ-ॿ]/gu, "").replace(/\s{2,}/g, " ").replace(/^\s+/, "");

/** Digits only, at most 10 (an Indian mobile number). */
export const cleanPhone = (v: string) => v.replace(/\D/g, "").slice(0, 10);

/** The server's mobile rule: 10 digits starting with 6–9. */
export const isMobile = (v: string) => /^[6-9]\d{9}$/.test(v);

export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

/** Relations a parent can be, with their Hindi words (the server's GUARDIAN_RELATIONS). */
export const RELATIONS: Record<string, [string, string]> = {
  father: ["Father", "पिता"],
  mother: ["Mother", "माता"],
  guardian: ["Guardian", "अभिभावक"],
  grandparent: ["Grandparent", "दादा-दादी / नाना-नानी"],
  other: ["Other", "अन्य"],
};
export const relationLabel = (r: string | null | undefined, hi: boolean) => (r ? (RELATIONS[r]?.[hi ? 1 : 0] ?? r) : "");

/** How a fee was paid, in words. */
export const PAY_MODES: Record<string, [string, string]> = {
  cash: ["Cash", "नकद"],
  upi_qr: ["UPI (QR)", "UPI (QR)"],
  upi_link: ["Online (UPI)", "ऑनलाइन (UPI)"],
  cheque: ["Cheque", "चेक"],
  bank_transfer: ["Bank transfer", "बैंक ट्रांसफ़र"],
  card: ["Card", "कार्ड"],
};
export const payMode = (m: string, hi: boolean) => PAY_MODES[m]?.[hi ? 1 : 0] ?? m;

/** "2026-11" → "2026-12" (by = +1) or "2026-10" (by = -1). */
export const shiftMonth = (m: string, by: number) => {
  const [y, mo] = m.split("-").map(Number);
  const d = new Date(y, mo - 1 + by, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

/** This month as "YYYY-MM" on the phone's clock. */
export const thisMonth = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};
