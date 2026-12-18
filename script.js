function questionFigure(q) {
  if (q.diagram !== "scammon") return "";
  const ticks = Array.from({length:11},(_,i)=>i);
  return `<svg viewBox="0 0 360 267" role="img" aria-label="スキャモン曲線。①は12歳頃に約190％まで上がり低下。②は幼児期に急上昇して100％付近で横ばい。③は幼児期と思春期に伸びる。④は思春期から急上昇。"
    style="display:block;width:100%;max-width:420px;margin:10px auto;background:white;border-radius:10px;font:12px sans-serif;fill:#182c40">
    <text x="12" y="17">20歳での大きさを100％としたときの割合（％）</text>
    ${ticks.map(i=>`<path d="M39 ${230-i*20}h300" stroke="${i===5?'#94a3b8':'#e9edf1'}"/>
      <text x="33" y="${234-i*20}" text-anchor="end">${i*20}</text>
      <path d="M${39+i*30} 230v4" stroke="#182c40"/>
      <text x="${39+i*30}" y="247" text-anchor="middle">${i*2}</text>`).join("")}
    <text x="189" y="262" text-anchor="middle">年齢（歳）</text>
    <g fill="none" stroke="#182c40" stroke-width="2">
      <path d="M39 30V230H339" stroke-width="1.3"/>
      <path d="M39 230C59 147 105 175 147 130C181 95 190 23 219 45Q281 102 339 130"/>
      <path d="M39 230C58 152 101 144 129 141S175 130 219 130H339" stroke-dasharray="4 2"/>
      <path d="M39 230C77 166 161 193 218 174S278 137 339 130" stroke-dasharray="8 5"/>
      <path d="M39 230C86 204 210 237 264 196C298 171 299 141 339 130" stroke-dasharray="6 3 1 3"/>
    </g>
    ${[[176,84],[211,130],[244,163],[270,191]].map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="10" fill="white" stroke="#182c40" stroke-width="1.5"/><text x="${x}" y="${y+5}" text-anchor="middle" font-size="15" font-weight="bold">${i+1}</text>`).join("")}
  </svg>`;
}

const banks = { 1: MODE1, 2: MODE2, 3: MODE3 };
const modeKey = "quiz_4_mode";
const entry = new URL(location.href);
const requested = entry.searchParams.get("mode");
let active = requested === "select" ? null : Object.hasOwn(banks, requested) ? requested : "1";
let QUESTIONS = banks[active || "1"];
function progressKey() {
  return active === "1" ? "quiz_state_v1" : "quiz_state_v1_mode" + active;
}

/* -------------------------
   State
-------------------------- */
let order = QUESTIONS.map((q) => q.id);
let index = 0;
let score = 0;
let locked = false;

// GitHub Pagesでも壊れにくいように、進捗をlocalStorageに保存
let STORAGE_KEY = progressKey();

/* -------------------------
   Utils
-------------------------- */
function $(id) { return document.getElementById(id); }

function shuffleArray(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function normalizeNums(nums) {
  return [...nums].map(Number).sort((a, b) => a - b);
}

function setFeedback(text, kind = "") {
  const el = $("feedback");
  el.className = "feedback" + (kind ? " " + kind : "");
  el.textContent = text || "";
}

function currentQuestion() {
  const id = order[index];
  return QUESTIONS.find((q) => q.id === id);
}

function saveState() {
  $("resumeClassic").hidden = true;
  const data = { order, index, score, selected: locked ? getSelected() : [], draft: locked ? [] : getSelected() };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function loadState() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return false;
  try {
    const data = JSON.parse(raw);
    if (!Array.isArray(data.order) || typeof data.index !== "number") return false;
    // IDが一致するものだけ残す（問題を増減しても破綻しにくい）
    const validIds = new Set(QUESTIONS.map((q) => q.id));
    order = data.order.filter((id) => validIds.has(id));
    if (!order.includes("Q-079") && data.index < 2 && order[2] === "Q-003") order.splice(2,0,"Q-079");
    // もし足りないIDがあれば末尾に追加
    for (const q of QUESTIONS) if (!order.includes(q.id)) order.push(q.id);
    index = Math.min(Math.max(0, data.index), order.length - 1);
    score = typeof data.score === "number" ? data.score : 0;
    return {
      selected: Array.isArray(data.selected) ? data.selected : [],
      draft: Array.isArray(data.draft) ? data.draft : []
    };
  } catch {
    return false;
  }
}

/* -------------------------
   Render
-------------------------- */
function render({selected = [], draft = []} = {}, preview = false) {
  const q = currentQuestion();
  if (!q) return;

  locked = false;
  $("nextBtn").disabled = true;

  $("progress").textContent = `${index + 1} / ${order.length}`;
  $("score").textContent = `Score: ${score}`;
  $("category").textContent = q.category ?? "-";
  $("mode").textContent = q.type === "single" ? "1つ選択" : "2つ選択";

  $("prompt").textContent = q.prompt;
  $("prompt").insertAdjacentHTML("beforeend", questionFigure(q));

  const form = $("choices");
  form.innerHTML = "";

  const inputType = q.type === "single" ? "radio" : "checkbox";
  const name = "choice";

  q.choices.forEach((text, i) => {
    const num = i + 1;

    const label = document.createElement("label");
    label.className = "choice";

    const input = document.createElement("input");
    input.type = inputType;
    input.name = name;
    input.value = String(num);
    input.checked = (selected.length ? selected : draft).includes(num);

    const span = document.createElement("span");
    span.className = "label";
    span.textContent = `${num}. ${text}`;

    label.appendChild(input);
    label.appendChild(span);
    form.appendChild(label);
  });

  setFeedback("");
  $("explain").hidden = true;
  $("explainBody").textContent = "";
  if (selected.length) onCheck(true);
  if (!preview) saveState();
}

/* -------------------------
   Logic
-------------------------- */
function getSelected() {
  const inputs = Array.from(document.querySelectorAll('#choices input'));
  return inputs.filter((x) => x.checked).map((x) => Number(x.value));
}

function judge(q, selected) {
  const sel = normalizeNums(selected);
  const ans = normalizeNums(q.answer);

  if (q.type === "single") {
    return sel.length === 1 && sel[0] === ans[0];
  }
  if (q.type === "multi2") {
    if (sel.length !== 2) return { ok: false, reason: "2つ選んでください。" };
    const ok = sel.length === ans.length && sel.every((v, i) => v === ans[i]);
    return { ok, reason: ok ? "" : "不正解" };
  }
  return { ok: false, reason: "未対応の形式です。" };
}

function onCheck(restoring = false) {
  if (locked) return;

  const q = currentQuestion();
  const selected = getSelected();

  if (q.type === "single" && selected.length !== 1) {
    setFeedback("1つ選んでください。");
    return;
  }
  if (q.type === "multi2" && selected.length !== 2) {
    setFeedback("2つ選んでください。");
    return;
  }

  const res = judge(q, selected);
  const ok = typeof res === "boolean" ? res : res.ok;

  locked = true;
  $("nextBtn").disabled = false;

  if (ok) {
    if (restoring !== true) score += 1;
    setFeedback("OK", "ok");
  } else {
    setFeedback("NG", "ng");
  }

  $("score").textContent = `Score: ${score}`;

  // ✅ ここから解説表示
  const exp = q.explanation ?? "";
  const ansText = `正解: ${normalizeNums(q.answer).join(", ")}\n`;

  if (exp.trim().length > 0) {
    $("explainBody").textContent = ansText + exp;
    $("explain").hidden = false;
  } else {
    // 解説が無い場合でも正解だけ出したいならここを ansText に変える
    $("explain").hidden = true;
    $("explainBody").textContent = "";
  }

  saveState();
}


function onNext() {
  if (!locked) {
    setFeedback("先に判定を押してください。");
    return;
  }
  index = Math.min(index + 1, order.length - 1);
  render();
}

function onShuffle() {
  // 現在の問題を先頭に残して他をシャッフル（学習しやすい）
  const currentId = order[index];
  const rest = order.filter((id) => id !== currentId);
  shuffleArray(rest);
  order = [currentId, ...rest];
  index = 0;
  setFeedback("シャッフルしました。");
  saveState();
  render();
}

function onReset() {
  order = QUESTIONS.map((q) => q.id);
  index = 0;
  score = 0;
  locked = false;
  localStorage.removeItem(STORAGE_KEY);
  setFeedback("リセットしました。");
  render();
}

/* -------------------------
   Bind
-------------------------- */
$("checkBtn").addEventListener("click", onCheck);
$("nextBtn").addEventListener("click", onNext);
$("shuffleBtn").addEventListener("click", onShuffle);
$("resetBtn").addEventListener("click", onReset);

$("resumeClassic").addEventListener("click", () => startMode());
const picker = $("picker");
const classic = document.querySelector(".wrap");
$("choices").addEventListener("change", () => {
  if (!locked) saveState();
});
const switchButton = $("switchMode");
const classicCard = switchButton.parentElement;
let coastApp;
const study = createStudy($("study"), switchButton, MODE2);
function showPicker() {
  picker.classList.remove("compact");
  $("toggleCopy").textContent = "説明を隠す";
  $("toggleCopy").setAttribute("aria-expanded", "true");
  picker.returnValue = "";
  $("dismissMode").hidden = !active;
  for (const button of picker.querySelectorAll(".modeChoice")) {
    button.setAttribute("aria-current", String(button.value === active));
  }
  picker.showModal();
  picker.scrollTop = 0;
}
$("toggleCopy").addEventListener("click", event => {
  const compact = picker.classList.toggle("compact");
  event.currentTarget.textContent = compact ? "説明を表示" : "説明を隠す";
  event.currentTarget.setAttribute("aria-expanded", String(!compact));
});
switchButton.addEventListener("click", showPicker);
picker.addEventListener("cancel", event => {
  if (!active) event.preventDefault();
});
picker.addEventListener("close", () => {
  const next = picker.returnValue;
  if (!Object.hasOwn(banks, next) || next === active) return;
  active = next;
  const url = new URL(location.href);
  url.searchParams.set("mode", active);
  history.replaceState(null, "", url.href);
  startMode();
});

function startMode(firstQuestion = false) {
  localStorage.setItem(modeKey, active);
  QUESTIONS = banks[active];
  STORAGE_KEY = progressKey();
  order = QUESTIONS.map(q => q.id);
  index = score = 0;
  window.scrollTo(0, 0);
  const enhanced = active === "2";
  const advanced = active === "3";
  classic.hidden = enhanced || advanced;
  $("coast").hidden = !advanced;
  document.body.classList.toggle("coastal", advanced);
  $("study").hidden = !enhanced;
  document.body.classList.toggle("studying", enhanced);
  if (advanced) {
    coastApp ||= createCoast($("coast"),switchButton,createPlanner(MODE3));
    return coastApp.open();
  }
  coastApp?.close();
  if (enhanced) return study.open();
  classicCard.append(switchButton);
  if (firstQuestion) {
    // Show the canonical first question without replacing an existing attempt.
    const previous = loadState();
    const resume = $("resumeClassic");
    resume.hidden = !previous || !(index || score || previous.draft.length ||
      previous.selected.length || order.some((id,i) => id !== QUESTIONS[i]?.id));
    resume.textContent = "続きから（" + (index + 1) + "問目）";
    order = QUESTIONS.map(q => q.id);
    index = score = 0;
    render({}, true);
  } else {
    render(loadState() || {});
  }
}
if (active) startMode(!requested);
else showPicker();
