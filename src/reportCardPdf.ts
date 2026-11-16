import type { ReportCard } from "./api/types";
import { esc, pdfName, printPdf, savePdf, sharePdf } from "./pdf";
const resultWord = (r: string) => (r === "pass" ? "PASS" : r === "fail" ? "NEEDS IMPROVEMENT" : r.toUpperCase());

/** The report card as an A4 page (school, student, subject marks, totals, rank, attendance, remark). */
export function reportCardHtml(c: ReportCard) {
  const rows = c.subjects
    .map(
      (s, i) => `<tr><td>${i + 1}</td><td class="l">${esc(s.subject)}</td><td>${s.max}</td>
        <td>${s.absent ? "AB" : esc(s.marks ?? "–")}</td><td>${esc(s.grade ?? "–")}</td>
        <td class="${s.passed === false ? "bad" : "ok"}">${s.absent ? "Absent" : s.passed === false ? "Fail" : "Pass"}</td></tr>`,
    )
    .join("");
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    @page { size: A4; margin: 14mm; }
    body { font-family: -apple-system, Roboto, "Segoe UI", Arial, sans-serif; color: #1a1f2e; font-size: 12px; }
    .head { background: #0b68b0; color: #fff; border-radius: 12px; padding: 16px 20px; }
    .head h1 { margin: 0; font-size: 22px; } .head p { margin: 4px 0 0; opacity: .9; }
    .title { text-align: center; font-size: 16px; font-weight: 800; letter-spacing: 1px; margin: 16px 0 10px; color: #084d82; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 20px; border: 1px solid #e2edf6; border-radius: 10px; padding: 12px 14px; }
    .grid b { color: #5b6475; font-weight: 600; margin-right: 6px; }
    table { width: 100%; border-collapse: collapse; margin-top: 14px; }
    th, td { border: 1px solid #e2edf6; padding: 8px; text-align: center; }
    th { background: #f0f6fb; } td.l { text-align: left; } .ok { color: #2e7d6b; font-weight: 700; } .bad { color: #b3261e; font-weight: 700; }
    .sum { display: flex; gap: 10px; margin-top: 14px; }
    .sum div { flex: 1; border: 1px solid #e2edf6; border-radius: 10px; padding: 10px; text-align: center; }
    .sum b { display: block; font-size: 18px; color: #084d82; } .sum span { color: #5b6475; font-size: 11px; }
    .remark { margin-top: 14px; background: #e6f2fb; border-radius: 10px; padding: 12px 14px; }
    .sign { display: flex; justify-content: space-between; margin-top: 50px; color: #5b6475; }
    .sign div { border-top: 1px solid #c5dbee; padding-top: 6px; width: 30%; text-align: center; }
  </style></head><body>
    <div class="head"><h1>${esc(c.school.name)}</h1><p>${esc(c.school.board ? `${c.school.board} · ` : "")}Session ${esc(c.year)}</p></div>
    <div class="title">REPORT CARD · ${esc(c.term.name).toUpperCase()}</div>
    <div class="grid">
      <div><b>Name</b>${esc(c.student.name)}</div><div><b>Admission no.</b>${esc(c.student.admission_no)}</div>
      <div><b>Class</b>${esc(c.student.class)}</div><div><b>Roll no.</b>${esc(c.student.roll_no ?? "–")}</div>
      ${c.student.father ? `<div><b>Father</b>${esc(c.student.father)}</div>` : ""}
      ${c.attendance ? `<div><b>Attendance</b>${c.attendance.present} / ${c.attendance.days} days</div>` : ""}
    </div>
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
  </body></html>`;
}

/** A tidy file name: "Report-card-Half-yearly-Aarav-Sharma.pdf". */
const fileName = (c: ReportCard) => pdfName(`Report-card-${c.term.name}-${c.student.name}`);

/** "Download": into the phone's Downloads (see pdf.ts). Returns the saved name, "" (share sheet) or null (cancelled). */
export const saveReportCard = (c: ReportCard) => savePdf(reportCardHtml(c), fileName(c));
export const shareReportCard = (c: ReportCard) => sharePdf(reportCardHtml(c), fileName(c));
export const printReportCard = (c: ReportCard) => printPdf(reportCardHtml(c));