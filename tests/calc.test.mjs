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
test('demo entries cover 2026-11-01..2027-01-01 (62 days, 992 entries)',async()=>{
 const {FOODS}=await import('../js/data.js');
 const byId=new Map(FOODS.map(f=>[f.id,f]));
 const e=C.buildDemoEntries({targetKcal:2357,foods:FOODS});
 assert.equal(C.DEMO_START,'2026-11-01');assert.equal(C.DEMO_END,'2027-01-01');
 assert.equal(e.length,992);
 const dates=[...new Set(e.map(x=>x.date))].sort();
 assert.equal(dates.length,62);
 assert.equal(dates[0],'2026-11-01');assert.equal(dates.at(-1),'2027-01-01');
 // 连续无缺日、每天16条四餐齐全
 for(let i=0;i<62;i++){
  const d=dates[i],day=e.filter(x=>x.date===d);
  assert.equal(day.length,16,d);
  assert.deepEqual([...new Set(day.map(x=>x.meal))].sort(),['午餐','加餐','早餐','晚餐'].sort(),d);
  if(i)assert.equal((Date.parse(d)-Date.parse(dates[i-1]))/864e5,1,d);
 }
 assert.ok(e.every(x=>x.demo===true&&byId.has(x.foodId)&&x.grams>=5));
 const kcal=d=>e.filter(x=>x.date===d).reduce((a,x)=>a+byId.get(x.foodId).kcal*x.grams/100,0);
 const lastKcal=kcal('2027-01-01');
 assert.ok(lastKcal>=1800&&lastKcal<=2000,`last ${lastKcal}`);
 // 每天热量围绕目标合理波动
 for(const d of dates){const k=kcal(d);assert.ok(k>=1500&&k<=2200,`${d} ${k}`)}
 // 目标很低/很高时末日仍钳制在 1800-2000
 for(const t of [1200,4000]){
  const e2=C.buildDemoEntries({targetKcal:t,foods:FOODS});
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

test('countup v119 通用绑定：data-cu/data-cu-bar/排除规则/重置重滚/单调度',async()=>{
 const U=await import('../js/countup.js');
 let now=0,queue=new Map(),seq=0;
 const env={_now:()=>now,_raf:cb=>{const id=++seq;queue.set(id,cb);return id},
  _cancel:id=>queue.delete(id),_reduced:()=>false};
 const step=ms=>{now+=ms;const cbs=[...queue.values()];queue.clear();cbs.forEach(cb=>cb());};
 const el=(dataset,tagName='SPAN',closest=null)=>({dataset,tagName,textContent:'',
  style:{props:{},setProperty(k,v){this.props[k]=v}},
  classList:{add(){}},closest:sel=>closest});
 const num=el({cu:'g1',cuTo:'1822',cuDec:'0'});
 const pct=el({cu:'g1pct',cuTo:'97',cuDec:'0'});
 const bar=el({cuBar:'g1w',cuBarTo:'97'},'I');
 const input=el({cu:'bad1',cuTo:'150'},'INPUT');            // 输入框排除
 const stat=el({cu:'bad2',cuTo:'2027',cuStatic:''});        // 日期/版本标记排除
 const inStatic=el({cu:'bad3',cuTo:'5'},'SPAN',{});         // 静态子树排除
 const sr=el({cu:'bad4',cuTo:'5'},'SPAN',{});               // sr-only 表排除
 const canvas=el({cu:'bad5',cuTo:'5'},'CANVAS');            // 坐标轴排除
 const root={querySelectorAll:sel=>sel==='[data-cu]'
   ?[num,pct,input,stat,inStatic,sr,canvas]:sel==='[data-cu-bar]'?[bar]:[]};
 const bound=U.bindCountups(root,env);
 assert.deepEqual(bound,{numbers:2,bars:1},'只绑数据数字与进度条');
 assert.equal(queue.size,1,'大量数字共用单一 rAF 调度');
 assert.equal(U.activeTweenCount(),3);
 step(225); // 半程 easeOutCubic progress=.875，三者同进度
 assert.equal(num.textContent,'1594'); // 1822*.875=1594.25
 assert.equal(pct.textContent,'85');   // 97*.875=84.875
 assert.ok(Math.abs(parseFloat(bar.style.props['--w'])-97*.875)<1e-9);
 step(225);
 assert.equal(num.textContent,'1822');assert.equal(pct.textContent,'97');
 assert.equal(bar.style.props['--w'],'97%');
 assert.equal(queue.size,0);assert.equal(U.activeTweenCount(),0);
 // 值没变重绑：立即写终值、不排帧
 U.bindCountups(root,env);assert.equal(queue.size,0);
 assert.equal(num.textContent,'1822');
 // 变化续接：目标改 2000，从当前 1822 补间不跳回 0
 num.dataset.cuTo='2000';U.bindCountups(root,env);
 step(16);const v=+num.textContent;
 assert.ok(v>1822&&v<2000,`续接 ${v}`);
 step(500);assert.equal(num.textContent,'2000');
 // 折叠展开重置：全部回 0 帧，再绑从 0 重滚
 const reset=U.resetCountups(root);
 assert.deepEqual(reset,{numbers:2,bars:1,metrics:0});
 assert.equal(num.textContent,'0');assert.equal(pct.textContent,'0');
 assert.equal(bar.style.props['--w'],'0%');
 assert.equal(U.peekValue('g1'),0);
 U.bindCountups(root,env);
 step(225);assert.equal(num.textContent,'1750'); // 2000*.875，从 0 重滚
 step(225);assert.equal(num.textContent,'2000');
 // reduced-motion：直达终值不排帧
 const num2=el({cu:'g2',cuTo:'25.8',cuDec:'1'});
 const root2={querySelectorAll:sel=>sel==='[data-cu]'?[num2]:[]};
 U.bindCountups(root2,{...env,_reduced:()=>true});
 assert.equal(num2.textContent,'25.8');assert.equal(queue.size,0);
 // parseCuSpec 排除与非法值
 assert.equal(U.parseCuSpec(input),null);
 assert.equal(U.parseCuSpec(stat),null);
 assert.equal(U.parseCuSpec(canvas),null);
 assert.equal(U.parseCuSpec(el({cu:'x',cuTo:'abc'})),null);
 assert.deepEqual(U.parseCuSpec(el({cu:'x',cuTo:'0.48',cuDec:'2',cuDelay:'40'})),
  {key:'x',to:.48,decimals:2,delay:40});
 assert.equal(U.parseCuBarSpec(el({cuBar:'b',cuBarTo:'136'})).to,100); // 条钳制满格
});
test('imbalance unified deviation bands (v123)',()=>{
 const t=(f,...a)=>f(...a)?.text??null, l=(f,...a)=>f(...a)?.level??0;
 // 统一分档：90–110%容差不标（含90/110）；偏离(10,20)%轻；[20,40]%中（80/120明显起点）；>40%重
 for(const r of [.9,.97,1,1.07,1.1])assert.equal(t(C.imbalanceEnergy,r),null,`ratio ${r}`);
 assert.equal(t(C.imbalanceEnergy,.89),'失衡 · 偏低');assert.equal(t(C.imbalanceEnergy,1.11),'失衡 · 偏高');
 assert.equal(l(C.imbalanceEnergy,.81),1);assert.equal(l(C.imbalanceEnergy,1.19),1);
 assert.equal(t(C.imbalanceEnergy,.8),'明显失衡 · 偏低');assert.equal(t(C.imbalanceEnergy,1.2),'明显失衡 · 偏高');
 assert.equal(l(C.imbalanceEnergy,.6),2);assert.equal(l(C.imbalanceEnergy,1.4),2); // 偏离恰40%仍明显
 assert.equal(t(C.imbalanceEnergy,.599),'重度失衡 · 偏低');assert.equal(t(C.imbalanceEnergy,1.41),'重度失衡 · 偏高');
 // Pan 验证例：纤维92%/109%不标（卡面目标28g）；蛋白质136%明显、166%重度（目标67g）；饮水71%明显偏低
 assert.equal(t(C.imbalanceFiber,28*.92),null);assert.equal(t(C.imbalanceFiber,28*1.09),null);
 assert.equal(t(C.imbalanceProtein,67*1.36,67),'明显失衡 · 偏高');
 assert.equal(t(C.imbalanceProtein,67*1.66,67),'重度失衡 · 偏高');
 assert.equal(t(C.imbalanceWater,1700*.71,1700),'明显失衡 · 偏低');
 // 蛋白/纤维/饮水同基准百分比：90%不标、89%轻、80%明显、59%重度；超目标同理
 assert.equal(t(C.imbalanceProtein,67*.9,67),null);assert.equal(l(C.imbalanceProtein,67*.89,67),1);
 assert.equal(l(C.imbalanceFiber,28*.8),2);assert.equal(l(C.imbalanceFiber,28*.59),3);
 assert.equal(l(C.imbalanceWater,1700*1.3,1700),2);assert.equal(l(C.imbalanceWater,1500*.85,1500),1);
 // 临床切点保留：BMI/腰高比/能量密度/BMR
 assert.equal(t(C.imbalanceBmi,22.9),null);assert.equal(t(C.imbalanceBmi,17),'明显失衡 · 体重过低');
 assert.equal(t(C.imbalanceBmi,15.9),'重度失衡 · 体重过低');assert.equal(t(C.imbalanceBmi,24),'明显失衡 · 超重');
 assert.equal(t(C.imbalanceBmi,28),'重度失衡 · 肥胖');
 assert.equal(l(C.imbalanceWhtr,.39),1);assert.equal(t(C.imbalanceWhtr,.49),null);
 assert.equal(l(C.imbalanceWhtr,.5),2);assert.equal(l(C.imbalanceWhtr,.6),3);
 assert.equal(t(C.imbalanceDensity,1.5),null);assert.equal(l(C.imbalanceDensity,2),2);assert.equal(l(C.imbalanceDensity,2.01),3);
 assert.equal(t(C.imbalanceBmr,null,1684),null);
 assert.equal(l(C.imbalanceBmr,1684*.85,1684),2);assert.equal(l(C.imbalanceBmr,1684*.7,1684),3);
 assert.equal(t(C.imbalanceBmr,1800,1684),null);
});

test('imbalance interval/limit/micro unified (v123)',()=>{
 const t=(f,...a)=>f(...a)?.text??null, l=(f,...a)=>f(...a)?.level??0;
 // AMDR 区间类：区间内不标；外按边界偏离 ≤20%轻 ≤40%中 >40%重
 assert.equal(t(C.imbalanceAm,55,50,65),null);assert.equal(t(C.imbalanceAm,50,50,65),null);assert.equal(t(C.imbalanceAm,65,50,65),null);
 assert.equal(l(C.imbalanceAm,45,50,65),1);assert.equal(l(C.imbalanceAm,40,50,65),1); // 偏离恰20%轻
 assert.equal(l(C.imbalanceAm,39,50,65),2);assert.equal(l(C.imbalanceAm,29,50,65),3);
 assert.equal(l(C.imbalanceAm,78,50,65),1);assert.equal(l(C.imbalanceAm,79,50,65),2);assert.equal(l(C.imbalanceAm,92,50,65),3);
 assert.equal(l(C.imbalanceMacro,'protein',22,110,{kcal:2000}),1); // 宏量区蛋白走AMDR区间
 assert.equal(l(C.imbalanceMacro,'protein',29,145,{kcal:2000}),3);
 assert.equal(t(C.imbalanceMacro,'fat',25,55,{kcal:2000}),null);
 assert.equal(t(C.imbalanceMacro,'carbs',0,0,{kcal:0}),null);
 // 微量：低侧90%容差；RNI–UL不标；超UL以UL为基准 ≤110%不标、110–120轻/120–140中/>140重「过量」
 assert.equal(t(C.imbalanceCalcium,720),null);assert.equal(l(C.imbalanceCalcium,712),1);
 assert.equal(l(C.imbalanceCalcium,640),2);assert.equal(l(C.imbalanceCalcium,479),3);
 assert.equal(t(C.imbalanceCalcium,800),null);assert.equal(t(C.imbalanceCalcium,2000),null);
 assert.equal(t(C.imbalanceCalcium,2200),null);assert.equal(t(C.imbalanceCalcium,2300),'失衡 · 过量');
 assert.equal(l(C.imbalanceCalcium,2600),2);assert.equal(l(C.imbalanceCalcium,2900),3);
 assert.equal(t(C.imbalanceCalcium,null),null);
 assert.equal(t(C.imbalanceIron,10.8),null);assert.equal(l(C.imbalanceIron,10),1);
 assert.equal(t(C.imbalanceIron,42),null);assert.equal(l(C.imbalanceIron,50),1);assert.equal(l(C.imbalanceIron,55),2);
 assert.equal(t(C.imbalanceVitC,90),null);assert.equal(l(C.imbalanceVitC,89),1);assert.equal(l(C.imbalanceVitC,2600),2);
 // 钾百分比型双侧；钠/糖上限型以限值为基准
 assert.equal(t(C.imbalancePotassium,1800),null);assert.equal(l(C.imbalancePotassium,1700),1);
 assert.equal(l(C.imbalancePotassium,2600),2);assert.equal(t(C.imbalancePotassium,null),null);
 assert.equal(t(C.imbalanceSodium,2200),null);assert.equal(l(C.imbalanceSodium,2300),1);
 assert.equal(l(C.imbalanceSodium,2400),2);assert.equal(l(C.imbalanceSodium,2800),2);assert.equal(l(C.imbalanceSodium,2900),3);
 assert.equal(t(C.imbalanceSugar,27),null);assert.equal(l(C.imbalanceSugar,29),1);assert.equal(l(C.imbalanceSugar,32),2);assert.equal(l(C.imbalanceSugar,36),3);
 // 宝塔区间：30g油脂坚果不标；625g谷薯重度偏高；边界偏离20/40分档
 assert.equal(t(C.imbalanceRange,30,25,35),null);
 assert.equal(t(C.imbalanceRange,625,200,300),'重度失衡 · 偏高');
 assert.equal(l(C.imbalanceRange,170,200,300),1);assert.equal(l(C.imbalanceRange,160,200,300),1);
 assert.equal(l(C.imbalanceRange,150,200,300),2);assert.equal(l(C.imbalanceRange,119,200,300),3);
 assert.equal(l(C.imbalanceRange,360,200,300),1);assert.equal(l(C.imbalanceRange,400,200,300),2);
 assert.equal(l(C.imbalanceRange,421,200,300),3);assert.equal(t(C.imbalanceRange,250,200,300),null);
});
test('v148 zero values do not carry imbalance tags',()=>{
 const t=(f,...a)=>f(...a)?.text??null;
 // 新的一天尚未记录：所有 0 值指标都不应标失衡
 for(const f of [C.imbalanceEnergy,C.imbalanceFiber,C.imbalanceWater,C.imbalancePotassium,C.imbalanceCalcium,C.imbalanceIron,C.imbalanceVitC,C.imbalanceSodium,C.imbalanceSugar,C.imbalanceDensity])assert.equal(t(f,0),null,f.name);
 assert.equal(t(C.imbalanceEnergy,0),null);
 assert.equal(t(C.imbalanceRatio,0),null);
 assert.equal(t(C.imbalanceProtein,0,67),null);
 assert.equal(t(C.imbalanceFiber,0,28),null);
 assert.equal(t(C.imbalanceWater,0,1700),null);
 assert.equal(t(C.imbalanceMacro,'protein',0,0,{kcal:0}),null);
 assert.equal(t(C.imbalanceRange,0,300,500),null);
 assert.equal(t(C.imbalanceAm,0,50,65),null);
 // 非 0 仍按原分档
 assert.equal(t(C.imbalanceEnergy,.5),'重度失衡 · 偏低');
 assert.equal(t(C.imbalanceCalcium,400),'重度失衡 · 偏低');
 assert.equal(t(C.imbalanceRange,100,200,300),'重度失衡 · 偏低');
});
test('v149 daily water resets on a new day and keeps legacy today data',()=>{
 const today='2027-01-02',yest='2027-01-01';
 // 同日饮水保留
 assert.deepEqual(C.dailyWaterState({waterMl:1450,waterDate:today,entries:[],updatedAt:0,today}),{waterMl:1450,waterDate:today});
 // 明确属于昨天的饮水：即使更新发生在今天也清零
 assert.deepEqual(C.dailyWaterState({waterMl:1450,waterDate:yest,entries:[],updatedAt:new Date(2027,0,2,0,10).getTime(),today}),{waterMl:0,waterDate:today});
 // 旧版无 waterDate：新一天还没记录（最后保存昨天 23:40）→ 清掉昨天残留
 assert.deepEqual(C.dailyWaterState({waterMl:1450,entries:[{date:yest}],updatedAt:new Date(2027,0,1,23,40).getTime(),today}),{waterMl:0,waterDate:today});
 // 旧版但今天已有饮食记录 → 视为今天饮水并补日期
 assert.deepEqual(C.dailyWaterState({waterMl:1450,entries:[{date:today}],updatedAt:new Date(2027,0,1,23,40).getTime(),today}),{waterMl:1450,waterDate:today});
 // 旧版今天保存过 → 保留
 assert.deepEqual(C.dailyWaterState({waterMl:800,entries:[],updatedAt:new Date(2027,0,2,0,5).getTime(),today}),{waterMl:800,waterDate:today});
 // 缺值/越界收口，饮水 0 不标失衡
 assert.deepEqual(C.dailyWaterState({waterMl:null,waterDate:today,today}),{waterMl:0,waterDate:today});
 assert.deepEqual(C.dailyWaterState({waterMl:9999,waterDate:today,today}),{waterMl:6000,waterDate:today});
 assert.equal(C.imbalanceWater(0,1700),null);
 // 合并旧备份时不把旧 waterMl 配到本机今天的 waterDate 上
 const m=C.mergeBackup({_updatedAt:1,profile:{waterMl:1450,waterDate:today},entries:[]},
  {_updatedAt:2,profile:{waterMl:900},entries:[]});
 assert.equal(m.profile.waterMl,900);assert.equal('waterDate' in m.profile,false);
});
test('v129 period mean wording',()=>{
 assert.equal(C.periodMeanSuffix('today'),'');
 assert.equal(C.periodMeanSuffix('week'),'（周均）');
 assert.equal(C.periodMeanSuffix('month'),'（月均）');
 assert.equal(C.periodMeanSuffix('custom'),'（日均）');
 assert.equal(C.periodMeanWord('week'),'周均');
 assert.equal(C.periodMeanWord('month'),'月均');
});

test('v133 DRIs targets by age/sex/stage',()=>{
 const m=C.buildTargets({sex:'male',age:23,stage:'none'},{kcal:2000,proteinG:70});
 assert.equal(m.calcium,800);assert.equal(m.iron,12);assert.equal(m.kcal,2000);
 const f=C.buildTargets({sex:'female',age:55,stage:'none'},{kcal:1800,proteinG:55});
 assert.equal(f.calcium,1000);assert.equal(f.iron,12);assert.equal(f.water,1500);
 const p=C.buildTargets({sex:'female',age:28,stage:'pregnancy'},{kcal:1800,proteinG:55});
 assert.equal(p.kcal,2050);assert.equal(p.proteinG,70);assert.equal(p.iron,24);assert.equal(p.calcium,1000);
 const l=C.buildTargets({sex:'female',age:30,stage:'lactation'},{kcal:1800,proteinG:55});
 assert.equal(l.kcal,2250);assert.equal(l.proteinG,75);assert.equal(l.water,2100);
 // male 选孕期不生效
 const mp=C.buildTargets({sex:'male',age:30,stage:'pregnancy'},{kcal:2000,proteinG:70});
 assert.equal(mp.kcal,2000);
});
test('v133 mergeBackup merges entries by stable id',()=>{
 const a={_updatedAt:10,profile:{weightKg:70},entries:[{date:'2027-01-01',meal:'午餐',foodId:'rice',grams:200}],weights:[{date:'2027-01-01',kg:70}],favorites:['rice'],avoid:[]};
 const b={_updatedAt:20,profile:{weightKg:69},entries:[{date:'2027-01-01',meal:'午餐',foodId:'rice',grams:200},{date:'2027-01-01',meal:'晚餐',foodId:'egg',grams:55,id:'e-new'}],weights:[{date:'2027-01-01',kg:69}],favorites:['egg'],avoid:['虾']};
 const m=C.mergeBackup(a,b);
 assert.equal(m.entries.length,2);
 assert.equal(m.profile.weightKg,69);
 assert.equal(m.weights.length,1);assert.equal(m.weights[0].kg,69);
 assert.deepEqual(m.favorites.sort(),['egg','rice']);
 assert.deepEqual(m.avoid,['虾']);
 // 同一条记录 id 稳定
 const ids1=C.ensureEntryIds(a.entries).map(e=>e.id);
 const ids2=C.ensureEntryIds(a.entries).map(e=>e.id);
 assert.deepEqual(ids1,ids2);
});
test('v133 chinese dish tier + ingredient recalculation',()=>{
 const tofu={name:'豆腐',kcal:98,protein:9.2,carbs:4.2,fat:4.8,fiber:.5,sodium:7};
 const home=C.dishNutrition({main:tofu,mainG:60,other:{kcal:20,protein:2,carbs:3,fat:1,fiber:.5},oilG:5,sugarG:1,sodium:500});
 const light=C.dishNutrition({main:tofu,mainG:60,other:{kcal:20,protein:2,carbs:3,fat:1,fiber:.5},oilG:5*C.CN_TIERS.light.oil,sugarG:1*C.CN_TIERS.light.sugar,sodium:500*C.CN_TIERS.light.sodium});
 assert.ok(home.kcal>light.kcal);assert.ok(home.fat>light.fat);assert.ok(home.sodium>light.sodium);
 const moreOil=C.dishNutrition({main:tofu,mainG:60,other:{kcal:20,protein:2,carbs:3,fat:1,fiber:.5},oilG:10,sugarG:1,sodium:500});
 assert.ok(moreOil.kcal>home.kcal);assert.ok(moreOil.fat>home.fat);
});
test('v134 显示口径：目标取整/千分位格式',async()=>{
 const m=C.buildTargets({sex:'male',age:23,stage:'none'},{kcal:2357.25,proteinG:77.05});
 assert.equal(m.kcal,2360);assert.equal(m.proteinG,77);
 const f=C.buildTargets({sex:'female',age:28,stage:'pregnancy'},{kcal:1803,proteinG:55.4});
 assert.equal(f.kcal,2050);assert.equal(f.proteinG,70);
 const U=await import('../js/countup.js');
 assert.equal(U.formatNum(1822,0,true),'1,822');
 assert.equal(U.formatNum(3503,0,true),'3,503');
 assert.equal(U.formatNum(25.64,1,true),'25.6');
 assert.equal(U.formatNum(2000,0),'2000');
});
test('iter200-102 sanitize waterCupMl boundaries',()=>{
 assert.equal(C.sanitizeWaterCupMl(50),50);assert.equal(C.sanitizeWaterCupMl(1000),1000);
 assert.equal(C.sanitizeWaterCupMl(350),350);assert.equal(C.sanitizeWaterCupMl('350'),350);
 for(const v of [49,1001,0,-5,250.5,'x',null,undefined,NaN])assert.equal(C.sanitizeWaterCupMl(v),250,String(v));});
test('iter200-102 sanitize mealTemplates boundaries',()=>{
 assert.deepEqual(C.sanitizeMealTemplates(null),{v:1,items:[]});
 assert.deepEqual(C.sanitizeMealTemplates({}),{v:1,items:[]});
 const many={items:Array.from({length:25},(_,i)=>({id:'t'+i,name:'组合'+i,meal:'早餐',items:[{foodId:'rice',grams:100}]}))};
 assert.equal(C.sanitizeMealTemplates(many).items.length,20);
 assert.equal(C.sanitizeMealTemplates(many).items[0].id,'t5'); // 保留最近20
 const bad=C.sanitizeMealTemplates({items:[{id:'',items:[{foodId:'rice',grams:1}]},
  {id:'a',name:'x'.repeat(40),meal:'夜宵',items:[{foodId:'rice',grams:99999},{grams:5},null]},
  {id:'b',items:[]},{id:'c',items:[{grams:5}]}]});
 assert.equal(bad.items.length,1);assert.equal(bad.items[0].name.length,30);
 assert.equal(bad.items[0].meal,'加餐');assert.equal(bad.items[0].items[0].grams,5000);});
test('iter200-102 mergeBackup templates dedupe by id + cap20',()=>{
 const mk=(id,name)=>({id,name,meal:'早餐',items:[{foodId:'rice',grams:100}]});
 const local={_updatedAt:1,entries:[],mealTemplates:{v:1,items:[mk('a','本地'),mk('b','乙')]}};
 const cloud={_updatedAt:2,entries:[],mealTemplates:{v:1,items:[mk('a','云端'),
  ...Array.from({length:25},(_,i)=>mk('c'+i,'云'+i))]}};
 const m=C.mergeBackup(local,cloud);
 assert.equal(m.mealTemplates.items.length,20);
 assert.equal(m.mealTemplates.items.filter(t=>t.id==='a').length,0); // 被上限截掉也不重复
 const m2=C.mergeBackup(local,{_updatedAt:2,entries:[],mealTemplates:{v:1,items:[mk('a','云端')]}});
 assert.equal(m2.mealTemplates.items.length,2);
 assert.equal(m2.mealTemplates.items.find(t=>t.id==='a').name,'云端');});
test('iter200-102 copy entries unique ids, no demo/id carryover',()=>{
 const src=[{id:'old1',foodId:'rice',grams:200,meal:'午餐',date:'2027-01-01',demo:true},
  {id:'old2',foodId:'rice',grams:200,meal:'午餐',date:'2027-01-01'}];
 let n=0;const added=C.copyEntriesToDate(src,'2027-01-05',123,()=>(++n)/100);
 assert.equal(added.length,2);
 assert.equal(new Set(added.map(e=>e.id)).size,2);
 assert.ok(added.every(e=>e.date==='2027-01-05'&&!e.demo&&e.id!=='old1'&&e.id!=='old2'));
 const again=C.copyEntriesToDate(src,'2027-01-05',124,()=>(++n)/100);
 assert.equal(new Set([...added,...again].map(e=>e.id)).size,4);});
test('iter200-152 copy whole history day to today: non-demo only, new ids, history untouched',()=>{
 const entries=[{id:'y1',foodId:'rice',grams:180,meal:'午餐',date:'2027-01-01'},
  {id:'y2',foodId:'milk',grams:250,meal:'早餐',date:'2027-01-01'},
  {id:'yd',foodId:'egg',grams:55,meal:'早餐',date:'2027-01-01',demo:true},
  {id:'t1',foodId:'rice',grams:200,meal:'午餐',date:'2027-01-02'}];
 let n=0;const added=C.copyDayToDate(entries,'2027-01-01','2027-01-02',777,()=>(++n)/100);
 assert.equal(added.length,2); // 演示不复制、今日已有不重复带入
 assert.ok(added.every(e=>e.date==='2027-01-02'&&!e.demo&&!['y1','y2','t1'].includes(e.id)));
 assert.equal(new Set(added.map(e=>e.id)).size,2);
 assert.deepEqual(added.map(e=>[e.foodId,e.grams,e.meal]),[['rice',180,'午餐'],['milk',250,'早餐']]);
 assert.equal(entries.length,4);assert.equal(entries[0].id,'y1'); // 历史不改
 assert.deepEqual(C.copyDayToDate(entries,'2026-12-31','2027-01-02'),[]); // 空日
 assert.deepEqual(C.copyDayToDate([{id:'d',foodId:'rice',grams:1,meal:'午餐',date:'2026-12-30',demo:true}],'2026-12-30','2027-01-02'),[]); // 全演示
 assert.deepEqual(C.copyDayToDate(null,'2027-01-01','2027-01-02'),[]);});
test('iter200-102 export JSON/CSV same source row count',()=>{
 const entries=[{date:'2027-01-02',meal:'午餐',foodId:'rice',grams:200},
  {date:'2027-01-01',meal:'早餐',foodId:'egg',grams:55}];
 const json=JSON.stringify({entries});
 const csv=C.buildExportCsv(entries,e=>({name:e.foodId,kcal:100,protein:1,carbs:2,fat:3,fiber:4,sodium:5}));
 assert.equal(JSON.parse(json).entries.length,2);
 assert.equal(csv.replace(/^\ufeff/,'').split('\n').length,3); // 表头+2行
 assert.ok(csv.indexOf('2027-01-01')<csv.indexOf('2027-01-02')); // 按日期排序
 const evil=C.buildExportCsv([{date:'2027-01-01',meal:'午餐',foodId:'x',grams:1}],
  ()=>({name:'=cmd',kcal:0,protein:0,carbs:0,fat:0,fiber:0,sodium:0}));
 assert.ok(evil.includes(`"'=cmd"`));}); // 公式注入转义保留
test('iter200-102 local-only keys stripped from import/export state',()=>{
 const raw={entries:[],searchHistory:['米饭'],'nutriscope-search-history-v1':['蛋'],
  recipeFavorites:['r1'],photoHistory:[{name:'x'}],mealTemplates:{v:1,items:[]}};
 const out=C.stripLocalOnlyKeys(raw);
 for(const k of C.LOCAL_ONLY_KEYS)assert.ok(!(k in out),k);
 assert.ok(!JSON.stringify(out).includes('米饭'));
 assert.ok(raw.searchHistory); // 不改原对象，本机历史不受导入影响
 assert.equal(C.stripLocalOnlyKeys(null),null);});
test('iter200-111 bulk select toggle dedupe',()=>{
 assert.deepEqual(C.toggleBulkSelect([],'a'),['a']);
 assert.deepEqual(C.toggleBulkSelect(['a','b'],'a'),['b']);
 assert.deepEqual(C.toggleBulkSelect(['a','a'],'b'),['a','b']);});
test('iter200-111 bulk delete + restore exact order',()=>{
 const es=[{id:'1'},{id:'2'},{id:'3'},{id:'4'}];
 const {entries,removed}=C.bulkDeleteEntries(es,['2','4','nope']);
 assert.deepEqual(entries.map(e=>e.id),['1','3']);
 assert.deepEqual(removed.map(r=>r.index),[1,3]);
 assert.deepEqual(C.restoreBulkEntries(entries,removed).map(e=>e.id),['1','2','3','4']);
 assert.deepEqual(C.bulkDeleteEntries(es,[]).entries,es);});
test('iter200-111 bulk change meal only selected, invalid meal noop',()=>{
 const es=[{id:'1',meal:'早餐'},{id:'2',meal:'午餐'}];
 const out=C.bulkChangeMeal(es,['1'],'晚餐');
 assert.equal(out[0].meal,'晚餐');assert.equal(out[1].meal,'午餐');
 assert.equal(es[0].meal,'早餐'); // 不改原对象
 assert.equal(C.bulkChangeMeal(es,['1'],'夜宵'),es);});
test('iter200-121 ensureEntryIds unique: dup ids reassigned, missing stable',()=>{
 const src={id:'x',date:'2027-01-02',meal:'午餐',foodId:'rice',grams:200};
 const out=C.ensureEntryIds([src,{...src},{...src}]);
 assert.equal(out[0].id,'x');
 assert.equal(new Set(out.map(e=>e.id)).size,3);
 const miss=[{date:'2027-01-02',meal:'午餐',foodId:'rice',grams:200},
             {date:'2027-01-02',meal:'午餐',foodId:'rice',grams:200}];
 const a=C.ensureEntryIds(miss).map(e=>e.id),b=C.ensureEntryIds(miss).map(e=>e.id);
 assert.deepEqual(a,b);assert.notEqual(a[0],a[1]); // 缺 id 稳定且互异
 assert.notEqual(C.newEntryId(1,()=>0.1),C.newEntryId(1,()=>0.2));});
test('iter200-121 bulk ops only selected today entry despite dup/cross-date ids',()=>{
 const dup=C.ensureEntryIds([
  {id:'x',date:'2027-01-02',meal:'午餐',foodId:'rice',grams:200},
  {id:'x',date:'2027-01-02',meal:'午餐',foodId:'rice',grams:200},
  {id:'x',date:'2027-01-01',meal:'午餐',foodId:'rice',grams:200}]);
 const {entries,removed}=C.bulkDeleteEntries(dup,['x'],'2027-01-02');
 assert.equal(removed.length,1);assert.equal(entries.length,2);
 assert.deepEqual(C.restoreBulkEntries(entries,removed).map(e=>e.id),dup.map(e=>e.id));
 const changed=C.bulkChangeMeal(dup,['x'],'晚餐',undefined,'2027-01-02');
 assert.equal(changed[0].meal,'晚餐');
 assert.equal(changed[1].meal,'午餐');assert.equal(changed[2].meal,'午餐');});
test('iter200-121 mergeBackup keeps dup-id entries (no loss)',()=>{
 const mk=()=>({id:'x',date:'2027-01-02',meal:'午餐',foodId:'rice',grams:200});
 const m=C.mergeBackup({_updatedAt:1,entries:[mk(),mk()]},{_updatedAt:2,entries:[mk(),mk()]});
 assert.equal(m.entries.length,2);
 assert.equal(new Set(m.entries.map(e=>e.id)).size,2);});
test('iter200-123 editEntry grams/meal, invalid noop',()=>{
 const es=[{id:'1',grams:100,meal:'早餐'},{id:'2',grams:50,meal:'午餐'}];
 const out=C.editEntry(es,'1',{grams:150,meal:'晚餐'});
 assert.equal(out[0].grams,150);assert.equal(out[0].meal,'晚餐');assert.equal(out[1],es[1]);
 assert.equal(es[0].grams,100);
 assert.equal(C.editEntry(es,'1',{grams:0,meal:'晚餐'}),es);
 assert.equal(C.editEntry(es,'1',{grams:100,meal:'夜宵'}),es);
 assert.equal(C.editEntry(es,'nope',{grams:100,meal:'晚餐'}),es);});
test('iter200-125 pinFirst/togglePin local pinning order',()=>{
 const list=[{id:'a'},{id:'b'},{id:'c'}];
 assert.deepEqual(C.pinFirst(list,['c','a']).map(f=>f.id),['c','a','b']);
 assert.deepEqual(C.pinFirst(list,[]).map(f=>f.id),['a','b','c']);
 assert.deepEqual(C.togglePin(['a'],'b'),['b','a']);
 assert.deepEqual(C.togglePin(['b','a'],'b'),['a']);
 assert.equal(C.togglePin(Array.from({length:20},(_,i)=>'p'+i),'new').length,20);});
test('iter200-127 groupShopping fixed order, unknown->other, count kept',()=>{
 const items=[{id:'a',category:'grain'},{id:'b',category:'vegetable'},{id:'c',category:'weird'},{id:'d',category:'vegetable'}];
 const g=C.groupShopping(items);
 assert.deepEqual(g.map(x=>x.category),['vegetable','grain','other']);
 assert.deepEqual(g[0].items.map(i=>i.id),['b','d']);
 assert.equal(g.reduce((a,x)=>a+x.items.length,0),4);
 assert.deepEqual(C.groupShopping([]),[]);});

test('iter200-136 filterByCategory keeps order, unknown->other',()=>{
 const list=[{id:'a',category:'grain'},{id:'b',category:'weird'},{id:'c',category:'grain'}];
 assert.deepEqual(C.filterByCategory(list,'all').map(f=>f.id),['a','b','c']);
 assert.deepEqual(C.filterByCategory(list,'grain').map(f=>f.id),['a','c']);
 assert.deepEqual(C.filterByCategory(list,'other').map(f=>f.id),['b']);
 assert.deepEqual(C.filterByCategory(list,'fruit'),[]);});

test('iter200-141 categoryBrowse full-library category, pin>fav>rank, total+topN',()=>{
 const list=[{id:'a',name:'apple long name',category:'fruit',_rank:1},
  {id:'b',name:'梨',category:'fruit',_rank:0},
  {id:'c',name:'桃',category:'fruit',_rank:1},
  {id:'d',name:'米饭',category:'grain',_rank:0}];
 const r=C.categoryBrowse(list,'fruit',{pins:['c'],favorites:['a'],limit:2});
 assert.equal(r.total,3);
 assert.deepEqual(r.list.map(f=>f.id),['c','a']);
 assert.deepEqual(C.categoryBrowse(list,'dairy'),{total:0,list:[]});
 assert.equal(list[0].id,'a');});

test('iter200-142 filterEntriesByName name/zh/id, order kept, empty=all',()=>{
 const es=[{name:'Rice',zh:'米饭',foodId:'rice'},{name:'Egg',zh:'鸡蛋',foodId:'egg'},{name:'Rice cake',foodId:'rc'}];
 assert.deepEqual(C.filterEntriesByName(es,'rice').map(e=>e.foodId),['rice','rc']);
 assert.deepEqual(C.filterEntriesByName(es,'鸡蛋').map(e=>e.foodId),['egg']);
 assert.equal(C.filterEntriesByName(es,'  ').length,3);
 assert.deepEqual(C.filterEntriesByName(es,'不存在'),[]);
 assert.equal(es.length,3);});

test('iter200-144 localDataOverview counts only',()=>{
 const o=C.localDataOverview({entries:[{date:'2027-01-01'},{date:'2027-01-01',demo:true},{date:'2027-01-02'}],
  favorites:['a','b'],pins:['c'],weights:[{date:'2027-01-01',kg:70}],storageBytes:2048});
 assert.deepEqual(o,{entries:3,days:2,demo:1,favorites:2,pins:1,weights:1,storageKb:2});
 assert.deepEqual(C.localDataOverview(),{entries:0,days:0,demo:0,favorites:0,pins:0,weights:0,storageKb:0});});

test('iter200-146 portion memory sanitize/remember/last, cap200',()=>{
 assert.deepEqual(C.sanitizePortionMemory({a:100,b:0,c:'x',d:9999}),{a:100});
 assert.equal(C.lastPortion({a:80},'a'),80);
 assert.equal(C.lastPortion({},'a'),150);
 assert.equal(C.lastPortion(null,'a',120),120);
 const m=C.rememberPortion({a:100,b:50},'a',200);
 assert.deepEqual(Object.keys(m),['b','a']);assert.equal(m.a,200);
 assert.deepEqual(C.rememberPortion({a:100},'a',0),{a:100});
 const big={};for(let i=0;i<205;i++)big['f'+i]=100;
 assert.equal(Object.keys(C.sanitizePortionMemory(big)).length,200);});

test('iter200-161 bulkScaleGrams selected-only, clamp, invalid noop, undo',()=>{
 const es=[{id:'1',date:'2027-01-02',meal:'午餐',grams:200},
  {id:'2',date:'2027-01-02',meal:'晚餐',grams:33.3},
  {id:'1',date:'2027-01-01',meal:'午餐',grams:200},
  {id:'3',date:'2027-01-02',meal:'早餐',grams:4000}];
 const {entries,changed}=C.bulkScaleGrams(es,['1','2','3'],1.5,'2027-01-02');
 assert.equal(changed.length,3);
 assert.equal(entries[0].grams,300);assert.equal(entries[0].meal,'午餐');assert.equal(entries[0].id,'1');
 assert.equal(entries[1].grams,49.9); // 33.3*1.5 浮点 49.9499…→49.9 保留1位
 assert.equal(entries[2],es[2]); // 跨日期同 id 不动
 assert.equal(entries[3].grams,5000); // clamp 上限
 assert.equal(es[0].grams,200); // 不改原对象
 const back=C.restoreBulkGrams(entries,changed);
 assert.deepEqual(back.map(e=>e.grams),[200,33.3,200,4000]);
 assert.equal(C.bulkScaleGrams(es,['1'],0.05,'2027-01-02').entries,es); // 非法倍率 no-op
 assert.equal(C.bulkScaleGrams(es,['1'],11,'2027-01-02').entries,es);
 assert.equal(C.bulkScaleGrams(es,['1'],'x','2027-01-02').entries,es);
 assert.equal(C.bulkScaleGrams(es,[],2,'2027-01-02').entries,es); // 无选中 no-op
 assert.equal(C.bulkScaleGrams(es,['9'],2,'2027-01-02').changed.length,0);
 const small=C.bulkScaleGrams([{id:'a',date:'2027-01-02',grams:3}],['a'],0.1,'2027-01-02');
 assert.equal(small.entries[0].grams,1);}); // clamp 下限

test('iter200-163 weight edit/delete/latest sync helpers',()=>{
 const ws=[{date:'2027-01-01',kg:70},{date:'2027-01-02',kg:69.5}];
 const ed=C.editWeightRecord(ws,'2027-01-02',68.26);
 assert.equal(ed[1].kg,68.3);assert.equal(ws[1].kg,69.5); // 保留1位、不改原对象
 assert.equal(C.editWeightRecord(ws,'2027-01-02',20),ws); // 非法 no-op
 assert.equal(C.editWeightRecord(ws,'2027-01-02',300),ws);
 assert.equal(C.editWeightRecord(ws,'2026-12-31',68),ws); // 无此日期 no-op
 assert.equal(C.latestWeightKg(ed,70),68.3); // 同步取最新一条
 assert.equal(C.latestWeightKg(C.editWeightRecord(ws,'2027-01-01',65),70),69.5); // 改旧记录不改当前
 const del=C.deleteWeightRecord(ws,'2027-01-02');
 assert.deepEqual(del,[{date:'2027-01-01',kg:70}]);
 assert.equal(C.latestWeightKg(del,69.5),70); // 删最新回退上一条
 assert.equal(C.latestWeightKg([],69.5),69.5); // 无记录不变
 assert.equal(C.deleteWeightRecord(ws,'2026-12-31'),ws);});

test('iter200-165 formatDaySummary meals/totals/water, demo excluded',()=>{
 const s=C.formatDaySummary({date:'2027-01-02',
  entries:[{meal:'午餐',name:'米饭',grams:200},{meal:'早餐',name:'鸡蛋',grams:50.5},
   {meal:'午餐',name:'演示菜',grams:100,demo:true},{meal:'加餐',name:'苹果',grams:150}],
  totals:{kcal:866.4,protein:40.26,carbs:110,fat:20.04},waterMl:750});
 assert.equal(s,['食衡饮食摘要 2027-01-02','早餐：鸡蛋 50.5g','午餐：米饭 200g',
  '加餐：苹果 150g','总计：866 kcal · 蛋白 40.3g · 碳水 110g · 脂肪 20g','饮水：750 mL'].join('\n'));
 const h=C.formatDaySummary({date:'2027-01-01',entries:[],totals:{}});
 assert.equal(h,'食衡饮食摘要 2027-01-01\n暂无记录\n总计：0 kcal · 蛋白 0g · 碳水 0g · 脂肪 0g'); // 历史不带饮水
 const d=C.formatDaySummary({date:'2027-01-01',entries:[{meal:'演示',name:'x',grams:1,demo:true}],totals:{kcal:0}});
 assert.ok(d.includes('暂无记录')&&!d.includes('演示'));});

test('iter200-167 quickFoodIds pin>fav>recent dedupe/filter/cap6',()=>{
 const alive=new Set(['a','b','c','d','e','f','g','h']);
 const ids=C.quickFoodIds({pins:['c','gone','a'],favorites:['a','b'],
  recent:['b','d','e','f','g','h'],exists:id=>alive.has(id)});
 assert.deepEqual(ids,['c','a','b','d','e','f']); // 置顶序、失效跳过、去重、上限6
 assert.deepEqual(C.quickFoodIds({}),[]);
 assert.deepEqual(C.quickFoodIds({pins:['x'],exists:()=>false}),[]);});

test('iter200-171 backupReminder stale/never/dismiss boundaries',()=>{
 const DAY=864e5,now=Date.UTC(2027,0,20,12);
 // 超14天：恰14天不提醒，第15天提醒
 assert.deepEqual(C.backupReminder({lastBackupAt:now-14*DAY,hasRecords:true,now}),
  {show:false,reason:null,daysSince:14});
 assert.deepEqual(C.backupReminder({lastBackupAt:now-15*DAY,hasRecords:true,now}),
  {show:true,reason:'stale',daysSince:15});
 assert.equal(C.backupReminder({lastBackupAt:now-14*DAY-23*36e5,hasRecords:true,now}).show,false);
 // 从未备份：有记录才提醒，无记录不打扰
 assert.deepEqual(C.backupReminder({hasRecords:true,now}),{show:true,reason:'never',daysSince:null});
 assert.equal(C.backupReminder({hasRecords:false,now}).show,false);
 assert.equal(C.backupReminder({lastBackupAt:'x',hasRecords:true,now}).reason,'never');
 // 忽略后7天内不提醒，满7天再提醒
 const stale={lastBackupAt:now-30*DAY,hasRecords:true,now};
 assert.equal(C.backupReminder({...stale,dismissedAt:now-6*DAY}).show,false);
 assert.equal(C.backupReminder({...stale,dismissedAt:now-7*DAY}).show,true);
 assert.equal(C.backupReminder({hasRecords:true,now,dismissedAt:now-1*DAY}).show,false);
 // 新备份重置：备份晚于忽略且在14天内不提醒；未来时间戳按0天
 assert.equal(C.backupReminder({lastBackupAt:now-1*DAY,dismissedAt:now-2*DAY,hasRecords:true,now}).show,false);
 assert.deepEqual(C.backupReminder({lastBackupAt:now+DAY,hasRecords:true,now}),
  {show:false,reason:null,daysSince:0});
 // 本机键登记：导入剥离备份/份数字段
 const stripped=C.stripLocalOnlyKeys({entries:[],'nutriscope-last-backup-v1':1,
  'nutriscope-backup-dismissed-v1':2,'nutriscope-servings':2,servings:2,lastBackupAt:3});
 assert.deepEqual(Object.keys(stripped),['entries']);});

test('iter200-173 recordStreaks current/longest/total, demo+future excluded',()=>{
 const e=(date,extra={})=>({date,...extra});
 // 跨月连续：1/30,1/31,2/1,2/2（今天），同日多条算一天
 const es=[e('2027-01-30'),e('2027-01-31'),e('2027-02-01'),e('2027-02-02'),e('2027-02-02')];
 assert.deepEqual(C.recordStreaks(es,'2027-02-02'),
  {current:4,longest:4,totalDays:4,lastDate:'2027-02-02'});
 // 今天未记：截至昨天仍算连续
 assert.equal(C.recordStreaks(es.slice(0,3),'2027-02-02').current,3);
 // 断档：前天最后记录当前为0，最长保留历史段
 const gap=[e('2027-01-01'),e('2027-01-02'),e('2027-01-03'),e('2027-01-31')];
 assert.deepEqual(C.recordStreaks(gap,'2027-02-02'),
  {current:0,longest:3,totalDays:4,lastDate:'2027-01-31'});
 // 演示排除：只有演示=空态；演示日不补连续
 assert.deepEqual(C.recordStreaks([e('2027-02-02',{demo:true})],'2027-02-02'),
  {current:0,longest:0,totalDays:0,lastDate:null});
 assert.equal(C.recordStreaks([e('2027-02-01'),e('2027-02-02',{demo:true})],'2027-02-02').current,1);
 // 未来条目不计、非法日期跳过、跨年连续
 assert.equal(C.recordStreaks([e('2027-02-03'),e('x'),e('2026-12-31'),e('2027-01-01')],'2027-01-01').current,2);
 assert.deepEqual(C.recordStreaks([], '2027-02-02'),
  {current:0,longest:0,totalDays:0,lastDate:null});});

test('iter200-175 weightGoalProgress lose/gain/reached/no-goal/no-record',()=>{
 const w=(date,kg)=>({date,kg});
 // 减重方向：起点80→目标70，当前75 进度50%，还差5
 assert.deepEqual(C.weightGoalProgress({weights:[w('2027-01-01',80),w('2027-02-01',75)],goal:70}),
  {state:'in-progress',goal:70,start:80,current:75,diff:5,absDiff:5,pct:50,direction:'lose'});
 // 增重方向：起点60→目标66，当前63 进度50%
 const gain=C.weightGoalProgress({weights:[w('2027-01-01',60),w('2027-02-01',63)],goal:66});
 assert.equal(gain.direction,'gain');assert.equal(gain.pct,50);assert.equal(gain.diff,-3);
 // 已达标（含越过目标）100%
 assert.equal(C.weightGoalProgress({weights:[w('2027-01-01',80),w('2027-02-01',69.5)],goal:70}).state,'reached');
 assert.equal(C.weightGoalProgress({weights:[w('2027-01-01',80),w('2027-02-01',70)],goal:70}).pct,100);
 assert.equal(C.weightGoalProgress({weights:[w('2027-01-01',60),w('2027-02-01',67)],goal:66}).state,'reached');
 // 反向偏离进度钳0；单条记录起点=当前进度0
 assert.equal(C.weightGoalProgress({weights:[w('2027-01-01',80),w('2027-02-01',82)],goal:70}).pct,0);
 assert.equal(C.weightGoalProgress({weights:[w('2027-01-01',80)],goal:70}).pct,0);
 // 起点=目标、当前偏离：方向按当前→目标
 const drift=C.weightGoalProgress({weights:[w('2027-01-01',70),w('2027-02-01',72)],goal:70});
 assert.equal(drift.direction,'lose');assert.equal(drift.state,'in-progress');assert.equal(drift.pct,0);
 // 无目标/非法目标、无记录
 assert.equal(C.weightGoalProgress({weights:[w('2027-01-01',80)],goal:null}).state,'no-goal');
 assert.equal(C.weightGoalProgress({weights:[w('2027-01-01',80)],goal:10}).state,'no-goal');
 assert.deepEqual(C.weightGoalProgress({weights:[],goal:70}),
  {state:'no-record',goal:70,start:null,current:null,diff:null,absDiff:null,pct:null,direction:null});
 // 乱序输入按日期取首尾，非法 kg 跳过
 const shuffled=C.weightGoalProgress({weights:[w('2027-02-01',75),w('2027-01-01',80),w('2027-01-15',999)],goal:70});
 assert.equal(shuffled.start,80);assert.equal(shuffled.current,75);});

test('iter200-179 clampServings range clamp + snap to options',()=>{
 assert.equal(C.clampServings(0.5),0.5);
 assert.equal(C.clampServings(1.5),1.5);
 assert.equal(C.clampServings(3),3);
 assert.equal(C.clampServings(99),3); // 越界钳上限
 assert.equal(C.clampServings(0),0.5); // 越界钳下限
 assert.equal(C.clampServings(-2),0.5);
 assert.equal(C.clampServings('2'),2); // 本机存储是字符串
 assert.equal(C.clampServings('x'),1);
 assert.equal(C.clampServings(null),1);
 assert.equal(C.clampServings(2.4),2); // 非选项值吸附最近选项
 assert.equal(C.clampServings(2.6),3);});
test('iter200-185 pinyin initials + alias segments, empty/single no false hit',()=>{
 const rice={name:'米饭（熟）'},milk={name:'牛奶'},chicken={name:'鸡胸肉（熟）'};
 assert.equal(C.pinyinInitials('米饭'),'mf');
 assert.equal(C.pinyinInitials('饅頭'),'mt'); // 繁体
 assert.ok(C.matchFoodQuery(rice,'mf'));
 assert.ok(C.matchFoodQuery(milk,'nn'));
 assert.ok(C.matchFoodQuery(chicken,'jx'));
 assert.ok(!C.matchFoodQuery({name:'霸王茶姬 伯牙绝弦'},'jx')); // 分段前缀，byjx 不误命中
 // 别名分段：台湾 alias 逗号段、USDA zh 空格段
 assert.ok(C.matchFoodQuery({name:'鮸',zh:'鮸仔,敏魚,米魚,水鮸仔'},'敏魚'));
 assert.ok(C.matchFoodQuery({name:'鮸',zh:'鮸仔,敏魚,米魚'},'my')); // 敏魚/米魚 首字母
 assert.ok(C.matchFoodQuery({name:'Biscuits',zh:'饼干 司康 酪乳'},'司康'));
 assert.ok(C.matchFoodQuery({name:'Biscuits',zh:'饼干 司康 酪乳'},'sk'));
 assert.ok(C.matchFoodQuery(rice,' 米 饭 ')); // 空格归一
 assert.ok(!C.matchFoodQuery(rice,'')); // 空查询不全命中
 assert.ok(!C.matchFoodQuery(rice,'m')); // 单字母不做首字母匹配
 assert.ok(!C.matchFoodQuery(milk,'mf'));});
test('iter200-189 countup hidden pause freezes clock, resume continues',async()=>{
 const U=await import('../js/countup.js');
 let now=0,queue=new Map(),seq=0;
 const env={_now:()=>now,_raf:cb=>{const id=++seq;queue.set(id,cb);return id},
  _cancel:id=>queue.delete(id),_reduced:()=>false};
 const step=ms=>{now+=ms;const cbs=[...queue.values()];queue.clear();cbs.forEach(cb=>cb());};
 const seen=[];
 U.tweenValue('hp1',100,{duration:450,onUpdate:v=>seen.push(v),...env});
 step(225);const mid=seen.at(-1);
 assert.ok(mid>80&&mid<100,`mid ${mid}`);
 U.setMotionPaused(true,now);
 assert.equal(queue.size,0); // 已排 rAF 被取消，隐藏期不空转
 step(5000);assert.equal(seen.at(-1),mid); // 隐藏 5s 不跳终值
 U.setMotionPaused(false,now);
 step(16);assert.ok(seen.at(-1)>=mid&&seen.at(-1)<100,`resume ${seen.at(-1)}`);
 step(500);assert.equal(seen.at(-1),100);});

test('iter200-193 backup roundtrip: export/sync strip local+token keys, keep templates/favorites',()=>{
 const state={entries:[{id:'e1',foodId:'rice',grams:200,meal:'午餐',date:'2027-01-02'}],
  favorites:['egg'],mealTemplates:{v:1,items:[{id:'t1',name:'常吃早餐',meal:'早餐',items:[{foodId:'egg',grams:55}]}]},
  weights:[{date:'2027-01-02',kg:70}],searchHistory:['米饭'],'nutriscope-gist-token':'SECRET',
  'nutriscope-recipe-fav-v1':['r1'],contrast:'high',fontSize:'large'};
 const exported=JSON.parse(JSON.stringify(C.exportState(state)));
 assert.equal(exported.entries.length,1);assert.deepEqual(exported.favorites,['egg']);
 assert.equal(exported.mealTemplates.items[0].name,'常吃早餐');assert.equal(exported.weights[0].kg,70);
 for(const k of ['searchHistory','nutriscope-gist-token','nutriscope-recipe-fav-v1','contrast','fontSize'])
  assert.ok(!(k in exported),k);
 assert.ok(!JSON.stringify(exported).includes('SECRET'));
 const code=C.encodeSyncCode(state);
 assert.deepEqual(C.decodeSyncCode(code),exported); // 同步码往返与 JSON 导出同口径
 // 旧格式同步码（btoa+encodeURIComponent）仍可解
 const legacy=btoa(unescape(encodeURIComponent(JSON.stringify({entries:[],note:'中文'}))));
 assert.equal(C.decodeSyncCode(legacy).note,'中文');
 assert.throws(()=>C.decodeSyncCode('!!!not-base64!!!'));});
import {CN_STAPLES,BRAND_ITEMS} from '../js/brands.js';
import {CN_STAPLE_CFC} from '../js/cfc-data.js';
import {FOODS,RECIPES} from '../js/data.js';
test('iter204/build376 CN staples: verified CFC values unified with FOODS where same food, no dup names',()=>{
 const byName=Object.fromEntries(CN_STAPLES.map(s=>[s[0],s]));
 const food=id=>FOODS.find(f=>f.id===id);
 // build376: 猪里脊/草鱼升级为第6版核对值；build377: 花生酱升级为预包装标签，河粉保留原统一估算
 for(const [cn,id] of [['猪里脊','porkloin'],['草鱼','fish'],['河粉','riceNoodles'],['花生酱','peanutbutter']]){
  const s=byName[cn],f=food(id);
  assert.deepEqual([s[2],s[3],s[4],s[5],s[6]],[f.kcal,f.protein,f.carbs,f.fat,f.fiber],cn)}
 assert.equal(new Set(CN_STAPLES.map(s=>s[0])).size,CN_STAPLES.length);
 for(const s of CN_STAPLES)assert.ok(s[2]>0&&s[3]>=0&&s[4]>=0&&s[5]>=0&&(s[6]===null||s[6]>=0),s[0]);
 assert.ok(BRAND_ITEMS.some(b=>b[1].includes('（官方）'))); // 官方/估算标注分流前提
});
test('build377 CFC verified map: 68 entries (54 CFC + 14 packaged labels), matches tuples, no placeholders, spot-check values',()=>{
 const keys=Object.keys(CN_STAPLE_CFC).map(Number);
 assert.equal(keys.length,68);
 for(const i of keys){
  const c=CN_STAPLE_CFC[i],s=CN_STAPLES[i];
  assert.ok(c.code&&c.foodName&&c.file&&c.category,i);
  assert.deepEqual([s[2],s[3],s[4],s[5],s[6]],[c.kcal,c.protein,c.carbs,c.fat,c.fiber],`tuple ${i}`);
  for(const k of ['kcal','protein','carbs','fat','sodium','calcium','iron','vitC','potassium'])
   assert.ok(c[k]===null||Number.isFinite(c[k]),`${i}.${k}`);
  assert.ok(c.fiber===null||Number.isFinite(c.fiber));
  assert.ok(c.gi===null||(c.gi>=0&&c.gi<=110));
 }
 const m=Object.fromEntries(CN_STAPLES.map((s,i)=>[s[0],CN_STAPLE_CFC[i]]));
 assert.equal(m['馒头'].code,'011404x');assert.deepEqual([m['馒头'].kcal,m['馒头'].protein,m['馒头'].fiber,m['馒头'].sodium,m['馒头'].calcium,m['馒头'].iron,m['馒头'].potassium,m['馒头'].gi],[223,7,1.3,165.1,38,1.8,138,85]);
 assert.deepEqual([m['豆腐脑'].kcal,m['豆腐脑'].protein,m['豆腐脑'].carbs,m['豆腐脑'].fat],[15,1.9,0,0.8]);
 assert.deepEqual([m['猪里脊'].kcal,m['猪里脊'].protein,m['猪里脊'].fat,m['猪里脊'].sodium,m['猪里脊'].code],[150,19.6,7.9,43.2,'081129']);
 assert.deepEqual([m['牛腩'].kcal,m['牛腩'].protein,m['牛腩'].fat,m['牛腩'].sodium],[332,17.1,29.3,null]);
 assert.deepEqual([m['草鱼'].kcal,m['草鱼'].protein,m['草鱼'].potassium],[113,16.6,312]);
 assert.equal(m['油麦菜'].fiber,null);assert.equal(m['冬瓜'].fiber,null); // 原表 — 保持未提供，不写 0
 assert.equal(m['开心果'].vitC,null); // 原表 — 保持 null
 assert.equal(m['咸鸭蛋'].code,'112203');assert.equal(m['咸鸭蛋'].sodium,1131); // 熟咸鸭蛋
 assert.equal(m['烧饼'].code,'pack:周村烧饼'); // build377: 预包装周村烧饼标签核对
 assert.equal(m['烧饼'].category,'预包装标签');assert.equal(m['烧饼'].kcal,482);
 assert.deepEqual([m['方便面'].kcal,m['方便面'].protein,m['方便面'].carbs,m['方便面'].fat,m['方便面'].sodium],[491,7.8,57.7,25.4,2312]);
 assert.deepEqual([m['芝麻酱'].kcal,m['芝麻酱'].protein,m['芝麻酱'].fat],[643,19,59.8]);
 assert.deepEqual([m['花生酱'].kcal,m['花生酱'].protein,m['花生酱'].fat,m['花生酱'].fiber],[611,25.2,48.9,6.1]);
 assert.equal(m['辣椒酱'].carbs,null);assert.equal(m['辣椒酱'].fat,70.1);assert.equal(m['辣椒酱'].sodium,2665);
 assert.deepEqual([m['生抽'].kcal,m['生抽'].protein,m['生抽'].sodium],[76,12.7,7433]);
 assert.equal(m['月饼'].sugar,32); // 标签糖 32g/100g
 assert.equal(m['河粉'],undefined); // 原表河粉为干制品(359kcal)，与熟河粉110不是同一状态
 assert.equal(m['红薯'],undefined); // 原表红心甘薯61kcal与现有熟红薯口径冲突，留待核对
 assert.equal(m['煎饼果子'],undefined);assert.equal(m['紫薯'],undefined); // 无合适预包装标签，保留估算
});
test('build376 official brand data: BWCJ API + McDonald’s China nutrition calculator',()=>{
 assert.deepEqual(BRAND_ITEMS[0].slice(2,8),[470,130,2.8,6.7,10.3,5]);assert.equal(BRAND_ITEMS[0][8].gi,14);
 assert.equal(BRAND_ITEMS[0][8].source,'霸王茶姬官方计算器（糖估算）');
 assert.deepEqual(BRAND_ITEMS[2].slice(1,8),['万里木兰 中杯标准糖（官方）',470,221,3.8,27.3,10.7,16]);
 assert.deepEqual(BRAND_ITEMS[80].slice(1,8),['伯牙绝弦 热 中杯标准糖（官方）',470,238,3.4,32.9,10.3,15]);
 assert.deepEqual(BRAND_ITEMS[95].slice(1,8),['花田乌龙 大杯标准糖（官方）',580,254,3.6,31.7,12.5,25]);
 const mcd=Object.fromEntries(BRAND_ITEMS.map((b,i)=>[b[1],b]));
 assert.deepEqual(mcd['巨无霸'].slice(2,8),[219,513,27,42,26,9]);assert.equal(mcd['巨无霸'][8].sodium,961);assert.equal(mcd['巨无霸'][8].calcium,171);
 assert.deepEqual(mcd['薯条 中份'].slice(2,8),[114,289,4,38,12,0]);
 assert.deepEqual(mcd['麦旋风 奥利奥'].slice(2,8),[170,267,5,40,9,42]);
 assert.deepEqual(mcd['玉米杯'].slice(2,8),[110,53,2,7,1,6]);
 assert.equal(BRAND_ITEMS.length,336); // id 依赖下标：新增只追加，不改既有顺序
 const luckin=BRAND_ITEMS.find(b=>b[0]==='瑞幸'&&b[1]=='生椰拿铁 大杯');
 assert.equal(luckin[3],179);assert.match(luckin[8].source,/瑞幸官网热量/);
 const newLuckin=BRAND_ITEMS.find(b=>b[0]==='瑞幸'&&b[1]=='羽衣轻体果蔬茶 大杯');
 assert.equal(newLuckin[3],94);assert.equal(newLuckin[4],null);assert.match(newLuckin[8].source,/仅热量/);
 const mcdNew=BRAND_ITEMS.find(b=>b[0]==='麦当劳'&&b[1]=='不素之霸双层牛堡');
 assert.equal(mcdNew[2],177);assert.equal(mcdNew[3],493);assert.equal(mcdNew[7],null); // 糖未公布保持 null
 assert.equal(mcdNew[8].sodium,1012);assert.match(mcdNew[8].source,/麦当劳官网营养计算器/);
 const mcdAngus=BRAND_ITEMS.find(b=>b[0]==='麦当劳'&&b[1]==='培根安格斯厚牛堡');
 assert.deepEqual(mcdAngus.slice(2,7),[216,707,34,43,44]);
 const heyteaFiber=BRAND_ITEMS.find(b=>b[0]==='喜茶'&&b[1]==='羽衣纤体瓶');
 assert.deepEqual(heyteaFiber.slice(2,8),[500,115,null,25.5,0,null]);assert.match(heyteaFiber[8].source,/媒体核对/);
 assert.equal(BRAND_ITEMS.find(b=>b[0]==='茶百道'&&b[1]==='轻畅羽衣甘蓝')[3],250);
 assert.equal(BRAND_ITEMS.find(b=>b[0]==='CoCo'&&b[1]==='羽衣甘蓝轻体杯')[3],115.6);
 assert.equal(BRAND_ITEMS.find(b=>b[0]==='奈雪'&&b[1]==='瘦瘦小绿瓶')[3],183);
 assert.equal(BRAND_ITEMS.find(b=>b[0]==='沪上阿姨'&&b[1]==='羽衣甘蓝纤体瓶')[3],94);
 const nckTea=BRAND_ITEMS.find(b=>b[0]==='蜜雪冰城'&&b[1]==='蜜桃四季春');
 assert.deepEqual(nckTea.slice(2,8),[660,169,null,null,null,null]);assert.match(nckTea[8].source,/nckfhsm\.com菜单热量/);assert.equal(nckTea[8].slug,'mi-tao-si-ji-chun');
 assert.equal(BRAND_ITEMS.find(b=>b[0]==='古茗'&&b[1]==='黑糖珍珠牛乳')[3],570);
 assert.equal(BRAND_ITEMS.find(b=>b[0]==='益禾堂'&&b[1]==='薄荷气泡柠')[3],60);
 assert.equal(BRAND_ITEMS.find(b=>b[0]==='书亦烧仙草'&&b[1]==='一桶大爆有料烧仙草')[3],500);
 const nckCoffee=BRAND_ITEMS.find(b=>b[0]==='瑞幸'&&b[1]==='高蛋白椰蓝酸奶饮');assert.deepEqual(nckCoffee.slice(2,8),[553,400,null,null,null,null]);assert.match(nckCoffee[8].source,/nckfhsm\.com菜单热量/);
 assert.equal(BRAND_ITEMS.find(b=>b[0]==='库迪咖啡'&&b[1]==='超神南瓜燕麦拿铁')[3],193);
 assert.equal(BRAND_ITEMS.find(b=>b[0]==='挪瓦咖啡'&&b[1]==='吨吨桶金奖美式')[3],0);assert.equal(BRAND_ITEMS.find(b=>b[0]==='挪瓦咖啡'&&b[1]==='迷你吨吨桶金奖美式')[3],21);
 assert.equal(BRAND_ITEMS.find(b=>b[0]==='Manner'&&b[1]==='咸芝士拿铁')[3],240);
 assert.equal(BRAND_ITEMS.find(b=>b[0]==='霸王茶姬'&&b[1]==='武夷大红袍')[3],0); assert.equal(BRAND_ITEMS.find(b=>b[0]==='星巴克'&&b[1]==='黑猫可可拿铁')[3],400);
 assert.ok(!BRAND_ITEMS.some(b=>b[1]==='半熟芝士拿铁'));
});
test('iter211 GI null -> GL null, sumEntries gl missing/known/count',()=>{
 const e=C.scaleFood({name:'x',category:'grain',kcal:100,protein:5,carbs:20,fat:1,fiber:2,sodium:null,sugar:null,calcium:null,iron:null,vitC:null,potassium:null,gi:null},100);
 assert.equal(e.gl,null);
 const t=C.sumEntries([e]);assert.equal(t.count,1);assert.equal(t.missing.gl,1);assert.equal(t.known.gl,0);
 assert.equal(C.nutrientMissingState(t,'calcium'),'all');
 assert.equal(C.nutrientMissingState(C.sumEntries([]),'calcium'),'empty');});
test('iter212 partial missing state and summary/CSV never write 0 for missing',()=>{
 const a=C.scaleFood({name:'a',category:'grain',kcal:100,protein:5,carbs:20,fat:1,fiber:2,sodium:100,sugar:1,calcium:50,iron:1,vitC:5,potassium:200,gi:50},100);
 const b=C.scaleFood({name:'b',category:'grain',kcal:100,protein:5,carbs:20,fat:1,fiber:null,sodium:null,sugar:null,calcium:null,iron:null,vitC:null,potassium:null,gi:null},100);
 const t=C.sumEntries([a,b]);assert.equal(C.nutrientMissingState(t,'sodium'),'partial');
 assert.equal(t.known.sodium,1);assert.equal(t.missing.sodium,1);
 const csv=C.buildExportCsv([{date:'2027-01-02',meal:'午餐',grams:100}],()=>b);
 assert.ok(csv.includes('—'));assert.ok(!csv.includes('"0"'));
 const sum=C.formatDaySummary({date:'2027-01-02',entries:[{meal:'午餐',name:'b',grams:100}],
  totals:C.sumEntries([b])});
 assert.ok(sum.includes('蛋白 5g'));});
test('iter213 dietScoreDetail empty null, missing components excluded not free points',()=>{
 const tg={kcal:2000,proteinG:90,fiber:28};
 const empty=C.dietScoreDetail(C.sumEntries([]),tg,{},{count:0});
 assert.equal(empty.score,null);assert.equal(empty.coverage,0);
 assert.equal(C.dietScore(C.sumEntries([]),tg,{}),null); // 不再 20 分
 // 钠/糖全缺：不白拿 20 分权重，coverage=80%
 const e=C.scaleFood({name:'x',category:'vegetable',kcal:2000,protein:90,carbs:250,fat:60,fiber:28,sodium:null,sugar:null,calcium:null,iron:null,vitC:null,potassium:null,gi:null},100);
 const t=C.sumEntries([e]);
 const d=C.dietScoreDetail(t,tg,{vegetable:500,grain:300,protein:150,dairy:300,fat:30,fruit:100},{count:1});
 assert.equal(d.coverage,0.8);assert.deepEqual(d.missingComponents,['sodium','sugar']);
 assert.ok(d.score>=85);
 // coverage<60：蛋白+纤维+钠+糖缺失且无蔬果多样性权重不足时 dietScore 返回 null
 const e2=C.scaleFood({name:'y',category:'other',kcal:2000,protein:null,carbs:250,fat:60,fiber:null,sodium:null,sugar:null,calcium:null,iron:null,vitC:null,potassium:null,gi:null},100);
 const d2=C.dietScoreDetail(C.sumEntries([e2]),tg,{},{count:1});
 assert.ok(d2.coverage<0.6);assert.equal(C.dietScore(C.sumEntries([e2]),tg,{}),null);});
test('iter211/build375 dishNutrition micros/GI null, incomplete sugar null',()=>{
 const main={name:'豆腐',category:'protein',kcal:80,protein:8,carbs:4,fat:4,fiber:1,sodium:10,sugar:1,calcium:100,iron:2,vitC:0,potassium:200,gi:15};
 const v=C.dishNutrition({main,mainG:100,other:{kcal:20,protein:2,carbs:30,fat:1,fiber:1},oilG:5,sugarG:3,sodium:600});
 assert.equal(v.calcium,null);assert.equal(v.iron,null);assert.equal(v.vitC,null);
 assert.equal(v.potassium,null);assert.equal(v.gi,null);assert.equal(v.gl,null);
 assert.equal(v.sugar,null);assert.equal(v.sodium,600);}); // build375 other 未建模糖，总糖未提供
test('iter211 app CN/BRAND construction has no placeholder defaults',async()=>{
 const {readFileSync}=await import('node:fs');
 const src=readFileSync(new URL('../js/app.js',import.meta.url),'utf8');
 for(const bad of ['sodium:100,sugar:2,calcium:50','fiber:0,sodium:60,calcium:40','calcium:60,iron:1.8','gi:55','gi:60','??55','||55'])
  assert.ok(!src.includes(bad),bad);
 assert.ok(src.includes('sodium:null,sugar:null,calcium:null,iron:null,vitC:null,potassium:null,gi:null')); // CN 未核对项回退仍全 null
 assert.ok(src.includes('const brandMetaPer100=(meta,g,k)=>meta?.[k]==null?null:meta[k]/g*100')); // 官方 meta 每份转每100g
 assert.ok(src.includes("sodium:brandMetaPer100(meta,g,'sodium')")); // 品牌仅写入官方公布微量
 assert.ok(src.includes('const c=CN_STAPLE_CFC[i]'));});
test('build375 dishNutrition sugar/fiber null when incomplete, value only when fully known',()=>{
 const main={name:'豆腐',category:'protein',kcal:80,protein:8,carbs:4,fat:4,fiber:1,sodium:10,sugar:null,calcium:null,iron:null,vitC:null,potassium:null,gi:null};
 // 主料 sugar=null + 添加糖：总糖 null，不伪造 0/只算添加糖
 assert.equal(C.dishNutrition({main,mainG:100,other:{kcal:20,protein:2,carbs:30,fat:1,fiber:1},oilG:5,sugarG:3,sodium:600}).sugar,null);
 // other 未建模糖：即使主料糖已知也 null
 const main2={...main,sugar:1};
 assert.equal(C.dishNutrition({main:main2,mainG:100,other:{kcal:20,protein:2,carbs:30,fat:1,fiber:1},oilG:5,sugarG:3,sodium:600}).sugar,null);
 // 全已知才输出：主料1+配料0.5+添加3=4.5
 assert.equal(C.dishNutrition({main:main2,mainG:100,other:{kcal:20,protein:2,carbs:30,fat:1,fiber:1,sugar:.5},oilG:5,sugarG:3,sodium:600}).sugar,4.5);
 // fiber 缺任一侧 null，不当 0
 assert.equal(C.dishNutrition({main:{...main,fiber:null},mainG:100,other:{kcal:20,protein:2,carbs:30,fat:1,fiber:1},oilG:5,sugarG:3,sodium:600}).fiber,null);
 assert.equal(C.dishNutrition({main:main2,mainG:100,other:{kcal:20,protein:2,carbs:30,fat:1},oilG:5,sugarG:3,sodium:600}).fiber,null);
 assert.equal(C.dishNutrition({main:main2,mainG:100,other:{kcal:20,protein:2,carbs:30,fat:1,fiber:1,sugar:0},oilG:5,sugarG:0,sodium:600}).fiber,2);});
test('build375 migrateLegacyPlaceholderFood synthetic ids, manual untouched',()=>{
 const base={kcal:100,protein:1,carbs:10,fat:3,fiber:2,sodium:600,sugar:4,calcium:60,iron:1.5,vitC:5,potassium:300,gi:55};
 const dish=C.migrateLegacyPlaceholderFood({id:'dish-pizza',name:'披萨（拍照估算）',...base});
 for(const k of ['fiber','sodium','sugar','calcium','iron','vitC','potassium','gi'])assert.equal(dish[k],null,k);
 const photo=C.migrateLegacyPlaceholderFood({id:'custom-1',name:'x',source:'拍照估算（本地模型）',...base});
 assert.equal(photo.calcium,null);assert.equal(photo.sugar,null);
 const tea=C.migrateLegacyPlaceholderFood({id:'milktea',name:'奶茶（估算）',...base,calcium:60});
 assert.equal(tea.calcium,null);assert.equal(tea.fiber,null);assert.equal(tea.sugar,4); // 糖为用户糖度推导保留
 const cheat=C.migrateLegacyPlaceholderFood({id:'cheat',name:'放纵餐（计划内）',...base,calcium:80});
 assert.equal(cheat.calcium,null);assert.equal(cheat.sugar,null);assert.equal(cheat.gi,null);
 const manual=C.migrateLegacyPlaceholderFood({id:'my-food',name:'自制',source:'手工创建',...base});
 assert.equal(manual.calcium,60);assert.equal(manual.fiber,2);assert.equal(manual.sugar,4); // 不误伤
 const cn=C.migrateLegacyPlaceholderFood({id:'cn-宫保鸡丁-home',name:'宫保鸡丁',source:'中式菜估算 · 家常档',...base,iron:1.8,vitC:6,potassium:250});
 assert.equal(cn.calcium,null);assert.equal(cn.iron,null);assert.equal(cn.gi,null);assert.equal(cn.fiber,2);});
test('build375 js/ has no synthetic placeholder constants (photo etc)',async()=>{
 const {readFileSync,readdirSync}=await import('node:fs');
 const dir=new URL('../js/',import.meta.url);
 const bad=['fiber:2,sodium:600','sodium:600,sugar:4','sugar:4,calcium:60','calcium:60,iron:1.5','iron:1.5,vitC:5','vitC:5,potassium:300',
  'sodium:100,sugar:2,calcium:50','fiber:0,sodium:60,calcium:40','calcium:60,iron:1.8,vitC:6,potassium:250','??55','||55'];
 for(const f of readdirSync(dir).filter(f=>f.endsWith('.js'))){
  const src=readFileSync(new URL(f,dir),'utf8');
  for(const b of bad)assert.ok(!src.includes(b),`${f}: ${b}`);}
 const photo=readFileSync(new URL('photo.js',dir),'utf8');
 assert.ok(photo.includes("fiber:null,sodium:null,sugar:null,calcium:null,iron:null,vitC:null,potassium:null,gi:null"));
 assert.ok(photo.includes("source:'拍照估算（本地模型，仅热量/宏量，微量未提供）'"));});
test('build380/381 recipes: 120 varied built-in recipes with valid FOODS/CN ids and sane energy',()=>{
 assert.equal(RECIPES.length,120);
 assert.equal(new Set(RECIPES.map(r=>r.id)).size,120);
 assert.equal(new Set(RECIPES.map(r=>r.name)).size,120);
 const byId=new Map(FOODS.map(f=>[f.id,f]));
 const stats=RECIPES.map(r=>{
  assert.ok(r.items.length>=3&&r.items.length<=6,`${r.id} items`);
  assert.ok(r.time>=5&&r.time<=40,`${r.id} time`);
  assert.ok(r.tags.length>=2&&r.steps.length>=10,`${r.id} meta`);
  let kcal=0,protein=0,fiber=0;
  for(const [id,g] of r.items){
   assert.ok(g>0&&g<=300,`${r.id} grams`);
   const m=id.match(/^cn-staple-(\d+)$/);
   if(m){const s=CN_STAPLES[+m[1]];assert.ok(s,`${r.id} missing ${id}`);kcal+=s[2]*g/100;protein+=s[3]*g/100;fiber+=(s[6]||0)*g/100;}
   else{const f=byId.get(id);assert.ok(f,`${r.id} missing ${id}`);kcal+=f.kcal*g/100;protein+=f.protein*g/100;fiber+=(f.fiber||0)*g/100;}
  }
  assert.ok(kcal>=250&&kcal<=650,`${r.id} kcal ${kcal}`);
  return{kcal,protein,fiber};
 });
 assert.ok(stats.filter(s=>s.protein>=25).length>=55,'high protein recipes');
 assert.ok(stats.filter(s=>s.fiber>=8).length>=10,'high fiber recipes');
 assert.ok(new Set(RECIPES.flatMap(r=>r.tags)).size>=16,'varied tags');
 assert.ok(RECIPES.filter(r=>r.items.some(([id])=>/^cn-staple-/.test(id))).length>=55,'CN staples used in recipes');
});
test('build383 parseIngredientLine/Lines: g/kg/ml numeric, count units kept as text without inventing grams',()=>{
 assert.deepEqual(C.parseIngredientLine('- 鸡胸肉 150g'),{name:'鸡胸肉',grams:150,amount:'150g'});
 assert.deepEqual(C.parseIngredientLine('牛奶 250ml'),{name:'牛奶',grams:250,amount:'250ml'});
 assert.deepEqual(C.parseIngredientLine('牛肉 0.2kg'),{name:'牛肉',grams:200,amount:'0.2kg'});
 assert.deepEqual(C.parseIngredientLine('鸡蛋 2个'),{name:'鸡蛋',grams:null,amount:'2个'});
 assert.deepEqual(C.parseIngredientLine('燕麦 1/2杯'),{name:'燕麦',grams:null,amount:'1/2杯'});
 assert.deepEqual(C.parseIngredientLine('盐 少许'),{name:'盐',grams:null,amount:'少许'});
 assert.deepEqual(C.parseIngredientLine('半个洋葱'),{name:'洋葱',grams:null,amount:'半个'});
 assert.equal(C.parseIngredientLine('  '),null);
 const list=C.parseIngredientLines('食材：鸡胸肉 150g、西兰花 200g、橄榄油 1勺\n盐 少许');
 assert.equal(list.length,4);
 assert.deepEqual(list.map(x=>[x.name,x.grams,x.amount]),[['鸡胸肉',150,'150g'],['西兰花',200,'200g'],['橄榄油',null,'1勺'],['盐',null,'少许']]);
});
test('build383 parseRecipeText: title/time/tags/sections and no hashtag leak into steps',()=>{
 const t='香煎鸡胸 20分钟\n#高蛋白 #减脂\n食材：鸡胸肉150g、西兰花 200g\n做法：\n1. 鸡胸煎熟切片\n2. 西兰花焯水，少油调味';
 const p=C.parseRecipeText(t);
 assert.equal(p.name,'香煎鸡胸');assert.equal(p.time,20);
 assert.deepEqual(p.tags,['高蛋白','减脂']);
 assert.deepEqual(p.ingredients.map(x=>[x.name,x.grams]),[['鸡胸肉',150],['西兰花',200]]);
 assert.equal(p.steps,'鸡胸煎熟切片\n西兰花焯水，少油调味');
 const p2=C.parseRecipeText('食材：鸡蛋 2个、牛奶 250ml\n做法：打散煮熟');
 assert.ok(p2.name.includes('鸡蛋'));assert.equal(p2.ingredients.length,2);assert.equal(p2.steps,'打散煮熟');
 assert.deepEqual(C.parseRecipeText(''),{name:'我的食谱',time:20,tags:[],ingredients:[],steps:''});
});
test('build383 mergeBackup unions customRecipes by id and keeps latest duplicates',()=>{
 const a={_updatedAt:1,entries:[],customRecipes:[{id:'u1',name:'旧名'},{id:'u2',name:'保留'}]};
 const b={_updatedAt:2,entries:[],customRecipes:[{id:'u1',name:'新名'}]};
 const m=C.mergeBackup(a,b);
 assert.equal(m.customRecipes.length,2);
 assert.equal(m.customRecipes.find(r=>r.id==='u1').name,'新名');
 assert.equal(m.customRecipes.find(r=>r.id==='u2').name,'保留');
});
test('build384 mergeBackup unions healthDays by date and merges fields',()=>{
 const a={_updatedAt:1,entries:[],healthDays:[{date:'2027-01-01',steps:8000,source:'Apple 健康'},{date:'2027-01-02',sleepH:7.2,source:'Apple 健康'}]};
 const b={_updatedAt:2,entries:[],healthDays:[{date:'2027-01-01',steps:8500,restingHr:58,source:'Apple 健康'},{date:'2026-12-31',steps:3000,source:'旧'}]};
 const m=C.mergeBackup(a,b);
 assert.equal(m.healthDays.length,3);
 const d1=m.healthDays.find(d=>d.date==='2027-01-01');
 assert.equal(d1.steps,8500);assert.equal(d1.restingHr,58);
 assert.equal(m.healthDays.find(d=>d.date==='2027-01-02').sleepH,7.2);
 assert.equal(m.healthDays.find(d=>d.date==='2026-12-31').steps,3000);
});

test('build388 nutrientRanking: per-serving eligibility, demo/invalid excluded, count+recency sort',()=>{
 const foods=[{id:'chicken',protein:31,fiber:0},{id:'milk',protein:3,fiber:0},{id:'rice',protein:2.6,fiber:.3},{id:'oats',protein:13,fiber:10},{id:'broccoli',protein:4.1,fiber:1.6},{id:'spinach',protein:2.6,fiber:1.7},{id:'apple',protein:.2,fiber:1.7}];
 const entries=[{foodId:'chicken',grams:100},{foodId:'chicken',grams:120},{foodId:'chicken',grams:100,demo:true},{foodId:'milk',grams:100},{foodId:'rice',grams:200},{foodId:'oats',grams:40},{foodId:'broccoli',grams:150},{foodId:'oats',grams:40},{foodId:'spinach',grams:150},{foodId:'apple',grams:100},{foodId:'unknown',grams:100},{foodId:'chicken',grams:0}];
 assert.deepEqual(C.nutrientRanking(entries,foods,'protein',{minPerServing:6}).map(x=>[x.id,x.count,x.lastGrams]),[['chicken',2,120],['broccoli',1,150]]);
 assert.deepEqual(C.nutrientRanking(entries,foods,'fiber',{minPerServing:2}).map(x=>[x.id,x.count,x.lastGrams]),[['oats',2,40],['spinach',1,150],['broccoli',1,150]]);
 assert.deepEqual(C.nutrientRanking(entries,foods,'fiber',{minPerServing:2,limit:1}).map(x=>x.id),['oats']);
});
test('build388 nutrientRanking: tiny serving below threshold ignored; tie-break by most recent',()=>{
 const foods=[{id:'a',protein:20},{id:'b',protein:20},{id:'c',protein:10}];
 const entries=[{foodId:'a',grams:100},{foodId:'b',grams:100},{foodId:'b',grams:100},{foodId:'c',grams:20}];
 // a/b each 20g protein; b has 2 qualifying entries; c 20%*10=2g <6 ignored
 assert.deepEqual(C.nutrientRanking(entries,foods,'protein',{minPerServing:6}).map(x=>[x.id,x.count]),[['b',2],['a',1]]);
 assert.deepEqual(C.nutrientRanking([{foodId:'a',grams:100},{foodId:'b',grams:100}],foods,'protein',{minPerServing:6}).map(x=>x.id),['b','a']);
 assert.deepEqual(C.nutrientRanking([],foods,'protein'),[]);
});


test('build389 nutrientRanking: energy threshold excludes zero-cal water and tiny portions',()=>{
 const foods=[{id:'water',kcal:0},{id:'cucumber',kcal:16},{id:'rice',kcal:116},{id:'egg',kcal:144},{id:'oats',kcal:377}];
 const entries=[{foodId:'water',grams:550},{foodId:'cucumber',grams:50},{foodId:'rice',grams:150},{foodId:'rice',grams:200},{foodId:'egg',grams:50},{foodId:'oats',grams:40},{foodId:'rice',grams:500,demo:true}];
 assert.deepEqual(C.nutrientRanking(entries,foods,'kcal',{minPerServing:20}).map(x=>[x.id,x.count,x.lastGrams]),[['rice',2,200],['oats',1,40],['egg',1,50]]);
 assert.deepEqual(C.nutrientRanking(entries,foods,'kcal',{minPerServing:20,limit:2}).map(x=>x.id),['rice','oats']);
});
