// Mode 2 owns its session, bookmarks and per-question history.
function createStudy(root, switchButton, questions) {
  const key = "quiz_4_study_v1";
  const bank = new Map(questions.map(q => [q.id, q]));
  // Store original choice numbers in answers. Only display positions are shuffled.
  const positions = id => run.layout?.[id] || bank.get(id).choices.map((_,i) => i+1);
  const displayNo = (id,n) => positions(id).indexOf(n)+1;
  const choiceText = (id,n) => esc(bank.get(id).choices[n-1]).replace(/　{2,} *(.+)$/, '<span class="pair">―$1</span>');
  const ids = [...bank.keys()];
  const categories = [...new Set(questions.map(q => q.category))];
  const esc = text => String(text).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
  const paths = {
    book: "M12 6C9 4 6 4 2 5v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1v14",
    tune: "M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
    mark: "M6 3h12a1 1 0 0 1 1 1v17l-7-5-7 5V4a1 1 0 0 1 1-1Z",
    right: "M4 12h16m-6-6 6 6-6 6", yes: "m5 12 4 4L19 6",
    no: "m6 6 12 12M6 18 18 6", back: "m14 6-6 6 6 6"
  };
  const icon = name => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
  const read = k => {
    try { return JSON.parse(localStorage.getItem(k)); } catch { return null; }
  };
  const fresh = (order, test = false) => ({
    order, test, pos: 0, answers: {}, draft: [], finished: false, prior: 0, credit: 0
  });
  function initial() {
    const old = read("quiz_state_v1_mode2");
    const order = [...new Set([...(old?.order || []), ...ids])].filter(id => bank.has(id));
    const run = fresh(order);
    if (old && order[old.index]) {
      run.pos = run.prior = old.index;
      const id = order[run.pos];
      if (old.selected?.length) run.answers[id] = old.selected;
      run.credit = Math.max(0, old.score - Number(correct(id, run.answers[id])));
    }
    return { run, marks: [], record: {} };
  }
  function correct(id, picks) {
    const ans = bank.get(id).answer;
    return !!picks && picks.length === ans.length && ans.every(n => picks.includes(n));
  }
  let state, run;
  const total = () => run.order.length;
  const score = () => run.credit + run.order.filter(id => correct(id, run.answers[id])).length;
  const wrong = () => run.order.slice(run.prior).filter(id => !correct(id, run.answers[id]));
  const saved = id => state.marks.includes(id);
  const percent = (a,b) => Math.round(100*a/b);
  const el = id => root.querySelector("#" + id);
  const info = () => run.test ? "テスト" : "練習";
  const mark = id => `<button data-mark="${id}" class="mark" aria-pressed="${saved(id)}" aria-label="${saved(id)?"保存を解除":"復習用に保存"}">${icon("mark")}${saved(id)?"保存済み":"保存"}</button>`;
  function save() {
    try { localStorage.setItem(key, JSON.stringify(state)); }
    catch { el("saveError").hidden = false; }
  }
  function record(id) {
    const item = state.record[id] ||= { tries: 0, hits: 0 };
    item.tries++;
    item.ok = correct(id, run.answers[id]);
    if (item.ok) item.hits++;
  }
  function open() {
    state = read(key);
    if (!state?.run?.order?.length || !state.run.order.every(id => bank.has(id))) state = initial();
    run = state.run;
    root.innerHTML = `
      <header><strong>${icon("book")}3.4限 ミニッツ</strong>
        <button data-act="settings">${icon("tune")}出題設定</button></header>
      <div id="saveError" role="alert" hidden>このブラウザでは進捗を保存できません。</div>
      <div id="sheet"></div>
      <dialog id="config" aria-labelledby="configTitle"></dialog>`;
    switchButton.textContent = "モード2 ▾";
    render();
  }
  function render(scroll = true) {
    const id = run.order[run.pos], q = bank.get(id);
    const graded = !run.test && !!run.answers[id];
    const count = run.prior + Object.keys(run.answers).length;
    const last = run.pos === total()-1;
    el("sheet").innerHTML = run.finished ? results() : `
      <div class="meter">
        <div class="row"><div><b>${String(run.pos+1).padStart(2,"0")}</b> / ${total()} 問</div>
          <span>${info()}　·　${run.test ? count+"問 回答済み" : score()+"問 正解"}</span></div>
        <div class="track"><div style="width:${100*count/total()}%"></div></div>
      </div>
      <section class="paper">
        <div class="row"><div class="meta2"><b>${esc(q.category)}</b> ${q.answer.length}つ選択</div>${mark(id)}</div>
        <h1>${esc(q.prompt)}</h1>
        <div class="options" role="group" aria-label="選択肢">
          ${positions(id).map((n,i) => `<button data-choice="${n}" ${graded?"disabled":""}>
            <span class="number">${i+1}</span><span>${choiceText(id,n)}</span><span class="sign"></span></button>`).join("")}
        </div>
        ${graded ? explanation(id) : ""}
        <div class="nav">
          ${run.test && run.pos ? `<button data-act="back" aria-label="前の問題">${icon("back")}</button>` : ""}
          ${!graded ? '<button data-act="skip">わからない</button>' : ""}
          <button class="cta" data-act="advance">${graded || run.test ? (last ? (run.test?"採点する":"結果を見る"):"次の問題"):"判定する"} ${icon("right")}</button>
        </div>
        <div id="modeSlot"></div>
      </section>
      <div class="caption">${run.test?"最後にまとめて採点します":"「わからない」は不正解として復習に残ります"}</div>`;
    if (!run.finished) {
      switchButton.hidden = run.pos !== 0;
      el("modeSlot").append(switchButton);
      updateChoices();
    }
    save();
    if (scroll) window.scrollTo(0,0);
  }
  function updateChoices() {
    const id = run.order[run.pos], q = bank.get(id);
    const graded = !run.test && !!run.answers[id];
    const picks = graded ? run.answers[id] : run.draft;
    root.querySelectorAll("[data-choice]").forEach(btn => {
      const n = +btn.dataset.choice, selected = picks.includes(n);
      const right = graded && q.answer.includes(n);
      btn.setAttribute("aria-pressed", selected);
      btn.className = right ? "right" : selected ? (graded ? "miss" : "picked") : "";
      btn.querySelector(".sign").innerHTML = right || selected ? icon(graded && !right?"no":"yes") : "";
      btn.disabled = graded || (!selected && q.answer.length>1 && picks.length>=q.answer.length);
    });
    root.querySelector('[data-act="advance"]').disabled = !graded && picks.length !== q.answer.length;
  }
  function explanation(id) {
    const q = bank.get(id), ok = correct(id,run.answers[id]);
    const label = ok ? "正解" : run.answers[id].length ? "不正解" : "わからない";
    const history = state.record[id];
    return `<div role="status" class="feedback2 ${ok?"ok":"ng"}">
      <strong>${icon(ok?"yes":"no")}${label}</strong>
      <span>正答　${q.answer.map(n=>displayNo(id,n)).sort().join("・")}</span>
      <p>${esc(q.explanation)}</p>
      ${history?.tries > 1 ? `<small>この問題の通算　${history.tries}回中 ${history.hits}回正解</small>` : ""}</div>`;
  }
  function commit(skip) {
    const id = run.order[run.pos];
    if (!run.test && run.answers[id]) return next();
    if (!skip && run.draft.length !== bank.get(id).answer.length) return;
    run.answers[id] = skip ? [] : [...run.draft];
    if (run.test) return next();
    record(id);
    render(false);
    root.querySelector(".nav").scrollIntoView({block:"nearest"});
  }
  function move(pos) {
    if (run.test && pos < run.pos) {
      run.pending ||= {};
      run.pending[run.order[run.pos]] = run.draft;
    }
    run.pos = pos;
    run.draft = [...(run.pending?.[run.order[pos]] || run.answers[run.order[pos]] || [])];
    if (run.pending) delete run.pending[run.order[pos]];
    render();
  }
  function next() {
    if (run.pos + 1 < total()) return move(run.pos+1);
    if (run.test) run.order.forEach(record);
    run.finished = true;
    render();
  }
  function results() {
    const hits = score(), rate = percent(hits,total()), missed = wrong();
    const list = run.order.slice(run.prior);
    return `<section class="paper result">
      <div class="ring" style="--rate:${rate}%"><strong>${rate}<small>%</small></strong></div>
      <h1>${total()}問中 ${hits}問正解</h1>
      <div class="caption">${info()}終了　·　${missed.length ? "もう一度解く問題　"+missed.length+"問":"全問正解！"}</div>
      ${missed.length ? `<button class="cta" data-act="retry">間違えた${missed.length}問を解く ${icon("right")}</button>` : ""}
      <button data-act="repeat">同じ問題をもう一度</button>
      <button data-act="first">全問練習に戻る</button>
    </section>
    <h2>解答の振り返り</h2>
    ${run.prior ? '<p>旧版で解いた分は合計点のみ引き継いでいます。</p>' : ""}
    ${list.map((id,i)=>{
      const q = bank.get(id), ok = correct(id,run.answers[id]);
      const answer = ns => ns.map(n => displayNo(id,n)+". "+choiceText(id,n)).join("<br>") || "わからない";
      return `<details ${!ok && list.length<=5?"open":""}>
        <summary><span class="${ok?"good":"bad"}">${ok?"○":"×"}</span> ${i+run.prior+1}. ${esc(q.prompt)}</summary>
        <div class="row">${esc(q.category)}${mark(id)}</div>
        <p>自分の回答<br>${answer(run.answers[id])}</p>
        <p class="good">正答<br>${answer(q.answer)}</p>
        ${explanation(id)}</details>`;
    }).join("")}`;
  }
  function start(order, test = false, mix = false) {
    if (!order.length) return;
    state.run = run = fresh(order, test);
    if (mix) {
      run.layout = {};
      for (const id of order) run.layout[id] = shuffleArray(positions(id));
    }
    render();
  }
  const filters = {
    all: ["すべて", () => true],
    missed: ["前回不正解", id => state.record[id]?.ok === false],
    marked: ["保存した問題", saved],
    new: ["未採点", id => !state.record[id]]
  };
  function pool() {
    const category = categories[el("lesson").value];
    return ids.filter(id => (!category || bank.get(id).category === category)
      && filters[el("scope").value][1](id));
  }
  function settings() {
    const history = Object.values(state.record);
    const dialog = el("config");
    dialog.innerHTML = `<div class="row"><h2 id="configTitle">出題設定</h2>
      <button data-act="close" aria-label="閉じる">${icon("no")}</button></div>
      <p class="history">採点済み ${history.length} / ${ids.length}問　·　直近の解答が正解 ${history.filter(r=>r.ok).length}問</p>
      <label>解き方<select id="format">
        <option value="practice">練習（毎問解説）</option>
        <option value="test" ${run.test?"selected":""}>テスト（最後に採点）</option>
      </select></label>
      <label>授業回<select id="lesson"><option value="">すべての回</option>
        ${categories.map((c,i)=>`<option value="${i}">${esc(c)}（${questions.filter(q=>q.category===c).length}問）</option>`).join("")}
      </select></label>
      <label>対象<select id="scope"></select></label>
      <label>出題数と順番<select id="size">
        <option value="all">全問・順番どおり</option><option value="random">全問・シャッフル</option>
        <option value="10">ランダム10問</option><option value="20">ランダム20問</option>
      </select></label>
      <label class="mix"><input type="checkbox" id="mix" ${run.layout?"checked":""}>選択肢もシャッフルする</label>
      <p class="hint">開始すると今のセットを終了します。採点履歴と保存した問題は残ります。${run.test && !run.finished ? "採点前の回答は破棄されます。":""}</p>
      <button class="cta" data-act="begin"></button>`;
    refresh();
    dialog.showModal();
  }
  function refresh() {
    const scope = el("scope"), current = scope.value || "all";
    const category = categories[el("lesson").value];
    const range = ids.filter(id => !category || bank.get(id).category === category);
    scope.innerHTML = Object.entries(filters).map(([key,[label,match]]) =>
      `<option value="${key}">${label}（${range.filter(match).length}問）</option>`).join("");
    scope.value = current;
    const amount = Math.min(pool().length, Number(el("size").value) || Infinity);
    const btn = root.querySelector('[data-act="begin"]');
    btn.disabled = !amount;
    btn.textContent = amount ? amount+"問で開始" : "対象の問題がありません";
  }
  root.addEventListener("change", e => {
    if (e.target.matches("select")) refresh();
  });
  root.addEventListener("click", e => {
    const btn = e.target.closest("button");
    if (!btn || btn.disabled) return;
    const {choice, mark: id, act} = btn.dataset;
    if (choice) {
      const n = +choice;
      if (run.draft.includes(n)) run.draft = run.draft.filter(v => v !== n);
      else if (bank.get(run.order[run.pos]).answer.length === 1) run.draft = [n];
      else run.draft.push(n);
      updateChoices();
      save();
    }
    if (id) {
      state.marks = saved(id) ? state.marks.filter(v => v !== id) : [...state.marks, id];
      btn.outerHTML = mark(id);
      save();
    }
    switch (act) {
      case "settings": settings(); break;
      case "close": el("config").close(); break;
      case "begin": {
        const order = pool(), size = el("size").value;
        if (size !== "all") shuffleArray(order);
        el("config").close();
        start(order.slice(0, Number(size) || order.length), el("format").value === "test", el("mix").checked);
        break;
      }
      case "advance": commit(false); break;
      case "skip": commit(true); break;
      case "back": move(run.pos-1); break;
      case "retry": start(wrong(), false, !!run.layout); break;
      case "repeat": start(run.order, run.test, !!run.layout); break;
      case "first": start(ids); break;
    }
  });
  return {open};
}
