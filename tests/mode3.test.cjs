// Run with node --test tests/mode3.test.cjs
const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
function boot(storage=new Map()){
  const ctx=vm.createContext({
    localStorage:{setItem:(k,v)=>storage.set(k,v),getItem:k=>storage.get(k)??null}
  });
  for(const file of ['mode3.js','recall.js','planner.js']){
    vm.runInContext(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),ctx);
  }
  return vm.runInContext('({p:createPlanner(MODE3),cards:RECALL})',ctx);
}
test('Every question has a recall card and original one-based answer indices',()=>{
  const {p,cards}=boot();
  assert.equal(new Set(p.all).size,p.all.length);
  for(const id of p.all){
    const q=p.get(id);
    assert.equal(cards[p.number(id)].length,4);
    assert.ok(q.answer.every(n=>q.choices[n-1]));
    assert.ok(p.hit(id,[...q.answer].reverse()));
    assert.equal(p.hit(id,q.answer.slice(1)),false);
  }
});
test('A reload cannot award points twice. Cards do not change quiz accuracy.',()=>{
  const storage=new Map();
  let {p}=boot(storage);
  const id=p.all[0];
  const r=p.data.run=p.session('learn',[id]);
  r.answers[id]=p.get(id).answer;r.flags[id]=true;
  p.grade(r,id);p.save();
  p=boot(storage).p;p.load();p.grade(p.data.run,id);
  assert.equal(p.item(id).tries,1);
  assert.equal(p.weak(id),true);
  p.finish();
  const card=p.data.run=p.session('cards',[id]);
  card.answers[id]=[];p.grade(card,id);p.finish();
  assert.equal(p.item(id).tries,1);
  assert.equal(p.item(id).hits,1);
  assert.equal(p.weak(id),true);
  assert.ok(p.valid(JSON.parse(JSON.stringify(p.data))));
});
test('Exam grades unanswered and incomplete questions once, including timeout',()=>{
  const {p}=boot();
  const id=p.all.find(k=>p.get(k).answer.length===2);
  const r=p.data.run=p.session('exam',[id,p.all[0]],3);
  r.answers[id]=[p.get(id).answer[0]];
  assert.equal(p.filled(r,id),false);
  p.finish(true);p.finish(true);
  assert.equal(p.data.history.length,1);
  assert.equal(p.tally(r),0);
  assert.equal(p.data.days[p.day()].n,2);
  assert.ok(p.item(id).due>Date.now());
  p.edit(id).due=Date.now()-1;
  assert.equal(p.daily(1)[0],id);
});
test('Invalid backup content is refused',()=>{
  const {p}=boot();
  const r=p.data.run=p.session('exam',p.all,0);
  assert.ok(p.valid(p.data));
  r.answers[p.all[0]]=[999];
  assert.ok(!p.valid(p.data));
});
