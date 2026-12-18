// Study history is local to this browser and isolated from the other modes.
function createPlanner(bank) {
  const storeKey = 'minutes.coast.v1';
  const all = bank.map(q => q.id);
  const qs = new Map(bank.map(q=>[q.id,q]));
  const get = id => qs.get(id);
  const unit = id => Number(get(id).category.match(/\d+/)?.[0]);
  const number = id => Number(id.split('-').pop());
  const day = (date = new Date()) => [date.getFullYear(),date.getMonth()+1,date.getDate()].join('-');
  const empty = () => ({version:1,book:{},days:{},history:[],run:null,theme:'light',large:false,goal:10});
  const read = key => { try {return JSON.parse(localStorage.getItem(key));} catch {return null;} };
  let data = empty(), writable = true;
  const item = id => data.book[id] || {};
  const edit = id => data.book[id] ||= {};
  const due = id => item(id).due <= Date.now();
  const weak = id => item(id).last === false || !!item(id).doubt || item(id).card === false;
  const hit = (id,selected=[]) => selected.length===get(id).answer.length && get(id).answer.every(n=>selected.includes(n));
  const filled = (run,id) => (run.answers[id]?.length||0)===get(id).answer.length;
  const ok = (run,id) => run.kind==='cards' ? run.answers[id]?.[0]===1 : hit(id,run.answers[id]);
  const scored = (run,id) => Object.hasOwn(run.grades,id);
  const doubtful = (run,id) => !!(run.flags[id] || run.hints[id]);
  const tally = run => run.order.filter(id=>run.grades[id]===true).length;
  const categories = [...new Set(all.map(unit))];
  const kinds = {learn:'問題演習', exam:'模擬試験', cards:'暗記カード'};
  const filters = {
    all:['すべて',()=>true], weak:['苦手・迷った',weak], wrong:['前回不正解',id=>item(id).last===false],
    due:['復習の時間',due],star:['保存済み',id=>item(id).star],memo:['メモあり',id=>item(id).note],
    new:['未採点の問題',id=>!item(id).tries],two:['2つ選択',id=>get(id).answer.length===2],
    negative:['否定形',id=>/誤って|含まれない|認められない/.test(get(id).prompt)]
  };
  function prioritized(list) {
    // Due first, then ungraded items, then weaker and less recently seen ones.
    function rank(id) {
      const m=item(id);
      if(due(id)) return weak(id)?0:1;
      if(!m.tries && !m.due) return 2;
      if(weak(id)) return 3;
      if(!m.tries) return 4;
      return 5;
    }
    return [...list].sort((a,b)=>rank(a)-rank(b) || (item(a).due||0)-(item(b).due||0) ||
      (item(a).hits||0)/(item(a).tries||1)-(item(b).hits||0)/(item(b).tries||1));
  }
  // Interleave classes for a balanced first set.
  function daily(size) {
    const groups = categories.map(u=>all.filter(id=>unit(id)===u));
    const mix=[];
    for(let n=0;mix.length<all.length;n++) for(const group of groups) if(group[n]) mix.push(group[n]);
    return prioritized(mix).slice(0,size);
  }
  function session(kind,order,minutes=0) {
    return {kind,order,pos:0,started:Date.now(),end:minutes?Date.now()+60000*minutes:0,minutes,
      answers:{},flags:{},hints:{},grades:{},flipped:false};
  }
  function save() {
    try {localStorage.setItem(storeKey, JSON.stringify(data));writable=true;}
    catch { writable=false; }
    return writable;
  }
  function grade(run,id) {
    if(scored(run,id)) return;
    const correct = ok(run,id), m=edit(id), unsure=doubtful(run,id);
    const date = day(), today = data.days[date] ||= {n:0,hits:0,cards:0};
    run.grades[id]=correct;
    if(run.kind==='cards') {
      m.card=correct;
      today.cards++;
    } else {
      m.tries=(m.tries||0)+1;
      m.hits=(m.hits||0)+Number(correct);
      m.last=correct;
      m.doubt=unsure;
      delete m.card;
      today.n++;
      today.hits+=Number(correct);
    }
    // A self-assessment never erases an incorrect quiz grade.
    m.level = !correct ? 0 : unsure || weak(id) ? 1 : Math.min((m.level||0)+1,5);
    m.due=Date.now()+[10,1440,4320,10080,20160,43200][m.level]*60000;
  }
  function finish(expired=false) {
    const run=data.run;
    if(!run) return;
    if(run.kind==='exam') run.order.forEach(id=>grade(run,id));
    run.finished=Date.now();
    run.expired=expired;
    data.history.unshift(run);
    data.history.length=Math.min(data.history.length,40);
    data.run=null;
    save();
    return run;
  }
  function valid(obj) {
    const map = o => !!o && typeof o==='object' && !Array.isArray(o);
    const int = n => Number.isSafeInteger(n) && n>=0;
    const bool = b => typeof b==='boolean';
    const dict = (d,test) => map(d) && Object.entries(d).every(([id,value])=>qs.has(id)&&test(value,id));
    const checkRun = r => map(r) && Object.keys(kinds).includes(r.kind)
      && Array.isArray(r.order) && r.order.length>0 && r.order.every(id=>qs.has(id)) && new Set(r.order).size===r.order.length
      && int(r.pos) && r.pos<r.order.length && int(r.started) && int(r.end) && int(r.minutes)
      && (!r.finished||int(r.finished)) && dict(r.flags,bool) && dict(r.hints,bool) && dict(r.grades,bool)
      && dict(r.answers,(ns,id)=>Array.isArray(ns) && ns.every(n=>int(n)&&n>=1&&n<=get(id).choices.length)
        && new Set(ns).size===ns.length && ns.length<=get(id).answer.length);
    return map(obj) && obj.version===1 && ['dark','light','auto'].includes(obj.theme) && bool(obj.large) && [5,10,20,30].includes(obj.goal)
      && dict(obj.book,m=>map(m)&&(!('note' in m)||typeof m.note==='string'&&m.note.length<=2000)
        && ['level','tries','hits','due'].every(k=>!(k in m)||int(m[k])) && (m.level||0)<=5 && (m.hits||0)<=(m.tries||0)
        && ['last','doubt','star','card'].every(k=>!(k in m)||bool(m[k])))
      && map(obj.days) && Object.entries(obj.days).every(([k,d])=>/^\d{4}-\d{1,2}-\d{1,2}$/.test(k) && map(d) && int(d.n)&&int(d.hits)&&int(d.cards)&&d.hits<=d.n)
      && Array.isArray(obj.history) && obj.history.length<=40 && obj.history.every(r=>checkRun(r)&&int(r.finished))
      && (obj.run===null||checkRun(obj.run));
  }
  function load() {
    const current=read(storeKey);
    if(valid(current)) data=current;
    else if(!current) {
      // Old mode 3 only retained total score and cursor, not individual answers.
      const old=read('quiz_state_v1_mode3');
      if(old && Array.isArray(old.order) && Number.isInteger(old.index) && (old.index>0 || old.selected?.length)) {
        const rest=[...new Set(old.order.slice(old.index).filter(id=>qs.has(id)))];
        if(rest.length) {
          data.run=session('learn',rest);
          data.run.legacy=true;
          if(old.selected?.length) data.run.answers[rest[0]]=old.selected;
        }
      }
      save();
    }
  }
  return {all,get,unit,number,day,item,edit,due,weak,hit,filled,scored,ok,doubtful,tally,categories,kinds,filters,prioritized,daily,session,save,grade,finish,valid,load,
    get data(){return data;}, get writable(){return writable;}, replace(next){if(!valid(next)) return false;data=next;return save();}};
}
