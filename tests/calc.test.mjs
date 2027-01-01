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
