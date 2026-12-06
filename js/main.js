// Үндсэн render цикл болон бүх үйлдлийн сонсогчид (Event Listeners)
function changed() {
  setDirty(true);
  render();
}

function render() {
  try {
    preview.innerHTML =
      headerHTML("doc-head") +
      renderMath(parseMd(expandImages(input.value))) +
      footerPreview();
    highlightCode();
    decorateImages();
    fixLinks();
  } catch (e) {
    console.error("render:", e);
  }
  const val = input.value;
  const st = textStats();
  document.getElementById("cc").innerHTML =
    "Тэмдэгтийн тоо: <b>" + st.chars + "</b>";
  document.getElementById("wc").innerHTML =
    "Үгийн тоо: <b>" + st.words + "</b>";
  document.getElementById("lc").innerHTML =
    "Мөрийн тоо: <b>" + st.lines + "</b>";
  document
    .getElementById("head-btn")
    .classList.toggle("active", HEAD_RE.test(val));
  document
    .getElementById("foot-btn")
    .classList.toggle("active", !!footerMode());
  refreshImgPanel();
  syncCursorToPreview();
}

let activeEditBadge;
let activeEditTarget;

function updateActiveEditBadge() {
  if (!activeEditTarget || layout === "edit") {
    if (activeEditBadge) activeEditBadge.hidden = true;
    return;
  }

  if (!activeEditBadge) {
    activeEditBadge = document.createElement("div");
    activeEditBadge.className = "active-edit-badge";
    activeEditBadge.textContent = "Засварлаж байна";
    activeEditBadge.setAttribute("aria-live", "polite");
    document.body.appendChild(activeEditBadge);
  }

  const previewRect = preview.getBoundingClientRect();
  const targetRect = activeEditTarget.getBoundingClientRect();
  if (
    previewRect.width === 0 ||
    previewRect.height === 0 ||
    targetRect.bottom < previewRect.top ||
    targetRect.top > previewRect.bottom
  ) {
    activeEditBadge.hidden = true;
    return;
  }

  activeEditBadge.hidden = false;
  const badgeRect = activeEditBadge.getBoundingClientRect();
  const left = Math.min(
    targetRect.right - badgeRect.width,
    previewRect.right - badgeRect.width - 8,
  );
  const top = Math.max(
    previewRect.top + 4,
    Math.min(
      targetRect.top - badgeRect.height - 4,
      previewRect.bottom - badgeRect.height - 4,
    ),
  );
  activeEditBadge.style.left =
    Math.max(previewRect.left + 8, left) + "px";
  activeEditBadge.style.top = top + "px";
}

function highlightListItem(list, block, currentLine, lineText, column) {
  const lines = input.value.split("\n");
  const items = list.querySelectorAll("li");
  const sourceItems = lines
    .slice(block.start - 1, currentLine)
    .filter((line) => /^\s*(?:[-*+]|\d+[.)])\s+/.test(line));
  const currentItemIndex = sourceItems.length - 1;
  const sourceText = lineText
    .replace(/^\s*(?:[-*+]|\d+[.)])\s+/, "")
    .replace(/!\[([^\]]*)\]\([^)]+\)|\[([^\]]+)\]\([^)]+\)/g, "$1$2")
    .replace(/[*_~`]/g, "")
    .trim()
    .replace(/\s+/g, " ");
  const matchingItems = Array.from(items).filter((candidate) => {
    const clone = candidate.cloneNode(true);
    clone.querySelectorAll("ul, ol").forEach((nestedList) => nestedList.remove());
    return clone.textContent.trim().replace(/\s+/g, " ") === sourceText;
  });
  const occurrence = sourceItems
    .slice(0, -1)
    .filter(
      (line) =>
        line
          .replace(/^\s*(?:[-*+]|\d+[.)])\s+/, "")
          .replace(/!\[([^\]]*)\]\([^)]+\)|\[([^\]]+)\]\([^)]+\)/g, "$1$2")
          .replace(/[*_~`]/g, "")
          .trim()
          .replace(/\s+/g, " ") === sourceText,
    ).length;
  const item =
    matchingItems[occurrence] ||
    (currentItemIndex >= 0 ? items[currentItemIndex] : null);
  if (!item) return;

  item.classList.add("active-list-item");
  const prefix = lineText
    .slice(0, column)
    .replace(/^\s*(?:[-*+]|\d+[.)])\s+/, "")
    .replace(/[*_~`]/g, "");
  insertLiveCaret(item, prefix);
}

function insertMarkdownCaret(container, block, currentLine, lineText, column) {
  const lines = input.value.split("\n");
  let prefix = "";
  for (let line = block.start; line < currentLine; line++) {
    const sourceLine = lines[line - 1] || "";
    prefix += sourceLine
      .replace(/^\s*(?:#{1,6}\s+|>\s?)/, "")
      .replace(/!\[([^\]]*)\]\([^)]+\)|\[([^\]]+)\]\([^)]+\)/g, "$1$2")
      .replace(/[*_~`]/g, "")
      .replace(/[ \t]+$/, "");
    if (!/[ \t]{2,}$/.test(sourceLine) && !/\\$/.test(sourceLine)) {
      prefix += "\n";
    }
  }
  prefix += lineText
    .slice(0, column)
    .replace(/^\s*(?:#{1,6}\s+|>\s?)/, "")
    .replace(/!\[([^\]]*)\]\([^)]+\)|\[([^\]]+)\]\([^)]+\)/g, "$1$2")
    .replace(/[*_~`]/g, "");
  insertLiveCaret(container, prefix);
}

// Бичих ба гүйлгэх үйлдлүүд
input.addEventListener("input", () => {
  if (!docOpen) setDocOpen(true);
  changed();
  syncFrom(input, preview);
});
input.addEventListener("scroll", () => syncFrom(input, preview), {
  passive: true,
});
preview.addEventListener(
  "scroll",
  () => {
    syncFrom(preview, input);
    updateActiveEditBadge();
    if (ipIdx >= 0) {
      const img = currentImg();
      if (img) positionImgPanel(img);
    }
  },
  { passive: true },
);

// Зураг хуулж тавих (Paste) болон зургийн самбар
input.addEventListener("paste", (ev) => {
  const items = ev.clipboardData && ev.clipboardData.items;
  if (!items) return;
  for (const it of items) {
    if (it.type && it.type.indexOf("image") === 0) {
      ev.preventDefault();
      const file = it.getAsFile();
      const reader = new FileReader();
      reader.onload = (e) =>
        placeImage(e.target.result).then((ref) =>
          insertAtCursor("\n![зураг](" + ref + ")\n"),
        );
      reader.readAsDataURL(file);
      return;
    }
  }
});

preview.addEventListener("click", (e) => {
  const img = e.target.closest("img");
  if (img && img.dataset.idx != null) openImgPanel(+img.dataset.idx);
});
document.addEventListener("mousedown", (e) => {
  if (ipIdx < 0) return;
  if (
    ip.contains(e.target) ||
    (e.target.closest && e.target.closest("#md-preview img"))
  )
    return;
  closeImgPanel();
});
ipW.addEventListener("input", () => {
  const v = ipW.value.trim().replace(/\s*px$/i, "");
  if (v === "" || /^\d+%?$/.test(v)) updateImage(ipIdx, { w: v });
});
ipH.addEventListener("input", () => {
  const v = ipH.value.trim().replace(/\s*px$/i, "");
  if (v === "" || /^\d+$/.test(v)) updateImage(ipIdx, { h: v });
});
ip.querySelectorAll(".ip-quick button").forEach((b) =>
  b.addEventListener("click", () => {
    updateImage(ipIdx, { w: b.dataset.w, h: "" });
    ipW.value = b.dataset.w;
    ipH.value = "";
    refreshImgPanel();
  }),
);
ip.querySelectorAll(".ip-wrap button").forEach((b) =>
  b.addEventListener("click", () => {
    updateImage(ipIdx, { align: b.dataset.a });
    refreshImgPanel();
  }),
);

// Хуваагч шугам (Divider) чирэх үйлдлүүд
let dragging = false;
divider.addEventListener("pointerdown", (e) => {
  if (e.button !== 0) return;
  e.preventDefault();
  dragging = true;
  divider.setPointerCapture(e.pointerId);
  divider.classList.add("dragging");
  document.body.classList.add("resizing");
});
divider.addEventListener("pointermove", (e) => {
  if (!dragging) return;
  const r = editorArea.getBoundingClientRect();
  splitPct = clampPct(((e.clientX - r.left) / r.width) * 100);
  applySplit();
  if (ipIdx >= 0) {
    const img = currentImg();
    if (img) positionImgPanel(img);
  }
});
function endDrag() {
  if (!dragging) return;
  dragging = false;
  divider.classList.remove("dragging");
  document.body.classList.remove("resizing");
  lsSet("mdeditor-split", splitPct.toFixed(1));
}
divider.addEventListener("pointerup", endDrag);
divider.addEventListener("pointercancel", endDrag);
divider.addEventListener("dblclick", () => {
  splitPct = 50;
  applySplit();
  lsSet("mdeditor-split", "50");
});
divider.addEventListener("keydown", (e) => {
  if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
  e.preventDefault();
  splitPct = clampPct(splitPct + (e.key === "ArrowLeft" ? -2 : 2));
  applySplit();
  lsSet("mdeditor-split", splitPct.toFixed(1));
});
window.addEventListener("resize", () => {
  applySplit();
  updateActiveEditBadge();
  if (ipIdx >= 0) {
    const img = currentImg();
    if (img) positionImgPanel(img);
  }
});

// Гарах үед сануулах болон гарын товчлол (Ctrl+S, Esc)
window.addEventListener("beforeunload", (e) => {
  if (dirty) {
    e.preventDefault();
    e.returnValue = "";
  }
});
document.addEventListener("keydown", (e) => {
  if (!document.getElementById("modal").hidden) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s" && docOpen) {
    e.preventDefault();
    saveFile();
  } else if (e.key === "Escape" && ipIdx >= 0) {
    closeImgPanel();
  }
});

// ===== Курсор дагаж харах цонхонд тодруулах (Cursor Sync) =====
// ===== Курсор яг хаана байгааг нарийвчлан зааж тодруулах =====
function syncCursorToPreview() {
  if (layout === "edit") {
    activeEditTarget = null;
    updateActiveEditBadge();
    return;
  }

  activeEditTarget = null;
  updateActiveEditBadge();

  const pos = input.selectionStart;
  const fullText = input.value;
  const linesBefore = fullText.slice(0, pos).split("\n");
  const currentLineNum = linesBefore.length;
  const currentLineText = linesBefore[currentLineNum - 1];
  const colOffset = currentLineText.length;

  // Өмнөх тодруулгуудыг цэвэрлэх
  preview.querySelectorAll(".active-block").forEach((el) => {
    el.classList.remove("active-block");
    el.removeAttribute("data-edit-label");
  });
  preview
    .querySelectorAll(".active-cell")
    .forEach((el) => el.classList.remove("active-cell"));
  preview
    .querySelectorAll(".active-code-line")
    .forEach((el) => el.classList.remove("active-code-line"));
  preview
    .querySelectorAll(".active-list-item")
    .forEach((el) => el.classList.remove("active-list-item"));
  preview.querySelectorAll(".live-caret").forEach((el) => el.remove());

  // 1. Header эсвэл Footer мөр дээр байгаа эсэх
  if (/^\s*<!--\s*header:/i.test(currentLineText)) {
    const h = preview.querySelector(".doc-head");
    if (h) applyBlockHighlight(h, "Толгой хэсэг (Header)");
    return;
  }
  if (/^\s*<!--\s*footer:/i.test(currentLineText)) {
    const f = preview.querySelector(".doc-foot");
    if (f) applyBlockHighlight(f, "Хөл хэсэг (Footer)");
    return;
  }

  // 2. Эх бичвэрээс блок бүрийн эхлэх ба дуусах мөрийг цэвэрхэн тооцох
  const allLines = fullText.split("\n");
  const blocks = [];
  let inCode = false,
    inMath = false,
    blockStart = -1,
    blockType = "text";

  for (let i = 0; i < allLines.length; i++) {
    const ln = allLines[i].trim();
    const lineNo = i + 1;

    if (/^(`{3,}|~{3,})/.test(ln)) {
      if (!inCode) {
        if (blockStart !== -1)
          blocks.push({ start: blockStart, end: lineNo - 1, type: blockType });
        inCode = true;
        blockStart = lineNo;
        blockType = "code";
      } else {
        blocks.push({ start: blockStart, end: lineNo, type: "code" });
        inCode = false;
        blockStart = -1;
      }
      continue;
    }
    if (inCode) continue;

    if (ln === "$$") {
      if (!inMath) {
        if (blockStart !== -1)
          blocks.push({ start: blockStart, end: lineNo - 1, type: blockType });
        inMath = true;
        blockStart = lineNo;
        blockType = "math";
      } else {
        blocks.push({ start: blockStart, end: lineNo, type: "math" });
        inMath = false;
        blockStart = -1;
      }
      continue;
    }
    if (inMath) continue;

    if (ln === "" || ln.startsWith("<!--")) {
      if (blockStart !== -1) {
        blocks.push({ start: blockStart, end: lineNo - 1, type: blockType });
        blockStart = -1;
      }
      continue;
    }

    if (blockStart === -1 || /^#{1,6}\s/.test(ln)) {
      if (blockStart !== -1)
        blocks.push({ start: blockStart, end: lineNo - 1, type: blockType });
      blockStart = lineNo;
      blockType = ln.startsWith("|")
        ? "table"
        : /^#{1,6}\s/.test(ln)
          ? "heading"
          : "text";
    }
  }
  if (blockStart !== -1)
    blocks.push({ start: blockStart, end: allLines.length, type: blockType });

  // Одоогийн мөр аль блок дотор орж байгааг олох
  let activeIdx = -1;
  for (let i = 0; i < blocks.length; i++) {
    if (currentLineNum >= blocks[i].start && currentLineNum <= blocks[i].end) {
      activeIdx = i;
      break;
    }
  }
  if (activeIdx === -1) return;
  const activeBlock = blocks[activeIdx];

  // Харах цонхны бодит HTML элементүүдийг жагсаах (doc-head, doc-foot-ийг алгасна)
  const previewElements = [];
  Array.from(preview.children).forEach((el) => {
    if (el.classList.contains("doc-head") || el.classList.contains("doc-foot"))
      return;
    if (el.classList.contains("md-cols")) {
      el.querySelectorAll(".md-col").forEach((col) => {
        Array.from(col.children).forEach((c) => previewElements.push(c));
      });
    } else {
      previewElements.push(el);
    }
  });

  const targetEl = previewElements[activeIdx];
  if (!targetEl) return;

  let labelText = "Засварлаж байна";

  // 3. Хүснэгт доторх нүд тодруулах
  if (targetEl.tagName === "TABLE") {
    const rowOffset = currentLineNum - activeBlock.start;
    const beforePipes = currentLineText
      .slice(0, colOffset)
      .replace(/^\s*\|/, "");
    const colIndex = (beforePipes.match(/\|/g) || []).length;
    let cell = null;

    if (rowOffset === 0) {
      cell = targetEl.querySelectorAll("thead th")[colIndex];
      labelText = `Хүснэгт · Толгой (Багана ${colIndex + 1})`;
    } else if (rowOffset >= 2) {
      const bodyRow = targetEl.querySelectorAll("tbody tr")[rowOffset - 2];
      if (bodyRow) {
        cell = bodyRow.querySelectorAll("td")[colIndex];
        labelText = `Хүснэгт · Мөр ${rowOffset - 1}, Багана ${colIndex + 1}`;
      }
    }
    if (cell) {
      cell.classList.add("active-cell");
      const cellStart = currentLineText.slice(0, colOffset).lastIndexOf("|") + 1;
      const nextPipe = currentLineText.indexOf("|", cellStart);
      const cellText = currentLineText.slice(
        cellStart,
        nextPipe < 0 ? currentLineText.length : nextPipe,
      );
      const cellPrefix = cellText
        .slice(0, Math.max(0, colOffset - cellStart))
        .replace(/^\s+/, "")
        .replace(/[*_~`]/g, "");
      if (!cellText.includes("$")) insertLiveCaret(cell, cellPrefix);
    }
  }
  // 4. Кодын блок доторх мөр тодруулах
  else if (targetEl.tagName === "PRE") {
    const codeLineIdx = currentLineNum - activeBlock.start;
    if (codeLineIdx >= 1) {
      const cLineEl = targetEl.querySelector(
        `.code-line[data-cline="${codeLineIdx}"]`,
      );
      if (cLineEl) {
        cLineEl.classList.add("active-code-line");
        insertLiveCaret(cLineEl, currentLineText.slice(0, colOffset));
        labelText = `Код · Мөр ${codeLineIdx}`;
      }
    } else {
      labelText = "Кодын блок";
    }
  }
  // 5. Томъёо эсвэл Зураг
  else if (
    activeBlock.type === "math" ||
    targetEl.querySelector(".katex-display")
  ) {
    labelText = "Томъёо засварлаж байна";
  } else if (targetEl.querySelector("img")) {
    labelText = "Зураг засварлаж байна";
  }
  // 6. Энгийн текст дотор курсор (|) анивчуулах
  else if (
    ["P", "H1", "H2", "H3", "UL", "OL", "BLOCKQUOTE"].includes(targetEl.tagName)
  ) {
    if (targetEl.tagName === "UL" || targetEl.tagName === "OL") {
      highlightListItem(targetEl, activeBlock, currentLineNum, currentLineText, colOffset);
    } else {
      if (
        !currentLineText.includes("$") &&
        !currentLineText.includes("<")
      ) {
        insertMarkdownCaret(
          targetEl,
          activeBlock,
          currentLineNum,
          currentLineText,
          colOffset,
        );
      }
    }
  }

  applyBlockHighlight(targetEl, labelText);
}

function applyBlockHighlight(el, label) {
  el.classList.add("active-block");
  activeEditTarget = el;
  updateActiveEditBadge();
  if (syncOn) {
    const pRect = preview.getBoundingClientRect();
    const eRect = el.getBoundingClientRect();
    if (eRect.top < pRect.top + 60 || eRect.bottom > pRect.bottom - 60) {
      el.scrollIntoView({ behavior: "smooth", block: "nearest" });
      requestAnimationFrame(updateActiveEditBadge);
    }
  }
}

function insertLiveCaret(container, searchPrefix) {
  const walker = document.createTreeWalker(
    container,
    NodeFilter.SHOW_TEXT,
    null,
  );
  let node;
  let remaining = searchPrefix.length;
  while ((node = walker.nextNode())) {
    const len = node.nodeValue.length;
    if (remaining <= len) {
      const range = document.createRange();
      range.setStart(node, Math.max(0, remaining));
      range.collapse(true);
      const caret = document.createElement("span");
      caret.className = "live-caret";
      range.insertNode(caret);
      return;
    }
    remaining -= len;
  }

}

// Хулганаар дарах болон сум товчоор курсор шилжүүлэх бүрд ажиллана
input.addEventListener("click", syncCursorToPreview);
input.addEventListener("keyup", (e) => {
  if (
    [
      "ArrowUp",
      "ArrowDown",
      "ArrowLeft",
      "ArrowRight",
      "PageUp",
      "PageDown",
      "Home",
      "End",
    ].includes(e.key)
  ) {
    syncCursorToPreview();
  }
});

// ===== Курсор дагаж харах цонхонд тодруулах =====
// ===== Курсор яг хаана байгааг нарийвчлан зааж тодруулах =====
// ===== Курсор яг хаана байгааг нарийвчлан зааж тодруулах =====
function syncCursorToPreview() {
  if (layout === "edit") {
    activeEditTarget = null;
    updateActiveEditBadge();
    return;
  }

  activeEditTarget = null;
  updateActiveEditBadge();

  const pos = input.selectionStart;
  const fullText = input.value;
  const linesBefore = fullText.slice(0, pos).split("\n");
  const currentLineNum = linesBefore.length;
  const currentLineText = linesBefore[currentLineNum - 1];
  const colOffset = currentLineText.length;

  // Өмнөх бүх тодруулга, курсорыг цэвэрлэх
  preview.querySelectorAll(".active-block").forEach((el) => {
    el.classList.remove("active-block");
    el.removeAttribute("data-edit-label");
  });
  preview
    .querySelectorAll(".active-cell")
    .forEach((el) => el.classList.remove("active-cell"));
  preview
    .querySelectorAll(".active-code-line")
    .forEach((el) => el.classList.remove("active-code-line"));
  preview
    .querySelectorAll(".active-list-item")
    .forEach((el) => el.classList.remove("active-list-item"));
  preview.querySelectorAll(".live-caret").forEach((el) => el.remove());

  // 1. Header эсвэл Footer мөр дээр байгаа эсэхийг шалгах
  if (/^\s*<!--\s*header:/i.test(currentLineText)) {
    const h = preview.querySelector(".doc-head");
    if (h) applyBlockHighlight(h, "Толгой хэсэг (Header)");
    return;
  }
  if (/^\s*<!--\s*footer:/i.test(currentLineText)) {
    const f = preview.querySelector(".doc-foot");
    if (f) applyBlockHighlight(f, "Хөл хэсэг (Footer)");
    return;
  }

  // 2. marked.lexer ашиглан текст доторх блок бүрийн эхлэх ба дуусах мөрийг яг таг олох
  const blocks = [];
  let lineCursor = 1;

  // Олон багана (<!-- cols -->) болон энгийн хэсгүүдийг салгаж тооцох
  const parts = fullText.split(
    /(^[ \t]*<!--\s*(?:cols|col|\/cols)\s*-->[ \t]*$)/gim,
  );
  for (const part of parts) {
    const partLines = part.split("\n").length - 1;
    if (/^[ \t]*<!--\s*(?:cols|col|\/cols)\s*-->[ \t]*$/i.test(part)) {
      lineCursor += partLines;
      continue;
    }

    const tokens = marked.lexer(part);
    for (const tk of tokens) {
      const tkLines = tk.raw.split("\n").length - 1;
      // Хоосон зай болон HTML комментийг алгасна
      if (
        tk.type !== "space" &&
        !(tk.type === "html" && tk.raw.trim().startsWith("<!--"))
      ) {
        blocks.push({
          start: lineCursor,
          end:
            lineCursor +
            tkLines -
            (tk.raw.endsWith("\n") ? 1 : 0),
          type: tk.type,
        });
      }
      lineCursor += tkLines;
    }
  }

  // Одоогийн курсорын мөр аль блок дотор байгааг олох
  let activeIdx = -1;
  for (let i = 0; i < blocks.length; i++) {
    if (currentLineNum >= blocks[i].start && currentLineNum <= blocks[i].end) {
      activeIdx = i;
      break;
    }
  }
  if (activeIdx === -1) return;
  const activeBlock = blocks[activeIdx];

  // Харах цонхонд үүссэн бодит HTML элементүүдийг дарааллаар нь цуглуулах
  const previewElements = [];
  Array.from(preview.children).forEach((el) => {
    if (el.classList.contains("doc-head") || el.classList.contains("doc-foot"))
      return;
    if (el.classList.contains("md-cols")) {
      el.querySelectorAll(".md-col").forEach((col) => {
        Array.from(col.children).forEach((c) => previewElements.push(c));
      });
    } else {
      previewElements.push(el);
    }
  });

  const targetEl = previewElements[activeIdx];
  if (!targetEl) return;

  let labelText = "Засварлаж байна";

  // 3. Хүснэгт (TABLE) -> Яг аль нүд дээр байгааг тодруулах
  if (targetEl.tagName === "TABLE") {
    const rowOffset = currentLineNum - activeBlock.start;
    const beforePipes = currentLineText
      .slice(0, colOffset)
      .replace(/^\s*\|/, "");
    const colIndex = (beforePipes.match(/\|/g) || []).length;
    let cell = null;

    if (rowOffset === 0) {
      cell = targetEl.querySelectorAll("thead th")[colIndex];
      labelText = `Хүснэгт · Толгой (Багана ${colIndex + 1})`;
    } else if (rowOffset >= 2) {
      const bodyRow = targetEl.querySelectorAll("tbody tr")[rowOffset - 2];
      if (bodyRow) {
        cell = bodyRow.querySelectorAll("td")[colIndex];
        labelText = `Хүснэгт · Мөр ${rowOffset - 1}, Багана ${colIndex + 1}`;
      }
    } else {
      labelText = "Хүснэгтийн зэрэгцүүлэлт";
    }
    if (cell) {
      cell.classList.add("active-cell");
      const cellStart = currentLineText.slice(0, colOffset).lastIndexOf("|") + 1;
      const nextPipe = currentLineText.indexOf("|", cellStart);
      const cellText = currentLineText.slice(
        cellStart,
        nextPipe < 0 ? currentLineText.length : nextPipe,
      );
      const cellPrefix = cellText
        .slice(0, Math.max(0, colOffset - cellStart))
        .replace(/^\s+/, "")
        .replace(/[*_~`]/g, "");
      if (!cellText.includes("$")) insertLiveCaret(cell, cellPrefix);
    }
  }
  // 4. Програмын код (PRE) -> Яг аль мөр дээр байгааг тодруулах
  else if (targetEl.tagName === "PRE") {
    const codeLineIdx = currentLineNum - activeBlock.start;
    if (codeLineIdx >= 1) {
      const cLineEl = targetEl.querySelector(
        `.code-line[data-cline="${codeLineIdx}"]`,
      );
      if (cLineEl) {
        cLineEl.classList.add("active-code-line");
        insertLiveCaret(cLineEl, currentLineText.slice(0, colOffset));
        labelText = `Код · Мөр ${codeLineIdx}`;
      }
    } else {
      labelText = "Кодын блок";
    }
  }
  // 5. Дэлгэрэнгүй томъёо (KaTeX) эсвэл Зураг
  else if (
    targetEl.querySelector(".katex-display") ||
    currentLineText.trim().startsWith("$$")
  ) {
    labelText = "Томъёо засварлаж байна";
  } else if (targetEl.querySelector("img")) {
    labelText = "Зураг засварлаж байна";
  }
  // 6. Энгийн текст, гарчиг, жагсаалт -> Шууд анивчих курсор (|) харуулах
  else if (
    ["P", "H1", "H2", "H3", "UL", "OL", "BLOCKQUOTE"].includes(targetEl.tagName)
  ) {
    if (targetEl.tagName === "H1") labelText = "Гарчиг 1 (H1)";
    else if (targetEl.tagName === "H2") labelText = "Гарчиг 2 (H2)";
    else if (targetEl.tagName === "H3") labelText = "Гарчиг 3 (H3)";
    else if (targetEl.tagName === "UL" || targetEl.tagName === "OL")
      labelText = "Жагсаалт";
    else if (targetEl.tagName === "BLOCKQUOTE") labelText = "Ишлэл";

    if (targetEl.tagName === "UL" || targetEl.tagName === "OL") {
      highlightListItem(targetEl, activeBlock, currentLineNum, currentLineText, colOffset);
    } else {
      if (
        !currentLineText.includes("$") &&
        !currentLineText.includes("<")
      ) {
        insertMarkdownCaret(
          targetEl,
          activeBlock,
          currentLineNum,
          currentLineText,
          colOffset,
        );
      }
    }
  }

  applyBlockHighlight(targetEl, labelText);
}

function applyBlockHighlight(el, label) {
  el.classList.add("active-block");
  activeEditTarget = el;
  updateActiveEditBadge();
  if (syncOn) {
    const pRect = preview.getBoundingClientRect();
    const eRect = el.getBoundingClientRect();
    if (eRect.top < pRect.top + 60 || eRect.bottom > pRect.bottom - 60) {
      el.scrollIntoView({ behavior: "smooth", block: "nearest" });
      requestAnimationFrame(updateActiveEditBadge);
    }
  }
}

function insertLiveCaret(container, searchPrefix) {
  const walker = document.createTreeWalker(
    container,
    NodeFilter.SHOW_TEXT,
    null,
  );
  let node;
  let remaining = searchPrefix.length;
  while ((node = walker.nextNode())) {
    const len = node.nodeValue.length;
    if (remaining <= len) {
      const range = document.createRange();
      range.setStart(node, Math.max(0, remaining));
      range.collapse(true);
      const caret = document.createElement("span");
      caret.className = "live-caret";
      range.insertNode(caret);
      return;
    }
    remaining -= len;
  }

}

// Хулганаар дарах болон гарын товчлуураар курсор шилжүүлэх бүрд дуудна
input.addEventListener("click", syncCursorToPreview);
input.addEventListener("keyup", (e) => {
  if (
    [
      "ArrowUp",
      "ArrowDown",
      "ArrowLeft",
      "ArrowRight",
      "PageUp",
      "PageDown",
      "Home",
      "End",
    ].includes(e.key)
  ) {
    syncCursorToPreview();
  }
});

// Аппликейшнийг эхлүүлэх
updateThemeBtn();
updateSyncBtn();
applySplit();
input.value = defaultMd;
render();
setDirty(false);

// HTML элемент доторх текстэд анивчих курсор (|) байрлуулах туслах функц
function insertLiveCaret(container, searchPrefix) {
  const walker = document.createTreeWalker(
    container,
    NodeFilter.SHOW_TEXT,
    null,
  );
  let node;
  let remaining = searchPrefix.length;

  while ((node = walker.nextNode())) {
    const len = node.nodeValue.length;
    if (remaining <= len) {
      const range = document.createRange();
      range.setStart(node, Math.max(0, remaining));
      range.collapse(true);
      const caret = document.createElement("span");
      caret.className = "live-caret";
      range.insertNode(caret);
      return;
    }
    remaining -= len;
  }
}

input.addEventListener("click", syncCursorToPreview);
input.addEventListener("keyup", (e) => {
  if (
    [
      "ArrowUp",
      "ArrowDown",
      "ArrowLeft",
      "ArrowRight",
      "PageUp",
      "PageDown",
      "Home",
      "End",
    ].includes(e.key)
  ) {
    syncCursorToPreview();
  }
});

// Аппликейшнийг эхлүүлэх
updateThemeBtn();
updateSyncBtn();
applySplit();
input.value = defaultMd;
render();
setDirty(false);
