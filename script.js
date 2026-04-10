import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm'

const SUPABASE_URL = "https://xfcbyrjsrjnvdszzwdkd.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_wR2ZY6bsP-ispmi39Oy7Rg_krnnMFmI";

const STORAGE_KEY = "studyChecklistState_v1";
const MEMO_STORAGE_KEY = "studyMemoState_v1";

const memoGroups = [
  { id: "april", title: "4월", weeks: ["2주", "3주", "4주", "5주"] },
  { id: "may", title: "5월", weeks: ["1주", "2주", "3주", "4주"] },
  { id: "june", title: "6월", weeks: ["1주", "2주", "3주"] }
];

const subjects = [
  {
    id: "history",
    shortTitle: "한국사",
    type: "이론 + 기출 관리",
    title: "한국사",
    sections: [
      { id: "theory", title: "한국사 이론", mode: "list", rowSize: 3, items: ["1회독", "2회독", "3회독"] },
      { id: "klct", title: "한능검 기출", mode: "list", rowSize: 3, items: ["1회독", "2회독", "3회독"] },
      {
        id: "past",
        title: "한국사 기출",
        mode: "rounds",
        rounds: [
          { title: "1회독", items: createYearLabels() },
          { title: "2회독", items: createYearLabels() },
          { title: "3회독", items: createYearLabels() }
        ]
      }
    ]
  },
  {
    id: "admin-law",
    shortTitle: "행정법",
    type: "이론 + 기출 관리",
    title: "행정법",
    sections: [
      { id: "theory", title: "행정법 이론", mode: "list", rowSize: 3, items: ["1회독", "2회독", "3회독"] },
      {
        id: "past",
        title: "행정법 기출",
        mode: "rounds",
        rounds: [
          { title: "1회독", items: createYearLabels() },
          { title: "2회독", items: createYearLabels() },
          { title: "3회독", items: createYearLabels() }
        ]
      }
    ]
  },
  {
    id: "public-admin",
    shortTitle: "행정학",
    type: "이론 + 기출 관리",
    title: "행정학",
    sections: [
      { id: "theory", title: "행정학 이론", mode: "list", rowSize: 3, items: ["1회독", "2회독", "3회독"] },
      { id: "theme", title: "행정학 9급테마", mode: "list", rowSize: 8, items: Array.from({ length: 8 }, (_, index) => `${index + 1}단원`) },
      {
        id: "past",
        title: "행정학 기출",
        mode: "rounds",
        rounds: [
          { title: "1회독", items: createYearLabels() },
          { title: "2회독", items: createYearLabels() },
          { title: "3회독", items: createYearLabels() }
        ]
      }
    ]
  },
  {
    id: "english-grammar",
    shortTitle: "영어",
    type: "개념 체크",
    title: "영어 문법",
    cardClass: "subject-card--tall",
    sections: [
      {
        id: "grammar",
        title: "영어 문법",
        mode: "list",
        rowSize: 10,
        items: [
          "품사", "동사", "전치사", "시제", "태", "조동사", "가정법", "명사", "대명사", "관사",
          "형용사", "부사", "비교", "부정사", "동명사", "분사", "접속사", "관계사", "강조도치", "일치"
        ]
      }
    ]
  },
  {
    id: "korean-half",
    shortTitle: "국어",
    type: "회차 체크",
    title: "국어 하프모의고사",
    cardClass: "subject-card--tall",
    sections: [
      { id: "half", title: "국어 하프모의고사", mode: "list", rowSize: 10, items: Array.from({ length: 20 }, (_, index) => `${index + 1}회`) }
    ]
  }
];

const state = loadState();
const memoState = loadMemoState();

const elements = {
  container: document.getElementById("subjects-container"),
  memoContainer: document.getElementById("memo-container"),
  subjectTemplate: document.getElementById("subject-template"),
  roundGridTemplate: document.getElementById("round-grid-template"),
  listTemplate: document.getElementById("list-template"),
  memoTemplate: document.getElementById("memo-template"),
  summaryStats: document.getElementById("summary-stats")
};

const hasSupabaseConfig = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
const supabase = hasSupabaseConfig
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

let saveQueue = Promise.resolve();
let memoSaveQueue = Promise.resolve();
let saveTimer = null;
let memoSaveTimer = null;

init();

async function init() {
  render();
  renderMemos();

  if (hasSupabaseConfig) {
    await hydrateFromSupabase();
  }
}

function createYearLabels() {
  return [
    "지19", "지20", "지21", "지22", "지23",
    "지24", "지25", "국19", "국20", "국21",
    "국22", "국23", "국24", "국25", "국26"
  ];
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch (error) {
    console.warn("저장된 체크 상태를 불러오지 못했습니다.", error);
    return {};
  }
}

function loadMemoState() {
  try {
    const raw = localStorage.getItem(MEMO_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch (error) {
    console.warn("저장된 메모를 불러오지 못했습니다.", error);
    return {};
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  scheduleSupabaseStateSync();
}

function saveMemoState() {
  localStorage.setItem(MEMO_STORAGE_KEY, JSON.stringify(memoState));
  scheduleSupabaseMemoSync();
}

function render() {
  elements.container.innerHTML = "";

  subjects.forEach((subject) => {
    const subjectNode = elements.subjectTemplate.content.firstElementChild.cloneNode(true);
    subjectNode.dataset.subjectId = subject.id;
    if (subject.cardClass) {
      subjectNode.classList.add(subject.cardClass);
    }

    subjectNode.querySelector(".subject-type").textContent = subject.type;
    subjectNode.querySelector(".subject-title").textContent = subject.title;

    const subjectBody = subjectNode.querySelector(".subject-body");
    const stats = getSubjectStats(subject);

    subject.sections.forEach((section) => {
      if (section.mode === "rounds") {
        section.rounds.forEach((round, roundIndex) => {
          const roundNode = elements.roundGridTemplate.content.firstElementChild.cloneNode(true);
          roundNode.querySelector(".round-grid-title").textContent = `${section.title} · ${round.title}`;
          roundNode.querySelector(".round-grid-caption").textContent = `${round.items.length}개`;

          const grid = roundNode.querySelector(".round-grid");
          appendRoundRows({
            grid,
            subjectId: subject.id,
            sectionId: section.id,
            roundIndex,
            items: round.items
          });

          subjectBody.appendChild(roundNode);
        });
        return;
      }

      const listNode = elements.listTemplate.content.firstElementChild.cloneNode(true);
      listNode.querySelector(".round-grid-title").textContent = section.title;
      listNode.querySelector(".round-grid-caption").textContent = `${section.items.length}개`;

      const list = listNode.querySelector(".topic-list");
      appendListRows({
        list,
        subjectId: subject.id,
        sectionId: section.id,
        rowSize: section.rowSize || section.items.length,
        items: section.items
      });

      subjectBody.appendChild(listNode);
    });

    updateSubjectNode(subjectNode, stats);
    elements.container.appendChild(subjectNode);
  });

  updateOverallSummary();
}

function renderMemos() {
  elements.memoContainer.innerHTML = "";

  memoGroups.forEach((group) => {
    const memoNode = elements.memoTemplate.content.firstElementChild.cloneNode(true);
    memoNode.querySelector(".memo-card-title").textContent = group.title;

    const rows = memoNode.querySelector(".memo-rows");
    group.weeks.forEach((week) => {
      const row = document.createElement("label");
      row.className = "memo-row";

      const weekLabel = document.createElement("span");
      weekLabel.className = "memo-week";
      weekLabel.textContent = week;

      const input = document.createElement("textarea");
      input.className = "memo-input";
      input.rows = 2;
      input.placeholder = `${week} 목표 메모`;
      input.value = memoState[group.id]?.[week] || "";
      input.addEventListener("input", (event) => {
        updateMemo(group.id, week, event.target.value);
      });

      row.append(weekLabel, input);
      rows.appendChild(row);
    });

    elements.memoContainer.appendChild(memoNode);
  });
}

function createCheckButton({ subjectId, itemKey, label }) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "check-button";
  button.dataset.subjectId = subjectId;
  button.dataset.itemKey = itemKey;
  button.textContent = label;
  button.setAttribute("aria-pressed", isChecked(subjectId, itemKey) ? "true" : "false");

  syncButtonState(button, isChecked(subjectId, itemKey));

  button.addEventListener("click", () => {
    toggleItem(subjectId, itemKey);
  });

  return button;
}

function appendRoundRows({ grid, subjectId, sectionId, roundIndex, items }) {
  const localItems = [];
  const nationalItems = [];
  const miscItems = [];

  items.forEach((label, itemIndex) => {
    const entry = { label, itemIndex };
    if (label.startsWith("지")) {
      localItems.push(entry);
      return;
    }
    if (label.startsWith("국")) {
      nationalItems.push(entry);
      return;
    }
    miscItems.push(entry);
  });

  [localItems, nationalItems, miscItems].forEach((group) => {
    if (group.length === 0) {
      return;
    }

    const row = document.createElement("div");
    row.className = "round-grid-row";
    row.style.setProperty("--row-columns", group.length);

    group.forEach(({ label, itemIndex }) => {
      const button = createCheckButton({
        subjectId,
        itemKey: `${sectionId}-${roundIndex}-${itemIndex}`,
        label
      });
      row.appendChild(button);
    });

    grid.appendChild(row);
  });
}

function appendListRows({ list, subjectId, sectionId, rowSize, items }) {
  for (let start = 0; start < items.length; start += rowSize) {
    const rowItems = items.slice(start, start + rowSize);
    const row = document.createElement("div");
    row.className = "topic-row";
    row.style.setProperty("--row-columns", rowItems.length);

    rowItems.forEach((label, offset) => {
      const itemIndex = start + offset;
      const item = document.createElement("article");
      item.className = "topic-item";

      const main = document.createElement("div");
      main.className = "topic-main";

      const toggle = createCheckButton({
        subjectId,
        itemKey: `${sectionId}-${itemIndex}`,
        label
      });
      toggle.classList.add("topic-toggle");

      main.append(toggle);
      item.append(main);
      row.appendChild(item);
    });

    list.appendChild(row);
  }
}

function isChecked(subjectId, itemKey) {
  return Boolean(state[subjectId]?.[itemKey]);
}

function toggleItem(subjectId, itemKey) {
  if (!state[subjectId]) {
    state[subjectId] = {};
  }

  if (state[subjectId][itemKey]) {
    delete state[subjectId][itemKey];
  } else {
    state[subjectId][itemKey] = true;
  }

  if (Object.keys(state[subjectId]).length === 0) {
    delete state[subjectId];
  }

  saveState();
  syncSubject(subjectId);
  updateOverallSummary();
}

function syncSubject(subjectId) {
  const subject = subjects.find((entry) => entry.id === subjectId);
  const subjectNode = document.querySelector(`[data-subject-id="${subjectId}"]`);

  if (!subject || !subjectNode) {
    return;
  }

  subjectNode.querySelectorAll(".check-button").forEach((button) => {
    const checked = isChecked(subjectId, button.dataset.itemKey);
    syncButtonState(button, checked);
  });

  updateSubjectNode(subjectNode, getSubjectStats(subject));
}

function syncButtonState(button, checked) {
  button.classList.toggle("is-checked", checked);
  button.setAttribute("aria-pressed", checked ? "true" : "false");
}

function getSubjectStats(subject) {
  const total = subject.sections.reduce((sum, section) => {
    if (section.mode === "rounds") {
      return sum + section.rounds.reduce((roundSum, round) => roundSum + round.items.length, 0);
    }

    return sum + section.items.length;
  }, 0);

  const completed = Object.keys(state[subject.id] || {}).length;
  return { completed, total, percent: total === 0 ? 0 : Math.round((completed / total) * 100) };
}

function updateSubjectNode(subjectNode, stats) {
  subjectNode.querySelector(".subject-percent").textContent = `${stats.percent}%`;
  subjectNode.querySelector(".subject-count").textContent = `${stats.completed} / ${stats.total}`;
  subjectNode.querySelector(".progress-fill").style.width = `${stats.percent}%`;
}

function updateOverallSummary() {
  elements.summaryStats.innerHTML = "";

  const overall = subjects.reduce((accumulator, subject) => {
    const stats = getSubjectStats(subject);
    accumulator.completed += stats.completed;
    accumulator.total += stats.total;
    return accumulator;
  }, { completed: 0, total: 0 });

  const overallCard = document.createElement("div");
  overallCard.className = "summary-highlight";

  const overallLabel = document.createElement("span");
  overallLabel.textContent = "전체";

  const overallPercent = document.createElement("strong");
  overallPercent.textContent = `${overall.total === 0 ? 0 : Math.round((overall.completed / overall.total) * 100)}%`;

  const overallCount = document.createElement("small");
  overallCount.className = "summary-count";
  overallCount.textContent = `${overall.completed} / ${overall.total}`;

  overallCard.append(overallLabel, overallPercent, overallCount);
  elements.summaryStats.appendChild(overallCard);

  subjects.forEach((subject) => {
    const stats = getSubjectStats(subject);
    const statCard = document.createElement("div");

    const label = document.createElement("span");
    label.textContent = subject.shortTitle;

    const percent = document.createElement("strong");
    percent.textContent = `${stats.percent}%`;

    const count = document.createElement("small");
    count.className = "summary-count";
    count.textContent = `${stats.completed} / ${stats.total}`;

    statCard.append(label, percent, count);
    elements.summaryStats.appendChild(statCard);
  });
}

function updateMemo(groupId, week, value) {
  if (!memoState[groupId]) {
    memoState[groupId] = {};
  }

  memoState[groupId][week] = value;
  saveMemoState();
}

function flattenStateToRows() {
  const rows = [];

  Object.entries(state).forEach(([subjectId, items]) => {
    Object.keys(items).forEach((itemKey) => {
      rows.push({
        id: `${subjectId}__${itemKey}`,
        done: true,
        updated_at: new Date().toISOString()
      });
    });
  });

  return rows;
}

function rebuildStateFromRows(rows) {
  const nextState = {};

  rows.forEach((row) => {
    if (!row.done) return;

    const separatorIndex = row.id.indexOf("__");
    if (separatorIndex === -1) return;

    const subjectId = row.id.slice(0, separatorIndex);
    const itemKey = row.id.slice(separatorIndex + 2);

    if (!nextState[subjectId]) {
      nextState[subjectId] = {};
    }

    nextState[subjectId][itemKey] = true;
  });

  Object.keys(state).forEach((key) => delete state[key]);
  Object.assign(state, nextState);

  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function flattenMemosToRows() {
  const rows = [];

  Object.entries(memoState).forEach(([groupId, weeks]) => {
    Object.entries(weeks).forEach(([week, content]) => {
      rows.push({
        group_id: groupId,
        week,
        content: content ?? "",
        updated_at: new Date().toISOString()
      });
    });
  });

  return rows;
}

function rebuildMemoStateFromRows(rows) {
  const nextMemoState = {};

  rows.forEach((row) => {
    if (!nextMemoState[row.group_id]) {
      nextMemoState[row.group_id] = {};
    }
    nextMemoState[row.group_id][row.week] = row.content ?? "";
  });

  Object.keys(memoState).forEach((key) => delete memoState[key]);
  Object.assign(memoState, nextMemoState);

  localStorage.setItem(MEMO_STORAGE_KEY, JSON.stringify(memoState));
}

async function hydrateFromSupabase() {
  try {
    const [{ data: taskRows, error: taskError }, { data: memoRows, error: memoError }] = await Promise.all([
      supabase.from("tasks").select("id, done, updated_at"),
      supabase.from("memos").select("group_id, week, content, updated_at")
    ]);

    if (taskError) {
      console.error("Supabase tasks 불러오기 실패:", taskError);
    } else if (taskRows) {
      rebuildStateFromRows(taskRows);
      render();
    }

    if (memoError) {
      console.error("Supabase memos 불러오기 실패:", memoError);
    } else if (memoRows) {
      rebuildMemoStateFromRows(memoRows);
      renderMemos();
    }
  } catch (error) {
    console.error("Supabase 동기화 중 오류:", error);
  }
}

function scheduleSupabaseStateSync() {
  if (!hasSupabaseConfig) return;

  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveQueue = saveQueue.then(syncStateToSupabase).catch((error) => {
      console.error("tasks 동기화 실패:", error);
    });
  }, 250);
}

function scheduleSupabaseMemoSync() {
  if (!hasSupabaseConfig) return;

  clearTimeout(memoSaveTimer);
  memoSaveTimer = setTimeout(() => {
    memoSaveQueue = memoSaveQueue.then(syncMemosToSupabase).catch((error) => {
      console.error("memos 동기화 실패:", error);
    });
  }, 400);
}

async function syncStateToSupabase() {
  const rows = flattenStateToRows();

  const { error: deleteError } = await supabase
    .from("tasks")
    .delete()
    .neq("id", "__never_match__");

  if (deleteError) {
    throw deleteError;
  }

  if (rows.length === 0) return;

  const { error: upsertError } = await supabase
    .from("tasks")
    .upsert(rows, { onConflict: "id" });

  if (upsertError) {
    throw upsertError;
  }
}

async function syncMemosToSupabase() {
  const rows = flattenMemosToRows();

  const { error: deleteError } = await supabase
    .from("memos")
    .delete()
    .neq("group_id", "__never_match__");

  if (deleteError) {
    throw deleteError;
  }

  if (rows.length === 0) return;

  const { error: upsertError } = await supabase
    .from("memos")
    .upsert(rows, { onConflict: "group_id,week" });

  if (upsertError) {
    throw upsertError;
  }
}
