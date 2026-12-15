// Build a Word textbook from the week's markdown lessons.
// usage: node build.js <weekDir> <out.docx>
const fs = require("fs");
const path = require("path");
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType,
  ShadingType, BorderStyle, AlignmentType, HeadingLevel, PageBreak, Footer, Header,
  PageNumber, LevelFormat, TabStopType,
} = require("docx");

const [weekDir, outPath] = process.argv.slice(2);
const BODY = "Malgun Gothic", MONO = "Consolas";
const PAGE_W = 11906, MARGIN = 1134, CONTENT_W = PAGE_W - MARGIN * 2; // A4, 2cm margins
const C = { primary: "1F4E79", accent: "2E75B6", code: "F3F4F6", out: "EAF4EA", gray: "6B7280" };

// ---------- inline formatting ----------
function runs(text, base = {}) {
  const out = [];
  text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (m, t, u) => (/^https?:/.test(u) && t !== u ? `${t} (${u})` : t));
  const re = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let last = 0, m;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(tr(text.slice(last, m.index), base));
    const tok = m[0];
    if (tok.startsWith("**")) out.push(...runs(tok.slice(2, -2), { ...base, bold: true }));
    else out.push(tr(tok.slice(1, -1), { ...base, mono: true }));
    last = re.lastIndex;
  }
  if (last < text.length) out.push(tr(text.slice(last), base));
  return out;
}
function tr(t, o) {
  const opt = { text: t, bold: o.bold, color: o.color, size: o.size };
  if (o.mono) {
    opt.font = { ascii: MONO, hAnsi: MONO, eastAsia: BODY };
    opt.shading = { type: ShadingType.CLEAR, color: "auto", fill: "EDEFF2" };
    opt.color = o.color || "C7254E";
  }
  return new TextRun(opt);
}

// ---------- block builders ----------
const box = (color) => ({ style: BorderStyle.SINGLE, size: 4, color, space: 4 });
function codeBlock(lines, isOutput) {
  const isText = isOutput === "text";
  if (isText) isOutput = false;
  const fill = isOutput ? C.out : isText ? "FFFFFF" : C.code;
  const bc = isOutput ? "A7D3A7" : "D1D5DB";
  const label = new Paragraph({
    spacing: { before: 120, after: 0 }, keepNext: true,
    children: [new TextRun({ text: isOutput ? "▶ 실행 결과" : isText ? "📐 공식" : "🐍 코드", size: 16, bold: true, color: isOutput ? "2F7D32" : C.gray })],
  });
  const body = lines.map((l, i) => new Paragraph({
    shading: { type: ShadingType.CLEAR, color: "auto", fill },
    border: { top: box(bc), bottom: box(bc), left: box(bc), right: box(bc) },
    spacing: { before: 0, after: 0, line: 260 },
    indent: { left: 120, right: 120 },
    keepNext: i < lines.length - 1, keepLines: true,
    children: [new TextRun({ text: l.length ? l : " ", font: { ascii: MONO, hAnsi: MONO, eastAsia: BODY }, size: 19 })],
  }));
  return [label, ...body, new Paragraph({ spacing: { before: 0, after: 80 }, children: [] })];
}
function callout(text) {
  let fill = "F3F4F6", bc = "9CA3AF";
  if (text.includes("💼")) { fill = "E8F1FB"; bc = C.accent; }
  else if (text.includes("⚠️")) { fill = "FFF4E5"; bc = "F59E0B"; }
  else if (/💡|🧠|🎉|✏️/.test(text)) { fill = "FFFBEA"; bc = "EAB308"; }
  return new Paragraph({
    shading: { type: ShadingType.CLEAR, color: "auto", fill },
    border: { left: { style: BorderStyle.SINGLE, size: 24, color: bc, space: 8 } },
    indent: { left: 200, right: 120 }, spacing: { before: 120, after: 120, line: 300 },
    children: runs(text),
  });
}
function table(rows) {
  const n = rows[0].length;
  const w = Math.floor(CONTENT_W / n);
  const widths = Array(n).fill(w);
  widths[n - 1] = CONTENT_W - w * (n - 1);
  const b = { style: BorderStyle.SINGLE, size: 4, color: "C9CED6" };
  return [new Table({
    width: { size: CONTENT_W, type: WidthType.DXA }, columnWidths: widths,
    rows: rows.map((r, ri) => new TableRow({
      tableHeader: ri === 0, cantSplit: true,
      children: r.map((cell, ci) => new TableCell({
        width: { size: widths[ci], type: WidthType.DXA },
        shading: ri === 0 ? { type: ShadingType.CLEAR, color: "auto", fill: C.primary } : (ri % 2 === 0 ? { type: ShadingType.CLEAR, color: "auto", fill: "F7F9FC" } : undefined),
        borders: { top: b, bottom: b, left: b, right: b },
        margins: { top: 60, bottom: 60, left: 100, right: 100 },
        children: [new Paragraph({ spacing: { before: 0, after: 0 }, children: runs(cell, ri === 0 ? { bold: true, color: "FFFFFF" } : {}) })],
      })),
    })),
  }), new Paragraph({ spacing: { after: 80 }, children: [] })];
}

// ---------- markdown -> blocks ----------
// answers: collected <details> sections, moved to the appendix
function convert(md, dayLabel, answers, opts = {}) {
  const lines = md.split("\n");
  const out = [];
  let i = 0, first = true;
  while (i < lines.length) {
    let line = lines[i];
    if (line.trim() === "<details>") {
      const summary = (lines[i + 1].match(/<summary>(.*)<\/summary>/) || [, "정답"])[1];
      const inner = [];
      i += 2;
      while (lines[i].trim() !== "</details>") inner.push(lines[i++]);
      i++;
      const title = summary.replace(/\(.*?\)/g, "").trim().replace(/ 보기$/, "");
      const id = `${dayLabel} · ${title}`;
      answers.push({ id, md: inner.join("\n") });
      out.push(new Paragraph({
        spacing: { before: 120, after: 120 },
        shading: { type: ShadingType.CLEAR, color: "auto", fill: "EEF2FF" },
        border: { left: { style: BorderStyle.SINGLE, size: 24, color: "6366F1", space: 8 } },
        indent: { left: 200 },
        children: [new TextRun({ text: title.startsWith("힌트") ? `🔒 ${title} → 부록 "${id}"` : `🔒 ${title}: 교재 맨 뒤 [부록] "${id}"에 있어요. 먼저 스스로 풀어 보세요.`, bold: true, color: "3730A3" })],
      }));
      continue;
    }
    if (line.startsWith("```")) {
      const lang = line.trim().slice(3);
      const isOutput = lang === "" ? true : lang === "text" ? "text" : false;
      const buf = [];
      i++;
      while (!lines[i].startsWith("```")) buf.push(lines[i++]);
      i++;
      out.push(...codeBlock(buf, isOutput));
      continue;
    }
    if (line.startsWith("|")) {
      const rows = [];
      while (i < lines.length && lines[i].startsWith("|")) {
        const cells = lines[i].trim().replace(/^\||\|$/g, "").split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, "|"));
        if (!cells.every((c) => /^:?-+:?$/.test(c))) rows.push(cells);
        i++;
      }
      out.push(...table(rows));
      continue;
    }
    i++;
    if (!line.trim() || line.trim() === "---") continue;
    let m;
    if ((m = line.match(/^(#{1,3}) (.*)/))) {
      const lvl = m[1].length;
      const heading = [HeadingLevel.HEADING_1, HeadingLevel.HEADING_2, HeadingLevel.HEADING_3][lvl - 1];
      out.push(new Paragraph({ heading, pageBreakBefore: lvl === 1 && !opts.noBreak && !first, children: runs(m[2]) }));
      first = false;
      continue;
    }
    if (line.startsWith(">")) {
      const buf = [line.replace(/^>\s?/, "")];
      while (i < lines.length && lines[i].startsWith(">")) buf.push(lines[i++].replace(/^>\s?/, ""));
      out.push(callout(buf.join(" ")));
      continue;
    }
    if ((m = line.match(/^- \[ \] (.*)/))) {
      out.push(new Paragraph({ spacing: { before: 40, after: 40 }, indent: { left: 360 }, children: [new TextRun({ text: "☐  ", size: 24 }), ...runs(m[1])] }));
      continue;
    }
    if ((m = line.match(/^- (.*)/))) {
      out.push(new Paragraph({ numbering: { reference: "bullets", level: 0 }, spacing: { before: 30, after: 30 }, children: runs(m[1]) }));
      continue;
    }
    if ((m = line.match(/^\d+\. (.*)/))) {
      out.push(new Paragraph({ indent: { left: 360, hanging: 360 }, spacing: { before: 40, after: 40 }, children: runs(line) }));
      continue;
    }
    out.push(new Paragraph({ spacing: { before: 60, after: 100, line: 320 }, children: runs(line) }));
  }
  return out;
}

// ---------- assemble ----------
const days = fs.readdirSync(weekDir).filter((f) => /^day\d+\.md$/.test(f)).sort();
const answers = [];
const children = [];

// cover
children.push(
  new Paragraph({ spacing: { before: 2600 }, alignment: AlignmentType.LEFT, children: [new TextRun({ text: "AX 엔지니어 16주 커리큘럼", size: 28, color: C.accent, bold: true })] }),
  new Paragraph({ spacing: { before: 200, after: 120 }, children: [new TextRun({ text: "1주차 교재", size: 64, bold: true, color: C.primary })] }),
  new Paragraph({ border: { bottom: { style: BorderStyle.SINGLE, size: 12, color: C.accent, space: 8 } }, spacing: { after: 360 }, children: [new TextRun({ text: "파이썬 기초 ① — 엑셀로 하던 계산을 코드로", size: 36, color: "374151" })] }),
  new Paragraph({ spacing: { after: 80 }, children: [new TextRun({ text: "평가금액 · 수익률 · 종목 비중 · 리밸런싱 매매수량", size: 24, color: C.gray })] }),
  new Paragraph({ spacing: { before: 3200 }, children: [new TextRun({ text: "학습 시간: 평일 1.5시간(복습 30분 + 수업 1시간) · 토요일 2시간", size: 22, color: C.gray })] }),
  new Paragraph({ children: [new TextRun({ text: "실습 환경: Google Colab (설치 필요 없음)", size: 22, color: C.gray })] }),
);

// guide page
const guideMd = `# 이번 주 교재 사용법

## 이번 주 차례

| Day | 주제 | 이날 만드는 것 |
|---|---|---|
| Day 1 (월) | Colab 시작, 변수, 계산 | 평가금액·손익·수익률 계산 |
| Day 2 (화) | 자료형과 문자열 | 쉼표 금액, 종목코드 0, 소수 오차 처리 |
| Day 3 (수) | 리스트와 딕셔너리 | 잔고표를 코드로 표현 |
| Day 4 (목) | if와 for | 목표 비중 이탈 종목 골라내기 |
| Day 5 (금) | 함수 | 매매수량 계산 함수 |
| Day 6 (토) | 주간 과제 | 현금까지 고려한 리밸런싱 계산기 |

## 하루 학습 순서

| 순서 | 시간 | 할 일 |
|---|---|---|
| ① 복습 | 30분 | 전날 연습문제를 답 보지 않고 다시 풀기 |
| ② 읽기 | 15분 | 오늘 수업 본문 읽기 |
| ③ 따라 치기 | 25분 | 🐍 코드를 직접 타이핑해 실행하고 ▶ 실행 결과와 비교 |
| ④ 연습문제 | 20분 | 스스로 푼 뒤 부록 정답과 비교 |

## 교재 읽는 법

- **🐍 코드** 회색 상자: 직접 타이핑해서 실행할 코드입니다.
- **▶ 실행 결과** 초록 상자: 코드를 실행하면 나와야 하는 결과입니다.
- **💼 파란 상자**: 운용사 실무와 연결되는 포인트입니다. 면접 소재로 메모해 두세요.
- **⚠️ 주황 상자**: 초보자가 자주 틀리는 부분입니다.
- **🔒 보라 상자**: 정답과 힌트는 교재 맨 뒤 **[부록]**에 모아 두었습니다.

## 지켜야 할 규칙 3가지

1. 코드는 복사·붙여넣기 하지 말고 **직접 타이핑**하세요. Word에서 복사하면 따옴표 모양이 바뀌어 에러가 날 수 있어요.
2. 막히면 20분 이상 붙잡지 말고 부록의 정답을 보거나 Claude에게 물어보세요. 단, **왜 그런지 이해한 뒤** 넘어가세요.
3. 매일 끝나면 각 Day 마지막의 ☐ 체크리스트에 표시하세요.`;
const guide = convert(guideMd, "안내", answers);
guide[0] = new Paragraph({ heading: HeadingLevel.HEADING_1, pageBreakBefore: true, children: [new TextRun("이번 주 교재 사용법")] });
children.push(...guide);

for (const f of days) {
  const n = parseInt(f.match(/\d+/)[0], 10);
  const md = fs.readFileSync(path.join(weekDir, f), "utf8");
  const blocks = convert(md, `Day ${n}`, answers);
  blocks[0] = new Paragraph({ heading: HeadingLevel.HEADING_1, pageBreakBefore: true, children: runs(md.split("\n")[0].replace(/^# /, "")) });
  children.push(...blocks);
}

// appendix
children.push(new Paragraph({ heading: HeadingLevel.HEADING_1, pageBreakBefore: true, children: [new TextRun("[부록] 정답과 힌트")] }));
children.push(new Paragraph({ spacing: { after: 160 }, children: runs("반드시 **스스로 먼저 풀어 본 뒤** 확인하세요. 정답 코드와 달라도 결과가 같으면 맞은 것입니다. 코드를 쓰는 방법은 여러 가지예요.") }));
for (const a of answers) {
  children.push(new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(a.id)] }));
  children.push(...convert(a.md, a.id, [], { noBreak: true }));
}

const doc = new Document({
  creator: "AX Study",
  title: "AX 엔지니어 16주 커리큘럼 - 1주차 교재",
  styles: {
    default: { document: { run: { font: { ascii: BODY, hAnsi: BODY, eastAsia: BODY }, size: 22 } } },
    paragraphStyles: [
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: { ascii: BODY, hAnsi: BODY, eastAsia: BODY }, size: 36, bold: true, color: C.primary },
        paragraph: { spacing: { before: 0, after: 200 }, keepNext: true, outlineLevel: 0,
          border: { bottom: { style: BorderStyle.SINGLE, size: 12, color: C.accent, space: 6 } } } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: { ascii: BODY, hAnsi: BODY, eastAsia: BODY }, size: 28, bold: true, color: C.accent },
        paragraph: { spacing: { before: 320, after: 120 }, keepNext: true, outlineLevel: 1 } },
      { id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: { ascii: BODY, hAnsi: BODY, eastAsia: BODY }, size: 24, bold: true, color: "374151" },
        paragraph: { spacing: { before: 200, after: 80 }, keepNext: true, outlineLevel: 2 } },
    ],
  },
  numbering: { config: [{ reference: "bullets", levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 400, hanging: 260 } } } }] }] },
  sections: [{
    properties: { page: { size: { width: PAGE_W, height: 16838 }, margin: { top: MARGIN, bottom: MARGIN, left: MARGIN, right: MARGIN } }, titlePage: true },
    headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: "AX 16주 커리큘럼 · 1주차 파이썬 기초 ①", size: 16, color: C.gray })] })] }) },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: [PageNumber.CURRENT], size: 18, color: C.gray })] })] }) },
    children,
  }],
});
Packer.toBuffer(doc).then((buf) => { fs.writeFileSync(outPath, buf); console.log("wrote", outPath, buf.length); });
