const STORAGE_KEY = "idea-log-entries";
const CATEGORY_LABELS = {
  diary: "日记",
  idea: "想法",
  poem: "诗集",
  other: "其他",
};

const entryList = document.querySelector("#entryList");
const categoryButtons = document.querySelectorAll("[data-category]");
const toggleFiltersButton = document.querySelector("#toggleFilters");
const filterPanel = document.querySelector("#filterPanel");
const monthFilter = document.querySelector("#monthFilter");
const categoryFilter = document.querySelector("#categoryFilter");
const wordFilter = document.querySelector("#wordFilter");
const clearFiltersButton = document.querySelector("#clearFilters");
const template = document.querySelector("#entryTemplate");

let entries = loadEntries();
let filters = {
  month: "all",
  category: "all",
  words: "all",
};

function loadEntries() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveEntries() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
}

function formatDate(value) {
  return new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function formatMonth(value) {
  return new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "long",
  }).format(new Date(value));
}

function getMonthKey(value) {
  return value.slice(0, 7);
}

function countWords(text) {
  const chineseCharacters = text.match(/[\u4e00-\u9fff]/g) || [];
  const otherWords = text
    .replace(/[\u4e00-\u9fff]/g, " ")
    .trim()
    .match(/[A-Za-z0-9]+(?:[-'][A-Za-z0-9]+)*/g) || [];

  return chineseCharacters.length + otherWords.length;
}

function getFilteredEntries() {
  return entries.filter((entry) => {
    const wordCount = countWords(entry.text);
    const category = entry.category || "other";
    const monthMatches = filters.month === "all" || getMonthKey(entry.date) === filters.month;
    const categoryMatches = filters.category === "all" || category === filters.category;

    if (!monthMatches || !categoryMatches) {
      return false;
    }

    if (filters.words === "all") {
      return true;
    }

    const [min, max] = filters.words.split("-").map(Number);
    return wordCount >= min && wordCount <= max;
  });
}

function syncMonthOptions() {
  const selectedMonth = monthFilter.value;
  const months = [...new Set(entries.map((entry) => getMonthKey(entry.date)))].sort().reverse();

  monthFilter.replaceChildren(new Option("全部月份", "all"));
  months.forEach((month) => {
    monthFilter.append(new Option(formatMonth(`${month}-01T00:00:00`), month));
  });

  monthFilter.value = months.includes(selectedMonth) ? selectedMonth : "all";
  filters.month = monthFilter.value;
}

function clearActiveFilters() {
  filters = { month: "all", category: "all", words: "all" };
  monthFilter.value = "all";
  categoryFilter.value = "all";
  wordFilter.value = "all";
}

function createEntry(category = "other") {
  const entry = {
    id: crypto.randomUUID(),
    date: new Date().toISOString(),
    category,
    text: "",
  };

  entries = [entry, ...entries];
  saveEntries();
  syncMonthOptions();
  clearActiveFilters();
  renderEntries(entry.id);
}

function deleteEntry(id) {
  entries = entries.filter((entry) => entry.id !== id);
  saveEntries();
  syncMonthOptions();
  renderEntries();
}

function updateEntry(id, text) {
  entries = entries.map((entry) => (entry.id === id ? { ...entry, text } : entry));
  saveEntries();
}

function renderEntries(focusId) {
  entryList.replaceChildren();
  const visibleEntries = getFilteredEntries();

  if (entries.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = "点右上角的 +，留下第一条想法。";
    entryList.append(empty);
    return;
  }

  if (visibleEntries.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = "没有符合筛选的想法。";
    entryList.append(empty);
    return;
  }

  visibleEntries.forEach((entry) => {
    const node = template.content.firstElementChild.cloneNode(true);
    const time = node.querySelector("time");
    const categoryTag = node.querySelector(".category-tag");
    const textarea = node.querySelector("textarea");
    const wordCount = node.querySelector(".word-count");
    const deleteButton = node.querySelector(".delete-button");

    time.dateTime = entry.date;
    time.textContent = formatDate(entry.date);
    categoryTag.textContent = CATEGORY_LABELS[entry.category || "other"];
    textarea.value = entry.text;
    wordCount.textContent = `${countWords(entry.text)} 字`;
    textarea.addEventListener("input", () => {
      const currentCount = countWords(textarea.value);
      wordCount.textContent = `${currentCount} 字`;
      updateEntry(entry.id, textarea.value);

      if (filters.words !== "all" && !getFilteredEntries().some((item) => item.id === entry.id)) {
        renderEntries();
      }
    });
    deleteButton.addEventListener("click", () => deleteEntry(entry.id));

    entryList.append(node);

    if (entry.id === focusId) {
      requestAnimationFrame(() => textarea.focus());
    }
  });
}

categoryButtons.forEach((button) => {
  button.addEventListener("click", () => createEntry(button.dataset.category));
});

toggleFiltersButton.addEventListener("click", () => {
  const isOpen = filterPanel.hidden;

  filterPanel.hidden = !isOpen;
  toggleFiltersButton.classList.toggle("is-active", isOpen);
  toggleFiltersButton.setAttribute("aria-expanded", String(isOpen));
});

monthFilter.addEventListener("change", () => {
  filters.month = monthFilter.value;
  renderEntries();
});

categoryFilter.addEventListener("change", () => {
  filters.category = categoryFilter.value;
  renderEntries();
});

wordFilter.addEventListener("change", () => {
  filters.words = wordFilter.value;
  renderEntries();
});

clearFiltersButton.addEventListener("click", () => {
  clearActiveFilters();
  renderEntries();
});

syncMonthOptions();
renderEntries();
