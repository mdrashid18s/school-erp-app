import type { Receipt } from "./api/types";
import { payMode, rupees } from "./format";
import { esc, pdfName, printPdf, savePdf, sharePdf } from "./pdf";

const when = (iso: string, hi: boolean) =>
  new Date(iso).toLocaleString(hi ? "hi-IN" : "en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

/** The fee receipt as a page: the same rows as the website's receipt (school, receipt no., student, every line, total, mode). */
export function receiptHtml(r: Receipt, hi: boolean) {
  const t = (en: string, h: string) => (hi ? h : en);
  const lines = r.lines
    .map((l) => `<tr><td class="l">${esc([l.head, l.installment].filter(Boolean).join(" · "))}</td><td>${esc(rupees(l.amount_paise))}</td></tr>`)
    .join("");
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    @page { size: A5; margin: 12mm; }
    body { font-family: -apple-system, Roboto, "Segoe UI", "Noto Sans Devanagari", Arial, sans-serif; color: #1a1f2e; font-size: 12px; }
    .head { text-align: center; border-bottom: 2px solid #0b68b0; padding-bottom: 10px; }
    .head h1 { margin: 0; font-size: 20px; color: #084d82; } .head p { margin: 3px 0 0; color: #5b6475; }
    .title { text-align: center; font-weight: 800; letter-spacing: 1px; margin: 12px 0; color: #0b68b0; }
    .info { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 18px; border: 1px solid #e2edf6; border-radius: 10px; padding: 10px 12px; }
    .info b { color: #5b6475; font-weight: 600; margin-right: 6px; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; }
    th, td { border-bottom: 1px solid #e2edf6; padding: 7px 4px; text-align: right; } td.l, th.l { text-align: left; }
    th { color: #5b6475; font-size: 11px; text-transform: uppercase; }
    .total td { font-weight: 800; font-size: 15px; border-top: 2px solid #1a1f2e; border-bottom: none; }
    .note { color: #5b6475; margin-top: 8px; } .foot { text-align: center; color: #5b6475; margin-top: 18px; font-size: 11px; }
    .cancel { color: #b3261e; font-weight: 800; text-align: center; font-size: 16px; margin-top: 12px; }
  </style></head><body>
    <div class="head"><h1>${esc(r.school.name)}</h1>${r.school.address ? `<p>${esc(r.school.address)}</p>` : ""}${r.school.phone ? `<p>${esc(r.school.phone)}</p>` : ""}</div>
    <div class="title">${t("FEE RECEIPT", "फ़ीस रसीद")}</div>
    <div class="info">
      <div><b>${t("Receipt no.", "रसीद सं.")}</b>${esc(r.receipt_no)}</div><div><b>${t("Date", "तारीख")}</b>${esc(when(r.issued_at, hi))}</div>
      <div><b>${t("Student", "विद्यार्थी")}</b>${esc(r.student.name)}</div><div><b>${t("Admission no.", "प्रवेश सं.")}</b>${esc(r.student.admission_no)}</div>
      ${r.student.class ? `<div><b>${t("Class", "कक्षा")}</b>${esc(r.student.class)}</div>` : ""}
      <div><b>${t("Paid by", "भुगतान")}</b>${esc(payMode(r.payment.mode, hi))}</div>
    </div>
    <table><tr><th class="l">${t("Fee", "फ़ीस")}</th><th>${t("Amount", "राशि")}</th></tr>${lines}
      <tr class="total"><td class="l">${t("Total", "कुल")}</td><td>${esc(rupees(r.total_paise))}</td></tr></table>
    ${r.concession_note ? `<p class="note">${t("Concession", "रियायत")}: ${esc(r.concession_note)}</p>` : ""}
    ${r.payment.reference ? `<p class="note">${t("Reference", "संदर्भ")}: ${esc(r.payment.reference)}</p>` : ""}
    ${r.status === "cancelled" ? `<p class="cancel">${t("CANCELLED", "रद्द")}${r.cancel_reason ? `: ${esc(r.cancel_reason)}` : ""}</p>` : ""}
    <p class="foot">${r.received_by ? `${t("Received by", "प्राप्तकर्ता")} ${esc(r.received_by)} · ` : ""}${t("Computer-generated receipt", "कंप्यूटर से बनी रसीद")}</p>
  </body></html>`;
}

const fileName = (r: Receipt) => pdfName(`Receipt-${r.receipt_no}-${r.student.name}`);

export const saveReceipt = (r: Receipt, hi: boolean) => savePdf(receiptHtml(r, hi), fileName(r));
export const shareReceipt = (r: Receipt, hi: boolean) => sharePdf(receiptHtml(r, hi), fileName(r));
export const printReceipt = (r: Receipt, hi: boolean) => printPdf(receiptHtml(r, hi));
