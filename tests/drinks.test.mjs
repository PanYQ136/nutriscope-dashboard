import test from 'node:test';import assert from 'node:assert/strict';
import {DRINK_ITEMS,DRINK_TYPES,drinkTypeLabel,bottleNutrition,drinkWaterMl,waterRanking} from '../js/drinks.js';

test('drink dataset: 55+ SKU, unique ids, required fields, sane per-100mL values',()=>{
 assert.ok(DRINK_ITEMS.length>=50,'应覆盖 50+ 款主流瓶装水/饮品');
 const ids=new Set();
 for(const d of DRINK_ITEMS){
  assert.ok(d.id&&!/[\s]/.test(d.id),'id 必填且无空格');
  assert.ok(!ids.has(d.id),'id 不可重复: '+d.id);ids.add(d.id);
  assert.ok(d.brand&&d.name&&d.source,'品牌/名称/来源必填: '+d.id);
  assert.ok(Number.isFinite(d.vol)&&d.vol>=200&&d.vol<=2000,'容量合理: '+d.id);
  assert.ok(DRINK_TYPES[d.type],'类别有效: '+d.id);
  assert.ok(Number.isFinite(d.kcal)&&d.kcal>=0&&d.kcal<=120,'每100mL热量合理: '+d.id);
  for(const k of ['protein','carbs','fat','fiber','sugar']){
   assert.ok(Number.isFinite(d[k])&&d[k]>=0&&d[k]<=30,`${k} 为非负数值: ${d.id}`);
  }
  assert.ok(d.sugar<=d.carbs+0.001,`糖不应高于碳水（近似）: ${d.id}`);
  for(const k of ['sodium','calcium','potassium','magnesium','zinc','chloride','vitC','b6','ve','niacin','caffeine','taurine','electrolytes']){
   assert.ok(d[k]===null||Number.isFinite(d[k]),`${k} 只能数值或 null: ${d.id}`);
   if(d[k]!=null)assert.ok(d[k]>=0,`${k} 不为负: ${d.id}`);
  }
 }
});

test('key reference products: per-bottle conversions match label data',()=>{
 const by=id=>DRINK_ITEMS.find(x=>x.id===id);
 const nf=bottleNutrition(by('nfsq-water-550'));
 assert.equal(nf.vol,550);assert.equal(nf.kcal,0);
 assert.ok(Math.abs(nf.sodium-0.44)<1e-9);assert.ok(Math.abs(nf.calcium-2.2)<1e-9);
 assert.ok(Math.abs(nf.magnesium-0.28)<1e-9);

 const mz=bottleNutrition(by('mizone-classic-lime-600'));
 assert.equal(mz.vol,600);assert.ok(Math.abs(mz.kcal-97.8)<0.11);
 assert.ok(Math.abs(mz.vitC-120)<1e-9);assert.ok(Math.abs(mz.sugar-24)<1e-9);

 const alien=bottleNutrition(by('alien-lime-600'));
 assert.equal(alien.kcal,0);assert.equal(alien.sugar,0);assert.equal(alien.electrolytes,240);
 assert.equal(alien.sodium,120);assert.equal(alien.potassium,24);assert.equal(alien.zinc,2.4);

 const poc=bottleNutrition(by('pocari-500'));
 assert.ok(Math.abs(poc.sodium-245)<1e-9);assert.ok(Math.abs(poc.potassium-100)<1e-9);
 assert.ok(Math.abs(poc.calcium-10)<1e-9);assert.ok(Math.abs(poc.magnesium-3)<1e-9);

 const gat=bottleNutrition(by('gatorade-orange-600'));
 assert.ok(Math.abs(gat.sodium-270)<1e-9);assert.ok(Math.abs(gat.sugar-36)<1e-9);
});

test('drinkWaterMl: counts only hydrate entries for the target date and excludes demo',()=>{
 const foods={
  'nfsq-water-550':{hydrate:true},'alien-lime-600':{hydrate:true},'rice':{category:'grain'},'tea':{hydrate:false}
 };
 const entries=[
  {foodId:'nfsq-water-550',grams:550,date:'2027-01-02'},
  {foodId:'alien-lime-600',grams:600,date:'2027-01-02'},
  {foodId:'nfsq-water-550',grams:550,date:'2027-01-02',demo:true},
  {foodId:'rice',grams:200,date:'2027-01-02'},
  {foodId:'nfsq-water-550',grams:550,date:'2027-01-01'},
  {foodId:'nfsq-water-550',grams:380,date:'2027-01-02'}
 ];
 const getFood=id=>foods[id]||{hydrate:false};
 assert.equal(drinkWaterMl(entries,getFood,'2027-01-02'),550+600+380);
 assert.equal(drinkWaterMl(entries,getFood,'2027-01-01'),550);
 assert.equal(drinkWaterMl([],getFood,'2027-01-02'),0);
 assert.equal(drinkWaterMl(entries,getFood,''),0);
});

test('waterRanking: counts non-demo water entries only, sorts by count then recent, respects limit',()=>{
 const foods=[
  {id:'w1',drinkType:'water'},{id:'w2',drinkType:'water'},{id:'w3',drinkType:'water'},
  {id:'e1',drinkType:'electrolyte'},{id:'rice',category:'grain'}
 ];
 const entries=[
  {foodId:'w1',date:'2027-01-01'},
  {foodId:'w2',date:'2027-01-02'},
  {foodId:'w1',date:'2027-01-02'},
  {foodId:'w1',date:'2027-01-03',demo:true}, // 演示不计
  {foodId:'e1',date:'2027-01-03'}, // 电解质水不是「水」类别
  {foodId:'rice',date:'2027-01-03'},
  {foodId:'w3',date:'2027-01-03'},
  {foodId:'w2',date:'2027-01-04'}
 ];
 // w1=2 次, w2=2 次但最近记录更靠后 -> w2 在前；w3=1 次
 assert.deepEqual(waterRanking(entries,foods),[
  {id:'w2',count:2,last:7},{id:'w1',count:2,last:2},{id:'w3',count:1,last:6}
 ]);
 assert.deepEqual(waterRanking(entries,foods,{limit:2}).map(x=>x.id),['w2','w1']);
 assert.deepEqual(waterRanking([],foods),[]);
 assert.deepEqual(waterRanking(entries,foods,{limit:0}),[]);
 assert.deepEqual(waterRanking(null,foods),[]);
});

test('drink type labels and coverage across categories',()=>{
 assert.equal(drinkTypeLabel('water'),'饮用水');assert.equal(drinkTypeLabel('unknown'),'饮品');
 for(const t of Object.keys(DRINK_TYPES)){
  assert.ok(DRINK_ITEMS.some(d=>d.type===t),'每个类别至少有一款: '+t);
 }
 const brands=new Set(DRINK_ITEMS.map(d=>d.brand));
 for(const b of ['农夫山泉','脉动','外星人','宝矿力水特','佳得乐','东鹏补水啦','尖叫','力量帝','水溶C100','怡宝','依云','巴黎水','红牛','魔爪'])assert.ok(brands.has(b),'覆盖品牌: '+b);
});
