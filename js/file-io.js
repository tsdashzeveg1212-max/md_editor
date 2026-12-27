// Файл нээх, хадгалах, өөр нэрээр хадгалах болон Modal асуух цонх
let dirty = false;
let docOpen = true;
let fsOk =
  "showOpenFilePicker" in window &&
  "showSaveFilePicker" in window &&
  window.self === window.top;
let fileHandle = null;
const MD_TYPES = [
  {
    description: "Markdown & Word",
    accept: {
      "text/markdown": [".md", ".markdown", ".txt"],
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
        [".docx"],
      "application/pdf": [".pdf"],
    },
  },
];

function setFileName(name) {
  document.getElementById("filename").textContent = name;
}
function normName(s) {
  let name = (s || "").trim() || "statement.md";
  if (!/\.(md|markdown|txt)$/i.test(name)) name += ".md";
  return name;
}
function currentName() {
  return normName(document.getElementById("filename").textContent);
}
function setDirty(v) {
  dirty = v;
  document.getElementById("filechip").classList.toggle("dirty", v);
}

function isDocxFile(file) {
  return !!(file && /\.docx$/i.test(file.name || ""));
}

function toMdFileName(docxName) {
  const base =
    (docxName || "statement.docx").replace(/\.docx$/i, "").trim() ||
    "statement";
  return base + ".md";
}

function htmlToMarkdown(html) {
  const box = document.createElement("div");
  box.innerHTML = html;

  function walk(node) {
    if (node.nodeType === Node.TEXT_NODE) {
      return node.textContent.replace(/\s+/g, " ");
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return "";

    const tag = node.tagName.toLowerCase();
    const inner = Array.from(node.childNodes).map(walk).join("");

    switch (tag) {
      case "h1":
        return `\n# ${inner.trim()}\n\n`;
      case "h2":
        return `\n## ${inner.trim()}\n\n`;
      case "h3":
        return `\n### ${inner.trim()}\n\n`;
      case "h4":
        return `\n#### ${inner.trim()}\n\n`;
      case "h5":
        return `\n##### ${inner.trim()}\n\n`;
      case "h6":
        return `\n###### ${inner.trim()}\n\n`;
      case "p": {
        const t = inner.trim();
        return t ? `${t}\n\n` : "";
      }
      case "br":
        return "  \n";
      case "strong":
      case "b": {
        const t = inner.trim();
        return t ? `**${t}**` : "";
      }
      case "em":
      case "i": {
        const t = inner.trim();
        return t ? `*${t}*` : "";
      }
      case "s":
      case "del":
      case "strike": {
        const t = inner.trim();
        return t ? `~~${t}~~` : "";
      }
      case "code":
        return node.parentElement &&
          node.parentElement.tagName.toLowerCase() === "pre"
          ? inner
          : `\`${inner.trim()}\``;
      case "pre": {
        const codeTxt = node.textContent.replace(/\n+$/, "");
        return `\n\`\`\`\n${codeTxt}\n\`\`\`\n\n`;
      }
      case "blockquote": {
        const lines = inner
          .trim()
          .split("\n")
          .filter(Boolean)
          .map((l) => `> ${l}`)
          .join("\n");
        return lines ? `\n${lines}\n\n` : "";
      }
      case "a": {
        const href = (node.getAttribute("href") || "").trim();
        const label = inner.trim() || href;
        return href ? `[${label}](${href})` : label;
      }
      case "img": {
        const src = (node.getAttribute("src") || "").trim();
        const alt = (node.getAttribute("alt") || "зураг")
          .replace(/[|\]]/g, " ")
          .trim();
        return src ? `![${alt}](${src})` : "";
      }
      case "ul": {
        const items = Array.from(node.children)
          .filter((el) => el.tagName.toLowerCase() === "li")
          .map((li) => `- ${walk(li).trim()}`)
          .filter((line) => line !== "- ");
        return items.length ? `\n${items.join("\n")}\n\n` : "";
      }
      case "ol": {
        const items = Array.from(node.children)
          .filter((el) => el.tagName.toLowerCase() === "li")
          .map((li, idx) => `${idx + 1}. ${walk(li).trim()}`)
          .filter((line) => !/^\d+\.\s*$/.test(line));
        return items.length ? `\n${items.join("\n")}\n\n` : "";
      }
      case "table": {
        const rows = Array.from(node.querySelectorAll("tr"));
        if (!rows.length) return "";
        const grid = rows.map((tr) =>
          Array.from(tr.children).map((cell) =>
            walk(cell).trim().replace(/\n+/g, "<br>").replace(/\|/g, "\\|"),
          ),
        );
        const cols = Math.max(...grid.map((r) => r.length));
        if (!cols) return "";
        const norm = grid.map((r) => [
          ...r,
          ...Array(cols - r.length).fill(""),
        ]);
        const head = `| ${norm[0].join(" | ")} |`;
        const sep = `| ${Array(cols).fill("---").join(" | ")} |`;
        const body = norm
          .slice(1)
          .map((r) => `| ${r.join(" | ")} |`)
          .join("\n");
        return `\n${head}\n${sep}\n${body ? body + "\n" : ""}\n`;
      }
      default:
        return inner;
    }
  }

  return (
    walk(box)
      .replace(/[ \t]+\n/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim() + "\n"
  );
}

async function docxToMarkdown(file) {
  if (typeof mammoth === "undefined" || !mammoth.convertToHtml) {
    throw new Error(
      "Mammoth.js сан ачаалагдаагүй байна. Интернэт холболтоо шалгана уу.",
    );
  }
  const buf = await file.arrayBuffer();
  const res = await mammoth.convertToHtml({ arrayBuffer: buf });
  return htmlToMarkdown(res.value);
}

async function pdfToText(file) {
  let pdfjs;
  try {
    pdfjs =
      await import("https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.min.mjs");
  } catch (error) {
    throw new Error(
      "PDF.js сан ачаалагдаагүй байна. Интернэт холболтоо шалгана уу.",
    );
  }

  pdfjs.GlobalWorkerOptions.workerSrc =
    "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.worker.min.mjs";
  const data = new Uint8Array(await file.arrayBuffer());
  const pdf = await pdfjs.getDocument({ data }).promise;
  const pages = [];

  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
    const page = await pdf.getPage(pageNumber);
    const content = await page.getTextContent();
    const lines = [];
    let previousY = null;

    content.items.forEach((item) => {
      const y = item.transform?.[5];
      if (previousY !== null && y !== previousY && lines.length)
        lines.push("\n");
      lines.push(item.str);
      if (item.hasEOL) lines.push("\n");
      previousY = y;
    });

    pages.push(
      lines
        .join(" ")
        .replace(/[ \t]+\n/g, "\n")
        .replace(/\n{3,}/g, "\n\n")
        .trim(),
    );
  }

  return pages.filter(Boolean).join("\n\n");
}

function isPdfFile(file) {
  return !!(file && /\.pdf$/i.test(file.name || ""));
}

async function openFileObj(file, handle) {
  if (!file) return;
  if (isDocxFile(file)) {
    const md = await docxToMarkdown(file);
    loadText(toMdFileName(file.name), md, null);
    setDirty(true);
  } else if (isPdfFile(file)) {
    const extracted = await pdfToText(file);

    input.value = extracted.trim().replace(/\n{3,}/g, "\n\n") + "\n";
    setDocOpen(true);
    setFileName(file.name.replace(/\.pdf$/i, "") + ".md");
    resetEditorHistory();
    render();
    setDirty(true);
    input.scrollTop = 0;
    preview.scrollTop = 0;
  } else {
    loadText(file.name, await file.text(), handle || null);
  }
}

function showModal({
  icon = "ti-alert-triangle",
  title,
  text,
  buttons,
  input: inputValue,
  placeholder,
}) {
  return new Promise((resolve) => {
    const back = document.getElementById("modal");
    const acts = document.getElementById("modal-actions");
    document.getElementById("modal-icon").innerHTML =
      '<i class="ti ' + icon + '"></i>';
    document.getElementById("modal-title").textContent = title;
    document.getElementById("modal-text").textContent = text;
    acts.innerHTML = "";
    const prevFocus = document.activeElement;

    let field = null;
    if (inputValue != null) {
      field = document.createElement("input");
      field.type = "text";
      field.className = "modal-input";
      field.value = inputValue;
      field.placeholder = placeholder || "";
      field.autocomplete = "off";
      field.spellcheck = false;
      acts.parentNode.insertBefore(field, acts);
    }

    function done(v) {
      const txt = field ? field.value : null;
      if (field) field.remove();
      back.hidden = true;
      document.removeEventListener("keydown", onKey, true);
      if (prevFocus && prevFocus.focus) prevFocus.focus();
      resolve(field ? { value: v, text: txt } : v);
    }
    function onKey(e) {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        done("cancel");
      } else if (e.key === "Enter" && field && e.target === field) {
        e.preventDefault();
        const main = acts.querySelector(".mbtn-main");
        if (main) main.click();
      }
    }
    buttons.forEach((b) => {
      const el = document.createElement("button");
      el.className = "mbtn " + (b.cls || "");
      el.innerHTML =
        (b.icon ? '<i class="ti ' + b.icon + '"></i>' : "") + "<span></span>";
      el.querySelector("span").textContent = b.label;
      el.onclick = () => done(b.value);
      acts.appendChild(el);
    });
    back.onclick = (e) => {
      if (e.target === back) done("cancel");
    };
    document.addEventListener("keydown", onKey, true);
    back.hidden = false;
    if (field) {
      field.focus();
      field.select();
    } else (acts.querySelector(".mbtn-main") || acts.firstChild).focus();
  });
}

function fsFailed(e) {
  if (e && e.name === "SecurityError") {
    fsOk = false;
    return true;
  }
  return false;
}
async function writeHandle(h, text) {
  const w = await h.createWritable();
  await w.write(text);
  await w.close();
}
function downloadFile(content, name) {
  const blob = new Blob([content], { type: "text/markdown" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

async function saveFile() {
  const text = expandImages(input.value);
  if (fsOk && fileHandle) {
    try {
      await writeHandle(fileHandle, text);
      setDirty(false);
      return true;
    } catch (e) {
      if (e.name === "AbortError" || e.name === "NotAllowedError") return false;
      console.error(e);
      alert("Хадгалж чадсангүй: " + e.message);
      return false;
    }
  }
  if (fsOk) {
    const r = await saveFileAs(true);
    if (r !== null) return r;
  }
  downloadFile(text, currentName());
  setDirty(false);
  return true;
}

async function saveFileAs(fromSave) {
  if (fsOk) {
    try {
      const h = await window.showSaveFilePicker({
        suggestedName: currentName(),
        types: MD_TYPES,
      });
      await writeHandle(h, expandImages(input.value));
      fileHandle = h;
      setFileName(h.name);
      setDirty(false);
      return true;
    } catch (e) {
      if (e.name === "AbortError") return false;
      if (!fsFailed(e)) {
        console.error(e);
        alert("Хадгалж чадсангүй: " + e.message);
        return false;
      }
      if (fromSave === true) return null;
    }
  }
  const r = await showModal({
    icon: "ti-file-plus",
    title: "Өөр нэрээр хадгалах",
    text: "Файлын нэр:",
    input: currentName(),
    buttons: [
      { label: "Цуцлах", value: "cancel" },
      {
        label: "Хадгалах",
        value: "save",
        cls: "mbtn-main",
        icon: "ti-download",
      },
    ],
  });
  if (r.value !== "save") return false;
  setFileName(normName(r.text));
  return saveFile();
}

function loadText(name, text, handle) {
  fileHandle = handle || null;
  setDocOpen(true);
  setFileName(name);
  closeImgPanel();
  input.value = stashImages(text);
  resetEditorHistory();
  render();
  setDirty(false);
  input.scrollTop = 0;
  preview.scrollTop = 0;
}

async function openFile() {
  if (dirty) {
    const c = await showModal({
      title: "Хадгалаагүй байна",
      text: "«" + currentName() + "» Файлд засвар орсон байна. Хадгалах уу?",
      buttons: [
        { label: "Буцах", value: "cancel" },
        { label: "Хадгалахгүй", value: "discard", cls: "mbtn-danger" },
        {
          label: "Хадгалах",
          value: "save",
          cls: "mbtn-main",
          icon: "ti-download",
        },
      ],
    });
    if (c === "cancel") return;
    if (c === "save" && !(await saveFile())) return;
  }
  if (fsOk) {
    try {
      const [h] = await window.showOpenFilePicker({
        types: MD_TYPES,
        multiple: false,
      });
      const f = await h.getFile();
      await openFileObj(f, h);
      return;
    } catch (e) {
      if (e.name === "AbortError") return;
      if (!fsFailed(e)) {
        console.error(e);
        alert("Файл нээж чадсангүй: " + e.message);
        return;
      }
    }
  }
  document.getElementById("file-open-input").click();
}

async function loadFile(event) {
  const f = event.target.files[0];
  event.target.value = "";
  if (!f) return;
  try {
    await openFileObj(f, null);
  } catch (e) {
    console.error(e);
    alert("Файл уншиж чадсангүй: " + e.message);
  }
}

function setDocOpen(v) {
  docOpen = v;
  document
    .querySelectorAll(
      ".toolbar .tgroup button, .ph-actions button, .file-menu [data-requires-doc]",
    )
    .forEach((b) => {
      b.disabled = !v;
    });
  updateHistoryButtons();
}

async function closeDoc() {
  if (dirty) {
    const c = await showModal({
      title: "Файлд өөрчлөлт хийсэн байна",
      text: "«" + currentName() + "» Файлын өөрчлөлтийг хадгалах уу?",
      buttons: [
        { label: "Цуцлах", value: "cancel" },
        { label: "Хадгалахгүй", value: "discard", cls: "mbtn-danger" },
        {
          label: "Хадгалах",
          value: "save",
          cls: "mbtn-main",
          icon: "ti-download",
        },
      ],
    });
    if (c === "cancel") return;
    if (c === "save" && !(await saveFile())) return;
  }
  loadText("statement.md", "");
  setDocOpen(false);
  input.focus();
}
