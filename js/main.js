// Үндсэн render цикл болон бүх үйлдлийн сонсогчид (Event Listeners)
let detachedEditorWindow = null;
let detachedPreviewWindow = null;

const EDITOR_HISTORY_LIMIT = 100;
let editorHistory = [];
let editorHistoryIndex = -1;
let lastHistoryGroup = "";
let lastHistoryTime = 0;

function editorSnapshot() {
  return {
    value: input.value,
    selectionStart: input.selectionStart,
    selectionEnd: input.selectionEnd,
    inputScrollTop: input.scrollTop,
    previewScrollTop: preview.scrollTop,
  };
}

function updateHistoryButtons() {
  const undoButton = document.getElementById("undo-btn");
  const redoButton = document.getElementById("redo-btn");
  if (!undoButton || !redoButton) return;
  undoButton.disabled = !docOpen || editorHistoryIndex <= 0;
  redoButton.disabled =
    !docOpen ||
    editorHistoryIndex < 0 ||
    editorHistoryIndex >= editorHistory.length - 1;
}

function resetEditorHistory() {
  editorHistory = [editorSnapshot()];
  editorHistoryIndex = 0;
  lastHistoryGroup = "";
  lastHistoryTime = 0;
  updateHistoryButtons();
}

function recordEditorHistory(group = "command") {
  if (editorHistoryIndex < 0) {
    resetEditorHistory();
    return;
  }
  const state = editorSnapshot();
  const current = editorHistory[editorHistoryIndex];
  if (state.value === current.value) {
    current.selectionStart = state.selectionStart;
    current.selectionEnd = state.selectionEnd;
    current.inputScrollTop = state.inputScrollTop;
    current.previewScrollTop = state.previewScrollTop;
    lastHistoryGroup = "";
    updateHistoryButtons();
    return;
  }

  const now = Date.now();
  const mergeTyping =
    group === "typing" &&
    lastHistoryGroup === "typing" &&
    now - lastHistoryTime < 700 &&
    editorHistoryIndex === editorHistory.length - 1;
  if (mergeTyping) {
    editorHistory[editorHistoryIndex] = state;
  } else {
    editorHistory = editorHistory.slice(0, editorHistoryIndex + 1);
    editorHistory.push(state);
    if (editorHistory.length > EDITOR_HISTORY_LIMIT) editorHistory.shift();
    editorHistoryIndex = editorHistory.length - 1;
  }
  lastHistoryGroup = group;
  lastHistoryTime = now;
  updateHistoryButtons();
}

function restoreEditorHistory(index) {
  const state = editorHistory[index];
  if (!state) return;
  editorHistoryIndex = index;
  lastHistoryGroup = "";
  input.value = state.value;
  input.setSelectionRange(state.selectionStart, state.selectionEnd);
  input.scrollTop = state.inputScrollTop;
  render();
  preview.scrollTop = state.previewScrollTop;
  setDirty(true);
  updateHistoryButtons();
}

function undoEdit() {
  if (editorHistoryIndex > 0) restoreEditorHistory(editorHistoryIndex - 1);
}

function redoEdit() {
  if (editorHistoryIndex < editorHistory.length - 1) {
    restoreEditorHistory(editorHistoryIndex + 1);
  }
}

function updateScrollTopButton() {
  const button = document.getElementById("scroll-top-btn");
  if (!button) return;
  const targets = [
    input,
    preview,
    detachedEditorWindow?.document.getElementById("detached-editor-input"),
    detachedPreviewWindow?.document.getElementById("detached-preview"),
  ];
  button.hidden = !targets.some((target) => target && target.scrollTop > 180);
}

function scrollToTop() {
  [
    input,
    preview,
    detachedEditorWindow?.document.getElementById("detached-editor-input"),
    detachedPreviewWindow?.document.getElementById("detached-preview"),
  ].forEach((target) => {
    if (target) target.scrollTop = 0;
  });
  updateScrollTopButton();
}

function changed(historyGroup = "command") {
  recordEditorHistory(historyGroup);
  setDirty(true);
  render();
}

function render() {
  const keepScroll = preview.scrollTop;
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
  preview.scrollTop = keepScroll;
  refreshImgPanel();
  syncCursorToPreview();
  updateDetachedPanes();
}

function updateEditorFromDetached(value, selectionStart, selectionEnd) {
  input.value = value;
  const start = Number.isInteger(selectionStart)
    ? selectionStart
    : value.length;
  const end = Number.isInteger(selectionEnd) ? selectionEnd : start;
  input.setSelectionRange(start, end);
  if (!docOpen) setDocOpen(true);
  changed("typing");
}

function updateCursorFromDetached(selectionStart, selectionEnd) {
  const start = Number.isInteger(selectionStart) ? selectionStart : 0;
  const end = Number.isInteger(selectionEnd) ? selectionEnd : start;
  input.setSelectionRange(start, end);
  syncCursorToPreview();
  updateDetachedPanes();
}

function syncDetachedScrollFrom(source) {
  if (!syncOn) return;
  [
    input,
    preview,
    detachedEditorWindow?.document.getElementById("detached-editor-input"),
    detachedPreviewWindow?.document.getElementById("detached-preview"),
  ].forEach((destination) => {
    if (destination && destination !== source) syncFrom(source, destination);
  });
  updateScrollTopButton();
}

function updateDetachedPanes() {
  if (detachedEditorWindow && !detachedEditorWindow.closed) {
    const detachedInput = detachedEditorWindow.document.getElementById(
      "detached-editor-input",
    );
    if (detachedInput && detachedInput.value !== input.value) {
      detachedInput.value = input.value;
      detachedInput.setSelectionRange(input.selectionStart, input.selectionEnd);
    }
    detachedEditorWindow.document.documentElement.dataset.theme =
      document.documentElement.dataset.theme;
  } else {
    detachedEditorWindow = null;
  }

  if (detachedPreviewWindow && !detachedPreviewWindow.closed) {
    const detachedPreview =
      detachedPreviewWindow.document.getElementById("detached-preview");
    if (detachedPreview && detachedPreview.innerHTML !== preview.innerHTML) {
      const scrollTop = detachedPreview.scrollTop;
      detachedPreview.innerHTML = preview.innerHTML;
      detachedPreview.scrollTop = scrollTop;
    }
    detachedPreviewWindow.document.documentElement.dataset.theme =
      document.documentElement.dataset.theme;
  } else {
    detachedPreviewWindow = null;
  }
}

function openDetachedPane(type) {
  const isEditor = type === "editor";
  let detachedWindow = isEditor ? detachedEditorWindow : detachedPreviewWindow;
  if (detachedWindow && !detachedWindow.closed) {
    detachedWindow.focus();
    return;
  }

  detachedWindow = window.open(
    "",
    `markdown-editor-${type}`,
    "popup,width=1000,height=800",
  );
  if (!detachedWindow) {
    alert("Тусдаа цонх нээгдсэнгүй. Popup цонх нээх зөвшөөрлийг шалгана уу.");
    return;
  }

  const popupDocument = detachedWindow.document;
  popupDocument.open();
  popupDocument.write(
    '<!doctype html><html lang="mn"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>' +
      (isEditor ? "Засварлах цонх" : "Харах цонх") +
      "</title></head><body></body></html>",
  );
  popupDocument.close();

  const base = popupDocument.createElement("base");
  base.href = window.location.href;
  popupDocument.head.prepend(base);
  document
    .querySelectorAll('link[rel="stylesheet"]')
    .forEach((stylesheet) =>
      popupDocument.head.appendChild(stylesheet.cloneNode(true)),
    );
  popupDocument.documentElement.dataset.theme =
    document.documentElement.dataset.theme;

  const popupStyle = popupDocument.createElement("style");
  popupStyle.textContent = isEditor
    ? "html,body{height:100%;overflow:hidden}body{display:flex;flex-direction:column;background:var(--editor-bg);color:var(--ink)}.pane-header{flex:none}.detached-editor-label{margin-left:auto;color:var(--ink3);font:12px var(--font-ui)}#detached-editor-input{display:block;flex:1;min-height:0;width:100%;resize:none;border:0;outline:0;padding:24px 28px;background:var(--editor-bg);color:var(--ink);font:14px/1.75 var(--font-mono);tab-size:2;caret-color:var(--primary);font-variant-ligatures:none}"
    : "html,body{height:100%;overflow:hidden}body{display:flex;flex-direction:column;background:var(--surface)}.detached-preview-label{flex:none;padding:10px 16px;border-bottom:1px solid var(--border);color:var(--ink2);font:600 12px var(--font-ui)}.preview-scroll{width:100%;min-height:0}";
  popupDocument.head.appendChild(popupStyle);

  if (isEditor) {
    popupDocument.body.innerHTML =
      '<header class="pane-header"><span class="ph-label"><i class="ti ti-pencil"></i> Засварлах цонх</span><span class="detached-editor-label">Үндсэн редактортой синхрон</span></header><textarea id="detached-editor-input" spellcheck="false"></textarea>';
    const detachedInput = popupDocument.getElementById("detached-editor-input");
    detachedInput.value = input.value;
    detachedInput.addEventListener("input", () => {
      if (!detachedWindow.closed && detachedWindow.opener) {
        detachedWindow.opener.updateEditorFromDetached(
          detachedInput.value,
          detachedInput.selectionStart,
          detachedInput.selectionEnd,
        );
      }
    });
    const syncCursor = () => {
      if (!detachedWindow.closed && detachedWindow.opener) {
        detachedWindow.opener.updateCursorFromDetached(
          detachedInput.selectionStart,
          detachedInput.selectionEnd,
        );
      }
    };
    detachedInput.addEventListener("click", syncCursor);
    detachedInput.addEventListener("keyup", syncCursor);
    detachedInput.addEventListener("mouseup", syncCursor);
    detachedInput.addEventListener("scroll", () =>
      detachedWindow.opener?.syncDetachedScrollFrom(detachedInput),
    );
    detachedInput.addEventListener("keydown", (event) => {
      if (!(event.ctrlKey || event.metaKey)) return;
      const key = event.key.toLowerCase();
      if (key !== "z" && key !== "y") return;
      event.preventDefault();
      const redo = key === "y" || event.shiftKey;
      detachedWindow.opener?.[redo ? "redoEdit" : "undoEdit"]();
    });
    addDetachedScrollButton(popupDocument, detachedWindow, detachedInput);
    detachedEditorWindow = detachedWindow;
  } else {
    popupDocument.body.innerHTML =
      '<header class="detached-preview-label">Харах цонх</header><main class="preview-scroll" id="detached-preview"></main>';
    const detachedPreview = popupDocument.getElementById("detached-preview");
    detachedPreview.addEventListener("scroll", () =>
      detachedWindow.opener?.syncDetachedScrollFrom(detachedPreview),
    );
    detachedPreview.addEventListener("click", (event) => {
      const image = event.target.closest("img");
      if (image && image.dataset.idx != null && detachedWindow.opener) {
        detachedWindow.opener.openImgPanel(Number(image.dataset.idx));
      }
    });
    addDetachedScrollButton(popupDocument, detachedWindow, detachedPreview);
    detachedPreviewWindow = detachedWindow;
  }

  detachedWindow.addEventListener("beforeunload", () => {
    if (isEditor && detachedEditorWindow === detachedWindow) {
      detachedEditorWindow = null;
    }
    if (!isEditor && detachedPreviewWindow === detachedWindow) {
      detachedPreviewWindow = null;
    }
  });
  updateDetachedPanes();
}

function addDetachedScrollButton(popupDocument, detachedWindow, target) {
  const button = popupDocument.createElement("button");
  button.id = "detached-scroll-top";
  button.className = "scroll-top-btn";
  button.type = "button";
  button.title = "Дээд хэсэг рүү гүйлгэх";
  button.setAttribute("aria-label", button.title);
  button.innerHTML = '<i class="ti ti-arrow-up"></i>';
  button.hidden = target.scrollTop <= 180;
  button.addEventListener("click", () => detachedWindow.opener?.scrollToTop());
  target.addEventListener("scroll", () => {
    button.hidden = target.scrollTop <= 180;
  });
  popupDocument.body.appendChild(button);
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
  activeEditBadge.style.left = Math.max(previewRect.left + 8, left) + "px";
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
    clone
      .querySelectorAll("ul, ol")
      .forEach((nestedList) => nestedList.remove());
    return clone.textContent.trim().replace(/\s+/g, " ") === sourceText;
  });
  const occurrence = sourceItems.slice(0, -1).filter(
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
  changed("typing");
});
input.addEventListener(
  "scroll",
  () => {
    syncDetachedScrollFrom(input);
    updateScrollTopButton();
  },
  {
    passive: true,
  },
);
preview.addEventListener(
  "scroll",
  () => {
    syncDetachedScrollFrom(preview);
    updateScrollTopButton();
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
  const fileMenu = e.target.closest?.(".file-menu");
  if (!fileMenu) {
    document.querySelectorAll(".file-menu[open]").forEach((menu) => {
      menu.open = false;
    });
  }

  if (ipIdx < 0) return;
  if (
    ip.contains(e.target) ||
    (e.target.closest && e.target.closest("#md-preview img"))
  )
    return;
  closeImgPanel();
});

document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  document.querySelectorAll(".file-menu[open]").forEach((menu) => {
    menu.open = false;
  });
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
let movingPane = null;
let floatingZIndex = 2;
editorArea.querySelectorAll(".pane-header").forEach((header) => {
  header.addEventListener("pointerdown", (event) => {
    if (
      layout !== "float" ||
      event.button !== 0 ||
      event.target.closest("button, input, textarea, select, a")
    ) {
      return;
    }
    const pane = header.closest(".pane");
    const rect = pane.getBoundingClientRect();
    movingPane = {
      pane,
      header,
      offsetX: event.clientX - rect.left,
      offsetY: event.clientY - rect.top,
    };
    pane.style.zIndex = String(++floatingZIndex);
    header.setPointerCapture(event.pointerId);
    event.preventDefault();
  });
  header.addEventListener("pointermove", (event) => {
    if (!movingPane || movingPane.header !== header) return;
    const bounds = editorArea.getBoundingClientRect();
    const maxLeft = Math.max(
      0,
      editorArea.clientWidth - movingPane.pane.offsetWidth,
    );
    const maxTop = Math.max(
      0,
      editorArea.clientHeight - movingPane.pane.offsetHeight,
    );
    const left = Math.min(
      maxLeft,
      Math.max(0, event.clientX - bounds.left - movingPane.offsetX),
    );
    const top = Math.min(
      maxTop,
      Math.max(0, event.clientY - bounds.top - movingPane.offsetY),
    );
    movingPane.pane.style.left = left + "px";
    movingPane.pane.style.top = top + "px";
  });
  const stopMoving = () => {
    if (movingPane?.header === header) movingPane = null;
  };
  header.addEventListener("pointerup", stopMoving);
  header.addEventListener("pointercancel", stopMoving);
});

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
  if (
    !document.getElementById("modal").hidden ||
    !document.getElementById("prob-modal").hidden
  ) {
    return;
  }
  const historyShortcutTarget =
    e.target === input || e.target.closest?.(".toolbar");
  if ((e.ctrlKey || e.metaKey) && historyShortcutTarget) {
    const key = e.key.toLowerCase();
    if (key === "z") {
      e.preventDefault();
      if (e.shiftKey) redoEdit();
      else undoEdit();
      return;
    }
    if (key === "y") {
      e.preventDefault();
      redoEdit();
      return;
    }
  }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s" && docOpen) {
    e.preventDefault();
    saveFile();
  } else if (e.key === "Escape" && ipIdx >= 0) {
    closeImgPanel();
  }
});

// ===== Курсор дагаж харах цонхонд тодруулах =====
// ===== Курсор яг хаана байгааг нарийвчлан зааж тодруулах =====
// ===== Курсор яг хаана байгааг нарийвчлан зааж тодруулах =====
function syncCursorToPreview() {
  if (
    layout === "edit" &&
    (!detachedPreviewWindow || detachedPreviewWindow.closed)
  ) {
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
          end: lineCursor + tkLines - (tk.raw.endsWith("\n") ? 1 : 0),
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
      const cellStart =
        currentLineText.slice(0, colOffset).lastIndexOf("|") + 1;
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
      highlightListItem(
        targetEl,
        activeBlock,
        currentLineNum,
        currentLineText,
        colOffset,
      );
    } else {
      if (!currentLineText.includes("$") && !currentLineText.includes("<")) {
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

function syncCursorAcrossPanes() {
  lastHistoryGroup = "";
  syncCursorToPreview();
  const detachedInput = detachedEditorWindow?.document.getElementById(
    "detached-editor-input",
  );
  if (detachedInput && detachedInput.value === input.value) {
    detachedInput.setSelectionRange(input.selectionStart, input.selectionEnd);
  }
  updateDetachedPanes();
}

// Хулганаар дарах болон гарын товчлуураар курсор шилжүүлэх бүрд дуудна
input.addEventListener("click", syncCursorAcrossPanes);
input.addEventListener("mouseup", syncCursorAcrossPanes);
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
    syncCursorAcrossPanes();
  }
});

// Аппликейшнийг эхлүүлэх
updateThemeBtn();
updateSyncBtn();
applySplit();
input.value = defaultMd;
resetEditorHistory();
render();
setDirty(false);
