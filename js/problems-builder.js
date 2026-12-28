let problemDrafts = [];
let problemLogoData = "";

function setProblemLogoData(value) {
  problemLogoData = value || "";
  window.problemLogoData = problemLogoData;
  if (problemLogoData) {
    sessionStorage.setItem("problemLogoData", problemLogoData);
  } else {
    sessionStorage.removeItem("problemLogoData");
  }
}

function removeProblemLogo() {
  setProblemLogoData("");
  const input = document.getElementById("prob-logo-input");
  if (input) input.value = "";
  const preview = document.getElementById("prob-logo-preview");
  if (preview) preview.innerHTML = "";
  const removeButton = document.getElementById("prob-logo-remove");
  if (removeButton) removeButton.hidden = true;
}

function refreshProblemLogoPreview() {
  const preview = document.getElementById("prob-logo-preview");
  const removeButton = document.getElementById("prob-logo-remove");
  if (preview) {
    preview.innerHTML = problemLogoData
      ? `<img src="${problemEscapeHTML(problemLogoData)}" alt="Лого">`
      : "";
  }
  if (removeButton) removeButton.hidden = !problemLogoData;
}

function onProblemLogoSelected(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  if (!/^image\/(?:png|jpeg|webp)$/i.test(file.type)) {
    alert("Зөвхөн PNG, JPEG эсвэл WebP зургийг сонгоно уу.");
    event.target.value = "";
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    setProblemLogoData(String(reader.result || ""));
    refreshProblemLogoPreview();
  };
  reader.readAsDataURL(file);
}

function problemEscapeHTML(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function createProblemDraft(index) {
  return {
    id: `${Date.now()}-${index}-${Math.random().toString(36).slice(2)}`,
    title: "",
    timeLimit: "",
    memoryLimit: "",
    letter: String.fromCharCode(65 + index),
    content: "",
    sourceLabel: "Гараар бичих",
  };
}

function openProblemsModal() {
  const editor = document.getElementById("md-input");
  setProblemLogoData(
    sessionStorage.getItem("problemLogoData") ||
      String(window.problemLogoData || ""),
  );
  refreshProblemLogoPreview();
  const contestMatch = editor.value.match(/<!--[ \t]*contest:[\s\S]*?-->/i);
  if (contestMatch) {
    const parts = contestMatch[0]
      .replace(/^<!--[ \t]*contest:[ \t]*|[ \t]*-->$/gi, "")
      .split("|")
      .map((part) => part.trim());
    if (parts[0]) document.getElementById("prob-contest-name").value = parts[0];
    if (parts[1]) {
      const dateInput = document.getElementById("prob-contest-meta");
      dateInput.value = parts[1].replace(
        /(\d{4})\.(\d{2})\.(\d{2})/,
        "$1-$2-$3",
      );
    }
    if (parts[2])
      document.getElementById("prob-footer-template").value = parts[2];
    document.getElementById("prob-problem-label").value =
      parts[3]?.trim() || "";
  }
  problemDrafts = buildLiteralProblemCards(editor.value);
  if (!problemDrafts.length) {
    try {
      problemDrafts = splitProblemsFromMarkdown(editor.value);
    } catch (error) {
      console.error("Бодлогын modal уншиж чадсангүй:", error);
      problemDrafts = splitProblemsFallback(editor.value);
    }
  }
  if (!problemDrafts.length) problemDrafts.push(createProblemDraft(0));
  renderProblemCards();
  document.getElementById("prob-modal").hidden = false;
}

function closeProblemsModal(clearLogo = true) {
  syncProblemDraftsFromDOM();
  if (clearLogo) removeProblemLogo();
  document.getElementById("prob-modal").hidden = true;
}

function showProblemsToast(message, kind = "success") {
  let toast = document.getElementById("problems-toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "problems-toast";
    toast.className = "problems-toast";
    toast.setAttribute("role", "status");
    toast.setAttribute("aria-live", "polite");
    document.body.appendChild(toast);
  }
  toast.className = `problems-toast problems-toast-${kind}`;
  toast.innerHTML =
    `<span class="problems-toast-icon"><i class="ti ${kind === "warning" ? "ti-alert-triangle" : "ti-circle-check"}"></i></span>` +
    `<span>${problemEscapeHTML(message)}</span>`;
  toast.classList.add("show");
  window.clearTimeout(showProblemsToast.timer);
  showProblemsToast.timer = window.setTimeout(() => {
    toast.classList.remove("show");
  }, 3200);
}

function scrollProblemsToTop() {
  const editor = document.getElementById("md-input");
  const preview =
    document.getElementById("md-preview") ||
    document.getElementById("preview");
  if (editor) {
    editor.scrollTop = 0;
    editor.setSelectionRange(0, 0);
  }
  if (preview) preview.scrollTop = 0;
  if (typeof scrollToTop === "function") scrollToTop();
  window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
}

function updateProblemDraft(index, field, value) {
  const draft = problemDrafts[index];
  if (!draft) return;
  draft[field] = value;
}

function syncProblemDraftsFromDOM() {
  document.querySelectorAll("#prob-list .prob-card").forEach((card, index) => {
    const draft = problemDrafts[index];
    if (!draft) return;
    draft.title = card.querySelector(".p-title")?.value ?? draft.title;
    draft.timeLimit = card.querySelector(".p-time")?.value ?? draft.timeLimit;
    draft.memoryLimit =
      card.querySelector(".p-memory")?.value ?? draft.memoryLimit;
    draft.letter =
      card.querySelector(".p-letter")?.value.trim() || draft.letter;
    draft.content = card.querySelector(".p-content")?.value ?? draft.content;
  });
}

function addProblemCard() {
  syncProblemDraftsFromDOM();
  problemDrafts.push(createProblemDraft(problemDrafts.length));
  renderProblemCards();
  document
    .querySelector(`#prob-card-${problemDrafts.length - 1} .p-title`)
    ?.focus();
}

function removeProblemCard(index) {
  syncProblemDraftsFromDOM();
  if (problemDrafts.length <= 1) return;
  problemDrafts.splice(index, 1);
  renderProblemCards();
}

function extractProblemHeading(line) {
  const source = String(line || "").trim();
  const markdownMatch = source.match(/^#[ \t]+(.+)$/);
  if (markdownMatch) return markdownMatch[1].trim();

  const letterMatch = source.match(/^([A-ZА-ЯЁ]\.)[ \t]+(.+)$/u);
  if (letterMatch) return `${letterMatch[1]} ${letterMatch[2].trim()}`;
  return "";
}

function findProblemHeadingIndexes(lines) {
  const indexes = [];

  lines.forEach((line, index) => {
    const markdownMatch = String(line || "")
      .trim()
      .match(/^#[ \t]+(.+)$/);
    if (markdownMatch) {
      indexes.push(index);
      return;
    }

    const letterMatch = String(line || "")
      .trim()
      .match(/^([A-ZА-ЯЁ]\.)[ \t]+(.+)$/u);
    if (letterMatch) indexes.push(index);
  });

  return [...new Set(indexes)].sort((a, b) => a - b);
}

function splitProblemsFromMarkdown(markdown) {
  const source = String(markdown || "")
    .replace(HEAD_RE, "")
    .replace(FOOT_RE, "");
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const headingIndexes = findProblemHeadingIndexes(lines);

  if (!headingIndexes.length) {
    const parsed = parseProblemMarkdown(lines.join("\n"));
    return [
      {
        ...createProblemDraft(0),
        title: parsed.heading,
        timeLimit: parsed.timeLimit,
        memoryLimit: parsed.memoryLimit,
        content: parsed.content,
      },
    ];
  }

  const sectionStarts = headingIndexes.map((headingIndex, index) => {
    if (index === 0) return 0;
    let start = headingIndex;
    while (start > 0 && !lines[start - 1].trim()) start--;
    if (
      start > 0 &&
      /^[ \t]*<!--\s*problem-meta:[^\s]+\s*-->[ \t]*$/i.test(lines[start - 1])
    ) {
      start--;
    }
    return start;
  });

  return headingIndexes.map((headingIndex, index) => {
    const sectionStart = sectionStarts[index];
    const sectionEnd = sectionStarts[index + 1] ?? lines.length;
    const directTitle = extractProblemHeading(lines[headingIndex]);
    const parsed = parseProblemMarkdown(
      lines.slice(sectionStart, sectionEnd).join("\n"),
    );
    return {
      ...createProblemDraft(index),
      title: directTitle || parsed.heading,
      timeLimit: parsed.timeLimit,
      memoryLimit: parsed.memoryLimit,
      content: parsed.content,
    };
  });
}

function problemMetadataKey(label) {
  const normalized = label
    .replace(/\*\*|__/g, "")
    .replace(/^\s*(?:[-*]\s*)/, "")
    .trim()
    .toLowerCase();
  if (
    /^(?:хугацаа(?:ны хязгаар)?|time(?: limit)?|execution time)$/.test(
      normalized,
    )
  ) {
    return "timeLimit";
  }
  if (
    /^(?:санах ой(?:н хязгаар)?|memory(?: limit)?|memory limit)$/.test(
      normalized,
    )
  ) {
    return "memoryLimit";
  }
  return "";
}

function parseProblemMarkdown(markdown) {
  const lines = String(markdown || "")
    .replace(/\r\n?/g, "\n")
    .split("\n");
  const h1Index = findProblemHeadingIndexes(lines)[0] ?? -1;
  const heading = h1Index >= 0 ? extractProblemHeading(lines[h1Index]) : "";
  const metadata = { timeLimit: "", memoryLimit: "" };
  const metadataMarker = markdown.match(
    /^[ \t]*<!--\s*problem-meta:([^\s]+)\s*-->[ \t]*$/im,
  );
  if (metadataMarker) {
    try {
      const saved = JSON.parse(decodeURIComponent(metadataMarker[1]));
      metadata.timeLimit = String(saved.timeLimit || "").trim();
      metadata.memoryLimit = String(saved.memoryLimit || "").trim();
    } catch (error) {
      console.error("Бодлогын metadata уншиж чадсангүй:", error);
    }
  }
  const body = [];

  for (let index = 0; index < lines.length; index++) {
    const line = lines[index];
    if (index === h1Index) continue;
    if (/^[ \t]*<!--\s*problem-meta:[^\s]+\s*-->[ \t]*$/i.test(line)) {
      continue;
    }
    const normalized = line
      .trim()
      .replace(/^>\s?/, "")
      .replace(/^[-*+]\s+/, "")
      .replace(/[*_]/g, "")
      .replace(/[()]/g, "")
      .trim();

    if (/^\|.*\|$/.test(normalized)) {
      const tableLines = [];
      while (index < lines.length && /^\s*\|.*\|\s*$/.test(lines[index])) {
        tableLines.push(lines[index++]);
      }
      index--;

      const rows = tableLines.map((tableLine) =>
        tableLine
          .trim()
          .replace(/^\|/, "")
          .replace(/\|$/, "")
          .split("|")
          .map((cell) => cell.trim()),
      );
      let consumed = false;
      const separatorIndex = rows.findIndex((row) =>
        row.every((cell) => /^:?-{3,}:?$/.test(cell)),
      );
      if (separatorIndex > 0 && rows[separatorIndex + 1]) {
        const headers = rows[separatorIndex - 1];
        const values = rows[separatorIndex + 1];
        headers.forEach((header, cellIndex) => {
          const key = problemMetadataKey(header);
          if (
            key &&
            values[cellIndex] &&
            !problemMetadataKey(values[cellIndex])
          ) {
            metadata[key] = values[cellIndex];
            consumed = true;
          }
        });
        if (consumed) {
          body.push(...tableLines.slice(0, separatorIndex - 1));
          body.push(...tableLines.slice(separatorIndex + 2));
        }
      }

      if (!consumed) {
        const recognizedRows = new Set();
        for (const tableLine of tableLines) {
          const cells = tableLine
            .trim()
            .replace(/^\|/, "")
            .replace(/\|$/, "")
            .split("|")
            .map((cell) => cell.trim());
          let rowRecognized = false;
          cells.forEach((cell, cellIndex) => {
            const colon = cell.match(/^(.+?)\s*[:：]\s*(.+)$/);
            const key = problemMetadataKey(colon ? colon[1] : cell);
            if (!key) return;
            const value = colon
              ? colon[2].trim()
              : (cells[cellIndex + 1] || "").trim();
            if (value && !problemMetadataKey(value)) {
              metadata[key] = value;
              rowRecognized = true;
            }
          });
          if (rowRecognized) recognizedRows.add(tableLine);
        }
        if (recognizedRows.size) {
          body.push(
            ...tableLines.filter((tableLine) => {
              if (recognizedRows.has(tableLine)) return false;
              const cells = tableLine
                .trim()
                .replace(/^\|/, "")
                .replace(/\|$/, "")
                .split("|")
                .map((cell) => cell.trim());
              return !cells.every((cell) => /^:?-{3,}:?$/.test(cell));
            }),
          );
        } else {
          body.push(...tableLines);
        }
      }
      continue;
    }

    const segments = normalized.split(/\s*[·;,]\s*/);
    const remainder = [];
    let recognized = false;
    for (const segment of segments) {
      const match = segment.match(/^(.+?)\s*[:：]\s*(.+)$/);
      const key = match ? problemMetadataKey(match[1]) : "";
      if (key) {
        metadata[key] = match[2].trim();
        recognized = true;
      } else {
        remainder.push(segment);
      }
    }
    if (remainder.some((segment) => segment.trim())) {
      body.push(...(recognized ? remainder : [line]));
    }
  }

  return {
    heading,
    timeLimit: metadata.timeLimit,
    memoryLimit: metadata.memoryLimit,
    content: body
      .join("\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim(),
  };
}

function splitProblemsFallback(markdown) {
  const lines = String(markdown || "")
    .replace(/\r\n?/g, "\n")
    .split("\n");
  const headingIndexes = findProblemHeadingIndexes(lines);
  if (!headingIndexes.length) {
    return [
      {
        ...createProblemDraft(0),
        title: "",
        content: String(markdown || "").trim(),
      },
    ];
  }

  return headingIndexes.map((headingIndex, index) => {
    const end = headingIndexes[index + 1] ?? lines.length;
    const title = extractProblemHeading(lines[headingIndex]);
    const content = lines
      .slice(headingIndex + 1, end)
      .join("\n")
      .trim();
    return {
      ...createProblemDraft(index),
      title,
      content,
    };
  });
}

function normalizeProblemHeadings(markdown) {
  let fence = null;

  return String(markdown || "")
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => {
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
        return line;
      }

      if (fence) return line;

      const markdownH1 = line.match(/^ {0,3}#[ \t]+(.+)$/);
      if (markdownH1) return `# ${markdownH1[1].trim()}`;

      const letterHeading = line.trim().match(/^([A-ZА-ЯЁ]\.)\s+(.+)$/u);
      return letterHeading
        ? `# ${letterHeading[1]} ${letterHeading[2].trim()}`
        : line;
    })
    .join("\n");
}

function buildLiteralProblemCards(markdown) {
  const source = String(markdown || "")
    .replace(HEAD_RE, "")
    .replace(FOOT_RE, "")
    .replace(/\r\n?/g, "\n");
  const lines = source.split("\n");
  const headings = [];

  lines.forEach((line, index) => {
    const markdownMatch = line.match(/^ {0,3}#[ \t]+(.+)$/);
    const letterMatch = line.trim().match(/^([A-ZА-ЯЁ]\.)[ \t]+(.+)$/u);
    if (markdownMatch) {
      headings.push({ index, title: markdownMatch[1].trim() });
    } else if (letterMatch) {
      headings.push({
        index,
        title: `${letterMatch[1]} ${letterMatch[2].trim()}`,
      });
    }
  });

  if (!headings.length) return [];

  return headings.map((heading, index) => {
    const end = headings[index + 1]?.index ?? lines.length;
    const section = [
      `# ${heading.title}`,
      ...lines.slice(heading.index + 1, end),
    ].join("\n");
    const parsed = parseProblemMarkdown(section);
    const letterMatch = lines
      .slice(Math.max(0, heading.index - 3), heading.index)
      .join("\n")
      .match(/<!--[ \t]*problem-letter:[ \t]*([^\s-]+)[ \t]*-->/i);
    return {
      ...createProblemDraft(index),
      letter: letterMatch?.[1].trim() || String.fromCharCode(65 + index),
      title: heading.title,
      timeLimit: parsed.timeLimit,
      memoryLimit: parsed.memoryLimit,
      content: parsed.content,
    };
  });
}

async function onProblemsFileSelected(event) {
  const file = event.target.files?.[0];
  event.target.value = "";
  if (!file) return;

  try {
    let markdown;
    if (typeof isDocxFile === "function" && isDocxFile(file)) {
      markdown = await docxToMarkdown(file);
    } else if (typeof isPdfFile === "function" && isPdfFile(file)) {
      markdown = await pdfToText(file);
    } else {
      markdown = await file.text();
    }
    problemDrafts = buildLiteralProblemCards(markdown);
    if (!problemDrafts.length)
      problemDrafts = splitProblemsFromMarkdown(markdown);
    document.getElementById("prob-file-name").textContent =
      `Файл: ${file.name} · ${problemDrafts.length} бодлого`;
    renderProblemCards();
  } catch (error) {
    console.error("Бодлогын файл уншихад алдаа гарлаа:", error);
    alert("Файл уншихад алдаа гарлаа: " + (error?.message || error));
  }
}

function normalizeProblemContent(markdown) {
  const lines = String(markdown || "")
    .replace(/\r\n?/g, "\n")
    .split("\n");
  const out = [];
  let inTable = false;

  lines.forEach((line) => {
    const tableLine = /^[ \t]*\|.*\|[ \t]*$/.test(line);
    if (tableLine) {
      if (!inTable && out.length && out[out.length - 1].trim()) {
        out.push("");
      }
      out.push(line);
      inTable = true;
      return;
    }
    if (inTable) {
      if (line.trim()) out.push("");
      inTable = false;
    }
    if (
      /^ {0,3}#{1,6}[ \t]+/.test(line) &&
      out.length &&
      out[out.length - 1].trim()
    ) {
      out.push("");
    }
    out.push(line);
  });

  return out
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function renderProblemCards() {
  const list = document.getElementById("prob-list");
  list.replaceChildren();

  problemDrafts.forEach((draft, index) => {
    const card = document.createElement("section");
    card.className = "prob-card";
    card.id = `prob-card-${index}`;
    card.innerHTML = `
      <div class="prob-card-top">
        <span>Бодлого ${problemEscapeHTML(draft.letter || String.fromCharCode(65 + index))}</span>
        ${
          problemDrafts.length > 1
            ? `<button type="button" class="ph-btn ph-btn-close" onclick="removeProblemCard(${index})" title="Бодлого устгах"><i class="ti ti-trash"></i></button>`
            : ""
        }
      </div>
      <div class="prob-grid-4">
        <label class="prob-field">Гарчиг (H1)
          <input class="p-title" value="${problemEscapeHTML(draft.title)}" oninput="updateProblemDraft(${index}, 'title', this.value)" placeholder="Файлын # гарчиг автоматаар танигдана">
        </label>
        <label class="prob-field">Хугацаа
          <input class="p-time" value="${problemEscapeHTML(draft.timeLimit)}" oninput="updateProblemDraft(${index}, 'timeLimit', this.value)" placeholder="Жишээ: 1 сек">
        </label>
        <label class="prob-field">Санах ой
          <input class="p-memory" value="${problemEscapeHTML(draft.memoryLimit)}" oninput="updateProblemDraft(${index}, 'memoryLimit', this.value)" placeholder="Жишээ: 256 МБ">
        </label>
        <label class="prob-field">Даалгавар
          <input class="p-letter" value="${problemEscapeHTML(draft.letter || String.fromCharCode(65 + index))}" oninput="updateProblemDraft(${index}, 'letter', this.value)" placeholder="A">
        </label>
      </div>
    `;
    list.appendChild(card);
  });
}

function buildSingleProblemMarkdown(draft, index) {
  const parsed = parseProblemMarkdown(draft.content);
  const title = (draft.title || "").trim() || parsed.heading;
  const timeLimit = (draft.timeLimit || parsed.timeLimit || "").trim();
  const memoryLimit = (draft.memoryLimit || parsed.memoryLimit || "").trim();
  const details = [];
  if (timeLimit) details.push(`**Хугацаа:** ${timeLimit}`);
  if (memoryLimit) details.push(`**Санах ой:** ${memoryLimit}`);

  const letter = (draft.letter || String.fromCharCode(65 + index)).trim();
  const normalizedContent = normalizeProblemContent(parsed.content);
  return [
    `<!-- problem-letter: ${letter} -->`,
    `# ${title || `Бодлого ${index + 1}`}`,
    details.length ? `> ${details.join(" · ")}` : "",
    normalizedContent,
  ]
    .filter(Boolean)
    .join("\n\n");
}

function applyProblemsToEditor() {
  syncProblemDraftsFromDOM();
  const currentCardCount = problemDrafts.length;
  if (!problemDrafts.length) return;

  const missingHeadingIndex = problemDrafts.findIndex((draft) => {
    const parsed = parseProblemMarkdown(draft.content);
    return !parsed.heading && !draft.title.trim();
  });

  const pageSections = problemDrafts.map(buildSingleProblemMarkdown);
  const combined = pageSections.join("\n\n<!-- pagebreak -->\n\n") + "\n";
  const editor = document.getElementById("md-input");
  const contestName =
    document.getElementById("prob-contest-name")?.value.trim() ||
    "Mongolian Intercollegiate Programming Contest";
  const contestDate =
    document.getElementById("prob-contest-meta")?.value.trim() || "2026-12-27";
  const contestMeta = /^(\d{4})-(\d{2})-(\d{2})$/.test(contestDate)
    ? contestDate.replace(/-/g, ".")
    : contestDate;
  const problemLabel =
    document.getElementById("prob-problem-label")?.value.trim() || "";
  let footerTemplate =
    document.getElementById("prob-footer-template")?.value.trim() || "";
  if (!problemLabel) {
    footerTemplate = footerTemplate
      .replace(/^Бодлого\s+/, "")
      .trim();
  } else if (!footerTemplate) {
    footerTemplate = `${problemLabel} {letter}: {title}`;
  }
  const header = `<!-- header: ${contestName} · ${contestMeta} -->`;
  const contest = `<!-- contest: ${contestName} | ${contestMeta} | ${footerTemplate} | ${problemLabel} -->`;
  const footer = editor.value.match(FOOT_RE)?.[0].trim() || "";
  const metadata = [header, contest, footer].filter(Boolean).join("\n");

  if (typeof closeImgPanel === "function") closeImgPanel();
  if (typeof setDocOpen === "function") setDocOpen(true);
  editor.value = (metadata ? `${metadata}\n\n` : "") + combined;
  if (typeof recordEditorHistory === "function") recordEditorHistory();
  if (typeof render === "function") render();
  if (typeof setDirty === "function") setDirty(true);
  closeProblemsModal(false);
  editor.focus();
  scrollProblemsToTop();
  showProblemsToast(
    `${problemDrafts.length} бодлого амжилттай орууллаа.`,
  );
  if (missingHeadingIndex !== -1) {
    showProblemsToast(
      `Бодлого ${missingHeadingIndex + 1}-д # H1 гарчиг одоогоор алга байна. Засварлах цонхонд гарчиг болох мөрийн урд # нэмэхэд тухайн бодлогын хугацаа, санах ой гарчгийн доор автоматаар гарна.`,
      "warning",
    );
  }
}
