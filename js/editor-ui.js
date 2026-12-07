// Текст форматлах хэрэгслүүд, зэрэг гүйлгэх болон цонхны хэмжээг өөрчлөх
let syncOn = lsGet("mdeditor-sync") !== "off";
let syncSrc = null,
  syncTimer = 0;

function syncFrom(src, dst) {
  if (!syncOn) return;
  if (syncSrc && syncSrc !== src) return;
  syncSrc = src;
  const max = src.scrollHeight - src.clientHeight;
  const ratio = max > 0 ? src.scrollTop / max : 0;
  dst.scrollTop = ratio * (dst.scrollHeight - dst.clientHeight);
  clearTimeout(syncTimer);
  syncTimer = setTimeout(() => {
    syncSrc = null;
  }, 120);
}

function updateSyncBtn() {
  const b = document.getElementById("sync-btn");
  b.classList.toggle("active", syncOn);
  b.setAttribute("aria-pressed", syncOn);
  b.title = syncOn ? "Идэвхтэй цонхыг гүйлгэх" : "2 цонхийг зэрэг гүйлгэх";
}
function toggleSync() {
  syncOn = !syncOn;
  lsSet("mdeditor-sync", syncOn ? "on" : "off");
  updateSyncBtn();
  if (syncOn) syncFrom(input, preview);
}

// Цонхны өргөнийг чирж өөрчлөх
let layout = "split";
let splitPct = parseFloat(lsGet("mdeditor-split")) || 50;
const narrowMQ = window.matchMedia("(max-width: 820px)");

function clampPct(p) {
  return Math.min(85, Math.max(15, p));
}
function applySplit() {
  const on = layout === "split" && !narrowMQ.matches;
  divider.classList.toggle("is-hidden", layout !== "split");
  paneEditor.style.flex = on ? "0 0 " + splitPct + "%" : "";
  divider.setAttribute("aria-valuenow", Math.round(splitPct));
}

function setLayout(mode) {
  if (editorArea.classList.contains("floating") && mode !== "float") {
    [paneEditor, panePreview].forEach((pane) => {
      pane.style.left = "";
      pane.style.top = "";
      pane.style.width = "";
      pane.style.height = "";
      pane.style.zIndex = "";
    });
  }
  layout = mode;
  editorArea.classList.toggle("floating", mode === "float");
  paneEditor.classList.toggle("is-hidden", mode === "view");
  panePreview.classList.toggle("is-hidden", mode === "edit");
  document
    .getElementById("seg-edit")
    .classList.toggle("active", mode === "edit");
  document
    .getElementById("seg-split")
    .classList.toggle("active", mode === "split");
  document
    .getElementById("seg-float")
    .classList.toggle("active", mode === "float");
  document
    .getElementById("seg-view")
    .classList.toggle("active", mode === "view");
  if (mode === "edit") closeImgPanel();
  applySplit();
  syncCursorToPreview();
}
function closePreview() {
  setLayout("edit");
}

// Форматлах хэрэгслүүд
function insertAtCursor(text) {
  const s = input.selectionStart,
    e = input.selectionEnd;
  input.setRangeText(text, s, e, "end");
  input.focus();
  changed();
}
function fmt(before, after) {
  const s = input.selectionStart,
    e = input.selectionEnd;
  const sel = input.value.slice(s, e) || "текст";
  input.setRangeText(before + sel + after, s, e, "select");
  input.focus();
  changed();
}
function insLine(prefix) {
  const s = input.selectionStart;
  const val = input.value;
  const lineStart = val.lastIndexOf("\n", s - 1) + 1;
  const atStart = s === lineStart;
  input.setRangeText((atStart ? "" : "\n") + prefix, s, s, "end");
  input.focus();
  changed();
}
function insLink() {
  const s = input.selectionStart,
    e = input.selectionEnd;
  const sel = input.value.slice(s, e) || "холбоос";
  input.setRangeText("[" + sel + "](https:\/\/)", s, e, "end");
  input.focus();
  changed();
}
function insDisplayMath() {
  const s = input.selectionStart;
  const block = "\n$$\n\n$$\n";
  input.setRangeText(block, s, s, "end");
  const pos = s + 4;
  input.setSelectionRange(pos, pos);
  input.focus();
  changed();
}
function insCols() {
  const s = input.selectionStart;
  const val = input.value;
  const atStart = s === val.lastIndexOf("\n", s - 1) + 1;
  const fence = "\x60\x60\x60";
  const block =
    (atStart ? "" : "\n") +
    "<!-- cols -->\n## Жишээ 1\n\nОролт\n" +
    fence +
    "\n\n" +
    fence +
    "\nГаралт\n" +
    fence +
    "\n\n" +
    fence +
    "\n<!-- col -->\n## Жишээ 2\n\nОролт\n" +
    fence +
    "\n\n" +
    fence +
    "\nГаралт\n" +
    fence +
    "\n\n" +
    fence +
    "\n<!-- /cols -->\n";
  input.setRangeText(block, s, s, "end");
  const pos = s + block.indexOf(fence) + 4;
  input.setSelectionRange(pos, pos);
  input.focus();
  changed();
}
function insTable() {
  const s = input.selectionStart;
  const before = input.value.slice(0, s);
  const lead =
    before === "" || /\n\n$/.test(before)
      ? ""
      : /\n$/.test(before)
        ? "\n"
        : "\n\n";
  const table =
    "| Дэд<br>бодлого | Хязгаарлалт | Оноо |\n| :-----: | ----------- | :----: |\n| 1       |             |        |\n| 2       |             |        |\n| 3       | Нэмэлт хязгаарлалт байхгүй |  |\n";
  input.setRangeText(lead + table + "\n", s, s, "end");
  const rowStart = s + lead.length + table.indexOf("| 1 ");
  const pos = rowStart + table.slice(table.indexOf("| 1 ")).indexOf("|", 2) + 2;
  input.setSelectionRange(pos, pos);
  input.focus();
  changed();
}
function clearFormat() {
  const v = input.value;
  let s = input.selectionStart,
    e = input.selectionEnd;
  if (s === e) {
    s = v.lastIndexOf("\n", s - 1) + 1;
    const n = v.indexOf("\n", e);
    e = n === -1 ? v.length : n;
  } else {
    while (s > 0 && "*~`".includes(v[s - 1])) s--;
    while (e < v.length && "*~`".includes(v[e])) e++;
  }
  const lineStart = s === 0 || v[s - 1] === "\n";
  const strip = (str) =>
    str
      .replace(/\*\*(.+?)\*\*/g, "$1")
      .replace(/__(.+?)__/g, "$1")
      .replace(/\*(.+?)\*/g, "$1")
      .replace(/(^|[^\w\\])_(?!\s)([^_\n]+?)_(?!\w)/g, "$1$2")
      .replace(/~~?(.+?)~~?/g, "$1")
      .replace(/`([^`]+)`/g, "$1");
  let t = v
    .slice(s, e)
    .split(/(\$\$[\s\S]*?\$\$|\$[^$\n]*\$)/)
    .map((part, i) => (i % 2 ? part : strip(part)))
    .join("");
  t = t
    .split("\n")
    .map((ln, i) =>
      i > 0 || lineStart
        ? ln.replace(/^\s*(#{1,6}\s+|>\s?|[-*+]\s+|\d+\.\s+)/, "")
        : ln,
    )
    .join("\n");
  if (t === v.slice(s, e)) {
    input.focus();
    return;
  }
  input.focus();
  input.setSelectionRange(s, e);
  if (!document.execCommand("insertText", false, t)) {
    input.setRangeText(t, s, e, "select");
    changed();
  }
}
