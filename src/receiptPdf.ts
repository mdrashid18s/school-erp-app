import type { Receipt } from "./api/types";
import { payMode, rupees } from "./format";
import { esc, logoData, pdfName, printPdf, savePdf, sharePdf, type Page } from "./pdf";

const when = (iso: string, hi: boolean) =>
  new Date(iso).toLocaleString(hi ? "hi-IN" : "en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

/** Wrapped lines a text of `n` characters takes at about `perLine` characters a line. */
const lines = (text: string, perLine: number) => Math.max(1, Math.ceil(text.length / perLine));

/**
 * The fee receipt as an A5-wide page as tall as its content: the same rows as the website's receipt (school with its logo,
 * receipt no., student, every line, total, mode). Sizes are in CSS px with fixed line heights, so the height can be worked out.
 */
export function receiptPage(r: Receipt, hi: boolean, logo: string | null): Page {
  const t = (en: string, h: string) => (hi ? h : en);
  const feeRows = r.lines.map((l) => [l.head, l.installment].filter(Boolean).join(" · "));
  const info = [
    [t("Receipt no.", "रसीद सं."), r.receipt_no],
    [t("Date", "तारीख"), when(r.issued_at, hi)],
    [t("Student", "विद्यार्थी"), r.student.name],
    [t("Admission no.", "प्रवेश सं."), r.student.admission_no],
    ...(r.student.class ? [[t("Class", "कक्षा"), r.student.class]] : []),
    [t("Paid by", "भुगतान"), payMode(r.payment.mode, hi)],
  ];
  const notes = [
    r.concession_note ? `${t("Concession", "रियायत")}: ${r.concession_note}` : "",
    r.payment.reference ? `${t("Reference", "संदर्भ")}: ${r.payment.reference}` : "",
  ].filter(Boolean);
  const cancelled = r.status === "cancelled";
  const foot = `${r.received_by ? `${t("Received by", "प्राप्तकर्ता")} ${r.received_by} · ` : ""}${t("Computer-generated receipt", "कंप्यूटर से बनी रसीद")}`;

  // Height in px, block by block (padding 20 top and bottom).
  const nameLines = lines(r.school.name, logo ? 30 : 38);
  const headText = nameLines * 24 + (r.school.address ? lines(r.school.address, 60) * 16 : 0) + (r.school.phone ? 16 : 0);
  const infoRows = Math.ceil(info.length / 2);
  let px = 40;
  px += Math.max(logo ? 56 : 0, headText) + 12; // school
  px += 38; // title
  px += 20 + 2 + infoRows * 18 + (infoRows - 1) * 6; // details box
  px += 10 + 27 + feeRows.reduce((h, f) => h + 13 + lines(f, 52) * 16, 0) + 38; // fees table
  px += notes.reduce((h, n) => h + 6 + lines(n, 70) * 16, 0);
  if (cancelled) px += 10 + lines(r.cancel_reason ?? "", 40) * 20;
  px += 14 + lines(foot, 80) * 14;

  return {
    width: 420,
    height: px * 0.75,
    paper: "A5",
    css: `
    .page { padding: 20px 24px; font-size: 12px; line-height: 16px; }
    .head { display: flex; align-items: center; justify-content: center; gap: 12px; border-bottom: 2px solid #0b68b0; padding-bottom: 10px; }
    .head img { width: 56px; height: 56px; }
    .head .txt { text-align: ${logo ? "left" : "center"}; }
    .head h1 { margin: 0; font-size: 19px; line-height: 24px; color: #084d82; } .head p { margin: 0; color: #5b6475; line-height: 16px; }
    .title { text-align: center; font-weight: 800; letter-spacing: 1px; margin: 10px 0; line-height: 18px; color: #0b68b0; }
    .info { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 18px; border: 1px solid #e2edf6; border-radius: 10px; padding: 10px 12px; line-height: 18px; }
    .info b { color: #5b6475; font-weight: 600; margin-right: 6px; }
    table { width: 100%; border-collapse: collapse; margin-top: 10px; }
    th, td { border-bottom: 1px solid #e2edf6; padding: 6px 4px; text-align: right; vertical-align: top; } td.l, th.l { text-align: left; }
    th { color: #5b6475; font-size: 11px; line-height: 14px; text-transform: uppercase; }
    .total td { font-weight: 800; font-size: 15px; line-height: 20px; padding: 8px 4px; border-top: 2px solid #1a1f2e; border-bottom: none; }
    .note { color: #5b6475; margin: 6px 0 0; } .foot { text-align: center; color: #5b6475; margin: 14px 0 0; font-size: 11px; line-height: 14px; }
    .cancel { color: #b3261e; font-weight: 800; text-align: center; font-size: 16px; line-height: 20px; margin: 10px 0 0; }`,
    body: `<div class="page">
    <div class="head">${logo ? `<img class="logo" src="${logo}" alt="">` : ""}<div class="txt"><h1>${esc(r.school.name)}</h1>${r.school.address ? `<p>${esc(r.school.address)}</p>` : ""}${r.school.phone ? `<p>${esc(r.school.phone)}</p>` : ""}</div></div>
    <div class="title">${t("FEE RECEIPT", "फ़ीस रसीद")}</div>
    <div class="info">${info.map(([k, v]) => `<div><b>${esc(k)}</b>${esc(v)}</div>`).join("")}</div>
    <table><tr><th class="l">${t("Fee", "फ़ीस")}</th><th>${t("Amount", "राशि")}</th></tr>
      ${r.lines.map((l, i) => `<tr><td class="l">${esc(feeRows[i])}</td><td>${esc(rupees(l.amount_paise))}</td></tr>`).join("")}
      <tr class="total"><td class="l">${t("Total", "कुल")}</td><td>${esc(rupees(r.total_paise))}</td></tr></table>
    ${notes.map((n) => `<p class="note">${esc(n)}</p>`).join("")}
    ${cancelled ? `<p class="cancel">${t("CANCELLED", "रद्द")}${r.cancel_reason ? `: ${esc(r.cancel_reason)}` : ""}</p>` : ""}
    <p class="foot">${esc(foot)}</p>
  </div>`,
  };
}

const fileName = (r: Receipt) => pdfName(`Receipt-${r.receipt_no}-${r.student.name}`);
const page = async (r: Receipt, hi: boolean, logoUrl: string | null | undefined) => receiptPage(r, hi, await logoData(logoUrl));

/** `logoUrl` is the school's logo (the receipt itself does not carry it). */
export const saveReceipt = async (r: Receipt, hi: boolean, logoUrl?: string | null) => savePdf(await page(r, hi, logoUrl), fileName(r), hi);
export const shareReceipt = async (r: Receipt, hi: boolean, logoUrl?: string | null) => sharePdf(await page(r, hi, logoUrl), fileName(r));
export const printReceipt = async (r: Receipt, hi: boolean, logoUrl?: string | null) => printPdf(await page(r, hi, logoUrl));
