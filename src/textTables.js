// 인사이트 작성 칸은 글자만 받으므로, 붙여넣은 표가 글자로 저장된다. 보여 줄 때 다시 표로 바꾼다. 저장된 글은 건드리지 않는다.
//   | 구분 | 내용 |  둘째 줄이 |---|---| 인 표 (마크다운)
//   구분<탭>내용      워드나 엑셀에서 붙여넣은 표
// 화면(src/App.jsx)과 검색엔진용 페이지(api/insights.js)가 함께 쓴다.
const bare = (s) => s.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim();
const isPipeRow = (s) => /^\s*\|.*\|\s*$/.test(s);
const pipeCells = (s) => s.trim().slice(1, -1).split("|").map((c) => c.trim());
const isRule = (s) => isPipeRow(s) && pipeCells(s).every((c) => /^:?-{2,}:?$/.test(c));
const tabCells = (s) => s.split("\t").map((c) => c.trim());
// "1.<탭>참고 자료", "•<탭>항목" 은 표가 아니라 목록이다
const isTabRow = (s) => s.includes("\t") && tabCells(s).every(bare) && !/^([•·▪○●■※*-]|\(?\d+[.)]|[①-⑳])$/.test(bare(tabCells(s)[0]));
// A tag opened in one cell and closed in another cannot be put into a table
const isWhole = (c) => (c.match(/<[a-z][^>]*>/gi) || []).filter((t) => !/^<br/i.test(t)).length === (c.match(/<\/[a-z][^>]*>/gi) || []).length;

function tableHtml(rows, right) {
  const cell = (tag) => (c, i) => `<${tag}${right[i] ? ' style="text-align:right"' : ""}>${c}</${tag}>`;
  return `<div class="z-table"><table><thead><tr>${rows[0].map(cell("th")).join("")}</tr></thead><tbody>${
    rows.slice(1).map((r) => `<tr>${r.map(cell("td")).join("")}</tr>`).join("")}</tbody></table></div>`;
}

function tableAt(lines, i) {
  const pipe = isPipeRow(lines[i]) && i + 1 < lines.length && isRule(lines[i + 1]);
  if (!pipe && !isTabRow(lines[i])) return null;
  const cellsOf = pipe ? pipeCells : tabCells;
  const rows = [cellsOf(lines[i])];
  const width = rows[0].length;
  const right = pipe ? pipeCells(lines[i + 1]).map((c) => /^-+:$/.test(c)) : [];
  let end = i + (pipe ? 2 : 1);
  while (end < lines.length && (pipe ? isPipeRow(lines[end]) : isTabRow(lines[end]))) {
    const cells = cellsOf(lines[end]);
    if (cells.length !== width) break;
    rows.push(cells);
    end += 1;
  }
  return rows.length > 1 && rows.every((r) => r.every(isWhole)) ? { html: tableHtml(rows, right), end } : null;
}

function textTables(html) {
  return html.replace(/<p>([\s\S]*?)<\/p>/g, (whole, inner) => {
    if (!/[|\t]/.test(inner)) return whole;
    const lines = inner.split("\n");
    const out = [];
    let text = [];
    let found = false;
    const flush = () => { if (text.join("").trim()) out.push(`<p>${text.join("\n")}</p>`); text = []; };
    for (let i = 0; i < lines.length;) {
      const table = tableAt(lines, i);
      if (table) { flush(); out.push(table.html); found = true; i = table.end; } else { text.push(lines[i]); i += 1; }
    }
    flush();
    return found ? out.join("") : whole;
  });
}

module.exports = textTables;
