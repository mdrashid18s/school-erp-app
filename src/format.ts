// Small shared helpers for money, names and phone numbers (the same rules as the website and the server).

/** Paise → "₹3,201" (or "₹3,201.50" when there are paise), Indian digit grouping. */
export const rupees = (paise: number | null | undefined) => {
  const p = Math.round(paise ?? 0);
  const whole = p % 100 === 0;
  return `₹${(p / 100).toLocaleString("en-IN", { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 })}`;
};

/**
 * The short name shown in chips and greetings (as on the website): the first name, or the full name when the first
 * name has two letters or fewer ("Md", "Mo.", "Al"), which on its own says too little ("Md · 1-A" → "Md Rashid · 1-A").
 */
export function shortName(full: string | null | undefined, first?: string | null): string {
  const whole = (full ?? "").trim();
  const f = (first ?? whole.split(/\s+/)[0] ?? "").trim();
  if (!f) return whole;
  return f.replace(/[^\p{L}]/gu, "").length <= 2 ? whole || f : f;
}

// ================================================================== form rules
// Two halves for every kind of field: clean…() runs on every key press, so a wrong character can never be typed in;
// …Error() runs on Save and says what is wrong, in the person's language (null = fine). `t` is useLang().t.

type T = (en: string, hi: string) => string;

/** A name in English: letters and single spaces only (no digits, no dot or other symbols). */
export const cleanName = (v: string) => v.replace(/[^A-Za-z ]/g, "").replace(/ {2,}/g, " ").replace(/^ +/, "");

export function nameError(v: string, t: T, { required = true, min = 2, max = 100 } = {}): string | null {
  const s = v.trim();
  if (!s) return required ? t("This name is required", "यह नाम ज़रूरी है") : null;
  if (!/^[A-Za-z]+( [A-Za-z]+)*$/.test(s)) return t("Use English letters only: no numbers or special characters", "केवल अंग्रेज़ी अक्षर लिखें: अंक या विशेष चिह्न नहीं");
  if (s.length < min) return t(`At least ${min} letters`, `कम से कम ${min} अक्षर`);
  if (s.length > max) return t(`At most ${max} letters`, `अधिकतम ${max} अक्षर`);
  return null;
}

/** Devanagari letters and signs (no Devanagari digits or danda), plus the joiners Hindi keyboards type. */
const HI_LETTERS = "\\u0900-\\u0963\\u0971-\\u097F\\u200C\\u200D";

/** A name in Hindi: Hindi letters and single spaces only. */
export const cleanHindiName = (v: string) => v.replace(new RegExp(`[^${HI_LETTERS} ]`, "g"), "").replace(/ {2,}/g, " ").replace(/^ +/, "");

export function hindiNameError(v: string, t: T, max = 150): string | null {
  const s = v.trim();
  if (!s) return null; // always optional
  if (!new RegExp(`^[${HI_LETTERS}]+( [${HI_LETTERS}]+)*$`).test(s)) return t("Use Hindi letters only: no numbers or special characters", "केवल हिंदी अक्षर लिखें: अंक या विशेष चिह्न नहीं");
  if (s.length < 2) return t("At least 2 letters", "कम से कम 2 अक्षर");
  if (s.length > max) return t(`At most ${max} letters`, `अधिकतम ${max} अक्षर`);
  return null;
}

/**
 * An Indian mobile number as typed: digits only, at most 10, and it can only start with 6, 7, 8 or 9.
 * A pasted "+91 98765 43210" or "098765 43210" becomes "9876543210".
 */
export const cleanPhone = (v: string) => {
  let d = v.replace(/\D/g, "");
  if (d.length > 10 && d.startsWith("91")) d = d.slice(2);
  else if (d.length > 10 && d.startsWith("0")) d = d.slice(1);
  return d.replace(/^[0-5]+/, "").slice(0, 10);
};

/** The server's mobile rule: 10 digits starting with 6–9. */
export const isMobile = (v: string) => /^[6-9]\d{9}$/.test(v) && !/^(\d)\1{9}$/.test(v);

export function mobileError(v: string, t: T, required = false): string | null {
  if (!v) return required ? t("Mobile number is required", "मोबाइल नंबर ज़रूरी है") : null;
  if (v.length < 10) return t(`Enter all 10 digits (${v.length} typed)`, `पूरे 10 अंक डालें (${v.length} डाले)`);
  if (!/^[6-9]/.test(v)) return t("An Indian mobile number starts with 6, 7, 8 or 9", "भारतीय मोबाइल नंबर 6, 7, 8 या 9 से शुरू होता है");
  if (!isMobile(v)) return t("Enter a real mobile number", "सही मोबाइल नंबर डालें");
  return null;
}

/** An email as typed: lower case, no spaces, only the characters an address can have, one @. */
export const cleanEmail = (v: string) => {
  const s = v.toLowerCase().replace(/[^a-z0-9._%+\-@]/g, "");
  const at = s.indexOf("@");
  return (at < 0 ? s : s.slice(0, at + 1) + s.slice(at + 1).replace(/@/g, "")).slice(0, 150);
};

/** Like the big shopping sites check it: name@domain.tld, no dot at either end of the name, no "..", a real ending. */
export const isEmail = (v: string) => {
  const m = /^([a-z0-9._%+-]{1,64})@((?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24})$/i.exec(v);
  if (!m) return false;
  const local = m[1];
  return !local.startsWith(".") && !local.endsWith(".") && !v.includes("..") && v.length <= 150;
};

export function emailError(v: string, t: T, required = false): string | null {
  const s = v.trim();
  if (!s) return required ? t("Email is required", "ईमेल ज़रूरी है") : null;
  if (!s.includes("@")) return t("An email has an @, e.g. name@gmail.com", "ईमेल में @ होता है, जैसे name@gmail.com");
  if (!isEmail(s)) return t("Enter a valid email, e.g. name@gmail.com", "सही ईमेल डालें, जैसे name@gmail.com");
  return null;
}

/** An address: letters (English or Hindi), digits, spaces and , . - / # ( ) & ' : only. */
export const cleanAddress = (v: string) => v.replace(/[^\p{L}\p{M}\p{N}\s,.\-/#()&':]/gu, "").replace(/[ \t]{2,}/g, " ").replace(/^\s+/, "");

export function addressError(v: string, t: T, max = 300): string | null {
  const s = v.trim();
  if (!s) return null;
  if (!/\p{L}/u.test(s)) return t("Write the address in words, not only numbers", "पता शब्दों में लिखें, केवल अंक नहीं");
  if (s.length < 10) return t("Write the full address (at least 10 characters)", "पूरा पता लिखें (कम से कम 10 अक्षर)");
  if (s.length > max) return t(`At most ${max} characters`, `अधिकतम ${max} अक्षर`);
  return null;
}

/** An occupation: English letters, spaces and . & - / only ("Govt. teacher", "Self-employed"). */
export const cleanOccupation = (v: string) => v.replace(/[^A-Za-z .&\-/]/g, "").replace(/ {2,}/g, " ").replace(/^ +/, "");

export function occupationError(v: string, t: T): string | null {
  const s = v.trim();
  if (!s) return null;
  if (!/[A-Za-z]{2}/.test(s)) return t("Write the occupation in words", "व्यवसाय शब्दों में लिखें");
  return null;
}

/**
 * The sign-in "login ID": an admission number (letters, digits, - and /), a 10-digit mobile number, or an email.
 * No spaces or other symbols can be typed.
 */
export const cleanLoginId = (v: string) => v.replace(/[^A-Za-z0-9@._%+\-/]/g, "").slice(0, 150);

export function loginIdError(v: string, t: T): string | null {
  const s = v.trim();
  if (!s) return t("Enter your login ID", "अपनी लॉगिन आईडी डालें");
  if (s.includes("@")) return isEmail(s.toLowerCase()) ? null : t("This email is not complete, e.g. name@gmail.com", "यह ईमेल अधूरा है, जैसे name@gmail.com");
  if (/^\d{10,}$/.test(s)) return isMobile(s) ? null : t("A mobile number has 10 digits and starts with 6, 7, 8 or 9", "मोबाइल नंबर 10 अंकों का होता है और 6, 7, 8 या 9 से शुरू होता है");
  if (!/^[A-Za-z0-9][A-Za-z0-9\-/]{0,29}$/.test(s)) return t("Enter your admission number, mobile number or email", "अपना प्रवेश नंबर, मोबाइल नंबर या ईमेल डालें");
  return null;
}

/** Signing in: any password the school gave is accepted here (old ones may not follow the new-password rules). */
export function loginPasswordError(v: string, t: T): string | null {
  if (!v) return t("Enter your password", "अपना पासवर्ड डालें");
  if (v.length > 100) return t("At most 100 characters", "अधिकतम 100 अक्षर");
  return null;
}

/** A new password's rules, each with whether it is met (shown as a live checklist). */
export function passwordChecks(v: string, t: T) {
  return [
    { ok: v.length >= 8 && v.length <= 64, label: t("8 to 64 characters", "8 से 64 अक्षर") },
    { ok: /[A-Z]/.test(v), label: t("One capital letter (A–Z)", "एक बड़ा अक्षर (A–Z)") },
    { ok: /[a-z]/.test(v), label: t("One small letter (a–z)", "एक छोटा अक्षर (a–z)") },
    { ok: /\d/.test(v), label: t("One number (0–9)", "एक अंक (0–9)") },
    { ok: /[^A-Za-z0-9\s]/.test(v), label: t("One special character (! @ # $ % & * …)", "एक विशेष चिह्न (! @ # $ % & * …)") },
    { ok: v.length > 0 && !/\s/.test(v), label: t("No spaces", "कोई स्पेस नहीं") },
  ];
}

export const strongPassword = (v: string) => passwordChecks(v, (en) => en).every((c) => c.ok);

/** A date typed as digits: dashes are put in for YYYY-MM-DD. */
export const cleanDate = (v: string) => {
  const d = v.replace(/\D/g, "").slice(0, 8);
  return d.length > 6 ? `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6)}` : d.length > 4 ? `${d.slice(0, 4)}-${d.slice(4)}` : d;
};

/** A student's date of birth: a real date, not in the future, age 2–30. */
export function dobError(v: string, t: T): string | null {
  if (!v) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  const d = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
  if (!m || !d || d.getMonth() !== Number(m[2]) - 1 || d.getDate() !== Number(m[3])) return t("Enter a real date as YYYY-MM-DD, e.g. 2015-06-21", "YYYY-MM-DD में सही तारीख डालें, जैसे 2015-06-21");
  const age = (Date.now() - d.getTime()) / (365.25 * 86400_000);
  if (age < 0) return t("The date of birth cannot be in the future", "जन्म तिथि भविष्य की नहीं हो सकती");
  if (age < 2 || age > 30) return t("Check the year: the age must be between 2 and 30", "साल जाँचें: उम्र 2 से 30 साल के बीच होनी चाहिए");
  return null;
}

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
