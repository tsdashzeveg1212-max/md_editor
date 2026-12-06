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
    description: "Markdown",
    accept: { "text/markdown": [".md", ".markdown", ".txt"] },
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
      loadText(f.name, await f.text(), h);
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

function loadFile(event) {
  const f = event.target.files[0];
  if (!f) return;
  const reader = new FileReader();
  reader.onload = (e) => loadText(f.name, e.target.result);
  reader.readAsText(f, "utf-8");
  event.target.value = "";
}

function setDocOpen(v) {
  docOpen = v;
  document
    .querySelectorAll(
      '.toolbar .tgroup button, .ph-actions button:not([onclick="openFile()"])',
    )
    .forEach((b) => {
      b.disabled = !v;
    });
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
