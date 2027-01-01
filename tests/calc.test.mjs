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
test('imbalance labels thresholds (v120)',()=>{
 const t=(f,...a)=>f(...a)?.text??null, l=(f,...a)=>f(...a)?.level??0;
 // 能量：100%正常；80–100轻偏低；60–80中；<60重；100–120轻偏高；120–150中；>150重
 assert.equal(t(C.imbalanceEnergy,1),null);
 assert.equal(l(C.imbalanceEnergy,.8),1);assert.equal(l(C.imbalanceEnergy,.799),2);
 assert.equal(l(C.imbalanceEnergy,.6),2);assert.equal(l(C.imbalanceEnergy,.599),3);
 assert.equal(t(C.imbalanceEnergy,1.2),'失衡 · 偏高');assert.equal(l(C.imbalanceEnergy,1.21),2);
 assert.equal(l(C.imbalanceEnergy,1.5),2);assert.equal(t(C.imbalanceEnergy,1.51),'重度失衡 · 偏高');
 // 蛋白质：男RNI65；80%轻、60%中、<60重；超RNI且≤20%E不标；>20%E中、>30%E重
 assert.equal(l(C.imbalanceProtein,52,{sex:'male',kcal:2000}),1);
 assert.equal(l(C.imbalanceProtein,39,{sex:'male',kcal:2000}),2);
 assert.equal(l(C.imbalanceProtein,38,{sex:'male',kcal:2000}),3);
 assert.equal(t(C.imbalanceProtein,90,{sex:'male',kcal:2000}),null); // 18%E
 assert.equal(l(C.imbalanceProtein,110,{sex:'male',kcal:2000}),2); // 22%E
 assert.equal(l(C.imbalanceProtein,160,{sex:'male',kcal:2000}),3); // 32%E
 assert.equal(l(C.imbalanceProtein,44,{sex:'female',kcal:1800}),1); // 女RNI55的80%
 // 纤维AI25/饮水：>100%不标
 assert.equal(t(C.imbalanceFiber,25),null);assert.equal(t(C.imbalanceFiber,40),null);
 assert.equal(l(C.imbalanceFiber,20),1);assert.equal(l(C.imbalanceFiber,15),2);assert.equal(l(C.imbalanceFiber,14),3);
 assert.equal(t(C.imbalanceWater,1700,{sex:'male'}),null);assert.equal(t(C.imbalanceWater,3000,{sex:'male'}),null);
 assert.equal(l(C.imbalanceWater,1200,{sex:'female'}),1); // 1500的80%
 // BMI/腰高比/能量密度
 assert.equal(t(C.imbalanceBmi,22.9),null);assert.equal(t(C.imbalanceBmi,17),'明显失衡 · 体重过低');
 assert.equal(t(C.imbalanceBmi,15.9),'重度失衡 · 体重过低');assert.equal(t(C.imbalanceBmi,24),'明显失衡 · 超重');
 assert.equal(t(C.imbalanceBmi,28),'重度失衡 · 肥胖');
 assert.equal(l(C.imbalanceWhtr,.39),1);assert.equal(t(C.imbalanceWhtr,.49),null);
 assert.equal(l(C.imbalanceWhtr,.5),2);assert.equal(l(C.imbalanceWhtr,.6),3);
 assert.equal(t(C.imbalanceDensity,1.5),null);assert.equal(l(C.imbalanceDensity,2),2);assert.equal(l(C.imbalanceDensity,2.01),3);
 // BMR：无实测不标；低15%中、低30%重、高不标
 assert.equal(t(C.imbalanceBmr,null,1684),null);
 assert.equal(l(C.imbalanceBmr,1684*.85,1684),2);assert.equal(l(C.imbalanceBmr,1684*.7,1684),3);
 assert.equal(t(C.imbalanceBmr,1800,1684),null);
});

test('imbalance labels extended (v121 nutrients/macro/pagoda)',()=>{
 const t=(f,...a)=>f(...a)?.text??null, l=(f,...a)=>f(...a)?.level??0;
 // AMDR 相对超出：<20%轻 20–50%中 >50%重；区间内不标
 assert.equal(t(C.imbalanceAm,55,50,65),null);assert.equal(t(C.imbalanceAm,50,50,65),null);assert.equal(t(C.imbalanceAm,65,50,65),null);
 assert.equal(l(C.imbalanceAm,45,50,65),1);assert.equal(l(C.imbalanceAm,40,50,65),2);assert.equal(l(C.imbalanceAm,24,50,65),3);
 assert.equal(l(C.imbalanceAm,70,50,65),1);assert.equal(l(C.imbalanceAm,80,50,65),2);assert.equal(l(C.imbalanceAm,100,50,65),3);
 assert.equal(t(C.imbalanceAm,25,20,30),null);assert.equal(l(C.imbalanceAm,35,20,30),1);assert.equal(l(C.imbalanceAm,16,20,30),2);
});

test('imbalance micro/sodium/sugar/range (v121)',()=>{
 const t=(f,...a)=>f(...a)?.text??null, l=(f,...a)=>f(...a)?.level??0;
 // 钙 RNI800 UL2000：80%轻 60%中 <60重；800–2000不标；>2000过量中 >3000重
 assert.equal(l(C.imbalanceCalcium,640),1);assert.equal(l(C.imbalanceCalcium,480),2);assert.equal(l(C.imbalanceCalcium,479),3);
 assert.equal(t(C.imbalanceCalcium,800),null);assert.equal(t(C.imbalanceCalcium,2000),null);
 assert.equal(t(C.imbalanceCalcium,2001),'明显失衡 · 过量');assert.equal(l(C.imbalanceCalcium,3001),3);
 assert.equal(t(C.imbalanceCalcium,null),null);
 // 铁 男RNI12 女18 UL42；维C RNI100 UL2000；钾 AI2000 超不标
 assert.equal(l(C.imbalanceIron,9.6),1);assert.equal(t(C.imbalanceIron,42),null);assert.equal(l(C.imbalanceIron,43),2);assert.equal(l(C.imbalanceIron,64),3);
 assert.equal(l(C.imbalanceIron,14.4,{sex:'female'}),1);
 assert.equal(l(C.imbalanceVitC,80),1);assert.equal(t(C.imbalanceVitC,2000),null);assert.equal(l(C.imbalanceVitC,2001),2);
 assert.equal(l(C.imbalancePotassium,1600),1);assert.equal(t(C.imbalancePotassium,4000),null);assert.equal(t(C.imbalancePotassium,null),null);
 // 钠 2000–2400轻 2400–3000中 >3000重；糖 ≤25不标 25–50中 >50重
 assert.equal(t(C.imbalanceSodium,2000),null);assert.equal(l(C.imbalanceSodium,2400),1);
 assert.equal(l(C.imbalanceSodium,2401),2);assert.equal(l(C.imbalanceSodium,3000),2);assert.equal(l(C.imbalanceSodium,3001),3);
 assert.equal(t(C.imbalanceSugar,25),null);assert.equal(l(C.imbalanceSugar,26),2);
 assert.equal(l(C.imbalanceSugar,50),2);assert.equal(l(C.imbalanceSugar,51),3);
 // 宝塔区间：例 30g 油脂坚果在25–35不标；625g谷薯超上限108%重度偏高
 assert.equal(t(C.imbalanceRange,30,25,35),null);
 assert.equal(t(C.imbalanceRange,625,200,300),'重度失衡 · 偏高');
 assert.equal(l(C.imbalanceRange,170,200,300),1);assert.equal(l(C.imbalanceRange,140,200,300),2);assert.equal(l(C.imbalanceRange,110,200,300),3);
 assert.equal(l(C.imbalanceRange,340,200,300),1);assert.equal(l(C.imbalanceRange,400,200,300),2);assert.equal(l(C.imbalanceRange,460,200,300),3);
 assert.equal(t(C.imbalanceRange,250,200,300),null);
 // 宏量：蛋白沿用核心（>20%E中）；碳水/脂肪AMDR；无摄入不标
 assert.equal(l(C.imbalanceMacro,'protein',22,110,{sex:'male',kcal:2000}),2);
 assert.equal(l(C.imbalanceMacro,'carbs',70,350,{kcal:2000}),1);
 assert.equal(t(C.imbalanceMacro,'fat',25,55,{kcal:2000}),null);
 assert.equal(t(C.imbalanceMacro,'carbs',0,0,{kcal:0}),null);
});
