import test from 'node:test';import assert from 'node:assert/strict';
import * as C from '../js/calc.js';
test('BMI and China class',()=>{assert.equal(C.bmi(70,175).toFixed(1),'22.9');assert.equal(C.bmiClassChina(24),'超重')});
test('Mifflin BMR male/female',()=>{assert.equal(C.bmrMifflin({sex:'male',weightKg:70,heightCm:175,age:23}),1683.75);
 assert.equal(C.bmrMifflin({sex:'female',weightKg:70,heightCm:175,age:23}),1517.75)});
test('TDEE and target floor',()=>{assert.equal(C.tdee(1600,'light'),2240);assert.equal(C.targetCalories(1300,'lose'),1200)});
test('food scaling and GL',()=>{const e=C.scaleFood({name:'x',category:'grain',kcal:100,protein:10,carbs:20,fat:1,fiber:2,sodium:10,sugar:1,calcium:10,iron:1,vitC:1,potassium:10,gi:50},200);
 assert.equal(e.kcal,200);assert.equal(e.gl,18)});
test('photo uncertainty interval',()=>assert.deepEqual(C.photoUncertainty(600),{low:450,high:750}));
test('diet score bounds',()=>{const t={kcal:2000,protein:90,fiber:28,sodium:1500,sugar:20};
 const tg={kcal:2000,proteinG:90,fiber:28};
 const s=C.dietScore(t,tg,{vegetable:400,fruit:200,grain:300,protein:150,dairy:300,fat:30});
 assert.ok(s>=85&&s<=100)});
test('macro targets sum near kcal',()=>{const m=C.macroTargets(2000,90);
 assert.ok(Math.abs(m.proteinG*4+m.fatG*9+m.carbG*4-2000)<2)});
test('adequacy clamps',()=>{assert.equal(C.adequacy(200,100),1);assert.equal(C.adequacy(50,0),0)});
test('bmi class boundaries',()=>{assert.equal(C.bmiClassChina(18.5),'正常');assert.equal(C.bmiClassChina(28),'肥胖')});
test('cross-midnight detection',()=>{
 assert.equal(C.localDate(new Date(2027,0,1,23,59)),'2027-01-01');
 assert.equal(C.isNewDay('2027-01-01',new Date(2027,0,1,23,59)),false);
 assert.equal(C.isNewDay('2027-01-01',new Date(2027,0,2,0,1)),true);
});
test('null nutrients excluded from totals',()=>{
 const e=C.scaleFood({name:'x',category:'protein',kcal:100,protein:10,carbs:0,fat:1,fiber:null,sodium:10,sugar:0,calcium:null,iron:1,vitC:null,potassium:100,gi:0},200);
 assert.equal(e.fiber,null);
 const t=C.sumEntries([e]);assert.equal(t.kcal,200);assert.equal(t.fiber,0);
 assert.equal(t.missing.fiber,1);assert.equal(t.missing.calcium,1);
});
test('demo entries cover today + past 29 days, today 1800-2000 kcal',async()=>{
 const {FOODS}=await import('../js/data.js');
 const byId=new Map(FOODS.map(f=>[f.id,f]));
 const e=C.buildDemoEntries({today:'2027-01-01',targetKcal:2357,foods:FOODS});
 assert.equal(new Set(e.map(x=>x.date)).size,30);
 assert.ok(e.every(x=>x.demo===true&&byId.has(x.foodId)&&x.grams>=5));
 const dates=[...new Set(e.map(x=>x.date))].sort();
 assert.equal(dates[0],'2026-12-03');assert.equal(dates.at(-1),'2027-01-01');
 const kcal=d=>e.filter(x=>x.date===d).reduce((a,x)=>a+byId.get(x.foodId).kcal*x.grams/100,0);
 const todayKcal=kcal('2027-01-01');
 assert.ok(todayKcal>=1800&&todayKcal<=2000,`today ${todayKcal}`);
 const meals=new Set(e.filter(x=>x.date==='2027-01-01').map(x=>x.meal));
 assert.deepEqual([...meals].sort(),['午餐','加餐','早餐','晚餐'].sort());
 // 目标很低/很高时今日仍钳制在 1800-2000
 for(const t of [1200,4000]){
  const e2=C.buildDemoEntries({today:'2027-01-01',targetKcal:t,foods:FOODS});
  const k=e2.filter(x=>x.date==='2027-01-01').reduce((a,x)=>a+byId.get(x.foodId).kcal*x.grams/100,0);
  assert.ok(k>=1750&&k<=2050,`target ${t} -> ${k}`);}
});
test('period tab label follows selected period',()=>{
 assert.deepEqual(C.periodTabLabel({type:'today'}),{lines:['今日'],aria:'今日'});
 assert.deepEqual(C.periodTabLabel({type:'week'}).lines,['本周']);
 assert.deepEqual(C.periodTabLabel({type:'month'}).lines,['本月']);
 const c=C.periodTabLabel({type:'custom',start:'2026-12-18',end:'2026-12-31'});
 assert.deepEqual(c.lines,['12/18','12/31']);
 assert.equal(c.aria,'今日（自定义 2026-12-18 至 2026-12-31）');
 assert.deepEqual(C.periodTabLabel({type:'custom'}).lines,['自定义']);
 assert.deepEqual(C.periodTabLabel({}).lines,['今日']);
 assert.deepEqual(C.periodTabLabel({type:'bogus'}).lines,['今日']);
});
test('countup easing/interpolate/format',async()=>{
 const U=await import('../js/countup.js');
 assert.equal(U.easeOutCubic(0),0);assert.equal(U.easeOutCubic(1),1);
 assert.ok(Math.abs(U.easeOutCubic(.5)-.875)<1e-9);
 assert.ok(Math.abs(U.easeOutQuart(.5)-.9375)<1e-9);
 assert.equal(U.interpolate(100,200,.25),125);
 assert.equal(U.interpolate(200,100,.5),150); // 递减同样补间
 assert.equal(U.formatNum(1942.6,0),'1943');
 assert.equal(U.formatNum(70,1),'70.0');assert.equal(U.formatNum(70.25,1),'70.3');
 assert.equal(U.formatNum(NaN,0),'0');
});
test('countup tween续接/不变不触发/错峰',async()=>{
 const U=await import('../js/countup.js');
 // 假时钟+假 rAF 手动驱动
 let now=0,queue=new Map(),seq=0;
 const env={_now:()=>now,_raf:cb=>{const id=++seq;queue.set(id,cb);return id},
  _cancel:id=>queue.delete(id)};
 const step=ms=>{now+=ms;const cbs=[...queue.values()];queue.clear();cbs.forEach(cb=>cb());};
 const seen=[];const onUpdate=v=>seen.push(v);
 U.tweenValue('t1',100,{duration:450,onUpdate,...env});
 step(225);const mid=seen.at(-1);
 assert.ok(mid>80&&mid<100,`mid ${mid}`); // easeOutCubic 半程约 87.5
 // 中途改目标 200：从当前显示值续接，不跳回 0
 U.tweenValue('t1',200,{duration:450,onUpdate,...env});
 step(16);assert.ok(seen.at(-1)>=mid&&seen.at(-1)<200,`续接 ${seen.at(-1)} >= ${mid}`);
 step(500);assert.equal(seen.at(-1),200);
 // 值没变：立即写终值且不排动画帧
 const n=seen.length;U.tweenValue('t1',200,{duration:450,onUpdate,...env});
 assert.equal(seen.length,n+1);assert.equal(queue.size,0);
 // 错峰 delay：等待期保持起始值
 const seen2=[];U.tweenValue('t2',80,{duration:450,delay:80,onUpdate:v=>seen2.push(v),...env});
 step(40);assert.equal(seen2.length,0);
 step(600);assert.equal(seen2.at(-1),80);
 // 递减
 const seen3=[];U.tweenValue('t1',50,{duration:450,onUpdate:v=>seen3.push(v),...env});
 step(225);assert.ok(seen3.at(-1)<200&&seen3.at(-1)>50);
 step(300);assert.equal(seen3.at(-1),50);
});

test('countup 指标卡同步补间：同帧同 progress/终值/续接/reduced',async()=>{
 const U=await import('../js/countup.js');
 let now=0,queue=new Map(),seq=0;
 const env={_now:()=>now,_raf:cb=>{const id=++seq;queue.set(id,cb);return id},
  _cancel:id=>queue.delete(id),_reduced:()=>false};
 const step=ms=>{now+=ms;const cbs=[...queue.values()];queue.clear();cbs.forEach(cb=>cb());};
 // 首次从 0：数值 1822、比值 0.97 同一时间轴 450ms easeOutCubic
 const frames=[];
 U.tweenMetric('m1',{value:1822,ratio:.97},{duration:450,onUpdate:f=>frames.push(f),...env});
 step(225); // 半程：eased progress=.875
 let f=frames.at(-1);
 assert.ok(Math.abs(f.progress-.875)<1e-9,`progress ${f.progress}`);
 // 同一帧：数字进度比 == 比值进度比 == fill 进度比 == progress（严格联动）
 assert.ok(Math.abs(f.value/1822-f.progress)<1e-9);
 assert.ok(Math.abs(f.ratio/.97-f.progress)<1e-9);
 assert.ok(Math.abs(f.fillPct/97-f.progress)<1e-9);
 assert.equal(f.pct,Math.round(f.ratio*100));
 step(225);f=frames.at(-1);
 assert.equal(f.value,1822);assert.equal(f.ratio,.97);
 assert.equal(f.pct,97);assert.equal(f.fillPct,97);assert.equal(f.progress,1);
 assert.deepEqual(U.peekMetric('m1'),{value:1822,ratio:.97});
 // 值没变：立即写终帧且不排动画帧
 const n=frames.length;
 U.tweenMetric('m1',{value:1822,ratio:.97},{duration:450,onUpdate:f=>frames.push(f),...env});
 assert.equal(frames.length,n+1);assert.equal(queue.size,0);
 // 超 100%：百分比文字不钳制、填充满格 100
 const over=[];
 U.tweenMetric('m1',{value:2600,ratio:1.36},{duration:450,onUpdate:f=>over.push(f),...env});
 step(450);f=over.at(-1);
 assert.equal(f.pct,136);assert.equal(f.fillPct,100);assert.equal(f.value,2600);
 // 中途改目标：从当前显示帧续接，不跳回起点
 const cont=[];
 U.tweenMetric('m1',{value:1000,ratio:.5},{duration:450,onUpdate:f=>cont.push(f),...env});
 step(150);const mid=cont.at(-1);
 assert.ok(mid.value<2600&&mid.value>1000,`mid ${mid.value}`);
 U.tweenMetric('m1',{value:2000,ratio:1},{duration:450,onUpdate:f=>cont.push(f),...env});
 step(16);f=cont.at(-1);
 assert.ok(f.value>=mid.value&&f.value<2000,`续接 ${f.value} >= ${mid.value}`);
 // 续接后新旅程内三者仍同 progress
 const pv=(f.value-mid.value)/(2000-mid.value),pr=(f.ratio-mid.ratio)/(1-mid.ratio);
 assert.ok(Math.abs(pv-pr)<1e-9&&Math.abs(pv-f.progress)<1e-9);
 step(500);assert.equal(cont.at(-1).value,2000);assert.equal(cont.at(-1).pct,100);
 // 同目标进行中换回调（DOM 重建）：不重启、立即回写当前帧
 const a=[],b=[];
 U.tweenMetric('m2',{value:500,ratio:.5},{duration:450,onUpdate:f=>a.push(f),...env});
 step(100);const cur=a.at(-1);
 U.tweenMetric('m2',{value:500,ratio:.5},{duration:450,onUpdate:f=>b.push(f),...env});
 assert.equal(b.length,1);assert.equal(b[0].value,cur.value);
 assert.equal(b[0].progress,cur.progress);
 step(400);assert.equal(b.at(-1).value,500);
 // reduced-motion：直达终值、不排帧
 const red=[];
 U.tweenMetric('m3',{value:91,ratio:1.36},
  {duration:450,onUpdate:f=>red.push(f),...env,_reduced:()=>true});
 assert.equal(red.length,1);assert.equal(red[0].value,91);
 assert.equal(red[0].pct,136);assert.equal(red[0].fillPct,100);
 assert.equal(queue.size,0);
 // 小数位格式（纤维 25.8 / BMI 20.9 / 腰高比 0.48 / 能量密度 0.90）
 assert.equal(U.formatNum(25.84,1),'25.8');
 assert.equal(U.formatNum(20.94,1),'20.9');
 assert.equal(U.formatNum(.484,2),'0.48');
 assert.equal(U.formatNum(.9,2),'0.90');
});

test('countup 折叠展开重置：resetMetric 后从 0 重滚且三者同步（v118）',async()=>{
 const U=await import('../js/countup.js');
 let now=0,queue=new Map(),seq=0;
 const env={_now:()=>now,_raf:cb=>{const id=++seq;queue.set(id,cb);return id},
  _cancel:id=>queue.delete(id),_reduced:()=>false};
 const step=ms=>{now+=ms;const cbs=[...queue.values()];queue.clear();cbs.forEach(cb=>cb());};
 // 先滚到终值（模拟展开前已显示真实值）
 U.tweenMetric('mx',{value:1822,ratio:.97},{duration:450,onUpdate:()=>{},...env});
 step(450);assert.deepEqual(U.peekMetric('mx'),{value:1822,ratio:.97});
 // 收起不倒滚：不调用 reset 时记账保持终值（普通补间续接前提）
 assert.deepEqual(U.peekMetric('mx'),{value:1822,ratio:.97});
 // 展开：重置起点为 0，再滚同一目标——从近 0 单调递增、三者同 progress
 U.resetMetric('mx');
 assert.deepEqual(U.peekMetric('mx'),{value:0,ratio:0});
 assert.equal(U.isMetricAnimating('mx'),false);
 const frames=[];
 U.tweenMetric('mx',{value:1822,ratio:.97},{duration:450,onUpdate:f=>frames.push(f),...env});
 step(16);let f=frames.at(-1);
 assert.ok(f.value>0&&f.value<1822*.2,`首帧近 0：${f.value}`);
 assert.ok(Math.abs(f.value/1822-f.progress)<1e-9);
 assert.ok(Math.abs(f.ratio/.97-f.progress)<1e-9);
 assert.ok(Math.abs(f.fillPct/97-f.progress)<1e-9);
 step(209);f=frames.at(-1); // 半程 progress=.875
 assert.ok(Math.abs(f.progress-.875)<1e-9);
 step(225);f=frames.at(-1);
 assert.equal(f.value,1822);assert.equal(f.pct,97);assert.equal(f.fillPct,97);
 // 再次收起→展开：再次从 0 重滚（不因同目标被当作不变不触发）
 U.resetMetric('mx');const again=[];
 U.tweenMetric('mx',{value:1822,ratio:.97},{duration:450,onUpdate:f=>again.push(f),...env});
 step(225);assert.ok(Math.abs(again.at(-1).value-1822*.875)<1e-6);
 step(225);assert.equal(again.at(-1).value,1822);
 // 动画中途重置：旧帧取消，不再回调旧 onUpdate
 const old=[],neu=[];
 U.tweenMetric('mx',{value:500,ratio:.5},{duration:450,onUpdate:f=>old.push(f),...env});
 step(100);const oldN=old.length;
 U.resetMetric('mx',env._cancel);
 U.tweenMetric('mx',{value:1822,ratio:.97},{duration:450,onUpdate:f=>neu.push(f),...env});
 step(450);
 assert.equal(old.length,oldN,'旧动画已取消');
 assert.equal(neu.at(-1).value,1822);
 // reset 后 reduced-motion：直达终值
 U.resetMetric('mx');const red=[];
 U.tweenMetric('mx',{value:91,ratio:1.36},
  {duration:450,onUpdate:f=>red.push(f),...env,_reduced:()=>true});
 assert.equal(red.length,1);assert.equal(red[0].value,91);assert.equal(red[0].pct,136);
});
