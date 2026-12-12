(() => {
  "use strict";

  const STORAGE_KEY = "ai-application-notes:v2";
  const THEME_KEY = "ai-application-notes:theme";
  const palette = ["#2c6b62", "#ef6d46", "#33867a", "#735d9e", "#c66d8a", "#5b8e58", "#52677d", "#b48a3c"];
  const seedNotes = window.AI_NOTES_SEED || [];

  const elements = {
    appShell: document.getElementById("appShell"),
    sidebar: document.getElementById("sidebar"),
    notesGrid: document.getElementById("notesGrid"),
    emptyState: document.getElementById("emptyState"),
    searchInput: document.getElementById("searchInput"),
    categoryNav: document.getElementById("categoryNav"),
    allCount: document.getElementById("allCount"),
    favoriteCount: document.getElementById("favoriteCount"),
    statNotes: document.getElementById("statNotes"),
    statCategories: document.getElementById("statCategories"),
    statRead: document.getElementById("statRead"),
    statTags: document.getElementById("statTags"),
    collectionKicker: document.getElementById("collectionKicker"),
    collectionTitle: document.getElementById("collectionTitle"),
    resultCount: document.getElementById("resultCount"),
    activeFilters: document.getElementById("activeFilters"),
    sortSelect: document.getElementById("sortSelect"),
    reader: document.getElementById("reader"),
    readerArticle: document.getElementById("readerArticle"),
    favoriteReader: document.getElementById("favoriteReader"),
    drawerBackdrop: document.getElementById("drawerBackdrop"),
    noteDialog: document.getElementById("noteDialog"),
    noteForm: document.getElementById("noteForm"),
    dialogTitle: document.getElementById("dialogTitle"),
    editNoteId: document.getElementById("editNoteId"),
    noteTitle: document.getElementById("noteTitle"),
    noteCategory: document.getElementById("noteCategory"),
    noteTags: document.getElementById("noteTags"),
    noteContent: document.getElementById("noteContent"),
    categoryOptions: document.getElementById("categoryOptions"),
    fileInput: document.getElementById("fileInput"),
    themeLabel: document.getElementById("themeLabel"),
    toast: document.getElementById("toast")
  };

  const state = {
    notes: [],
    favorites: new Set(),
    read: new Set(),
    recent: [],
    view: "all",
    category: null,
    search: "",
    sort: "curated",
    activeId: null
  };

  let toastTimer = null;

  function cloneSeed() {
    return JSON.parse(JSON.stringify(seedNotes));
  }

  function safeStorageGet(key) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  function safeStorageSet(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch {
      showToast("当前浏览器禁止本地存储，修改可能无法保留。");
    }
  }

  function loadState() {
    const fallback = {
      notes: cloneSeed(),
      favorites: [],
      read: [],
      recent: []
    };

    let stored = null;
    try {
      stored = JSON.parse(safeStorageGet(STORAGE_KEY) || "null");
    } catch {
      stored = null;
    }

    const data = stored && Array.isArray(stored.notes) && stored.notes.length ? stored : fallback;
    state.notes = data.notes;
    state.favorites = new Set(Array.isArray(data.favorites) ? data.favorites : []);
    state.read = new Set(Array.isArray(data.read) ? data.read : []);
    state.recent = Array.isArray(data.recent) ? data.recent : [];
    sanitizeState();
  }

  function sanitizeState() {
    const ids = new Set(state.notes.map((note) => note.id));
    state.favorites = new Set([...state.favorites].filter((id) => ids.has(id)));
    state.read = new Set([...state.read].filter((id) => ids.has(id)));
    state.recent = state.recent.filter((id) => ids.has(id));
  }

  function saveState() {
    safeStorageSet(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        notes: state.notes,
        favorites: [...state.favorites],
        read: [...state.read],
        recent: state.recent
      })
    );
  }

  function escapeHtml(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function normalize(value) {
    return String(value || "")
      .toLocaleLowerCase("zh-CN")
      .replace(/\s+/g, " ")
      .trim();
  }

  function hashString(value) {
    let hash = 0;
    for (let index = 0; index < value.length; index += 1) {
      hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
    }
    return hash;
  }

  function accentFor(note) {
    if (/^#[0-9a-f]{6}$/i.test(note.accent || "")) return note.accent;
    return palette[hashString(note.category || note.title || "note") % palette.length];
  }

  function formatDate(value) {
    if (!value) return "未记录";
    const parts = String(value).split("-");
    if (parts.length !== 3) return value;
    return `${parts[0]}年${Number(parts[1])}月${Number(parts[2])}日`;
  }

  function getCategories() {
    const counts = new Map();
    state.notes.forEach((note) => {
      const category = note.category || "未分类";
      counts.set(category, (counts.get(category) || 0) + 1);
    });
    return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "zh-CN"));
  }

  function getAllTags() {
    const tags = new Set();
    state.notes.forEach((note) => {
      (note.tags || []).forEach((tag) => tags.add(tag));
    });
    return tags;
  }

  function searchableText(note) {
    return normalize(
      [note.title, note.summary, note.category, ...(note.tags || []), note.content]
        .filter(Boolean)
        .join(" ")
    );
  }

  function getVisibleNotes() {
    const query = normalize(state.search);
    let notes = state.notes.filter((note) => {
      if (state.category && note.category !== state.category) return false;
      if (state.view === "favorites" && !state.favorites.has(note.id)) return false;
      if (state.view === "recent" && !state.recent.includes(note.id)) return false;
      if (query && !searchableText(note).includes(query)) return false;
      return true;
    });

    notes = notes.slice().sort((a, b) => {
      if (state.sort === "title") {
        return a.title.localeCompare(b.title, "zh-CN");
      }
      if (state.sort === "readTime") {
        return (a.readTime || 0) - (b.readTime || 0);
      }
      if (state.sort === "curated") {
        return (a.order ?? 999) - (b.order ?? 999);
      }
      if (state.view === "recent") {
        return state.recent.indexOf(a.id) - state.recent.indexOf(b.id);
      }
      return String(b.updated || "").localeCompare(String(a.updated || ""));
    });
    return notes;
  }

  function renderNavigation() {
    elements.allCount.textContent = state.notes.length;
    elements.favoriteCount.textContent = state.favorites.size;
    elements.categoryNav.innerHTML = "";

    getCategories().forEach(([category, count]) => {
      const categoryNote = state.notes.find((note) => note.category === category);
      const accent = categoryNote ? accentFor(categoryNote) : palette[hashString(category) % palette.length];
      const button = document.createElement("button");
      button.type = "button";
      button.className = `category-item${state.category === category ? " active" : ""}`;
      button.dataset.category = category;
      button.innerHTML = `
        <span class="category-dot" style="--dot:${accent}"></span>
        <span>${escapeHtml(category)}</span>
        <span class="nav-count">${count}</span>
      `;
      elements.categoryNav.appendChild(button);
    });

    elements.categoryOptions.innerHTML = getCategories()
      .map(([category]) => `<option value="${escapeHtml(category)}"></option>`)
      .join("");

    document.querySelectorAll(".primary-nav .nav-item").forEach((button) => {
      button.classList.toggle("active", !state.category && button.dataset.view === state.view);
    });
  }

  function renderStats() {
    elements.statNotes.textContent = state.notes.length;
    elements.statCategories.textContent = getCategories().length;
    elements.statRead.textContent = state.read.size;
    elements.statTags.textContent = getAllTags().size;
  }

  function titleForCurrentView() {
    if (state.category) return state.category;
    if (state.view === "favorites") return "我的收藏";
    if (state.view === "recent") return "最近阅读";
    return "全部笔记";
  }

  function kickerForCurrentView() {
    if (state.category) return "TOPIC COLLECTION";
    if (state.view === "favorites") return "SAVED FOR LATER";
    if (state.view === "recent") return "READING HISTORY";
    return "CURATED COLLECTION";
  }

  function renderFilters() {
    elements.activeFilters.innerHTML = "";
    const filters = [];
    if (state.category) filters.push(["分类", state.category, "category"]);
    if (state.search) filters.push(["搜索", state.search, "search"]);
    if (state.view !== "all" && !state.category) {
      filters.push([state.view === "favorites" ? "收藏" : "最近阅读", "", "view"]);
    }

    filters.forEach(([label, value, type]) => {
      const pill = document.createElement("span");
      pill.className = "filter-pill";
      pill.innerHTML = `${escapeHtml(label)}${value ? `：${escapeHtml(value)}` : ""} <button type="button" data-clear-filter="${type}" aria-label="清除筛选">×</button>`;
      elements.activeFilters.appendChild(pill);
    });
  }

  function renderNotes() {
    const notes = getVisibleNotes();
    elements.notesGrid.innerHTML = "";
    elements.emptyState.hidden = notes.length > 0;
    elements.notesGrid.hidden = notes.length === 0;
    elements.resultCount.textContent = `${notes.length} 篇`;
    elements.collectionTitle.textContent = titleForCurrentView();
    elements.collectionKicker.textContent = kickerForCurrentView();

    notes.forEach((note) => {
      const card = document.createElement("article");
      const accent = accentFor(note);
      const isFavorite = state.favorites.has(note.id);
      const isRead = state.read.has(note.id);
      card.className = `note-card${isRead ? " visited" : ""}`;
      card.style.setProperty("--card-accent", accent);
      card.dataset.noteId = note.id;
      card.tabIndex = 0;
      card.setAttribute("role", "button");
      card.setAttribute("aria-label", `打开笔记：${note.title}`);
      card.innerHTML = `
        <div class="note-card-top">
          <span class="note-category">${escapeHtml(note.category || "未分类")}</span>
          <button class="favorite-button${isFavorite ? " active" : ""}" type="button" data-favorite="${escapeHtml(note.id)}" aria-label="${isFavorite ? "取消收藏" : "收藏"}">${isFavorite ? "★" : "☆"}</button>
        </div>
        <h3>${escapeHtml(note.title)}</h3>
        <p>${escapeHtml(note.summary || "")}</p>
        <div class="note-card-tags">
          ${(note.tags || []).slice(0, 3).map((tag) => `<span class="note-card-tag">${escapeHtml(tag)}</span>`).join("")}
        </div>
        <div class="note-card-meta">
          <span>${Number(note.readTime || 3)} 分钟</span>
          <span>${escapeHtml(note.updated || "")}</span>
          <span class="read-state">${isRead ? "已读" : "未读"}</span>
        </div>
      `;
      elements.notesGrid.appendChild(card);
    });
  }

  function renderAll() {
    sanitizeState();
    renderNavigation();
    renderStats();
    renderFilters();
    renderNotes();
  }

  function renderInline(text) {
    let html = escapeHtml(text);
    html = html.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|mailto:[^\s)]+|#note=[^\s)]+)\)/g, (match, label, url) => {
      const external = /^(https?:|mailto:)/i.test(url);
      return `<a href="${url}"${external ? ' target="_blank" rel="noreferrer"' : ""}>${label}</a>`;
    });
    html = html.replace(/`([^`]+)`/g, "<code>$1</code>");
    html = html.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    html = html.replace(/~~([^~]+)~~/g, "<del>$1</del>");
    return html;
  }

  function renderMarkdown(markdown) {
    const lines = String(markdown || "").replaceAll("\r", "").split("\n");
    const output = [];
    let paragraph = [];
    let listType = null;
    let listItems = [];
    let quoteLines = [];
    let inCode = false;
    let codeLines = [];
    let codeLanguage = "";

    const flushParagraph = () => {
      if (!paragraph.length) return;
      output.push(`<p>${paragraph.map(renderInline).join("<br>")}</p>`);
      paragraph = [];
    };

    const flushList = () => {
      if (!listType) return;
      const items = listItems
        .map((item) => {
          const checkbox = item.match(/^\[([ xX])\]\s+(.*)$/);
          if (checkbox) {
            const checked = checkbox[1].toLowerCase() === "x" ? " checked" : "";
            return `<li class="task-item"><input type="checkbox" disabled${checked}> ${renderInline(checkbox[2])}</li>`;
          }
          return `<li>${renderInline(item)}</li>`;
        })
        .join("");
      output.push(`<${listType}>${items}</${listType}>`);
      listType = null;
      listItems = [];
    };

    const flushQuote = () => {
      if (!quoteLines.length) return;
      output.push(`<blockquote><p>${quoteLines.map(renderInline).join("<br>")}</p></blockquote>`);
      quoteLines = [];
    };

    const flushAll = () => {
      flushParagraph();
      flushList();
      flushQuote();
    };

    for (let index = 0; index < lines.length; index += 1) {
      const line = lines[index];
      const trimmed = line.trim();

      if (inCode) {
        if (/^```/.test(trimmed)) {
          output.push(`<pre><code class="language-${escapeHtml(codeLanguage)}">${escapeHtml(codeLines.join("\n"))}</code></pre>`);
          inCode = false;
          codeLines = [];
          codeLanguage = "";
        } else {
          codeLines.push(line);
        }
        continue;
      }

      if (/^```/.test(trimmed)) {
        flushAll();
        inCode = true;
        codeLanguage = trimmed.slice(3).trim();
        continue;
      }

      if (!trimmed) {
        flushAll();
        continue;
      }

      if (/^###\s+/.test(trimmed)) {
        flushAll();
        output.push(`<h3>${renderInline(trimmed.replace(/^###\s+/, ""))}</h3>`);
        continue;
      }

      if (/^##\s+/.test(trimmed)) {
        flushAll();
        output.push(`<h2>${renderInline(trimmed.replace(/^##\s+/, ""))}</h2>`);
        continue;
      }

      if (/^#\s+/.test(trimmed)) {
        flushAll();
        output.push(`<h2>${renderInline(trimmed.replace(/^#\s+/, ""))}</h2>`);
        continue;
      }

      if (/^---+$/.test(trimmed)) {
        flushAll();
        output.push("<hr>");
        continue;
      }

      if (/^>\s?/.test(trimmed)) {
        flushParagraph();
        flushList();
        quoteLines.push(trimmed.replace(/^>\s?/, ""));
        continue;
      }
      flushQuote();

      if (/^[-*]\s+/.test(trimmed)) {
        flushParagraph();
        if (listType !== "ul") flushList();
        listType = "ul";
        listItems.push(trimmed.replace(/^[-*]\s+/, ""));
        continue;
      }

      if (/^\d+\.\s+/.test(trimmed)) {
        flushParagraph();
        if (listType !== "ol") flushList();
        listType = "ol";
        listItems.push(trimmed.replace(/^\d+\.\s+/, ""));
        continue;
      }
      flushList();

      if (trimmed.includes("|") && index + 1 < lines.length) {
        const separator = lines[index + 1].trim();
        if (/^\|?[\s:|-]+\|[\s:|-]*\|?$/.test(separator) && separator.includes("-")) {
          flushParagraph();
          const parseRow = (row) =>
            row
              .trim()
              .replace(/^\|/, "")
              .replace(/\|$/, "")
              .split("|")
              .map((cell) => cell.trim());
          const headers = parseRow(trimmed);
          index += 2;
          const rows = [];
          while (index < lines.length && lines[index].includes("|") && lines[index].trim()) {
            rows.push(parseRow(lines[index]));
            index += 1;
          }
          index -= 1;
          output.push(
            `<table><thead><tr>${headers.map((cell) => `<th>${renderInline(cell)}</th>`).join("")}</tr></thead><tbody>${rows
              .map((row) => `<tr>${row.map((cell) => `<td>${renderInline(cell)}</td>`).join("")}</tr>`)
              .join("")}</tbody></table>`
          );
          continue;
        }
      }

      paragraph.push(trimmed);
    }

    if (inCode) {
      output.push(`<pre><code class="language-${escapeHtml(codeLanguage)}">${escapeHtml(codeLines.join("\n"))}</code></pre>`);
    }
    flushAll();
    return output.join("");
  }

  function openNote(id, options = {}) {
    const note = state.notes.find((item) => item.id === id);
    if (!note) {
      showToast("笔记不存在或已被删除。");
      return;
    }

    state.activeId = id;
    state.read.add(id);
    state.recent = [id, ...state.recent.filter((item) => item !== id)].slice(0, 30);
    saveState();
    renderStats();
    renderNotes();

    const accent = accentFor(note);
    const isFavorite = state.favorites.has(id);
    elements.reader.style.setProperty("--reader-accent", accent);
    elements.readerArticle.innerHTML = `
      <div class="reader-kicker">
        <span class="note-category">${escapeHtml(note.category || "未分类")}</span>
        <span>${escapeHtml(note.updated || "")}</span>
      </div>
      <h1>${escapeHtml(note.title)}</h1>
      <p class="reader-summary">${escapeHtml(note.summary || "")}</p>
      <div class="reader-meta">
        <span>约 ${Number(note.readTime || 3)} 分钟阅读</span>
        <span>${state.read.has(id) ? "已加入阅读记录" : "未读"}</span>
        <span>${new Date().toLocaleDateString("zh-CN")} 打开</span>
        ${note.sourceUrl ? `<a class="source-link" href="${escapeHtml(note.sourceUrl)}" target="_blank" rel="noreferrer">查看仓库源文件 ↗</a>` : ""}
      </div>
      <div class="reader-tags">${(note.tags || []).map((tag) => `<span class="reader-tag">${escapeHtml(tag)}</span>`).join("")}</div>
      <div class="markdown">${renderMarkdown(note.content)}</div>
    `;
    elements.favoriteReader.classList.toggle("active", isFavorite);
    elements.favoriteReader.innerHTML = `<span>${isFavorite ? "★" : "☆"}</span> ${isFavorite ? "已收藏" : "收藏"}`;
    elements.reader.classList.add("open");
    elements.reader.setAttribute("aria-hidden", "false");
    elements.drawerBackdrop.classList.add("show");
    elements.readerArticle.scrollTop = 0;
    document.body.classList.add("reader-open");

    if (!options.keepHash) {
      const hash = `#note=${encodeURIComponent(id)}`;
      if (location.hash !== hash) history.replaceState(null, "", hash);
    }
  }

  function closeReader(options = {}) {
    state.activeId = null;
    elements.reader.classList.remove("open");
    elements.reader.setAttribute("aria-hidden", "true");
    elements.drawerBackdrop.classList.remove("show");
    document.body.classList.remove("reader-open");
    if (!options.keepHash && location.hash.startsWith("#note=")) {
      history.replaceState(null, "", location.pathname + location.search);
    }
  }

  function toggleFavorite(id) {
    if (!id) return;
    if (state.favorites.has(id)) {
      state.favorites.delete(id);
      showToast("已取消收藏");
    } else {
      state.favorites.add(id);
      showToast("已加入收藏");
    }
    saveState();
    renderNavigation();
    renderStats();
    renderNotes();
    if (state.activeId === id) {
      const active = state.favorites.has(id);
      elements.favoriteReader.classList.toggle("active", active);
      elements.favoriteReader.innerHTML = `<span>${active ? "★" : "☆"}</span> ${active ? "已收藏" : "收藏"}`;
    }
  }

  function createSummary(content) {
    const plain = String(content || "")
      .replace(/```[\s\S]*?```/g, " ")
      .replace(/[#>*_`|[\]-]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    return plain.length > 105 ? `${plain.slice(0, 105)}…` : plain || "暂无摘要";
  }

  function estimateReadTime(content) {
    const length = String(content || "").replace(/\s+/g, "").length;
    return Math.max(3, Math.ceil(length / 650));
  }

  function todayIso() {
    const date = new Date();
    const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
    return local.toISOString().slice(0, 10);
  }

  function showNoteDialog(note = null) {
    elements.noteForm.reset();
    elements.editNoteId.value = note ? note.id : "";
    elements.dialogTitle.textContent = note ? "编辑笔记" : "新建笔记";
    elements.noteTitle.value = note ? note.title : "";
    elements.noteCategory.value = note ? note.category : "";
    elements.noteTags.value = note ? (note.tags || []).join(", ") : "";
    elements.noteContent.value = note ? note.content : "";
    elements.noteDialog.showModal();
    requestAnimationFrame(() => elements.noteTitle.focus());
  }

  function handleNoteSubmit(event) {
    event.preventDefault();
    const submitter = event.submitter;
    if (submitter && submitter.value === "cancel") {
      elements.noteDialog.close();
      return;
    }
    if (!elements.noteForm.reportValidity()) return;

    const id = elements.editNoteId.value;
    const title = elements.noteTitle.value.trim();
    const category = elements.noteCategory.value.trim();
    const content = elements.noteContent.value.trim();
    const tags = elements.noteTags.value
      .split(/[,，]/)
      .map((tag) => tag.trim())
      .filter(Boolean)
      .slice(0, 8);

    if (!title || !category || !content) {
      showToast("请填写标题、分类和正文。");
      return;
    }

    if (id) {
      const note = state.notes.find((item) => item.id === id);
      if (!note) return;
      Object.assign(note, {
        title,
        category,
        tags,
        content,
        summary: createSummary(content),
        readTime: estimateReadTime(content),
        updated: todayIso()
      });
      showToast("笔记已更新");
    } else {
      state.notes.unshift({
        id: `note-${Date.now()}`,
        title,
        category,
        tags,
        content,
        summary: createSummary(content),
        readTime: estimateReadTime(content),
        updated: todayIso(),
        accent: palette[hashString(category) % palette.length]
      });
      showToast("新笔记已保存");
    }

    saveState();
    elements.noteDialog.close();
    renderAll();
    const openedId = id || state.notes[0].id;
    openNote(openedId);
  }

  function editActiveNote() {
    const note = state.notes.find((item) => item.id === state.activeId);
    if (note) showNoteDialog(note);
  }

  function parseFrontMatter(text) {
    const metadata = {};
    let body = text;
    if (text.startsWith("---")) {
      const end = text.indexOf("\n---", 3);
      if (end !== -1) {
        const block = text.slice(3, end).trim();
        body = text.slice(end + 4).trimStart();
        block.split(/\r?\n/).forEach((line) => {
          const match = line.match(/^([A-Za-z_-]+):\s*(.*)$/);
          if (match) metadata[match[1].toLowerCase()] = match[2].replace(/^["']|["']$/g, "");
        });
      }
    }
    return { metadata, body };
  }

  async function importMarkdownFiles(files) {
    const imported = [];
    for (const file of files) {
      try {
        const text = await file.text();
        const parsed = parseFrontMatter(text);
        const heading = parsed.body.match(/^#\s+(.+)$/m);
        const title = parsed.metadata.title || (heading ? heading[1].trim() : file.name.replace(/\.(md|markdown|txt)$/i, ""));
        const category = parsed.metadata.category || parsed.metadata.topic || "导入笔记";
        const tags = parsed.metadata.tags
          ? parsed.metadata.tags.split(/[,，]/).map((tag) => tag.trim()).filter(Boolean)
          : ["Markdown", "导入"];
        const content = parsed.body.replace(/^#\s+.+\n?/, "");
        imported.push({
          id: `import-${Date.now()}-${imported.length}`,
          title,
          category,
          tags,
          content,
          summary: createSummary(content),
          readTime: estimateReadTime(content),
          updated: todayIso(),
          accent: palette[hashString(category) % palette.length]
        });
      } catch {
        showToast(`无法读取文件：${file.name}`);
      }
    }

    if (imported.length) {
      state.notes = [...imported, ...state.notes];
      saveState();
      renderAll();
      showToast(`已导入 ${imported.length} 篇 Markdown 笔记`);
    }
    elements.fileInput.value = "";
  }

  function exportBackup() {
    const payload = {
      app: "AI 应用笔记",
      version: 1,
      exportedAt: new Date().toISOString(),
      notes: state.notes,
      favorites: [...state.favorites],
      read: [...state.read],
      recent: state.recent
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `ai-notes-backup-${todayIso()}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(link.href);
    showToast("备份文件已导出");
  }

  function resetNotes() {
    const confirmed = window.confirm("恢复示例会覆盖当前浏览器中的笔记、收藏和阅读记录。是否继续？");
    if (!confirmed) return;
    state.notes = cloneSeed();
    state.favorites.clear();
    state.read.clear();
    state.recent = [];
    state.category = null;
    state.view = "all";
    state.search = "";
    elements.searchInput.value = "";
    closeReader();
    saveState();
    renderAll();
    showToast("已恢复内置示例笔记");
  }

  function clearFilter(type) {
    if (type === "category") state.category = null;
    if (type === "search") {
      state.search = "";
      elements.searchInput.value = "";
    }
    if (type === "view") state.view = "all";
    renderAll();
  }

  function showToast(message) {
    clearTimeout(toastTimer);
    elements.toast.textContent = message;
    elements.toast.classList.add("show");
    toastTimer = setTimeout(() => elements.toast.classList.remove("show"), 2400);
  }

  async function copyActiveLink() {
    if (!state.activeId) return;
    const url = `${location.href.split("#")[0]}#note=${encodeURIComponent(state.activeId)}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast("笔记链接已复制");
    } catch {
      const helper = document.createElement("textarea");
      helper.value = url;
      document.body.appendChild(helper);
      helper.select();
      document.execCommand("copy");
      helper.remove();
      showToast("笔记链接已复制");
    }
  }

  function setTheme(theme) {
    document.documentElement.dataset.theme = theme;
    elements.themeLabel.textContent = theme === "dark" ? "切换日间模式" : "切换夜间模式";
    safeStorageSet(THEME_KEY, theme);
  }

  function initializeTheme() {
    const saved = safeStorageGet(THEME_KEY);
    const preferred = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    setTheme(saved || preferred);
  }

  function bindEvents() {
    document.querySelectorAll(".primary-nav .nav-item").forEach((button) => {
      button.addEventListener("click", () => {
        state.view = button.dataset.view;
        state.category = null;
        renderAll();
        elements.sidebar.classList.remove("open");
      });
    });

    elements.categoryNav.addEventListener("click", (event) => {
      const button = event.target.closest("[data-category]");
      if (!button) return;
      state.category = state.category === button.dataset.category ? null : button.dataset.category;
      state.view = "all";
      renderAll();
      elements.sidebar.classList.remove("open");
    });

    elements.searchInput.addEventListener("input", () => {
      state.search = elements.searchInput.value.trim();
      renderFilters();
      renderNotes();
    });

    elements.sortSelect.addEventListener("change", () => {
      state.sort = elements.sortSelect.value;
      renderNotes();
    });

    elements.activeFilters.addEventListener("click", (event) => {
      const button = event.target.closest("[data-clear-filter]");
      if (button) clearFilter(button.dataset.clearFilter);
    });

    elements.notesGrid.addEventListener("click", (event) => {
      const favorite = event.target.closest("[data-favorite]");
      if (favorite) {
        event.stopPropagation();
        toggleFavorite(favorite.dataset.favorite);
        return;
      }
      const card = event.target.closest("[data-note-id]");
      if (card) openNote(card.dataset.noteId);
    });

    elements.notesGrid.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      const card = event.target.closest("[data-note-id]");
      if (!card) return;
      event.preventDefault();
      openNote(card.dataset.noteId);
    });

    document.getElementById("closeReader").addEventListener("click", () => closeReader());
    elements.drawerBackdrop.addEventListener("click", () => {
      closeReader();
      elements.sidebar.classList.remove("open");
    });
    elements.favoriteReader.addEventListener("click", () => toggleFavorite(state.activeId));
    document.getElementById("editReader").addEventListener("click", editActiveNote);
    document.getElementById("copyLink").addEventListener("click", copyActiveLink);
    document.getElementById("printReader").addEventListener("click", () => window.print());

    document.getElementById("newNoteButton").addEventListener("click", () => showNoteDialog());
    elements.noteForm.addEventListener("submit", handleNoteSubmit);
    document.getElementById("resetButton").addEventListener("click", resetNotes);
    document.getElementById("exportButton").addEventListener("click", exportBackup);
    document.getElementById("importButton").addEventListener("click", () => elements.fileInput.click());
    elements.fileInput.addEventListener("change", () => importMarkdownFiles([...elements.fileInput.files]));
    document.getElementById("clearCategory").addEventListener("click", () => clearFilter("category"));

    document.getElementById("emptyReset").addEventListener("click", () => {
      state.category = null;
      state.view = "all";
      state.search = "";
      elements.searchInput.value = "";
      renderAll();
    });

    document.getElementById("startReading").addEventListener("click", () => {
      const first = getVisibleNotes()[0] || state.notes[0];
      if (first) openNote(first.id);
    });

    document.getElementById("randomNoteButton").addEventListener("click", () => {
      const note = state.notes[Math.floor(Math.random() * state.notes.length)];
      if (note) openNote(note.id);
    });

    document.getElementById("themeToggle").addEventListener("click", () => {
      setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
    });

    document.getElementById("menuButton").addEventListener("click", () => {
      elements.sidebar.classList.toggle("open");
      elements.drawerBackdrop.classList.toggle("show", elements.sidebar.classList.contains("open"));
    });

    document.addEventListener("keydown", (event) => {
      const typing = ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName);
      if (event.key === "Escape") {
        if (elements.noteDialog.open) return;
        closeReader();
        elements.sidebar.classList.remove("open");
        elements.drawerBackdrop.classList.remove("show");
        return;
      }
      if (typing || elements.noteDialog.open) return;
      if (event.key === "/") {
        event.preventDefault();
        elements.searchInput.focus();
      }
      if (event.key.toLowerCase() === "n") {
        event.preventDefault();
        showNoteDialog();
      }
    });

    window.addEventListener("hashchange", () => {
      openNoteFromHash();
    });
  }

  function openNoteFromHash() {
    if (!location.hash.startsWith("#note=")) return;
    const id = decodeURIComponent(location.hash.slice(6));
    if (state.notes.some((note) => note.id === id)) {
      openNote(id, { keepHash: true });
    }
  }

  initializeTheme();
  loadState();
  bindEvents();
  renderAll();
  openNoteFromHash();
})();
