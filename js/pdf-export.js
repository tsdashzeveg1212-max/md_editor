// Толгой, хөл (Header / Footer) болон PDF хэвлэх
const HEAD_RE = /<!--\s*header:\s*([\s\S]*?)\s*-->[ \t]*\n?/i;
const FOOT_RE = /<!--\s*footer:\s*([\s\S]*?)\s*-->[ \t]*\n?/i;
const PAGE_TOKEN = /(page\/pages|pages|page)/gi;

function headerHTML(cls) {
  const hm = input.value.match(HEAD_RE);
  if (!hm || !hm[1].trim()) return "";
  const parts = hm[1]
    .split("·")
    .map((x) => x.trim())
    .filter(Boolean);
  const left = escHTML(parts.shift() || "");
  const right = escHTML(parts.join(" · "));
  return (
    '<div class="' +
    cls +
    '"><b>' +
    left +
    "</b><span>" +
    right +
    "</span></div>"
  );
}

function footerParts() {
  const m = input.value.match(FOOT_RE);
  if (!m || !m[1].trim()) return null;
  const p = m[1].split("·").map((x) => x.trim());
  if (p.length === 1) return ["", p[0], ""];
  if (p.length === 2) return [p[0], "", p[1]];
  return [p[0], p.slice(1, -1).join(" · "), p[p.length - 1]];
}
function footerMode() {
  return footerParts() ? "on" : "";
}

function footerTextPreview(s) {
  return escHTML(s).replace(PAGE_TOKEN, (t) => {
    t = t.toLowerCase();
    return t === "page/pages" ? "1 / N" : t === "pages" ? "N" : "1";
  });
}

function footerCSSContent(s) {
  const out = s
    .split(PAGE_TOKEN)
    .filter((x) => x !== "")
    .map((x) => {
      const t = x.toLowerCase();
      if (t === "page/pages") return 'counter(page) " / " counter(pages)';
      if (t === "pages") return "counter(pages)";
      if (t === "page") return "counter(page)";
      return '"' + x.replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"';
    });
  return out.length ? out.join(" ") : "none";
}

function footerPreview() {
  const f = footerParts();
  if (!f) return "";
  const al = ["left", "center", "right"];
  return (
    '<div class="doc-foot" style="display:flex;gap:12px;">' +
    f
      .map(
        (s, i) =>
          '<span style="flex:1;text-align:' +
          al[i] +
          ';">' +
          footerTextPreview(s) +
          "</span>",
      )
      .join("") +
    "</div>"
  );
}

function insHeader() {
  const m = input.value.match(HEAD_RE);
  if (m) {
    const s = m.index + m[0].indexOf(":") + 1;
    const e = m.index + m[0].lastIndexOf("-->");
    const seg = input.value.slice(s, e);
    const lead = seg.length - seg.trimStart().length;
    const trail = seg.length - seg.trimEnd().length;
    input.focus();
    input.setSelectionRange(s + lead, Math.max(s + lead, e - trail));
    return;
  }
  input.setRangeText(
    "<!-- header: Олимпиад · Бодлого 1 · Ангилал -->\n",
    0,
    0,
    "end",
  );
  input.focus();
  changed();
}

function insFooter() {
  const m = input.value.match(FOOT_RE);
  if (m) {
    input.setRangeText("", m.index, m.index + m[0].length, "end");
  } else {
    const h = input.value.match(HEAD_RE);
    const pos = h ? h.index + h[0].length : 0;
    input.setRangeText("<!-- footer: page -->\n", pos, pos, "end");
  }
  input.focus();
  changed();
}

const printCSS = `
  * { box-sizing: border-box; }
  body { margin: 0; padding: 0 18mm; font-family: 'Manrope', -apple-system, sans-serif; font-size: 11.5pt; line-height: 1.7; color: #0f172a; background: #fff; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  h1 { font-size: 21pt; font-weight: 800; color: #0f172a; margin: 0 0 14px; padding-bottom: 8px; border-bottom: 2px solid #e2e8f0; }
  h2 { font-size: 15pt; font-weight: 700; margin: 20px 0 9px; color: #0f172a; padding-bottom: 4px; border-bottom: 1px solid #e2e8f0; }
  h3 { font-size: 12.5pt; font-weight: 700; margin: 15px 0 7px; color: #0f172a; }
  h1, h2, hr { clear: both; }
  p { margin: 0 0 11px; }
  ul, ol { margin: 0 0 11px; padding-left: 22px; }
  li { margin: 4px 0; }
  code { font-family: 'JetBrains Mono', monospace; font-size: 10pt; background: #f8fafc; border: 1px solid #e2e8f0; color: #be123c; padding: 1px 5px; border-radius: 4px; }
  pre { display: block; width: 100%; max-width: 100%; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 10px 14px; overflow: visible; overflow-wrap: anywhere; white-space: pre-wrap; margin: 0 0 12px; line-height: 1.45; page-break-inside: auto; break-inside: auto; }
  pre code { display: block; background: none; border: none; color: #0f172a; padding: 0; font-size: 10pt; white-space: inherit; overflow-wrap: anywhere; }
  table { border-collapse: collapse; width: 100%; margin: 0 0 14px; font-size: 10.5pt; border: 1px solid #cbd5e1; page-break-inside: auto; break-inside: auto; }
  tr { page-break-inside: avoid; break-inside: avoid; }
  th, td { padding: 7px 11px; border: 1px solid #cbd5e1; }
  th { background: #f1f5f9; color: #0f172a; font-weight: 700; }
  tr:nth-child(even) td { background: #f8fafc; }
  blockquote { border-left: 3px solid #2563eb; background: #eff6ff; margin: 0 0 12px; padding: 6px 12px; color: #475569; }
  blockquote p { margin: 0 0 3px; }
  blockquote > :last-child { margin-bottom: 0; }
  hr { border: none; height: 1px; background: #e2e8f0; margin: 18px 0; }
  a { color: #2563eb; text-decoration: none; }
  strong { font-weight: 700; }
  img { display: block; max-width: 100%; height: auto; margin: 4px 0 12px; border-radius: 6px; page-break-inside: avoid; outline: none !important; }
  img.img-left   { float: left;  margin: 4px 16px 8px 0; }
  img.img-right  { float: right; margin: 4px 0 8px 16px; }
  img.img-center { margin-left: auto; margin-right: auto; }
  .katex-display { overflow-x: auto; margin: 10px 0; }
  .md-cols { display: block; margin: 0 0 4px; page-break-inside: auto; break-inside: auto; }
  .md-col { display: block; page-break-inside: auto; break-inside: auto; }
  .md-col > :first-child { margin-top: 0; }
  .hljs-keyword, .hljs-selector-tag { color: #6d28d9; font-weight: 600; }
  .hljs-type, .hljs-built_in, .hljs-title.class_ { color: #0f766e; }
  .hljs-title.function_, .hljs-title { color: #1d4ed8; }
  .hljs-string, .hljs-char { color: #b45309; }
  .hljs-number, .hljs-literal { color: #be123c; }
  .hljs-meta, .hljs-meta .hljs-keyword { color: #be123c; }
  .hljs-comment, .hljs-doctag { color: #94a3b8; font-style: italic; }
  table.page-wrap { width: 100%; border: none; margin: 0; page-break-inside: auto; break-inside: auto; font-family: inherit; font-size: inherit; }
  table.page-wrap.page-start { break-before: page; page-break-before: always; }
  table.page-wrap > thead > tr > td, table.page-wrap > tbody > tr > td, table.page-wrap > tfoot > tr > td { padding: 0; border: none; background: none; page-break-inside: auto; break-inside: auto; }
  table.page-wrap > tbody > tr { page-break-inside: auto; break-inside: auto; }
  .pg-space { height: 18mm; }
  .page-break { height: 0; break-before: page; page-break-before: always; }
  .page-head { display: flex; justify-content: space-between; gap: 12px; font-size: 9pt; color: #475569; padding-bottom: 6px; margin-bottom: 16px; border-bottom: 1px solid #cbd5e1; }
  .page-head b { color: #2563eb; font-weight: 700; }
`;

function openPrintDocument(mode = "print") {
  closeImgPanel();
  const title =
    (document.getElementById("filename").textContent || "document").replace(
      /\.(md|markdown|txt)$/i,
      "",
    ) || "document";
  const win = window.open("", "_blank");
  if (!win) {
    alert(
      "Popup хаагдсан байна. Хаягийн мөрний баруун талаас энэ хуудсанд popup зөвшөөрнө үү.",
    );
    return;
  }

  const clone = preview.cloneNode(true);
  clone.querySelectorAll(".doc-head, .doc-foot").forEach((el) => el.remove());
  const head = headerHTML("page-head");

  const fp = footerParts();
  const foot = fp ? "on" : "";
  const boxCSS =
    "font-family: Manrope, sans-serif; font-size: 9pt; color: #4a5878;";
  const pageCSS = fp
    ? "@page { margin: 0 0 14mm; @bottom-left { content: " +
      footerCSSContent(fp[0]) +
      "; " +
      boxCSS +
      " text-align: left; padding-left: 18mm; } @bottom-center { content: " +
      footerCSSContent(fp[1]) +
      "; " +
      boxCSS +
      " text-align: center; } @bottom-right { content: " +
      footerCSSContent(fp[2]) +
      "; " +
      boxCSS +
      " text-align: right; padding-right: 18mm; } }"
    : "@page { margin: 0; }";

  const sections = clone.innerHTML.split(
    /<div class="page-break"[^>]*><\/div>/g,
  );
  const bodyHTML = sections
    .map(
      (section, index) =>
        '<table class="page-wrap' +
        (index ? " page-start" : "") +
        '"><thead><tr><td><div class="pg-space"></div>' +
        head +
        '</td></tr></thead><tfoot><tr><td><div class="pg-space" style="height:' +
        (foot ? "4mm" : "18mm") +
        '"></div></td></tr></tfoot><tbody><tr><td>' +
        section +
        "</td></tr></tbody></table>",
    )
    .join("");

  const doc = win.document;
  doc.open();
  doc.write(
    '<!DOCTYPE html><html lang="mn"><head><meta charset="utf-8"><title>' +
      escHTML(title) +
      "</title>" +
      '<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.css">' +
      '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>' +
      '<link href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500&family=Source+Serif+4:ital,wght@0,400;0,600;1,400&display=swap" rel="stylesheet">' +
      "<style>" +
      pageCSS +
      printCSS +
      "<" +
      "/style><" +
      "/head><body>" +
      bodyHTML +
      "<" +
      "/body><" +
      "/html>",
  );
  doc.close();
  doc.title = mode === "pdf" ? `${title}.pdf` : title;

  const go = () => {
    win.focus();
    win.print();
    win.close();
  };
  const run = () => {
    if (doc.fonts && doc.fonts.ready)
      doc.fonts.ready.then(() => setTimeout(go, 300));
    else setTimeout(go, 600);
  };
  if (doc.readyState === "complete") run();
  else win.onload = run;
}

function savePDF() {
  openPrintDocument("pdf");
}

function printDocument() {
  openPrintDocument("print");
}

function exportFileName(extension) {
  const name =
    (document.getElementById("filename")?.textContent || "document")
      .replace(/\.(md|markdown|txt|docx|pdf)$/i, "")
      .trim() || "document";
  return `${name}.${extension}`;
}

function downloadBlob(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function latexEsc(text) {
  return String(text)
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&amp;/gi, "&")
    .replace(/\\([\\#$%&_{}])/g, "$1")
    .replace(/[\\#$%&_{}]/g, (char) => `\\${char}`)
    .replace(/~/g, "\\textasciitilde{}")
    .replace(/\^/g, "\\textasciicircum{}");
}

function latexInline(text) {
  const parts = String(text).split(/(\$\$[^$]+\$\$|\$[^$\n]+\$)/g);
  return parts
    .map((part) => {
      if (/^\$\$[^$]+\$\$$/.test(part)) {
        return `\n\n\\begin{equation}\n${part.slice(2, -2).trim()}\n\\end{equation}\n\n`;
      }
      if (/^\$[^$\n]+\$$/.test(part)) {
        return `$${part.slice(1, -1)}$`;
      }

      let out = latexEsc(part);
      out = out
        .replace(/\*\*([^*]+)\*\*/g, "\\textbf{$1}")
        .replace(/__([^_]+)__/g, "\\textbf{$1}")
        .replace(/\*([^*]+)\*/g, "\\emph{$1}")
        .replace(/_([^_]+)_/g, "\\emph{$1}")
        .replace(/~~([^~]+)~~/g, "\\sout{$1}")
        .replace(/`([^`]+)`/g, "\\texttt{$1}")
        .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "\\href{$2}{$1}");
      return out;
    })
    .join("");
}

function markdownToLatex(markdown) {
  const source = String(markdown || "")
    .replace(HEAD_RE, "")
    .replace(FOOT_RE, "")
    .replace(/^[ \t]*<!--\s*problem-meta:[^\n]*-->[ \t]*$/gim, "")
    .replace(/\r\n?/g, "\n")
    .trim();

  const lines = source.split("\n");
  const body = [];
  let fence = "";
  let codeLines = [];

  const flushCode = () => {
    if (!codeLines.length) return;
    body.push(
      "\\begin{lstlisting}",
      codeLines.join("\n"),
      "\\end{lstlisting}",
      "",
    );
    codeLines = [];
  };

  for (let index = 0; index < lines.length; index++) {
    const line = lines[index];
    const fenceMatch = line.match(/^\s*(```+|~~~+)/);
    if (fenceMatch) {
      if (fence) {
        flushCode();
        fence = "";
      } else {
        fence = fenceMatch[1][0];
      }
      continue;
    }
    if (fence) {
      codeLines.push(line);
      continue;
    }

    const heading = line.match(/^\s*(#{1,6})\s+(.+)$/);
    if (heading) {
      const level = heading[1].length;
      const title = latexInline(heading[2].trim());
      const command = [
        "",
        "section",
        "subsection",
        "subsubsection",
        "paragraph",
        "subparagraph",
        "textbf",
      ][level];
      body.push(
        level === 6 ? `\\textbf{${title}}` : `\\${command}{${title}}`,
        "",
      );
      continue;
    }

    const tableRow = line.match(/^\s*\|.*\|\s*$/);
    const nextRow = lines[index + 1]?.match(
      /^\s*\|\s*:?-+:?\s*(\|\s*:?-+:?\s*)+\|?\s*$/,
    );
    if (tableRow && nextRow) {
      const headers = line
        .replace(/^\s*\|/, "")
        .replace(/\|\s*$/, "")
        .split("|")
        .map((cell) => latexInline(cell.trim()));
      index++;
      const rows = [];
      while (lines[index + 1]?.match(/^\s*\|.*\|\s*$/)) {
        index++;
        rows.push(
          lines[index]
            .replace(/^\s*\|/, "")
            .replace(/\|\s*$/, "")
            .split("|")
            .map((cell) => latexInline(cell.trim().replace(/<br>/gi, " \\\\"))),
        );
      }
      body.push(`\\begin{tabular}{${headers.map(() => "l").join("|")}}`);
      body.push("\\hline");
      body.push(`${headers.join(" & ")} \\\\`);
      body.push("\\hline");
      rows.forEach((row) => body.push(`${row.join(" & ")} \\\\`));
      body.push("\\hline", "\\end{tabular}", "");
      continue;
    }

    if (/^\s*(---+|___+)\s*$/.test(line)) {
      body.push("\\bigskip\\hrule\\bigskip", "");
      continue;
    }

    const unordered = line.match(/^\s*[-*+]\s+(.+)$/);
    if (unordered) {
      body.push("\\begin{itemize}", `  \\item ${latexInline(unordered[1])}`);
      while (lines[index + 1]?.match(/^\s*[-*+]\s+/)) {
        index++;
        body.push(
          `  \\item ${latexInline(lines[index].replace(/^\s*[-*+]\s+/, ""))}`,
        );
      }
      body.push("\\end{itemize}", "");
      continue;
    }

    const ordered = line.match(/^\s*\d+[.)]\s+(.+)$/);
    if (ordered) {
      body.push("\\begin{enumerate}", `  \\item ${latexInline(ordered[1])}`);
      while (lines[index + 1]?.match(/^\s*\d+[.)]\s+/)) {
        index++;
        body.push(
          `  \\item ${latexInline(lines[index].replace(/^\s*\d+[.)]\s+/, ""))}`,
        );
      }
      body.push("\\end{enumerate}", "");
      continue;
    }

    if (/^\s*>/.test(line)) {
      body.push(
        `\\begin{quote}\n${latexInline(line.replace(/^\s*>\s*/, ""))}\n\\end{quote}`,
        "",
      );
      continue;
    }

    if (!line.trim()) {
      body.push("");
    } else {
      body.push(latexInline(line.replace(/\s{2}$/, "") + "\\par"));
    }
  }

  flushCode();

  return `\\documentclass[11pt]{article}
\\usepackage[a4paper,margin=18mm]{geometry}
\\usepackage{amsmath,amssymb}
\\usepackage{graphicx}
\\usepackage{booktabs}
\\usepackage{longtable}
\\usepackage{hyperref}
\\usepackage{ulem}
\\usepackage{listings}
\\usepackage{xcolor}
\\lstset{basicstyle=\\ttfamily\\small,breaklines=true,frame=single}
\\setlength{\\parindent}{0pt}
\\begin{document}

${body.join("\n")}
\\end{document}
`;
}

function saveLaTeX() {
  const tex = markdownToLatex(input.value);
  downloadBlob(
    new Blob([tex], { type: "application/x-tex;charset=utf-8" }),
    exportFileName("tex"),
  );
}

async function saveDocx() {
  try {
    const docx = await import("https://cdn.jsdelivr.net/npm/docx@9.5.1/+esm");
    const {
      Document,
      Packer,
      Paragraph,
      TextRun,
      HeadingLevel,
      Table,
      TableRow,
      TableCell,
      WidthType,
      BorderStyle,
    } = docx;

    const docChildren = [];
    const clone = preview.cloneNode(true);
    clone.querySelectorAll(".doc-head, .doc-foot").forEach((el) => el.remove());

    const inlineRuns = (node) => {
      const runs = [];
      const walk = (child) => {
        if (child.nodeType === Node.TEXT_NODE) {
          if (child.textContent) runs.push(new TextRun(child.textContent));
          return;
        }
        if (child.nodeType !== Node.ELEMENT_NODE) return;
        const tag = child.tagName.toLowerCase();
        if (tag === "br") {
          runs.push(new TextRun({ text: "", break: 1 }));
          return;
        }
        const options = {
          bold: ["b", "strong"].includes(tag),
          italics: ["i", "em"].includes(tag),
          strike: ["s", "del"].includes(tag),
          underline: tag === "u" ? {} : undefined,
        };
        if (tag === "code") options.font = "Courier New";
        if (tag === "a") options.style = "Hyperlink";

        const children = Array.from(child.childNodes);
        if (!children.length) {
          if (child.textContent)
            runs.push(new TextRun({ text: child.textContent, ...options }));
          return;
        }
        children.forEach((nested) => {
          if (nested.nodeType === Node.TEXT_NODE) {
            if (nested.textContent)
              runs.push(new TextRun({ text: nested.textContent, ...options }));
          } else {
            const nestedTag = nested.tagName?.toLowerCase();
            const nestedOptions = {
              ...options,
              bold: options.bold || nestedTag === "strong" || nestedTag === "b",
              italics:
                options.italics || nestedTag === "em" || nestedTag === "i",
              strike:
                options.strike || nestedTag === "s" || nestedTag === "del",
            };
            if (nestedTag === "br") {
              runs.push(new TextRun({ text: "", break: 1 }));
            } else if (nested.childNodes.length) {
              walk(nested);
            } else if (nested.textContent) {
              runs.push(
                new TextRun({ text: nested.textContent, ...nestedOptions }),
              );
            }
          }
        });
      };
      Array.from(node.childNodes).forEach(walk);
      return runs;
    };

    const appendBlock = (element) => {
      if (!element) return;
      if (element.nodeType === Node.TEXT_NODE) {
        if (element.textContent.trim()) {
          docChildren.push(
            new Paragraph({
              children: [new TextRun(element.textContent.trim())],
            }),
          );
        }
        return;
      }
      if (element.nodeType !== Node.ELEMENT_NODE) return;
      const tag = element.tagName.toLowerCase();

      if (/^h[1-6]$/.test(tag)) {
        const level = {
          h1: HeadingLevel.HEADING_1,
          h2: HeadingLevel.HEADING_2,
          h3: HeadingLevel.HEADING_3,
          h4: HeadingLevel.HEADING_4,
          h5: HeadingLevel.HEADING_5,
          h6: HeadingLevel.HEADING_6,
        }[tag];
        docChildren.push(
          new Paragraph({ heading: level, children: inlineRuns(element) }),
        );
        return;
      }

      if (tag === "p" || tag === "div") {
        if (tag === "div" && element.classList.contains("katex-display")) {
          docChildren.push(
            new Paragraph({
              children: [new TextRun(element.textContent.trim())],
            }),
          );
          return;
        }
        const children = inlineRuns(element);
        if (children.length) docChildren.push(new Paragraph({ children }));
        Array.from(element.children).forEach((child) => {
          if (
            [
              "h1",
              "h2",
              "h3",
              "h4",
              "h5",
              "h6",
              "table",
              "pre",
              "ul",
              "ol",
              "blockquote",
            ].includes(child.tagName.toLowerCase())
          ) {
            appendBlock(child);
          }
        });
        return;
      }

      if (tag === "blockquote") {
        const text = element.textContent.trim();
        if (text)
          docChildren.push(
            new Paragraph({
              indent: { left: 720 },
              children: [new TextRun(text)],
            }),
          );
        return;
      }

      if (tag === "ul" || tag === "ol") {
        Array.from(element.children).forEach((li) => {
          if (li.tagName.toLowerCase() === "li") {
            docChildren.push(
              new Paragraph({
                children: [
                  new TextRun(
                    (tag === "ul" ? "• " : "1. ") + li.textContent.trim(),
                  ),
                ],
              }),
            );
          }
        });
        return;
      }

      if (tag === "pre") {
        element.textContent
          .replace(/\n$/, "")
          .split("\n")
          .forEach((line) => {
            docChildren.push(
              new Paragraph({
                children: [
                  new TextRun({ text: line || " ", font: "Courier New" }),
                ],
              }),
            );
          });
        return;
      }

      if (tag === "table") {
        const rows = Array.from(
          element.querySelectorAll(
            ":scope > thead > tr, :scope > tbody > tr, :scope > tr",
          ),
        );
        const tableRows = rows.map(
          (row) =>
            new TableRow({
              children: Array.from(row.children).map(
                (cell) =>
                  new TableCell({
                    children: [new Paragraph({ children: inlineRuns(cell) })],
                    borders: {
                      top: {
                        style: BorderStyle.SINGLE,
                        size: 4,
                        color: "CBD5E1",
                      },
                      bottom: {
                        style: BorderStyle.SINGLE,
                        size: 4,
                        color: "CBD5E1",
                      },
                      left: {
                        style: BorderStyle.SINGLE,
                        size: 4,
                        color: "CBD5E1",
                      },
                      right: {
                        style: BorderStyle.SINGLE,
                        size: 4,
                        color: "CBD5E1",
                      },
                    },
                    width: {
                      size: 100 / Math.max(row.children.length, 1),
                      type: WidthType.PERCENTAGE,
                    },
                  }),
              ),
            }),
        );
        if (tableRows.length)
          docChildren.push(
            new Table({
              rows: tableRows,
              width: { size: 100, type: WidthType.PERCENTAGE },
            }),
          );
        return;
      }

      if (tag === "hr") {
        docChildren.push(new Paragraph({ thematicBreak: true }));
        return;
      }

      Array.from(element.childNodes).forEach((child) => appendBlock(child));
    };

    Array.from(clone.childNodes).forEach((child) => appendBlock(child));
    if (!docChildren.length) {
      docChildren.push(new Paragraph({ children: [new TextRun("")] }));
    }

    const doc = new Document({
      sections: [
        {
          properties: {},
          children: docChildren,
        },
      ],
    });
    const blob = await Packer.toBlob(doc);
    downloadBlob(blob, exportFileName("docx"));
  } catch (error) {
    console.error("DOCX экспортын алдаа:", error);
    alert(
      "MS Word (.docx) файл үүсгэж чадсангүй: " + (error?.message || error),
    );
  }
}
