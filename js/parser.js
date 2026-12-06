// Markdown, KaTeX, багана, кодын будалт болон текст тоолуур
function escHTML(t) {
  return t.replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );
}

function renderMath(html) {
  return html
    .replace(/\$\$([^$]+?)\$\$/gs, (_, tex) => {
      try {
        return katex.renderToString(tex.trim(), {
          displayMode: true,
          throwOnError: false,
        });
      } catch (e) {
        return "<code>" + tex + "</code>";
      }
    })
    .replace(/\$([^$\n]+?)\$/g, (_, tex) => {
      try {
        return katex.renderToString(tex.trim(), {
          displayMode: false,
          throwOnError: false,
        });
      } catch (e) {
        return "<code>" + tex + "</code>";
      }
    });
}

const COLS_RE =
  /^[ \t]*<!--\s*cols\s*-->[ \t]*$([\s\S]*?)^[ \t]*<!--\s*\/cols\s*-->[ \t]*$/gim;
const COL_SPLIT = /^[ \t]*<!--\s*col\s*-->[ \t]*$/gim;

function parseMd(text) {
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
