function createCoast(root, switcher, p) {
  const {all,get,unit,number,day,item,edit,due,weak,filled,scored,doubtful,tally,categories,kinds,filters}=p;
  const byUnit = u => all.filter(id=>unit(id)===u);
  const qno = id => all.indexOf(id)+1;
  const clean = s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const two = n => String(n).padStart(2,'0');
  const pct = (a,b) => b ? Math.round(a*100/b)+'%' : '—';
  const fmt = t => {const d=new Date(t);return `${d.getMonth()+1}/${d.getDate()} ${two(d.getHours())}:${two(d.getMinutes())}`;};
  const numText = ns=>ns?.length ? [...ns].sort().join(' + ') : '未回答';
  const pair = s=>clean(s).replace(/　{2,} *(.+)$/,'<span class="together">―$1</span>');
  const cue = id=>RECALL[number(id)] || [get(id).category,get(id).prompt,get(id).answer.map(n=>get(id).choices[n-1]).join('・'),'問題の条件を確認しよう。'];
  const getEl=sel=>root.querySelector(sel);
  const symbol={
    tower:'M3 21h18M7 21l2-11h6l2 11M7 10h10M9 9V5h6v4M8 5l4-3 4 3M12 14v1M4 6l-2-1M20 6l2-1',
    home:'M3 10l9-7 9 7v10h-6v-7H9v7H3Z',
    library:'M4 4v16M8 4v16M12 5v15M16 5l5 14M4 7h4M4 17h4',
    chart:'M4 20v-8h3v8zM11 20V4h3v16zM18 20V9h3v11z',
    gear:'M4 7h5m4 0h7M4 17h9m4 0h3M13 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
    next:'M4 12h16m-6-6 6 6-6 6', chevron:'M9 5l7 7-7 7',back:'M15 5l-7 7 7 7',
    close:'M6 6l12 12M6 18 18 6',check:'M4 12l5 5L20 6',again:'M4 5v6h6M4 11a8 8 0 1 1 1 6',
    star:'M6 3h12v18l-6-4-6 4Z',
    note:'M5 4h7M5 4H4v16h16v-8M9 15l1-4L19 2l3 3-9 9Z',
    learn:'M3 5q5-2 9 1 4-3 9-1v14q-5-2-9 1-4-3-9-1ZM12 6v14',
    exam:'M9 4H5v17h14V4h-4M9 2h6v4H9zM8 11h8M8 15h5',
    cards:'M6 6l12-3 3 14-3 1M3 8h13v13H3ZM7 13h5M7 16h3',
    clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
    light:'M8 15c-6-6-1-12 4-12s10 6 4 12l-1 2H9ZM10 21h4',
    grid:'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
    search:'M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 1 1 13 0ZM15 15l6 6',
    target:'M21 12a9 9 0 1 1-9-9M16 12a4 4 0 1 1-4-4M12 12L21 3M21 3v4M21 3h-4',
    download:'M12 3v12M7 10l5 5 5-5M4 16v5h16v-5',
    moon:'M20 14A9 9 0 0 1 10 3a9 9 0 1 0 10 11Z',
    sun:'M17 12a5 5 0 1 0-10 0 5 5 0 1 0 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
    flag:'M5 21V4q4-2 8 0t7 0v10q-3 2-7 0t-8 0',
    layers:'M2 8l10-5 10 5-10 5ZM3 12l9 5 9-5M3 16l9 5 9-5'
  };
  const ic=name=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${symbol[name]}"/></svg>`;
  const btn=(action,html,cls='',attrs='')=>`<button type="button" class="${cls}" data-c="${action}" ${attrs}>${html}</button>`;
  const mini=(action,icon,label,on=false)=>btn(action,ic(icon),'square'+(on?' marked':''),`aria-label="${label}" title="${label}"`);
  const opts=(pairs,chosen)=>pairs.map(([k,v])=>`<option value="${k}" ${String(chosen)===String(k)?'selected':''}>${v}</option>`).join('');
  const bar=(n,d)=>`<div class="rail"><i style="width:${d?100*n/d:0}%"></i></div>`;
  const label=id=>`${get(id).category}　問${byUnit(unit(id)).indexOf(id)+1}`;
  const tools=id=>`<div class="tools">${mini('note:'+id,'note',item(id).note?'メモを編集':'メモを書く',!!item(id).note)}${mini('star:'+id,'star',item(id).star?'保存を解除':'問題を保存',item(id).star)}</div>`;
  const toolbar=[['home','ホーム'],['library','問題集'],['chart','記録'],['gear','設定']];
  const sys=matchMedia('(prefers-color-scheme: dark)');
  let page='home', data, modal, result, clock, toastTimer, pending, imported, setupKind, focused='', tabFilter='all', tabUnit='all', search='', detailList=[];
  const dark=()=>data.theme==='dark'||data.theme==='auto'&&sys.matches;
  function applyTheme(){
    root.classList.toggle('night',dark());
    root.classList.toggle('large',data.large);
    document.body.classList.toggle('seaNight',dark()&&!root.hidden);
  }
  function notify(message){
    const t=getEl('#coastToast');
    t.textContent=message;t.hidden=false;
    clearTimeout(toastTimer);
    toastTimer=setTimeout(()=>t.hidden=true,2200);
  }
  function save(){
    getEl('#storeWarn').hidden=p.save();
  }
  function dialog(title,html){
    modal.innerHTML=`<div class="between modalHead"><h2 id="coastTitle">${title}</h2>${mini('close','close','閉じる')}</div>${html}`;
    if(!modal.open) modal.showModal();
    modal.scrollTop=0;
  }
  let offlineLabel='オフライン保存を確認中…';
  async function prepareOffline(){
    try{
      if(!('serviceWorker' in navigator)||location.protocol==='file:')throw Error();
      const reg=await navigator.serviceWorker.register('./offline.js',{scope:'./'});
      const worker=reg.installing||reg.waiting||reg.active;
      if(worker.state!=='activated') await new Promise((resolve,reject)=>{
        worker.addEventListener('statechange',()=>{
          if(worker.state==='activated')resolve();
          if(worker.state==='redundant')reject();
        });
      });
      offlineLabel='オフラインで利用できます。補足の外部資料を開くには通信が必要です。';
    }catch{
      offlineLabel='オフライン保存は未完了です。通信できる状態でモード3を開き直してください。';
    }
    const status=getEl('#offline3');
    if(status)status.textContent=offlineLabel;
  }
  function open(){
    p.load();data=p.data;
    root.innerHTML=`<div id="storeWarn" role="alert" hidden>記録を保存できません。設定から書き出せます。</div>
      <div id="coastPage"></div><dialog aria-labelledby="coastTitle"></dialog><div id="coastToast" role="status" hidden></div>`;
    modal=getEl('dialog');
    getEl('#storeWarn').hidden=p.writable;
    clearInterval(clock);
    clock=setInterval(tick,1000);
    prepareOffline();
    go(data.run?'play':'home');
    tick();
  }
  function close(){
    clearInterval(clock); clearTimeout(toastTimer);
    modal?.close();document.body.classList.remove('seaNight');
  }
  function go(name,top=true){
    modal?.close();
    page=name;
    applyTheme();
    const play=name==='play', res=name==='results';
    const view=getEl('#coastPage');
    view.className=play||res?'focus':'';
    view.innerHTML=(play?'':`<header class="mast"><div class="brand3">${ic('tower')}3.4限 ミニッツ <span>03</span></div>
      <div class="tools"><div id="leftButton"></div>${mini('theme',dark()?'sun':'moon',dark()?'ライト表示':'ダーク表示')}</div></header>`)
      +({home,play:question,library,chart,gear,results})[name]()
      +(play?'':`<nav aria-label="モード3のメニュー">${toolbar.map(([k,v])=>btn('go:'+k,ic(k)+v,'',name===k?'aria-current="page"':'')).join('')}</nav>`);
    getEl('#leftButton').append(switcher);
    if(name==='library') showList();
    if(top) window.scrollTo(0,0);
  }
  function today(){
    return (data.days[day()]?.n||0)+(data.days[day()]?.cards||0);
  }
  function home(){
    const r=data.run, count=today(), size=Math.min(all.length,Math.max(1,data.goal-count));
    const list=p.daily(count>=data.goal?data.goal:size);
    const dueN=list.filter(due).length, newN=list.filter(id=>!item(id).tries&&!due(id)).length;
    const headline=r?kinds[r.kind]+'の続き':(count>=data.goal?'追加の':'今日の')+list.length+'問';
    const text=r?`${r.pos+1} / ${r.order.length} 問目${r.end?'　残り <time></time>':''}`:
      [dueN?'復習 '+dueN+'問':'',newN?'初挑戦 '+newN+'問':'',list.length-dueN-newN?'再挑戦 '+(list.length-dueN-newN)+'問':''].filter(Boolean).join(' ・ ');
    const n=new Date();
    const review=all.filter(weak), dueIds=all.filter(due);
    return `<section class="hero">
      <div class="kicker">${n.getMonth()+1}月${n.getDate()}日（${'日月火水木金土'[n.getDay()]}）</div>
      <h1>${headline}</h1><p>${text}</p>
      ${btn(r?'resume':'daily',(r?'再開する':'練習を始める')+ic('next'),'heroButton')}
    </section>
    <div class="goal"><div class="between"><strong>${ic('target')}今日の目標</strong><span><b>${count}</b> / ${data.goal}問</span></div>${bar(Math.min(count,data.goal),data.goal)}</div>
    <div class="between sectionTitle"><h2>学習メニュー</h2><small>${categories.length}回分・全${all.length}問</small></div>
    <div class="menu">
      ${[['learn','問題演習','1問ずつ解説'],['exam','模擬試験','最後に採点'],['cards','暗記カード','選択肢なし']].map(([k,t,d])=>btn('setup:'+k,`<span class="stamp ${k}">${ic(k)}</span><b>${t}</b><small>${d}</small>`,'method')).join('')}
    </div>
    <div class="between sectionTitle"><h2>復習リスト</h2>${btn('how','出題のしくみ','link')}</div>
    <div class="panel rows">${[['weak','flag','苦手・迷った',review.length],['due','clock','復習の時間になった問題',dueIds.length],['star','star','保存した問題',all.filter(id=>item(id).star).length]].map(([f,icon,t,num])=>
      btn('pool:'+f,`${ic(icon)}<span>${t}</span><b>${num}問</b>${ic('chevron')}`,'rowBtn')).join('')}</div>
    ${r?.legacy?'<p class="sub">旧版モード3の続きから再開できます。以前の合計点は新しい集計に含めません。</p>':''}
    <p class="sub foot3">モードごとに進捗が保存されます。</p>`;
  }
  function setup(kind,filter='all',u='all'){
    setupKind=kind;
    dialog(kinds[kind],`<div class="settings">
      <label>授業回<select id="lesson3">${opts([['all','すべての回'],...categories.map(n=>[n,'第'+n+'回　'+UNITS[n]])],u)}</select></label>
      <label>出題対象<select id="filter3">${opts(Object.entries(filters).map(([k,[s]])=>[k,s]),filter)}</select></label>
      <div class="cols">
      <label>出題数<select id="count3">${opts([[0,'全問'],[5,'5問'],[10,'10問'],[20,'20問'],[30,'30問']],0)}</select></label>
      <label>問題の順番<select id="order3">${opts([['normal','元の順番'],['weak','復習優先'],['mix','ランダム']])}</select></label></div>
      ${kind==='exam'?`<label>制限時間<select id="limit3">${opts([[0,'時間制限なし'],[3,'3分'],[5,'5分'],[10,'10分'],[20,'20分'],[30,'30分'],[60,'60分']])}</select></label>
        <small>時間切れで自動採点します。中断中も残り時間は減ります。</small>`:''}
      <p class="muted">${kind==='cards'?'選択肢を見ずに答えを思い出します。自己評価は正答率に含めません。':'どの順番で出題しても、選択肢と正解番号は固定です。'}</p>
      ${btn('begin','','primary wide','id="begin3"')}</div>`);
    updateSetup();
  }
  function pool(){
    const u=getEl('#lesson3').value;
    return (u==='all'?all:byUnit(+u)).filter(filters[getEl('#filter3').value][1]);
  }
  function updateSetup(){
    const n=Math.min(pool().length,+getEl('#count3').value||Infinity);
    const button=getEl('#begin3');
    button.disabled=!n;
    button.textContent=n?n+'問で開始':'対象の問題がありません';
  }
  function begin(){
    let list=pool();
    if(getEl('#order3').value==='mix') shuffleArray(list);
    if(getEl('#order3').value==='weak') list=p.prioritized(list);
    start(setupKind,list.slice(0,+getEl('#count3').value||list.length),Number(getEl('#limit3')?.value||0));
  }
  function start(kind,list,minutes=0){
    if(!list.length) return;
    if(data.run){
      pending={kind,list,minutes};
      dialog('セットを切り替えますか？',`<p>中断中の${kinds[data.run.kind]}を終了します。採点済みの記録は残りますが、未採点の回答は破棄されます。</p>
        ${btn('replace','新しいセットを始める','primary wide')}${btn('resume','中断中のセットに戻る','plain wide')}`);
      return;
    }
    data.run=p.session(kind,list,minutes);
    save(); go('play');tick();
  }
  function when(id){
    const t=item(id).due;
    if(!t)return '未学習';
    if(due(id))return '復習の時間';
    if(t-Date.now()<=3600000)return 'あと'+Math.ceil((t-Date.now())/60000)+'分';
    return fmt(t);
  }
  function explanation(id) {
    const note=COURSE_NOTES[number(id)];
    const msg=clean(get(id).explanation);
    const corrections = {
      47:'尿酸塩の結晶が関節にたまることと、血清尿酸値の上昇を結びつけて考える。',
      52:'肺以外に起こる結核もある。感染経路については下の補足も確認しよう。',
      58:'初期の上腹部痛が手がかり。重症度の評価では造影CTが重要となる。'
    };
    return `<div class="reason"><h3>解説</h3><p>${corrections[number(id)]||msg}</p>
      ${note?`<aside><b>表現に注意</b>　${clean(note[0])}${note[2]?`<a href="${note[2]}" target="_blank" rel="noopener noreferrer">${note[1]} ↗</a>`:''}</aside>`:''}
      ${item(id).note?`<div class="paperNote"><b>自分のメモ</b><p>${clean(item(id).note)}</p></div>`:''}</div>`;
  }
  function flaggedPrompt(id,highlight){
    const raw=clean(get(id).prompt);
    return highlight ? raw.replace(/誤っている|含まれない|認められない|2つ選べ/g,'<mark>$&</mark>') : raw;
  }
  function choices(id, picks, locked, reveal) {
    const q=get(id);
    return `<div class="choices3">${q.choices.map((c,i)=>{
      const n=i+1, selected=picks.includes(n), right=reveal&&q.answer.includes(n);
      const cls=right?'correct':selected?(reveal?'incorrect':'selected'):'';
      const full=!selected && q.answer.length>1 && picks.length===q.answer.length;
      const body=`<span class="optNo">${n}</span><span>${pair(c)}</span>${right||selected?ic(cls==='incorrect'?'close':'check'):''}`;
      return locked?`<div class="choice3 ${cls}">${body}</div>`:
        btn('pick:'+n,body,'choice3 '+cls,`aria-pressed="${selected}" ${full?'disabled':''}`);
    }).join('')}</div>`;
  }
  function feedback(run,id) {
    const pass=run.grades[id], picks=run.answers[id]||[];
    return `<div class="feedback3 ${pass?'good':'bad'}" role="status"><b>${ic(pass?'check':'close')}${pass?'正解':!picks.length?'未回答':'不正解'}</b>
      <span>正答 ${numText(get(id).answer)}　あなた ${numText(picks)}</span></div>${explanation(id)}`;
  }
  function question(){
    const r=data.run, id=r.order[r.pos], q=get(id), card=r.kind==='cards', exam=r.kind==='exam', graded=scored(r,id);
    const picks=r.answers[id]||[], last=r.pos===r.order.length-1, n=r.order.length;
    const count=exam?r.order.filter(k=>filled(r,k)).length:Object.keys(r.grades).length;
    const current=`<span class="tag">${q.category}</span><span>${card?'暗記カード':q.answer.length+'つ選択'}</span>`;
    return `<header class="runTop">${btn('pause',ic('back')+'中断','link')}<b>${kinds[r.kind]}</b>
        ${exam?btn('grid',ic('grid')+'一覧','link'):'<span class="count">'+(card?'記憶 ':'正解 ')+tally(r)+'</span>'}</header>
      <div class="between tracking"><span><b>${two(r.pos+1)}</b> / ${two(n)}</span>
        ${r.end?'<time></time>':`<small>${exam?count+'問 回答済み':label(id)}</small>`}</div>
      ${bar(count,n)}
      <section class="panel question3">
        <div class="between"><div class="tags">${current}</div>${exam?mini('star:'+id,'star','保存',!!item(id).star):tools(id)}</div>
        ${card?`<div class="recall"><small>答えを思い出そう</small><h1>${clean(cue(id)[1])}</h1>
          ${r.flipped?`<div class="answer3">${clean(cue(id)[2])}</div>`:btn('flip','答えを見る','primary wide')}</div>
          ${r.flipped?`<div class="actions3">${btn('rate:0','もう一度','plain')}${btn('rate:1','覚えた '+ic('check'),'primary')}</div>
            <details><summary>元の問題と解説</summary><h3>${clean(q.prompt)}</h3>${questionFigure(get(id))}${choices(id,[],true,true)}${explanation(id)}</details>`:''}`:
          `<h1>${flaggedPrompt(id,!exam)}</h1>${questionFigure(q)}
          <div id="choiceSlot">${choices(id,picks,graded,graded)}</div>
          ${graded?feedback(r,id):`<div class="between helpers">
            ${btn('flag',ic('flag')+(exam?'見直す':'迷った'),'link '+(r.flags[id]?'marked':''),`aria-pressed="${!!r.flags[id]}"`)}
            ${!exam?btn('hint',ic('light')+'ヒント','link','aria-expanded="'+!!r.hints[id]+'"'):`<small id="filled3">${picks.length} / ${q.answer.length} 選択</small>`}</div>
            ${r.hints[id]?`<div class="hint3">${clean(cue(id)[3])}</div>`:''}`}
          <div class="actions3">${exam?
            (r.pos?btn('prev',ic('back')+'前へ','plain'):'')+btn(last?'grid':'next',(last?'解答を確認':'次へ')+ic('next'),'primary'):
            graded?btn('next',(last?'結果を見る':'次の問題')+ic('next'),'primary'):
            btn('skip','わからない','plain')+btn('grade','判定する','primary',filled(r,id)?'':'disabled')}</div>`}
        <div id="leftButton"></div>
      </section>
      <p class="sub foot3">${exam?'番号一覧から戻って回答を変更できます。':card?'自己評価は問題演習の正答率に含まれません。':graded?'次の復習　'+when(id):'「迷った」やヒントを使った問題は正解しても復習に残ります。'}</p>`;
  }
  function selectChoice(n){
    const r=data.run, id=r.order[r.pos];
    if(scored(r,id)||r.kind==='cards'||!get(id).choices[n-1])return;
    const chosen=r.answers[id]||[], need=get(id).answer.length;
    if(chosen.includes(n))r.answers[id]=chosen.filter(v=>v!==n);
    else if(need===1)r.answers[id]=[n];
    else if(chosen.length<need)r.answers[id]=[...chosen,n];
    save();
    const focus=document.activeElement===getEl('[data-c="pick:'+n+'"]');
    getEl('#choiceSlot').innerHTML=choices(id,r.answers[id],false,false);
    if(focus)getEl('[data-c="pick:'+n+'"]').focus({preventScroll:true});
    const advance=getEl('[data-c="grade"]');
    if(advance)advance.disabled=!filled(r,id);
    if(r.kind==='exam'){
      getEl('#filled3').textContent=r.answers[id].length+' / '+need+' 選択';
      const complete=r.order.filter(k=>filled(r,k)).length;
      getEl('.rail i').style.width=100*complete/r.order.length+'%';
      const s=getEl('.tracking small');
      if(s)s.textContent=complete+'問 回答済み';
    }
  }
  function finish(expired=false){
    result=p.finish(expired);
    if(result)go('results');
  }
  function move(pos){
    const r=data.run;
    if(pos>=r.order.length)return r.kind==='exam'?grid():finish();
    if(pos<0)return;
    r.pos=pos;r.flipped=false;
    save();go('play');tick();
  }
  function grid(){
    const r=data.run;
    const left=r.order.filter(id=>!filled(r,id)).length;
    dialog('解答一覧',`<div class="between"><span>未回答 ${left}問</span><span>旗は見直し</span></div>
      <div class="matrix">${r.order.map((id,i)=>btn('jump:'+i,`${i+1}${r.flags[id]?ic('flag'):''}<small>${numText(r.answers[id])}</small>`,(filled(r,id)?'done ':'')+(r.pos===i?'current':''))).join('')}</div>
      <p class="muted">${left?'未回答・選択不足は不正解として採点されます。':'回答がそろいました。番号を押すと見直せます。'}</p>${btn('submit','採点して終了','primary wide')}`);
  }
  let lastReviewCount=-1, lastDay='';
  function tick(){
    if(root.hidden)return;
    if(page==='home'&&!modal.open){
      const current=all.filter(due).length;
      if(lastDay && (current!==lastReviewCount||lastDay!==day()))refresh();
      lastReviewCount=current;
      lastDay=day();
    }
    if(!data?.run?.end)return;
    const s=Math.ceil((data.run.end-Date.now())/1000);
    if(s<=0){finish(true);return;}
    const t=getEl('time');
    if(t){t.textContent=two(Math.floor(s/60))+':'+two(s%60);t.classList.toggle('late',s<60);}
  }
  function results(){
    const r=result, n=r.order.length, hits=tally(r), card=r.kind==='cards';
    const wrong=r.order.filter(id=>!r.grades[id]);
    const review=r.order.filter(id=>!r.grades[id]||doubtful(r,id));
    const rows=categories.filter(u=>r.order.some(id=>unit(id)===u)).map(u=>{
      const sub=r.order.filter(id=>unit(id)===u);
      const count=sub.filter(id=>r.grades[id]).length;
      return `<div class="scoreRow"><span>第${u}回</span>${bar(count,sub.length)}<b>${count} / ${sub.length}</b></div>`;
    }).join('');
    return `<section class="panel finish">
      <small>${kinds[r.kind]}　${r.expired?'時間終了':fmt(r.finished)}</small>
      <div class="ring3" style="--angle:${100*hits/n}%"><b>${pct(hits,n)}</b></div>
      <h1>${n}問中 ${hits}問${card?' 覚えた':' 正解'}</h1>
      <p class="muted">${card?'自己評価の結果':`不正解 ${wrong.length}問　迷って正解 ${review.length-wrong.length}問`}</p>
      ${rows}
      ${review.length?btn('recover',card?'もう一度 '+review.length+'問':`${review.length}問を復習する`,'primary wide'):''}
      ${wrong.length && wrong.length!==review.length?btn('errors','不正解の'+wrong.length+'問だけ解く','plain wide'):''}
      ${btn('repeat','同じ条件でもう一度','plain wide')}
      </section>
      <div class="between sectionTitle"><h2>振り返り</h2>${btn('misses','要復習だけ表示','link','aria-pressed="false"')}</div>
      <div id="recap">${r.order.map((id,i)=>{
        const good=r.grades[id], doubt=doubtful(r,id);
        return `<details class="panel recap" ${good&&!doubt?'data-pass':''}>
          <summary><span class="dot ${good?'positive':'error'}">${ic(good?'check':'close')}</span>
          <span><small>${i+1}. ${label(id)}${doubt?' ・ 要復習':''}</small>${clean(card?cue(id)[1]:get(id).prompt)}</span>${ic('chevron')}</summary>
          <div class="between"><b>${clean(cue(id)[0])}</b>${tools(id)}</div>
          ${card?`<div class="answer3">${clean(cue(id)[2])}</div>${explanation(id)}`:
            questionFigure(get(id))+choices(id,r.answers[id]||[],true,true)+feedback(r,id)}
        </details>`;
      }).join('')}</div>
      <p hidden id="noMiss">要復習の問題はありません。</p>`;
  }
  function library(){
    return `<div class="between heading"><h1>問題集</h1>${btn('key','正解番号表','link')}</div>
      <div class="searchbox">${ic('search')}<input id="query3" type="search" value="${clean(search)}" placeholder="問題・選択肢・解説・メモを検索" aria-label="問題を検索"></div>
      <div class="cols"><select id="unit3" aria-label="授業回">${opts([['all','すべての回'],...categories.map(u=>[u,'第'+u+'回　'+UNITS[u]])],tabUnit)}</select>
      <select id="scope3" aria-label="対象">${opts(Object.entries(filters).map(([k,[s]])=>[k,s]),tabFilter)}</select></div>
      <div id="shelf"></div>`;
  }
  const normalize=s=>s.normalize('NFKC').replace(/\s+/g,'').toLowerCase();
  function showList(){
    const keys=search.trim().split(/\s+/).map(normalize);
    detailList=all.filter(id=>{
      const q=get(id);
      return (tabUnit==='all'||unit(id)===+tabUnit)&&filters[tabFilter][1](id)
        &&keys.every(k=>normalize([q.prompt,q.category,id,...q.choices,q.explanation,...cue(id),item(id).note].join(' ')).includes(k));
    });
    getEl('#shelf').innerHTML=`<div class="between sectionTitle"><b>${detailList.length}問</b><div class="tools">
        ${btn('studyList:learn','練習','link',detailList.length?'':'disabled')}
        ${btn('studyList:cards','カード','link',detailList.length?'':'disabled')}</div></div>
      ${detailList.length?`<div class="panel rows">${detailList.map((id,i)=>{
        const m=item(id);
        return btn('detail:'+i,`<span class="index3">${two(qno(id))}</span>
        <span><small>${label(id)}${m.note?' ・ メモ':''}${m.star?' ・ 保存':''}</small>${clean(get(id).prompt)}</span>
        ${m.tries?`<span class="dot ${m.last?'positive':'error'}">${ic(m.last?'check':'close')}</span>`:ic('chevron')}`,'bookRow');
      }).join('')}</div>`:`<div class="empty">該当する問題がありません。${btn('clear','絞り込みを解除','link wide')}</div>`}`;
  }
  function detail(i){

    const id=detailList[i],m=item(id);
    dialog(label(id),`<div class="between"><small>通し番号 ${qno(id)}　·　${id}</small>${tools(id)}</div>
      <h3>${clean(get(id).prompt)}</h3>${questionFigure(get(id))}${choices(id,[],true,true)}<h3>正答　${numText(get(id).answer)}</h3>
      ${explanation(id)}
      <p class="muted">${m.tries?'正解 '+m.hits+' / '+m.tries+'回':'選択問題は未採点'}　·　${when(id)}</p>
      <div class="actions3">${btn('detail:'+(i-1),'前へ','plain',i?'':'disabled')}${btn('detail:'+(i+1),'次へ','plain',i===detailList.length-1?'disabled':'')}</div>`);
  }
  function answerKey(){
    dialog('正解番号表',`<p class="muted">元の出題順。小さい数字は全${all.length}問の通し番号です。2つ選ぶ問題は「＋」で表示します。</p>
      ${categories.map(u=>`<div class="seq"><b>第${u}回</b><div>${byUnit(u).map(id=>`<span><small>${qno(id)}</small>${get(id).answer.join('+')}</span>`).join('')}</div></div>`).join('')}`);
  }
  function chart(){
    const done=all.filter(id=>item(id).tries);
    const tries=done.reduce((s,id)=>s+item(id).tries,0);
    const total=done.reduce((s,id)=>s+item(id).hits,0);
    const week=Array.from({length:7},(_,i)=>{
      const d=new Date();d.setDate(d.getDate()+i-6);
      const entry=data.days[day(d)];
      return [d.getMonth()+1+'/'+d.getDate(),(entry?.n||0)+(entry?.cards||0)];
    });
    const max=Math.max(...week.map(r=>r[1]),data.goal);
    return `<h1 class="heading">学習記録</h1>
    <section class="panel stats">
      <div class="metric"><div><small>累計正答率</small><b>${pct(total,tries)}</b></div>
        <div><small>採点済み</small><b>${done.length}<small> / ${all.length}問</small></b></div>
        <div><small>要復習</small><b>${all.filter(weak).length}<small> 問</small></b></div></div>
      <small>正解 ${total} / ${tries}回（カードを除く）</small>
      <h3>直近7日間の学習量</h3>
      <div class="week">${week.map(([date,n])=>`<div><b>${n}</b><i style="height:${Math.max(2,n/max*86)}px"></i><small>${date}</small></div>`).join('')}</div>
      <small>採点した問題と暗記カードの合計</small>
    </section>
    <div class="between sectionTitle"><h2>授業回別の正答率</h2><small>タップで練習</small></div>
    <div class="panel rows">${categories.map(u=>{
      const set=byUnit(u);
      const n=set.reduce((s,id)=>s+(item(id).tries||0),0);
      const hits=set.reduce((s,id)=>s+(item(id).hits||0),0);
      return btn('lesson:'+u,`<span><small>第${u}回　${hits} / ${n}回 正解</small>${UNITS[u]}${bar(hits,n)}</span><b>${pct(hits,n)}</b>${ic('chevron')}`,'rowBtn subject');
    }).join('')}</div>
    <div class="between sectionTitle"><h2>終了したセット</h2><small>直近40件</small></div>
    <div class="panel rows">${data.history.map((r,i)=>btn('past:'+i,`<span><small>${fmt(r.finished)}</small>${kinds[r.kind]}</span>
      <b>${tally(r)} / ${r.order.length}</b>${ic('chevron')}`,'rowBtn')).join('')||'<p class="empty">最後まで解くと結果が残ります。</p>'}</div>`;
  }
  function gear(){
    return `<h1 class="heading">設定</h1>
      <div class="panel settings">
      <label>1日の目標<select id="goal3">${opts([5,10,20,30].map(n=>[n,n+'問']),data.goal)}</select></label>
      <label>画面の色<select id="theme3">${opts([['light','ライト'],['dark','ダーク'],['auto','端末に合わせる']],data.theme)}</select></label>
      <label class="toggle"><input id="large3" type="checkbox" ${data.large?'checked':''}>設問と解説を大きく表示</label>
      </div>
      <h2 class="sectionTitle">学習データ</h2>
      <div class="panel settings">
        <p>記録とメモはこの端末のブラウザに保存されます。機種変更の前や閲覧データを消す前に、ファイルに書き出せます。</p>
        ${btn('export',ic('download')+'バックアップを保存','plain wide')}
        ${btn('import','バックアップを読み込む','plain wide')}
        <input hidden type="file" accept=".json,application/json" id="file3">
      </div>
      <h2 class="sectionTitle">オフライン学習</h2>
      <div class="panel settings"><p id="offline3" role="status">${offlineLabel}</p></div>
      <h2 class="sectionTitle">この教材について</h2>
      <div class="panel settings">
        <p>既存の${all.length}問を、元の選択肢と正解番号で採点します。教材の表現に注意が必要な箇所には補足があります。授業の復習用です。</p>
        ${btn('how','復習のしくみを見る','link')}
        <p>「モード変更」からいつでも切り替えられます。各モードの記録は独立しています。</p>
      </div>`;
  }
  function backup(){
    const url=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));
    const a=document.createElement('a');
    a.href=url;a.download='minutes-03-'+day()+'.json';root.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  async function restore(file){
    if(!file)return;
    try{
      if(file.size>4000000)throw Error();
      const parsed=JSON.parse(await file.text());
      if(!p.valid(parsed))throw Error();
      imported=parsed;
      dialog('記録を復元しますか？',`<p>現在のモード3の記録・メモ・中断中のセットが、ファイル内のデータに置き換わります。ほかのモードには影響しません。</p>
      ${btn('restore','復元する','primary wide')}${btn('close','キャンセル','plain wide')}`);
    }catch{notify('モード3のバックアップを選んでください。');}
  }
  function how(){
    dialog('復習のしくみ',`<div class="guide">
    <h3>今日の練習</h3><p>復習の時間を過ぎた問題、未学習の問題を優先します。初回は各授業から順に選びます。通常の問題演習は教材順です。</p>
    <h3>次に復習する時期</h3>
    <p>不正解なら10分後、迷った正解やヒント使用なら翌日。自力で正解を続けると、1・3・7・14・30日と間隔が延びます。復習の時間を待たずに「苦手・迷った」からも解けます。</p>
    <h3>暗記カード</h3><p>「もう一度」は苦手に入ります。「覚えた」を選んでも、選択問題での不正解は自力で解き直すまで残ります。</p>
    <h3>記録</h3><p>練習は判定時、模試は終了時、カードは自己評価時に記録します。未回答や選択不足で採点すると不正解です。</p></div>`);
  }
  function refresh(){
    const y=window.scrollY;
    go(page,false);
    window.scrollTo(0,y);
  }
  function updateTool(id,type){
    if(type==='note')edit(id).note=getEl('#memo3').value.trim().slice(0,2000);
    else edit(id).star=!item(id).star;
    save();
    if(page==='library'){
      showList();
      if(detailList.includes(id))detail(detailList.indexOf(id));
      else { modal.close();notify('絞り込み対象から外れました'); }
    } else if(page==='results'){
      modal.close();
      const wasOpen=[...root.querySelectorAll('.recap')].map(d=>d.open);
      const filtered=getEl('[data-c="misses"]').getAttribute('aria-pressed')==='true';
      const y=scrollY;
      go('results',false);
      root.querySelectorAll('.recap').forEach((d,i)=>d.open=wasOpen[i]);
      if(filtered)getEl('[data-c="misses"]').click();
      window.scrollTo(0,y);
    } else refresh();
  }
  function action(b){
    const [key,v]=b.dataset.c.split(':');
    const r=data.run,id=r?.order[r.pos];
    if(r?.end && Date.now()>=r.end){tick();return;}
    switch(key){
      case 'go':go(v);break;
      case 'close':modal.close();break;
      case 'how':how();break;
      case 'theme':data.theme=dark()?'light':'dark';save();refresh();break;
      case 'setup':setup(v);break;
      case 'pool':
        if(!all.some(filters[v][1]))return notify({weak:'練習で迷った問題や不正解が入ります。',due:'今は復習の時間になった問題がありません。',star:'問題のしおりを押すとここに入ります。'}[v]);
        setup('learn',v);break;
      case 'lesson':setup('learn','all',v);break;
      case 'begin':begin();break;
      case 'daily':start('learn',p.daily(today()>=data.goal?data.goal:data.goal-today()));break;
      case 'resume':go('play');tick();break;
      case 'replace':data.run=null;start(pending.kind,pending.list,pending.minutes);pending=null;break;
      case 'pause':go('home');tick();break;
      case 'pick':selectChoice(+v);break;
      case 'hint':if(!r.hints[id]){r.hints[id]=true;save();refresh();getEl('.hint3').scrollIntoView({block:'nearest'});}break;
      case 'flag':r.flags[id]=!r.flags[id];save();refresh();break;
      case 'skip':
      case 'grade':
        if(scored(r,id)||r.kind!=='learn')return;
        if(key==='skip')r.answers[id]=[];
        if(key==='grade'&&!filled(r,id))return;
        p.grade(r,id);save();refresh();getEl('.feedback3').scrollIntoView({block:'nearest'});break;
      case 'next':if(r.kind==='exam'||scored(r,id))move(r.pos+1);break;
      case 'prev':move(r.pos-1);break;
      case 'flip':r.flipped=true;save();refresh();break;
      case 'rate':if(r.flipped){r.answers[id]=v==='1'?[1]:[];p.grade(r,id);move(r.pos+1);}break;
      case 'grid':grid();break;
      case 'jump':move(+v);break;
      case 'submit':finish();break;
      case 'errors':start('learn',result.order.filter(j=>!result.grades[j]));break;
      case 'recover':start(result.kind==='cards'?'cards':'learn',result.order.filter(j=>!result.grades[j]||doubtful(result,j)));break;
      case 'repeat':start(result.kind,result.order,result.minutes);break;
      case 'misses':{
        const on=b.getAttribute('aria-pressed')!=='true';
        b.setAttribute('aria-pressed',on);
        b.textContent=on?'全問を表示':'要復習だけ表示';
        root.querySelectorAll('[data-pass]').forEach(d=>d.hidden=on);
        getEl('#noMiss').hidden=!!getEl('.recap:not([hidden])');break;
      }
      case 'past':result=data.history[+v];go('results');break;
      case 'key':answerKey();break;
      case 'detail':detail(+v);break;
      case 'clear':tabFilter=tabUnit='all';search='';go('library');break;
      case 'studyList':start(v,[...detailList]);break;
      case 'star':updateTool(v,'star');break;
      case 'note':{
        focused=v;
        dialog('自分のメモ',`<p>${clean(cue(v)[0])}</p><textarea id="memo3" maxlength="2000" rows="6" aria-label="メモ" placeholder="迷った理由や覚え方を記録">${clean(item(v).note)}</textarea>
        <p class="muted">このブラウザに保存。空欄で保存すると消えます。</p>${btn('saveNote','保存する','primary wide')}`);
        getEl('#memo3').focus();break;
      }
      case 'saveNote':updateTool(focused,'note');break;
      case 'export':backup();break;
      case 'import':getEl('#file3').click();break;
      case 'restore':
        if(p.replace(imported)){data=p.data;go('home');tick();notify('記録を復元しました。');}
        else notify('データを保存できません。');
        break;
    }
  }
  root.addEventListener('click',e=>{
    const b=e.target.closest('[data-c]');
    if(b && !b.disabled)action(b);
  });
  root.addEventListener('input',e=>{if(e.target.id==='query3'){search=e.target.value;showList();}});
  root.addEventListener('change',e=>{
    const t=e.target;
    if(['lesson3','filter3','count3'].includes(t.id))updateSetup();
    if(['unit3','scope3'].includes(t.id)){tabUnit=getEl('#unit3').value;tabFilter=getEl('#scope3').value;showList();}
    if(t.id==='file3'){restore(t.files[0]);t.value='';}
    if(t.id==='theme3')data.theme=t.value;
    if(t.id==='goal3')data.goal=+t.value;
    if(t.id==='large3')data.large=t.checked;
    if(t.id==='theme3'||t.id==='goal3'||t.id==='large3'){save();refresh();}
  });
  document.addEventListener('keydown',e=>{
    if(root.hidden||page!=='play'||modal.open||document.querySelector('dialog[open]')||e.altKey||e.metaKey||e.ctrlKey||e.repeat)return;
    if(/^[1-5]$/.test(e.key))getEl('[data-c="pick:'+e.key+'"]')?.click();
    if(e.key==='Enter'&&!e.target.closest('button,input,select,textarea,summary')){
      e.preventDefault();getEl('.actions3 .primary,[data-c="flip"]')?.click();
    }
  });
  sys.addEventListener('change',()=>{if(!root.hidden)applyTheme();});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick();});
  return {open,close};
}
