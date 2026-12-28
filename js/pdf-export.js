// Толгой, хөл (Header / Footer) болон PDF хэвлэх
const HEAD_RE = /<!--\s*header:\s*([\s\S]*?)\s*-->[ \t]*\n?/i;
const FOOT_RE = /<!--\s*footer:\s*([\s\S]*?)\s*-->[ \t]*\n?/i;
const CONTEST_RE = /<!--\s*contest:\s*([\s\S]*?)\s*-->/i;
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
    "<!-- header: Mongolian Intercollegiate Programming Contest · 2026.12.27 -->\n",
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
  body { margin: 0; padding: 0; font-family: 'Manrope', -apple-system, sans-serif; font-size: 11.5pt; line-height: 1.7; color: #0f172a; background: #fff; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  h1 { font-size: 21pt; font-weight: 800; color: #0f172a; margin: 0 0 14px; padding-bottom: 8px; border-bottom: 2px solid #e2e8f0; }
  h2 { font-size: 15pt; font-weight: 700; margin: 20px 0 9px; color: #0f172a; padding-bottom: 4px; border-bottom: 1px solid #e2e8f0; }
  h3 { font-size: 12.5pt; font-weight: 700; margin: 15px 0 7px; color: #0f172a; }
  h1, h2, hr { clear: both; }
  p { margin: 0 0 11px; }
  ul, ol { margin: 0 0 11px; padding-left: 22px; }
  li { margin: 4px 0; }
  code { font-family: 'JetBrains Mono', monospace; font-size: 10pt; background: #f8fafc; border: 1px solid #e2e8f0; color: #be123c; padding: 1px 5px; border-radius: 4px; }
  pre { display: block; width: 100%; max-width: 100%; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 10px 14px; overflow: visible; overflow-wrap: anywhere; white-space: pre-wrap; margin: 0 0 12px; line-height: 1.45; page-break-inside: avoid; break-inside: avoid; }
  pre code { display: block; background: none; border: none; color: #0f172a; padding: 0; font-size: 10pt; white-space: inherit; overflow-wrap: anywhere; }
  table { border-collapse: collapse; width: 100%; margin: 0 0 14px; font-size: 10.5pt; border: 1px solid #cbd5e1; page-break-inside: avoid; break-inside: avoid; }
  .print-section table { page-break-inside: avoid; break-inside: avoid; }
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
  .page-wrap { width: 210mm; height: 297mm; display: grid; grid-template-rows: 38mm 251mm 8mm; overflow: hidden; margin: 0; page-break-after: always; break-after: page; page-break-inside: avoid; break-inside: avoid; font-family: inherit; font-size: inherit; }
  .page-wrap:last-child { page-break-after: avoid; break-after: avoid; }
  .page-head-wrap { width: 210mm; height: 38mm; overflow: hidden; }
  .page-body { width: 210mm; height: 251mm; padding: 0 18mm; overflow: hidden; }
  .page-foot-wrap { width: 210mm; height: 8mm; }
  .pg-space { height: 18mm; }
  .page-break { height: 0; break-before: page; page-break-before: always; }
  .page-head { display: grid; grid-template-columns: 1fr auto; align-items: start; gap: 12px; width: 100%; height: 30mm; font-size: 9pt; color: #475569; padding: 8mm 18mm 5mm; margin: 0 0 8mm; border-bottom: 1.5px solid #2563eb; }
  .page-head-brand { display: flex; flex-direction: row; align-items: center; gap: 8px; }
  .page-head-brand-text { display: flex; flex-direction: column; gap: 2px; }
  .page-head-brand b { color: #2563eb; font-size: 11pt; font-weight: 800; }
  .page-head-problem { color: #2563eb; font-size: 18pt; font-weight: 800; white-space: nowrap; }
  .page-head-actions { display: flex; align-items: center; justify-content: flex-end; gap: 8px; }
  .page-head-logo { max-width: 38mm; max-height: 16mm; object-fit: contain; }
  .page-foot { display: grid; grid-template-columns: 1fr auto; align-items: center; width: 100%; min-height: 8mm; padding: 0 18mm; border-top: 1px solid #0f172a; font-size: 9pt; font-weight: 600; color: #0f172a; }
  .page-counter { white-space: nowrap; }
`;

function openPrintDocument(mode = "print") {
  closeImgPanel();
  if (typeof render === "function") {
    render();
  }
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

  const contestMatch = input.value.match(CONTEST_RE);
  const contestParts =
    contestMatch?.[1].split("|").map((part) => part.trim()) || [];
  const contestName =
    contestParts[0] || "Mongolian Intercollegiate Programming Contest";
  const contestMeta = contestParts[1] || "2026.12.27";
  const footerTemplate =
    contestParts[2] ||
    `${contestParts[3] ? contestParts[3] + " " : ""}{letter}: {title}`;
  const problemLabel = contestParts[3] || "";
  const logoData =
    window.problemLogoData ||
    sessionStorage.getItem("problemLogoData") ||
    "";


  const pageCSS = "@page { size: A4; margin: 0; }";

  const sourceProblems = [];
  const sourceLines = input.value.replace(/\r\n?/g, "\n").split("\n");
  let pendingLetter = "";
  let currentProblem = null;

  sourceLines.forEach((line) => {
    const letterMatch = line.match(
      /^[ \t]*<!--[ \t]*problem-letter:[ \t]*([^\s]+)[ \t]*-->[ \t]*$/i,
    );
    if (letterMatch) {
      pendingLetter = letterMatch[1].trim();
      return;
    }
    const h1Match = line.match(/^ {0,3}#[ \t]+(.+)$/);
    if (h1Match) {
      if (currentProblem) sourceProblems.push(currentProblem);
      currentProblem = {
        title: h1Match[1].replace(/<[^>]+>/g, "").trim(),
        letter: pendingLetter || String.fromCharCode(65 + sourceProblems.length),
        parts: [line],
      };
      pendingLetter = "";
      return;
    }
    if (currentProblem) {
      if (/^[ \t]*<!--[ \t]*pagebreak[ \t]*-->[ \t]*$/i.test(line)) {
        currentProblem.parts.push("<!--PAGEBREAK-->");
      } else {
        currentProblem.parts.push(line);
      }
    }
  });
  if (currentProblem) sourceProblems.push(currentProblem);

  if (!sourceProblems.length) {
    const fallbackTitle = (input.value.match(/^ {0,3}#[ \t]+(.+)$/m)?.[1] || "").trim();
    sourceProblems.push({ title: fallbackTitle, letter: "A", parts: [input.value] });
  }

  const probe = document.createElement("div");
  probe.style.cssText =
    "position:fixed;left:-10000px;top:0;width:174mm;visibility:hidden;pointer-events:none;font-family:Manrope,sans-serif;font-size:11.5pt;line-height:1.7;";
  document.body.appendChild(probe);

  const capacityProbe = document.createElement("div");
  capacityProbe.style.height = "251mm";
  document.body.appendChild(capacityProbe);
  const printCapacity = capacityProbe.getBoundingClientRect().height;
  document.body.removeChild(capacityProbe);

  const printableSections = [];
  const splitSectionStarts = [];
  const printableProblemIndexes = [];

  sourceProblems.forEach((problem, problemIndex) => {
    const explicitParts = problem.parts.join("\n").split("<!--PAGEBREAK-->");
    explicitParts.forEach((explicitPart, explicitIndex) => {
      const cleaned = explicitPart.trim();
      if (!cleaned) return;

      const includeHeading = explicitIndex === 0;
      const markdown = includeHeading
        ? cleaned
        : cleaned.replace(/^ {0,3}#[ \t]+.+$/gm, "");
      const markdownLines = markdown.split("\n");
      const exampleIndex = markdownLines.findIndex((line) =>
        /^\s*\*\*(?:Жишээ|Example|Examples)\s*:?\*\*\s*$/.test(line),
      );
      const logicalParts =
        includeHeading && exampleIndex > 0
          ? [
              markdownLines.slice(0, exampleIndex).join("\n").trim(),
              markdownLines.slice(exampleIndex).join("\n").trim(),
            ]
          : [markdown];

      logicalParts.forEach((logicalMarkdown, logicalIndex) => {
        if (!logicalMarkdown) return;
        probe.innerHTML = renderMath(parseMd(expandImages(logicalMarkdown)));
        const nodes = [...probe.children];
        if (!nodes.length) return;
        if ((explicitIndex > 0 || logicalIndex > 0) && nodes[0]?.tagName === "H1") {
          nodes.shift();
        }

        const chunks = [];
        let current = [];
        let currentHeight = 0;
        probe.replaceChildren();
        nodes.forEach((node) => {
          const nodeHeight =
            node.getBoundingClientRect().height ||
            node.offsetHeight ||
            node.scrollHeight ||
            0;
          const isAtomic =
            node.tagName === "PRE" ||
            node.tagName === "TABLE" ||
            node.tagName === "IMG";
          probe.appendChild(node.cloneNode(true));
          const measuredProbeHeight =
            probe.scrollHeight ||
            probe.getBoundingClientRect().height ||
            0;
          if (
            (measuredProbeHeight > printCapacity ||
              currentHeight + nodeHeight > printCapacity ||
              (isAtomic && nodeHeight > printCapacity)) &&
            current.length
          ) {
            probe.replaceChildren();
            chunks.push(current);
            current = [node];
            currentHeight = nodeHeight;
            probe.appendChild(node.cloneNode(true));
          } else {
            current.push(node);
            currentHeight += nodeHeight;
          }
        });
        if (current.length) chunks.push(current);

        chunks.forEach((chunk, chunkIndex) => {
          if (!chunk.length) return;
          printableSections.push(chunk.map((node) => node.outerHTML).join(""));
          splitSectionStarts.push(
            explicitIndex > 0 || logicalIndex > 0 || chunkIndex > 0,
          );
          printableProblemIndexes.push(problemIndex);
        });
      });
    });
  });
  document.body.removeChild(probe);

  const problemPages = sourceProblems.map(() => []);
  const pageContexts = printableSections.map((section, pageIndex) => {
    const problemIndex = printableProblemIndexes[pageIndex] ?? 0;
    const problem = sourceProblems[problemIndex] || sourceProblems[0];
    problemPages[problemIndex].push(problemPages[problemIndex].length + 1);
    const pageInProblem = problemPages[problemIndex].length;

    return {
      letter: escHTML(problem.letter),
      title: escHTML(problem.title),
      problemIndex,
      pageInProblem,
    };
  });
  const problemPageCounts = problemPages.map((pages) => pages.length);

  const problemHeaderHTML = (context, cls) => ({
    title: context.title,
    letter: context.letter,
    problemIndex: context.problemIndex,
    pageInProblem: context.pageInProblem,
    html:
      '<div class="' +
      cls +
      '">' +
      '<div class="page-head-brand">' +
      (logoData && /^data:image\/(?:png|jpeg|webp);base64,/i.test(logoData)
        ? '<img class="page-head-logo" src="' +
          escHTML(logoData) +
          '" alt="Лого">'
        : "") +
      '<div class="page-head-brand-text"><b>' +
      escHTML(contestName) +
      "</b>" +
      "<span>" +
      escHTML(contestMeta) +
      "</span></div></div>" +
      '<div class="page-head-actions">' +
      '<strong class="page-head-problem">' +
      (problemLabel ? escHTML(problemLabel) + " " : "") +
      context.letter +
      "</strong></div></div>",
  });

  const bodyHTML = printableSections
    .map((section, index) => {
      const problem = problemHeaderHTML(pageContexts[index], "page-head");
      const continuation = splitSectionStarts[index] ? " page-continuation" : "";
      return (
        '<div class="page-wrap' +
        continuation +
        '" data-print-problem="' +
        problem.problemIndex +
        '"><div class="page-head-wrap">' +
        problem.html +
        '</div><div class="page-body"><div class="print-section">' +
        section +
        '</div></div><div class="page-foot-wrap"><div class="page-foot"><span>' +
        escHTML(footerTemplate)
          .replace(/\{letter\}/gi, problem.letter)
          .replace(/\{title\}/gi, problem.title) +
        '</span><span class="page-counter">Хуудас ' +
        problem.pageInProblem +
        " / " +
        problemPageCounts[problem.problemIndex] +
        "</span></div></div></div>"
      );
    })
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
    const docx = await import("https://esm.sh/docx@9.5.1");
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
      Header,
      Footer,
      PageNumber,
      AlignmentType,
      ImageRun,
    } = docx;

    let docChildren = [];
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

    const contestMatch = input.value.match(CONTEST_RE);
    const contestParts =
      contestMatch?.[1].split("|").map((part) => part.trim()) || [];
    const contestName =
      contestParts[0] || "Mongolian Intercollegiate Programming Contest";
    const contestMeta = contestParts[1] || "2026.12.27";
    const footerTemplate =
      contestParts[2] || "Бодлого {letter}: {title}";
    const problemLabel = contestParts[3] || "";
    const logoData =
      window.problemLogoData ||
      sessionStorage.getItem("problemLogoData") ||
      "";

    const sourceProblems = [];
    const sourceLines = input.value.replace(/\r\n?/g, "\n").split("\n");
    let pendingLetter = "";
    let currentProblem = null;
    sourceLines.forEach((line) => {
      const letterMatch = line.match(
        /^[ \t]*<!--[ \t]*problem-letter:[ \t]*([^\s]+)[ \t]*-->[ \t]*$/i,
      );
      if (letterMatch) {
        pendingLetter = letterMatch[1].trim();
        return;
      }
      const h1Match = line.match(/^ {0,3}#[ \t]+(.+)$/);
      if (h1Match) {
        if (currentProblem) sourceProblems.push(currentProblem);
        currentProblem = {
          title: h1Match[1].replace(/<[^>]+>/g, "").trim(),
          letter: pendingLetter || String.fromCharCode(65 + sourceProblems.length),
          parts: [line],
        };
        pendingLetter = "";
        return;
      }
      if (currentProblem) {
        if (/^[ \t]*<!--[ \t]*pagebreak[ \t]*-->[ \t]*$/i.test(line)) {
          currentProblem.parts.push("<!--PAGEBREAK-->");
        } else {
          currentProblem.parts.push(line);
        }
      }
    });
    if (currentProblem) sourceProblems.push(currentProblem);
    if (!sourceProblems.length) {
      sourceProblems.push({
        title:
          input.value.match(/^ {0,3}#[ \t]+(.+)$/m)?.[1]?.trim() || "Бодлого",
        letter: "A",
        parts: [input.value],
      });
    }

    const dataUrlToBytes = (dataUrl) => {
      try {
        const base64 = dataUrl.split(",")[1] || "";
        const binary = atob(base64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
          bytes[i] = binary.charCodeAt(i);
        }
        return bytes;
      } catch (error) {
        return null;
      }
    };

    const logoBytes = /^data:image\/(?:png|jpeg|webp);base64,/i.test(logoData)
      ? dataUrlToBytes(logoData)
      : null;

    const sections = sourceProblems.map((problem, problemIndex) => {
      docChildren = [];
      const explicitParts = problem.parts.join("\n").split("<!--PAGEBREAK-->");

      explicitParts.forEach((part, partIndex) => {
        const cleaned = part.trim();
        if (!cleaned) return;
        if (partIndex > 0) {
          docChildren.push(
            new Paragraph({
              pageBreakBefore: true,
              children: [new TextRun("")],
            }),
          );
        }
        const temp = document.createElement("div");
        temp.innerHTML = renderMath(parseMd(expandImages(cleaned)));
        Array.from(temp.childNodes).forEach((child) => appendBlock(child));
      });

      if (!docChildren.length) {
        docChildren.push(new Paragraph({ children: [new TextRun("")] }));
      }

      const headerChildren = [];
      const headerLeftRuns = [];
      if (logoBytes) {
        headerLeftRuns.push(
          new ImageRun({
            data: logoBytes,
            transformation: { width: 144, height: 60 },
          }),
        );
      }
      headerLeftRuns.push(
        new TextRun({
          text: contestName,
          bold: true,
          color: "2563EB",
        }),
        new TextRun({
          text: `\n${contestMeta}`,
          size: 18,
          color: "475569",
        }),
      );
      headerChildren.push(
        new Paragraph({
          children: headerLeftRuns,
          alignment: AlignmentType.LEFT,
        }),
      );
      headerChildren.push(
        new Paragraph({
          children: [
            new TextRun({
              text: `${problemLabel ? problemLabel + " " : ""}${problem.letter}`,
              bold: true,
              color: "2563EB",
              size: 32,
            }),
          ],
          alignment: AlignmentType.RIGHT,
        }),
      );

      const footerChildren = [
        new Paragraph({
          children: [
            new TextRun(
              footerTemplate
                .replace(/\{letter\}/gi, problem.letter)
                .replace(/\{title\}/gi, problem.title),
            ),
            new TextRun({ text: " | Хуудас " }),
            new TextRun({ children: [PageNumber.CURRENT] }),
          ],
        }),
      ];

      return {
        properties: {
          page: {
            pageNumbers: { start: 1 },
          },
        },
        headers: {
          default: new Header({ children: headerChildren }),
        },
        footers: {
          default: new Footer({ children: footerChildren }),
        },
        children: docChildren,
      };
    });

    const doc = new Document({ sections });
    const blob = await Packer.toBlob(doc);
    downloadBlob(blob, exportFileName("docx"));
  } catch (error) {
    console.error("DOCX экспортын алдаа:", error);
    alert(
      "MS Word (.docx) файл үүсгэж чадсангүй: " + (error?.message || error),
    );
  }
}
