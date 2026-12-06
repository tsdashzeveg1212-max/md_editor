// Зураг хадгалах, шахах болон хэмжээ/ороолт тохируулах самбар
const imageStore = {};
let imgCounter = 0;
const IMG_MAX_DIM = 1280;
const IMG_QUALITY = 0.82;

function shrinkImage(dataURI) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      let w = img.width,
        h = img.height;
      const scale = Math.min(1, IMG_MAX_DIM / Math.max(w, h));
      w = Math.round(w * scale);
      h = Math.round(h * scale);
      const cv = document.createElement("canvas");
      cv.width = w;
      cv.height = h;
      const ctx = cv.getContext("2d");
      ctx.drawImage(img, 0, 0, w, h);
      let hasAlpha = false;
      try {
        const d = ctx.getImageData(0, 0, w, h).data;
        for (let i = 3; i < d.length; i += 4) {
          if (d[i] < 255) {
            hasAlpha = true;
            break;
          }
        }
      } catch (e) {}
      let out;
      if (hasAlpha) {
        out = cv.toDataURL("image/png");
      } else {
        const c2 = document.createElement("canvas");
        c2.width = w;
        c2.height = h;
        const x2 = c2.getContext("2d");
        x2.fillStyle = "#fff";
        x2.fillRect(0, 0, w, h);
        x2.drawImage(cv, 0, 0);
        out = c2.toDataURL("image/jpeg", IMG_QUALITY);
      }
      resolve(out.length < dataURI.length ? out : dataURI);
    };
    img.onerror = () => resolve(dataURI);
    img.src = dataURI;
  });
}

function addImage(dataURI) {
  imgCounter++;
  imageStore[imgCounter] = dataURI;
  return "img:" + imgCounter;
}
function expandImages(text) {
  return text.replace(/\]\(img:(\d+)\)/g, (m, id) =>
    imageStore[id] ? "](" + imageStore[id] + ")" : m,
  );
}
function stashImages(text) {
  return text.replace(/\]\((data:[^)]+)\)/g, (m, uri) => {
    imgCounter++;
    imageStore[imgCounter] = uri;
    return "](img:" + imgCounter + ")";
  });
}
async function placeImage(dataURI) {
  const small = await shrinkImage(dataURI);
  return addImage(small);
}

const SIZE_RE = /^(\d+%?)?(?:x(\d+))?$/i;
function parseAlt(alt) {
  const parts = (alt || "").split("|");
  const r = { name: parts.shift(), w: "", h: "", align: "" };
  for (const p of parts) {
    const s = p.trim().toLowerCase();
    if (!s) continue;
    if (s === "left" || s === "right" || s === "center") {
      r.align = s;
      continue;
    }
    const m = s.match(SIZE_RE);
    if (m) {
      r.w = m[1] || "";
      r.h = m[2] || "";
    }
  }
  return r;
}
function buildAlt(r) {
  let s = r.name;
  if (r.w || r.h) s += "|" + (r.w || "") + (r.h ? "x" + r.h : "");
  if (r.align) s += "|" + r.align;
  return s;
}
function decorateImages() {
  preview.querySelectorAll("img").forEach((img, i) => {
    const r = parseAlt(img.getAttribute("alt"));
    img.alt = r.name.trim();
    img.dataset.idx = i;
    img.title = "Хэмжээ, байрлалыг тохируулна";
    if (r.w) img.style.width = /%$/.test(r.w) ? r.w : r.w + "px";
    if (r.h) img.style.height = r.h + "px";
    if (r.align) img.classList.add("img-" + r.align);
  });
}

const IMG_MD = /!\[([^\]\n]*)\]\(([^)\s]*)((?:\s+"[^"\n]*")?)\)/g;
function sourceImages(text) {
  const masked = text
    .replace(/^(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1[ \t]*$/gm, (m) =>
      m.replace(/[^\n]/g, " "),
    )
    .replace(/`[^`\n]+`/g, (m) => " ".repeat(m.length));
  const out = [];
  IMG_MD.lastIndex = 0;
  let m;
  while ((m = IMG_MD.exec(masked)))
    out.push({ start: m.index, end: m.index + m[0].length });
  return out;
}
function readSourceImage(idx) {
  const it = sourceImages(input.value)[idx];
  if (!it) return null;
  const raw = input.value.slice(it.start, it.end);
  const m = raw.match(/^!\[([^\]\n]*)\]\(([^)\s]*)((?:\s+"[^"\n]*")?)\)$/);
  return m ? { it, raw, alt: m[1], url: m[2], title: m[3] } : null;
}
function updateImage(idx, patch) {
  const s = readSourceImage(idx);
  if (!s) return;
  const r = Object.assign(parseAlt(s.alt), patch);
  const next = "![" + buildAlt(r) + "](" + s.url + s.title + ")";
  if (next === s.raw) return;
  input.setRangeText(next, s.it.start, s.it.end, "preserve");
  changed();
}

// Зургийн самбарын удирдлага
const ip = document.getElementById("imgpanel");
const ipW = document.getElementById("ip-w");
const ipH = document.getElementById("ip-h");
let ipIdx = -1;

function currentImg() {
  return preview.querySelector('img[data-idx="' + ipIdx + '"]');
}
function openImgPanel(idx) {
  ipIdx = idx;
  ip.hidden = false;
  refreshImgPanel();
}
function closeImgPanel() {
  ip.hidden = true;
  ipIdx = -1;
  preview
    .querySelectorAll("img.is-selected")
    .forEach((x) => x.classList.remove("is-selected"));
}
function refreshImgPanel() {
  if (ipIdx < 0) return;
  const img = currentImg();
  const s = readSourceImage(ipIdx);
  if (!img || !s || panePreview.classList.contains("is-hidden")) {
    closeImgPanel();
    return;
  }
  preview
    .querySelectorAll("img.is-selected")
    .forEach((x) => x.classList.remove("is-selected"));
  img.classList.add("is-selected");
  const r = parseAlt(s.alt);
  if (document.activeElement !== ipW) ipW.value = r.w;
  if (document.activeElement !== ipH) ipH.value = r.h;
  ip.querySelectorAll(".ip-wrap button").forEach((b) =>
    b.classList.toggle("active", b.dataset.a === r.align),
  );
  positionImgPanel(img);
}
function positionImgPanel(img) {
  const r = img.getBoundingClientRect();
  const pw = ip.offsetWidth,
    ph = ip.offsetHeight;
  let top = r.bottom + 10;
  if (top + ph > window.innerHeight - 10) top = r.top - ph - 10;
  top = Math.min(Math.max(10, top), window.innerHeight - ph - 10);
  let left = Math.min(Math.max(10, r.left), window.innerWidth - pw - 10);
  ip.style.top = top + "px";
  ip.style.left = left + "px";
}

function insImage() {
  document.getElementById("img-input").click();
}
function insImageFile(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    const alt = file.name.replace(/\.[^.]+$/, "").replace(/[|\]]/g, " ");
    placeImage(e.target.result).then((ref) =>
      insertAtCursor("\n![" + alt + "](" + ref + ")\n"),
    );
  };
  reader.readAsDataURL(file);
  event.target.value = "";
}
