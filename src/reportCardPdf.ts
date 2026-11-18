import type { ReportCard } from "./api/types";
import { esc, logoData, pdfName, printPdf, savePdf, sharePdf, type Page } from "./pdf";
const resultWord = (r: string) => (r === "pass" ? "PASS" : r === "fail" ? "NEEDS IMPROVEMENT" : r.toUpperCase());

/** Wrapped lines a text of `n` characters takes at about `perLine` characters a line. */
const lines = (text: string, perLine: number) => Math.max(1, Math.ceil(text.length / perLine));

/**
 * The report card as an A4-wide page as tall as its content (school with its logo, student, subject marks, totals, rank,
 * attendance, remark). Sizes are in CSS px with fixed line heights, so the height can be worked out.
 */
export function reportCardPage(c: ReportCard, logo: string | null): Page {
  const rows = c.subjects
    .map(
      (s, i) => `<tr><td>${i + 1}</td><td class="l">${esc(s.subject)}</td><td>${s.max}</td>
        <td>${s.absent ? "AB" : esc(s.marks ?? "–")}</td><td>${esc(s.grade ?? "–")}</td>
        <td class="${s.passed === false ? "bad" : "ok"}">${s.absent ? "Absent" : s.passed === false ? "Fail" : "Pass"}</td></tr>`,
    )
    .join("");
  const info = [
    ["Name", c.student.name],
    ["Admission no.", c.student.admission_no],
    ["Class", c.student.class],
    ["Roll no.", c.student.roll_no ?? "–"],
    ...(c.student.father ? [["Father", c.student.father]] : []),
    ...(c.attendance ? [["Attendance", `${c.attendance.present} / ${c.attendance.days} days`]] : []),
  ];
  const remark = c.remark ? `Class teacher's remark: ${c.remark}` : "";

  // Height in px, block by block (padding 24 top and bottom).
  const infoRows = Math.ceil(info.length / 2);
  let px = 48;
  px += 28 + Math.max(logo ? 60 : 0, lines(c.school.name, logo ? 48 : 56) * 28 + 18); // school band
  px += 12 + 22 + 8; // title
  px += 24 + 2 + infoRows * 18 + (infoRows - 1) * 6; // details box
  px += 12 + (c.subjects.length + 2) * 33 + c.subjects.reduce((h, s) => h + (lines(s.subject, 40) - 1) * 16, 0); // marks table
  px += 12 + 20 + 2 + 26 + 14; // summary boxes
  if (remark) px += 12 + 24 + lines(remark, 105) * 18;
  px += 44 + 7 + 16; // signatures

  return {
    width: 595,
    height: px * 0.75,
    paper: "A4",
    css: `
    .page { padding: 24px 28px; font-size: 12px; line-height: 16px; }
    .head { display: flex; align-items: center; gap: 14px; background: #0b68b0; color: #fff; border-radius: 12px; padding: 14px 20px; }
    .head .lg { width: 60px; height: 60px; border-radius: 10px; background: #fff; padding: 4px; box-sizing: border-box; flex: none; }
    .head .lg img { width: 100%; height: 100%; }
    .head h1 { margin: 0; font-size: 22px; line-height: 28px; } .head p { margin: 0; opacity: .9; line-height: 18px; }
    .title { text-align: center; font-size: 16px; line-height: 22px; font-weight: 800; letter-spacing: 1px; margin: 12px 0 8px; color: #084d82; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 20px; border: 1px solid #e2edf6; border-radius: 10px; padding: 12px 14px; line-height: 18px; }
    .grid b { color: #5b6475; font-weight: 600; margin-right: 6px; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; }
    th, td { border: 1px solid #e2edf6; padding: 8px; text-align: center; line-height: 16px; }
    th { background: #f0f6fb; } td.l, th.l { text-align: left; } .ok { color: #2e7d6b; font-weight: 700; } .bad { color: #b3261e; font-weight: 700; }
    .sum { display: flex; gap: 10px; margin-top: 12px; }
    .sum div { flex: 1; border: 1px solid #e2edf6; border-radius: 10px; padding: 10px; text-align: center; }
    .sum b { display: block; font-size: 18px; line-height: 26px; color: #084d82; } .sum span { color: #5b6475; font-size: 11px; line-height: 14px; }
    .remark { margin-top: 12px; background: #e6f2fb; border-radius: 10px; padding: 12px 14px; line-height: 18px; }
    .sign { display: flex; justify-content: space-between; margin-top: 44px; color: #5b6475; }
    .sign div { border-top: 1px solid #c5dbee; padding-top: 6px; width: 30%; text-align: center; }`,
    body: `<div class="page">
    <div class="head">${logo ? `<div class="lg"><img class="logo" src="${logo}" alt=""></div>` : ""}<div><h1>${esc(c.school.name)}</h1><p>${esc(c.school.board ? `${c.school.board} · ` : "")}Session ${esc(c.year)}</p></div></div>
    <div class="title">REPORT CARD · ${esc(c.term.name).toUpperCase()}</div>
    <div class="grid">${info.map(([k, v]) => `<div><b>${esc(k)}</b>${esc(v)}</div>`).join("")}</div>
    <table><tr><th>#</th><th class="l">Subject</th><th>Max</th><th>Marks</th><th>Grade</th><th>Result</th></tr>${rows}
      <tr><th></th><th class="l">Total</th><th>${c.max}</th><th>${c.total}</th><th>${esc(c.grade)}</th><th>${(Math.round(c.percent * 100) / 100).toFixed(2)}%</th></tr></table>
    <div class="sum">
      <div><b>${(Math.round(c.percent * 10) / 10).toFixed(1)}%</b><span>Percentage</span></div>
      <div><b>${esc(c.grade)}</b><span>Grade</span></div>
      <div><b>${c.rank ? `${c.rank} / ${c.class_size}` : "–"}</b><span>Class rank</span></div>
      <div><b>${esc(resultWord(c.result))}</b><span>Result</span></div>
    </div>
    ${c.remark ? `<div class="remark"><b>Class teacher's remark:</b> ${esc(c.remark)}</div>` : ""}
    <div class="sign"><div>Class teacher</div><div>Parent</div><div>Principal</div></div>
  </div>`,
  };
}

/** A tidy file name: "Report-card-Half-yearly-Aarav-Sharma.pdf". */
const fileName = (c: ReportCard) => pdfName(`Report-card-${c.term.name}-${c.student.name}`);
/** The card's own logo, else the school's logo the app already has (`logoUrl`). */
const page = async (c: ReportCard, logoUrl: string | null | undefined) => reportCardPage(c, await logoData(c.school.logo_url ?? logoUrl));

/** "Download": into the phone's Downloads (see pdf.ts). Returns the saved name, "" (share sheet) or null (cancelled). */
export const saveReportCard = async (c: ReportCard, logoUrl?: string | null, hi = false) => savePdf(await page(c, logoUrl), fileName(c), hi);
export const shareReportCard = async (c: ReportCard, logoUrl?: string | null) => sharePdf(await page(c, logoUrl), fileName(c));
export const printReportCard = async (c: ReportCard, logoUrl?: string | null) => printPdf(await page(c, logoUrl));
