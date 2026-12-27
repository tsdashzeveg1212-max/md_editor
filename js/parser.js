// Markdown, KaTeX, багана, кодын будалт болон текст тоолуур
function escHTML(t) {
  return t.replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );
}

function normalizeLatexEntities(tex) {
  return String(tex)
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'");
}

function renderMath(html) {
  return html
    .replace(/\$\$([^$]+?)\$\$/gs, (_, tex) => {
      try {
        return katex.renderToString(normalizeLatexEntities(tex).trim(), {
          displayMode: true,
          throwOnError: false,
        });
      } catch (e) {
        return "<code>" + tex + "</code>";
      }
    })
    .replace(/\$([^$\n]+?)\$/g, (_, tex) => {
      try {
        return katex.renderToString(normalizeLatexEntities(tex).trim(), {
          displayMode: false,
          throwOnError: false,
        });
      } catch (e) {
        return "<code>" + tex + "</code>";
      }
    });
}

function findMarkdownH1s(text) {
  const headings = [];
  let offset = 0;
  let fence = null;
  for (const rawLine of text.split("\n")) {
    const line = rawLine.replace(/\r$/, "");
    const fenceMatch = line.match(/^\s*(`{3,}|~{3,})/);
    if (fenceMatch) {
      const marker = fenceMatch[1];
      if (!fence) {
        fence = { character: marker[0], length: marker.length };
      } else if (
        marker[0] === fence.character &&
        marker.length >= fence.length
      ) {
        fence = null;
      }
    } else if (!fence) {
      const heading = line.match(/^[ \t]{0,3}#[ \t]+.+/);
      if (heading) headings.push({ index: offset, length: heading[0].length });
    }
    offset += rawLine.length + 1;
  }
  return headings;
}

function attachProblemMetadata(text) {
  const markerPattern = /^[ \t]*<!--\s*problem-meta:([^\s]+)\s*-->[ \t]*$/gim;
  const markers = [...text.matchAll(markerPattern)];
  if (!markers.length) return text;

  const headings = findMarkdownH1s(text);
  const edits = [];
  markers.forEach((marker, index) => {
    try {
      const entry = JSON.parse(decodeURIComponent(marker[1]));
      const markerEnd = marker.index + marker[0].length;
      const nextMarkerIndex = markers[index + 1]?.index ?? text.length;
      const heading = headings.find(
        (candidate) =>
          candidate.index >= markerEnd && candidate.index < nextMarkerIndex,
      );
      if (heading) {
        const details = [];
        const timeLimit = String(entry.timeLimit || "")
          .replace(/\s+/g, " ")
          .trim();
        const memoryLimit = String(entry.memoryLimit || "")
          .replace(/\s+/g, " ")
          .trim();
        if (timeLimit) details.push(`**Хугацаа:** ${timeLimit}`);
        if (memoryLimit) details.push(`**Санах ой:** ${memoryLimit}`);
        if (details.length) {
          const insertionIndex = heading.index + heading.length;
          edits.push({
            start: insertionIndex,
            end: insertionIndex,
            text: `\n\n> ${details.join(" · ")}`,
          });
        }
      }
      edits.push({
        start: marker.index,
        end: marker.index + marker[0].length,
        text: "",
      });
    } catch (error) {
      console.error("Бодлогын metadata уншиж чадсангүй:", error);
    }
  });
  edits
    .sort((a, b) => b.start - a.start)
    .forEach((edit) => {
      text = text.slice(0, edit.start) + edit.text + text.slice(edit.end);
    });
  return text;
}

// "Хугацаа: ..", "Санах ой: .." мөрийг хаана бичсэнээс үл хамааран # гарчгийн доор харуулна
const LIMIT_PART =
  /^(хугацаа(?:ны хязгаар(?:лалт)?)?|time(?: limit)?|санах ой(?:н хязгаар(?:лалт)?)?|memory(?: limit)?)\s*[:：]\s*(.+)$/i;

function placeLimitsUnderHeadings(text) {
  const starts = findMarkdownH1s(text).map((h) => h.index);
  if (!starts.length) return text;
  // Эхний гарчгийн өмнөх хэсэг эхний бодлогод хамаарна
  const ends = [...starts.slice(1), text.length];

  return ends
    .map((end, i) => {
      const found = {};
      let fence = "";
      const lines = text
        .slice(i ? starts[i] : 0, end)
        .split("\n")
        .filter((line) => {
          const mark = line.match(/^\s*(`{3,}|~{3,})/)?.[1][0];
          if (mark) fence = fence === mark ? "" : fence || mark;
          if (fence || mark) return true;
          const parts = line
            .replace(/^\s*(?:>|[-*+]\s)\s*/, "")
            .replace(/[()*]/g, "")
            .replace(/\*|__/g, "")
            .split(/[·;,]/)
            .map((part) => part.trim().match(LIMIT_PART));
          if (!parts.every(Boolean)) return true;
          parts.forEach((m) => {
            const label = /^(хугацаа|time)/i.test(m[1])
              ? "Хугацаа"
              : "Санах ой";
            found[label] = m[2].trim();
          });
          return false;
        });
      const info = ["Хугацаа", "Санах ой"]
        .filter((label) => found[label])
        .map((label) => `**${label}:** ${found[label]}`)
        .join(" · ");
      if (info) {
        const at = lines.findIndex((line) => /^ {0,3}#[ \t]+.+/.test(line));
        lines.splice(at + 1, 0, "", `> ${info}`, "");
      }
      return lines.join("\n");
    })
    .join("");
}

const COLS_RE =
  /^[ \t]*<!--\s*cols\s*-->[ \t]*$([\s\S]*?)^[ \t]*<!--\s*\/cols\s*-->[ \t]*$/gim;
const COL_SPLIT = /^[ \t]*<!--\s*col\s*-->[ \t]*$/gim;

function parseMd(text) {
  text = placeLimitsUnderHeadings(attachProblemMetadata(text));
  text = text.replace(
    /^[ \t]*<!--\s*pagebreak\s*-->[ \t]*$/gim,
    '<div class="page-break" aria-hidden="true"></div>',
  );
  let out = "",
    last = 0,
    m;
  COLS_RE.lastIndex = 0;
  while ((m = COLS_RE.exec(text))) {
    out += marked.parse(text.slice(last, m.index));
    const cols = m[1].split(COL_SPLIT);
    out +=
      '<div class="md-cols" style="grid-template-columns:repeat(' +
      cols.length +
      ',minmax(0,1fr));">' +
      cols
        .map((c) => '<div class="md-col">' + marked.parse(c) + "</div>")
        .join("") +
      "</div>";
    last = m.index + m[0].length;
  }
  return out + marked.parse(text.slice(last));
}

function highlightCode() {
  preview.querySelectorAll("pre code").forEach((el) => {
    const rawText = el.textContent.replace(/\s+$/, "");
    el.textContent = rawText;

    if (/\blanguage-\w/.test(el.className) && window.hljs) {
      try {
        hljs.highlightElement(el);
      } catch (e) {}
    }

    const codeLines = el.innerHTML.split("\n");
    el.innerHTML = codeLines
      .map(
        (ln, idx) =>
          `<span class="code-line" data-cline="${idx + 1}">${ln || " "}</span>`,
      )
      .join("\n");

    // Жижиг хуулах icon товч нэмэх
    const pre = el.parentElement;
    if (pre && !pre.querySelector(".copy-code-btn")) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "copy-code-btn";
      btn.innerHTML = '<i class="ti ti-copy"></i>';
      btn.title = "Хуулах";

      btn.onclick = () => {
        navigator.clipboard.writeText(rawText).then(() => {
          btn.innerHTML = '<i class="ti ti-check"></i>';
          btn.classList.add("copied");
          btn.title = "Хуулагдлаа";
          setTimeout(() => {
            btn.innerHTML = '<i class="ti ti-copy"></i>';
            btn.classList.remove("copied");
            btn.title = "Хуулах";
          }, 1600);
        });
      };

      pre.appendChild(btn);
    }
  });
}

function fixLinks() {
  preview.querySelectorAll("a[href]").forEach((a) => {
    if (!a.getAttribute("href").startsWith("#")) {
      a.target = "_blank";
      a.rel = "noopener";
    }
  });
}

const statBox = document.createElement("div");
function textStats() {
  const c = preview.cloneNode(true);
  c.removeAttribute("id");
  c.querySelectorAll(".doc-head, .doc-foot, img, .katex-mathml").forEach((e) =>
    e.remove(),
  );
  statBox.style.cssText =
    "position:absolute;left:-99999px;top:0;overflow:hidden;width:" +
    (preview.clientWidth || 600) +
    "px;";
  statBox.replaceChildren(c);
  if (!statBox.isConnected) document.body.appendChild(statBox);
  const t = c.innerText || "";
  statBox.replaceChildren();
  const trimmed = t.trim();
  return {
    words: trimmed ? trimmed.split(/\s+/).length : 0,
    chars: t.replace(/\n/g, "").trim().length,
    lines: t.split("\n").filter((l) => l.trim()).length,
  };
}
