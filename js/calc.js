// NutriScope calculation core — pure functions, unit-tested in tests/calc.test.mjs
export const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export const round=(v,d=0)=>{const p=10**d;return Math.round(v*p)/p};

export function bmi(weightKg,heightCm){return weightKg/((heightCm/100)**2)}
export function bmiClassChina(v){
  if(v<18.5)return'偏瘦'; if(v<24)return'正常'; if(v<28)return'超重'; return'肥胖';
}
export function waistHeightRatio(waistCm,heightCm){return waistCm/heightCm}
export function bmrMifflin({sex,weightKg,heightCm,age}){
  return 10*weightKg+6.25*heightCm-5*age+(sex==='female'?-161:5);
}
// PAL tiers aligned with China DRIs 2023 discussion: light 1.4 / moderate 1.7 / heavy 2.0.
// A sedentary desk tier (1.2) is kept because many dashboard users sit all day.
export const PAL={sedentary:1.2,light:1.4,moderate:1.7,heavy:2.0};
export function tdee(bmr,activity){return bmr*(PAL[activity]??1.4)}
export function targetCalories(tdeeValue,goal){
  const delta={lose:-450,maintain:0,gain:300}[goal]??0;
  return Math.max(1200,tdeeValue+delta); // safety floor for the demo; clinical plans differ
}
export function proteinTarget({weightKg,goal}){
  // General adult floor ~0.98 g/kg (China DRIs 2023 RNI basis); higher practical
  // ranges for fat loss / muscle gain. This is a planning target, not a prescription.
  const perKg={lose:1.6,maintain:1.1,gain:1.8}[goal]??1.1;
  return weightKg*perKg;
}
export function macroTargets(kcal,proteinG){
  kcal=Math.max(1,kcal||0);proteinG=Math.max(0,proteinG||0);
  // China AMDR (<65y): carbohydrate 50–65%E, fat 20–30%E, protein 10–20%E.
  // Protein is set first (g/kg); remaining energy split fat 27% / carbs rest,
  // then reported against AMDR so out-of-range plans are visible, not hidden.
  const proteinKcal=proteinG*4;
  const fatG=(kcal*0.27)/9;
  const carbG=Math.max(0,(kcal-proteinKcal-fatG*9)/4);
  return {proteinG,fatG,carbG,
    proteinPct:proteinKcal/kcal*100,fatPct:27,carbPct:carbG*4/kcal*100};
}
export function scaleFood(food,grams){
  const f=grams/100,out={grams};
  // null = 源数据缺失：保持 null，汇总时不计入（UI 显示「—」），不当作 0
  for(const k of ['kcal','protein','carbs','fat','fiber','sodium','sugar','calcium','iron','vitC','potassium'])
    out[k]=food[k]==null?null:food[k]*f;
  // iter211 GI 未提供（null）或碳水未知时 GL 为 null（未知），绝不按默认 GI 55 或 0 计算
  out.gl=(food.gi==null||out.carbs==null)?null:food.gi*Math.max(0,out.carbs-(out.fiber||0))/100;
  out.category=food.category; out.name=food.name;
  return out;
}
export function sumEntries(entries){
  // iter212 缺值语义：missing[k]=该营养素未知条目数，known[k]=已知条目数，count=总条目。
  // 合计只加已知值（下限）；全缺时 UI 显示「数据不足」，不把合计 0 当真实 0。
  const keys=['grams','kcal','protein','carbs','fat','fiber','sodium','sugar','calcium','iron','vitC','potassium','gl'];
  const t={missing:{},known:{},count:entries.length};
  keys.forEach(k=>{t[k]=0;t.known[k]=0});
  for(const e of entries)for(const k of keys){
    if(e[k]==null)t.missing[k]=(t.missing[k]||0)+1;else{t[k]+=e[k]||0;t.known[k]++;}}
  return t;
}
// 某营养素是否全缺（有记录但无一已知）/ 部分缺失，供 UI 与推荐共用同一判定
export function nutrientMissingState(totals,k){
  const count=totals?.count??0,miss=totals?.missing?.[k]||0;
  if(!count)return 'empty';
  if(miss>=count)return 'all';
  if(miss>0)return 'partial';
  return 'known';
}
export function adequacy(intake,target){return target>0?clamp(intake/target,0,1):0}
export function dietScoreDetail(totals,targets,categoryGrams,{count}={}){
  // iter213 透明规划分（非 HEI 等验证指数）：原权重 25/20/15/15/10/10/5。
  // 缺失项不可评估：不入分子也不入分母（钠/糖未知不白拿满分，下限不当真实值扣分），
  // 按可评估权重归一化到 0–100；coverage=可评估权重/100。无记录 score=null。
  const n=count??totals?.count??(totals?.kcal>0?1:0); // 旧调用无 count 时按有能量推断有记录
  const miss=k=>(totals?.missing?.[k]||0)>0;
  const comps=[
   ['energy',25,'kcal',()=>25*(1-clamp(Math.abs(totals.kcal-targets.kcal)/targets.kcal,0,1))],
   ['protein',20,'protein',()=>20*adequacy(totals.protein,targets.proteinG)],
   ['fiber',15,'fiber',()=>15*adequacy(totals.fiber,targets.fiber)],
   ['vegFruit',15,null,()=>15*adequacy((categoryGrams.vegetable||0)+(categoryGrams.fruit||0),500)],
   ['sodium',10,'sodium',()=>10*(totals.sodium<=2000?1:clamp(1-(totals.sodium-2000)/2000,0,1))],
   ['sugar',10,'sugar',()=>10*(totals.sugar<=25?1:clamp(1-(totals.sugar-25)/50,0,1))],
   ['diversity',5,null,()=>5*clamp(Object.keys(categoryGrams).filter(k=>categoryGrams[k]>0).length/6,0,1)]];
  if(!n)return{score:null,coverage:0,availableWeights:0,missingComponents:comps.map(c=>c[0])};
  let got=0,avail=0;const missingComponents=[];
  for(const [name,w,k,fn] of comps){
    if(k&&miss(k)){missingComponents.push(name);continue}
    if(name==='energy'&&!(targets.kcal>0)){missingComponents.push(name);continue}
    got+=fn();avail+=w;}
  return{score:avail?Math.round(got/avail*100):null,coverage:avail/100,
   availableWeights:avail,missingComponents};
}
export function dietScore(totals,targets,categoryGrams,opts){
  // 兼容包装：coverage<60% 或无记录返回 null，UI 显示「— 数据不足」
  const d=dietScoreDetail(totals,targets,categoryGrams,opts);
  return d.coverage>=0.6?d.score:null;
}
export function metCalories(met,weightKg,minutes){return met*3.5*weightKg/200*minutes}
export function projectedWeightChangeKg(dailyDeltaKcal,days){return dailyDeltaKcal*days/7700}
export function photoUncertainty(kcal,pct=0.25){
  // Single-photo calorie estimates carry roughly ±25% error in research
  // benchmarks (Nutrition5k RGB MAPE ≈26%). Always show an interval.
  return {low:Math.round(kcal*(1-pct)),high:Math.round(kcal*(1+pct))};
}
export function localDate(d=new Date()){
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}
export function isNewDay(prevDate,now=new Date()){return localDate(now)!==prevDate}
// v149 饮水按日归属：waterMl 是「今日已喝」而不是长期档案，跨日后旧日饮水不带到新一天。
// 旧数据没有 waterDate 时，用「今天有饮食记录或最后一次保存在今天」判断遗留饮水属于今天。
export function dailyWaterState({waterMl,waterDate,updatedAt=0,entries=[],today=localDate()}={}){
 const v=+waterMl,ml=Number.isFinite(v)?clamp(v,0,6000):0;
 const dated=typeof waterDate==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(waterDate)?waterDate:'';
 if(dated===today)return{waterMl:ml,waterDate:today};
 if(dated)return{waterMl:0,waterDate:today};
 const u=+updatedAt;
 const savedToday=Number.isFinite(u)&&u>0&&localDate(new Date(u))===today;
 const hasToday=Array.isArray(entries)&&entries.some(e=>e&&e.date===today);
 return{waterMl:savedToday||hasToday?ml:0,waterDate:today};
}

// 底栏第一个按钮文案随选中周期联动（纯函数，可单测）。
// 返回 lines（按钮内逐行显示）与 aria（无障碍标签）。
// 自定义：起止日期上下两行，MM/DD 简洁格式；aria 带完整日期。
export function periodTabLabel(period={}){
  const names={today:'今日',week:'本周',month:'本月'};
  if(names[period.type])return{lines:[names[period.type]],aria:names[period.type]};
  if(period.type==='custom'){
    const ok=d=>/^\d{4}-\d{2}-\d{2}$/.test(d||'');
    if(ok(period.start)&&ok(period.end)){
      const fmt=d=>`${d.slice(5,7)}/${d.slice(8,10)}`;
      return{lines:[fmt(period.start),fmt(period.end)],
        aria:`今日（自定义 ${period.start} 至 ${period.end}）`};
    }
    return{lines:['自定义'],aria:'今日（自定义）'};
  }
  return{lines:['今日'],aria:'今日'};
}

// 演示数据生成（纯函数，可单测，v128）：固定覆盖 2026-11-01 至 2027-01-01
// （含首尾 62 天），五套菜单轮换，早/午/晚/加餐分布；只用内置 starter
// 食物 id（库未加载完也能注入），营养由食物库按克数正常计算，不手写汇总。
// 末日（2027-01-01）热量按当前目标动态缩放：目标×0.82 钳制 1800–2000 kcal；
// 其余每天在 0.86–1.06 倍间确定性波动（周末略高），让趋势有形状。
// 实际今日晚于 2027-01-01 时范围仍固定，今日页按实际今日，
// 自定义区间 2026-11-01~2027-01-01 可看全程。
export const DEMO_START='2026-11-01',DEMO_END='2027-01-01';
const DEMO_MENUS=[
 [['早餐','oats',60],['早餐','milk',250],['早餐','egg',50],['早餐','banana',100],
  ['午餐','rice',260],['午餐','chicken',80],['午餐','broccoli',220],['午餐','oil',10],['午餐','tomato',150],
  ['加餐','yogurt',150],['加餐','apple',180],['加餐','almonds',20],
  ['晚餐','rice',220],['晚餐','tofu',110],['晚餐','spinach',220],['晚餐','sweetpotato',150]],
 [['早餐','bread',80],['早餐','milk',250],['早餐','egg',50],['早餐','apple',150],
  ['午餐','rice',300],['午餐','beef',80],['午餐','spinach',200],['午餐','oil',10],['午餐','cucumber',150],
  ['加餐','yogurt',150],['加餐','banana',120],['加餐','almonds',20],
  ['晚餐','sweetpotato',350],['晚餐','tofu',110],['晚餐','broccoli',200],['晚餐','shrimp',70]],
 [['早餐','oats',60],['早餐','yogurt',150],['早餐','banana',120],['早餐','peanutbutter',16],
  ['午餐','rice',320],['午餐','salmon',90],['午餐','broccoli',220],['午餐','oil',6],['午餐','tomato',150],
  ['加餐','milk',250],['加餐','apple',180],
  ['晚餐','lentils',160],['晚餐','chicken',70],['晚餐','spinach',200],['晚餐','bread',90],['晚餐','cucumber',150]],
 [['早餐','sweetpotato',200],['早餐','egg',50],['早餐','milk',250],['早餐','apple',150],
  ['午餐','rice',280],['午餐','shrimp',90],['午餐','spinach',220],['午餐','oil',8],['午餐','tomato',150],
  ['加餐','yogurt',150],['加餐','banana',120],['加餐','almonds',15],
  ['晚餐','rice',200],['晚餐','beef',70],['晚餐','broccoli',220],['晚餐','tofu',90]],
 [['早餐','bread',90],['早餐','peanutbutter',16],['早餐','milk',250],['早餐','banana',120],
  ['午餐','lentils',180],['午餐','chicken',80],['午餐','cucumber',180],['午餐','oil',8],['午餐','tomato',150],
  ['加餐','apple',180],['加餐','yogurt',150],['加餐','almonds',20],
  ['晚餐','rice',240],['晚餐','salmon',80],['晚餐','spinach',220],['晚餐','sweetpotato',120]],
];
export function buildDemoEntries({targetKcal=2357,foods=[],start=DEMO_START,end=DEMO_END}={}){
  const kcalOf=new Map(foods.map(f=>[f.id,f.kcal||0]));
  const desired=clamp((targetKcal||2357)*0.82,1800,2000);
  const t0=new Date(start+'T12:00:00').getTime(),t1=new Date(end+'T12:00:00').getTime();
  const days=Math.max(0,Math.round((t1-t0)/864e5)+1),out=[];
  for(let i=0;i<days;i++){
    const dateObj=new Date(t0+i*864e5),date=localDate(dateObj);
    const menu=DEMO_MENUS[i%DEMO_MENUS.length].filter(([,id])=>kcalOf.has(id));
    const baseKcal=menu.reduce((a,[,id,g])=>a+kcalOf.get(id)*g/100,0)||1;
    // 末日精确落在 desired；其余确定性波动 0.86–1.06，周末 +0.04
    const dow=dateObj.getDay();
    const factor=i===days-1?1:Math.min(1.06,0.86+((i*37)%19)/100+((dow===0||dow===6)?0.04:0));
    const scale=desired*factor/baseKcal;
    for(const [meal,foodId,g] of menu)
      out.push({foodId,grams:Math.max(5,Math.round(g*scale/5)*5),meal,date,demo:true});
  }
  return out;
}

// ===== 失衡状态判定（v123 统一分档，纯函数）=====
// 返回 null=正常不标；否则 {level:1轻|2中|3重, dir:'low'|'high', text}。
// 文案：轻「失衡 · 偏低/偏高」中「明显失衡 · …」重「重度失衡 · …」；
// BMI 保留体重语义：过低/超重/肥胖（仍带失衡前缀体系）。
//
// 统一规则（百分比型指标，ratio=实际/目标）：
//   90%–110% 正常容差不标（含 90/110 本身）；
//   偏离 >10% 且 <20% 轻度；偏离 ≥20% 且 ≤40% 中度（80%/120% 即明显起点）；
//   偏离 >40% 重度。epsilon 防浮点误档（如 1.2-1=0.1999…）。
// 区间类（AMDR/膳食宝塔）：区间内不标；区间外按相对边界的偏离分档——
//   偏离 ≤20% 轻、20%<偏离≤40% 中、偏离>40% 重（区间本身即容差，不再叠加 10% 容差）。
// 上限型（钠/糖/超 UL）：以限值为 100% 基准、只看高侧，套百分比型三档
//   （≤110% 限值不标、110–120% 轻、120–140% 中、>140% 重）。
// 临床指标（BMI/腰高比/能量密度/BMR）保留临床切点，并入同一轻/中/重文案与颜色。
const _imb=(level,dir,word)=>({level,dir,
 text:`${level===3?'重度失衡':level===2?'明显失衡':'失衡'} · ${word||(dir==='low'?'偏低':'偏高')}`});
const _EPS=1e-9;
// 偏离幅度 → 档位（百分比型）：≤10% 不标，(10,20)% 轻，[20,40]% 中，>40% 重
const _devLevel=d=>d<=0.10+_EPS?0:d<0.20-_EPS?1:d<=0.40+_EPS?2:3;
export function imbalanceRatio(ratio,{lowOnly=false,highOnly=false,wordLow,wordHigh}={}){
 // v148 0 值表示尚未记录/无摄入，不参与失衡判定（新的一天全 0 时不再全屏「重度失衡」）
 if(ratio==null||!Number.isFinite(ratio)||ratio<=0)return null;
 const dir=ratio<1?'low':'high';
 if(dir==='low'&&highOnly||dir==='high'&&lowOnly)return null;
 const level=_devLevel(Math.abs(ratio-1));
 return level?_imb(level,dir,dir==='low'?wordLow:wordHigh):null;
}
// 上限型：以限值为基准只判高侧（文案可传「过量」）
export function imbalanceLimit(v,limit,word){
 if(v==null||!Number.isFinite(v)||!(limit>0))return null;
 return imbalanceRatio(v/limit,{highOnly:true,wordHigh:word});
}
// 区间类：区间内不标；外按相对边界偏离 ≤20%轻 / ≤40%中 / >40%重
export function imbalanceInterval(v,lo,hi){
 if(v==null||!Number.isFinite(v)||v<=0)return null; // v148 0 值/无摄入不标
 if(v<lo){const d=(lo-v)/lo;return _imb(d<=0.20+_EPS?1:d<=0.40+_EPS?2:3,'low')}
 if(v>hi){const d=(v-hi)/hi;return _imb(d<=0.20+_EPS?1:d<=0.40+_EPS?2:3,'high')}
 return null;
}
export function imbalanceEnergy(ratio){return imbalanceRatio(ratio)}
// 核心卡/营养素行蛋白质：按卡面 RNI 目标克数的百分比偏离分档（AMDR 只用于宏量供能区）。
// target 传卡面目标（如 67g）；未传时回退 RNI 男65/女55。
export function imbalanceProtein(grams,targetOrOpts={}){
 const target=typeof targetOrOpts==='number'?targetOrOpts
  :(targetOrOpts.target||(targetOrOpts.sex==='female'?55:65));
 return grams==null||!Number.isFinite(grams)?null:imbalanceRatio(grams/target);
}
export function imbalanceFiber(grams,target=28){ // 与卡面目标 28g（25–30 区间）同一基准
 return grams==null||!Number.isFinite(grams)?null:imbalanceRatio(grams/target);
}
export function imbalanceWater(ml,targetOrOpts={}){
 const target=typeof targetOrOpts==='number'?targetOrOpts
  :(targetOrOpts.target||(targetOrOpts.sex==='female'?1500:1700));
 return ml==null||!Number.isFinite(ml)?null:imbalanceRatio(ml/target);
}
export function imbalanceBmi(v){
 if(v<16)return _imb(3,'low','体重过低');
 if(v<18.5)return _imb(2,'low','体重过低');
 if(v<24)return null;
 if(v<28)return _imb(2,'high','超重');
 return _imb(3,'high','肥胖');
}
export function imbalanceWhtr(v){
 if(v<0.40)return _imb(1,'low');
 if(v<0.50)return null;
 if(v<0.60)return _imb(2,'high');
 return _imb(3,'high');
}
// BMR：现有值即 Mifflin 预测值本身，无实测值时无从判定偏差，不标（不编造）。
// 若将来有实测 BMR：低于预测 15% 以上中度偏低、30% 以上重度；高于不标。
export function imbalanceBmr(measured,predicted){
 if(!measured||!predicted)return null;
 const dev=(predicted-measured)/predicted;
 return dev>=0.30?_imb(3,'low'):dev>=0.15?_imb(2,'low'):null;
}
export function imbalanceDensity(v){ // kcal/g，临床切点保留
 if(v<=1.5)return null;
 return v<=2.0?_imb(2,'high'):_imb(3,'high');
}
// ===== 宏量供能 AMDR / 营养素达成率 / 膳食宝塔（v123 同步统一）=====
// AMDR 供能比为区间类：蛋白 10–20%E、碳水 50–65%E、脂肪 20–30%E，
// 区间外按相对边界偏离三档（≤20%轻、≤40%中、>40%重），三宏量同一规则。
export function imbalanceAm(pct,lo,hi){return imbalanceInterval(pct,lo,hi)}
export function imbalanceMacro(kind,pct,grams=0,{kcal=0}={}){
 if(!Number.isFinite(pct)||kcal<=0)return null; // 无摄入不判定，避免 0% 全标
 if(kind==='protein')return imbalanceAm(pct,10,20);
 if(kind==='carbs')return imbalanceAm(pct,50,65);
 if(kind==='fat')return imbalanceAm(pct,20,30);
 return null;
}
// 微量元素：低侧按 RNI 百分比偏离（90–110% 容差）；RNI–UL 之间不标；
// 高侧以 UL 为基准（≤110%UL 不标，>110% 标「过量」，110–120%轻/120–140%中/>140%重）。
// 缺值 null 不标。
const _micro=(v,rni,ul)=>{
 if(v==null||!Number.isFinite(v)||v<=0)return null; // v148 0 值不标
 if(ul&&v>ul)return imbalanceLimit(v,ul,'过量');
 return imbalanceRatio(v/rni,{lowOnly:true});
};
export function imbalanceCalcium(mg,rni=800){return _micro(mg,rni,2000)}
export function imbalanceIron(mg,{sex='male',target,rni}={}){
 const t=target||rni||(sex==='female'?18:12);
 return _micro(mg,t,42); // RNI 女18/男12（与卡面目标一致），UL42
}
export function imbalanceVitC(mg){return _micro(mg,100,2000)}
export function imbalancePotassium(mg){ // AI2000 无 UL，按百分比型统一双侧
 return mg==null||!Number.isFinite(mg)?null:imbalanceRatio(mg/2000);
}
export function imbalanceSodium(mg){return imbalanceLimit(mg,2000)} // 上限2000mg 为基准
export function imbalanceSugar(g){return imbalanceLimit(g,25)} // 控制值25g 为基准（总糖近似，见页面注）
// 膳食宝塔区间（指南2022）：区间内不标，外按边界偏离三档。
export function imbalanceRange(v,lo,hi){return imbalanceInterval(v,lo,hi)}
export const PAGODA_RANGE={grain:[200,300],vegetable:[300,500],fruit:[200,350],protein:[120,200],dairy:[300,500],fat:[25,35]};

// v129 均值口径文案按页面区分：数值始终是时段内日均摄入，只改展示词。
// 今日=当日实际值无后缀；本周=周均；本月=月均；自定义=日均（区间日均）。
export function periodMeanWord(type){
 return {today:'',week:'周均',month:'月均',custom:'日均'}[type]??'日均';
}
export function periodMeanSuffix(type){
 const w=periodMeanWord(type);return w?`（${w}）`:'';
}

// ===== v131 AI 拍照识别候选 → 本地食物库匹配 =====
// 归一化：去括号注记（中英文括号）、空格与标点，转小写。
export function normalizeFoodName(v){
 return String(v??'').toLowerCase()
  .replace(/[（(【\[][^）)】\]]*[）)】\]]/g,'')
  .replace(/[\s·・,，。、;；:：/\\|_-]+/g,'')
  .trim();
}
// 在 foods 中为 AI 返回的食物名找最像的一条：精确 > 去括号精确 >
// 包含（越接近等长分越高）；同分时中式/品牌条目优先（id 前缀 cn-/brand-），
// 其次短名优先。匹配不到返回 null（前端过滤并提示，不生成脏 foodId）。
export function matchFoodByName(name,foods){
 const q=normalizeFoodName(name);
 if(q.length<2||!Array.isArray(foods))return null;
 let best=null,bestScore=0;
 for(const f of foods){
  if(!f||!f.id)continue;
  const prio=(f.id.startsWith('cn-')||f.id.startsWith('brand-'))?3:0;
  for(const raw of [f.name,f.zh]){
   const n=normalizeFoodName(raw);
   if(n.length<2)continue;
   let score=0;
   if(n===q)score=100;
   else if(n.includes(q)||q.includes(n)){
    const ratio=Math.min(n.length,q.length)/Math.max(n.length,q.length);
    if(ratio>=0.4)score=60+ratio*30;
   }
   if(!score)continue;
   score+=prio-Math.min(2,n.length*0.01);
   if(score>bestScore){bestScore=score;best=f;}
  }
 }
 return best;
}

// ===== v133: 营养素目标按年龄/性别/特殊阶段细分（中国 DRIs 2023 规划口径）=====
// 说明：这是给健康成人做规划用的参考值，不是处方；孕期/哺乳期仅女性可选。
export function driTargets(profile={}){
 const female=profile.sex==='female',age=+profile.age||23;
 const stage=female&&['pregnancy','lactation'].includes(profile.stage)?profile.stage:'none';
 const ageBand=age>=65?'65+':age>=50?'50-64':'18-49';
 const base={
  calcium:age>=50?1000:800,
  iron:female?(age>=50?12:18):12,
  vitC:100,potassium:2000,sodium:2000,sugar:25,fiber:25,
  water:female?1500:1700,kcalBoost:0,proteinBoost:0,stage,ageBand,
  source:'中国居民膳食营养素参考摄入量（2023版）· 成人'+ageBand+'岁'+(female?'女性':'男性')
 };
 if(stage==='pregnancy'){
  base.kcalBoost=250;base.proteinBoost=15;base.iron=Math.max(base.iron,24);
  base.calcium=Math.max(base.calcium,1000);base.water+=300;
  base.source+=' · 孕中晚期';
 }else if(stage==='lactation'){
  base.kcalBoost=450;base.proteinBoost=20;base.iron=Math.max(base.iron,18);
  base.calcium=Math.max(base.calcium,1000);base.water+=600;
  base.source+=' · 哺乳期';
 }
 return base;
}
// v134 目标取整：能量到最近 10 kcal、蛋白到整数克，计算与显示同一口径，避免 1883/77.05 这类假精确。
export function buildTargets(profile={}, {kcal=1800,proteinG=60}={}){
 const d=driTargets(profile);
 const k=Math.round((Math.max(1200,+kcal||0)+d.kcalBoost)/10)*10;
 const p=Math.round(Math.max(0,+proteinG||0)+d.proteinBoost);
 const m=macroTargets(k,p);
 return {kcal:k,proteinG:p,fiber:d.fiber,sodium:d.sodium,sugar:d.sugar,
  calcium:d.calcium,iron:d.iron,vitC:d.vitC,potassium:d.potassium,water:d.water,
  ...m,dri:d};
}

// ===== v133: 多设备 Gist 合并（按记录 ID 去重合并，不整包覆盖）=====
// 旧记录没有 id 时生成稳定确定性 id（同一条记录在不同设备得到同一 id；
// 同一天同食物同克数重复出现时用出现序号区分）。
export function stableEntryId(e,occ=0){
 const base=`${e.date||''}|${e.meal||''}|${e.foodId||''}|${e.grams||0}|${occ}`;
 let h=5381;for(let i=0;i<base.length;i++)h=((h<<5)+h)^base.charCodeAt(i);
 return 'e-'+((h>>>0).toString(36))+'-'+base.length.toString(36);
}
export function ensureEntryIds(entries=[]){
 // iter200-121 输出 id 全唯一：首个已有 id 保留；缺 id 稳定生成；
 // 重复 id（长按/复制昨天旧版共享 id）重新分配并登记 seen，避免批量操作误删多条。
 const seenIds=new Set(),seenKey=new Map();
 return (Array.isArray(entries)?entries:[]).map(e=>{
  if(!e)return e;
  if(typeof e.id==='string'&&e.id&&!seenIds.has(e.id)){seenIds.add(e.id);return e;}
  const k=`${e.date}|${e.meal}|${e.foodId}|${e.grams}`;
  let occ=seenKey.get(k)||0,id=stableEntryId(e,occ);
  while(seenIds.has(id)){occ++;id=stableEntryId(e,occ);}
  seenKey.set(k,occ+1);seenIds.add(id);
  return {...e,id};
 });
}
export function newEntryId(seed=Date.now(),rand=Math.random){
 return `c${seed}-${rand().toString(36).slice(2,10)}`; }
export function mergeBackup(local,cloud){
 if(!cloud||typeof cloud!=='object')return local;
 if(!local||typeof local!=='object')return cloud;
 const newer=(cloud._updatedAt||0)>=(local._updatedAt||0)?cloud:local;
 const em=new Map();
 ensureEntryIds(local.entries).forEach(e=>em.set(e.id,e));
 ensureEntryIds(cloud.entries).forEach(e=>em.set(e.id,e));
 const wm=new Map();
 (local.weights||[]).forEach(w=>wm.set(w.date,w));
 (cloud.weights||[]).forEach(w=>wm.set(w.date,w));
 const cf=new Map();
 (local.customFoods||[]).forEach(f=>cf.set(f.id,f));
 (cloud.customFoods||[]).forEach(f=>cf.set(f.id,f));
 const union=(a,b)=>[...new Set([...(a||[]),...(b||[])])];
 // 饮水值与归属日期必须成对取自较新一方，避免旧备份的 waterMl 配上本机今天的 waterDate
 const nprof=newer.profile||{};
 const profile={...local.profile,...nprof};
 if(!('waterDate' in nprof))delete profile.waterDate;
 const tm=new Map(); // iter200-99 常用餐组合按 id 合并，云端同 id 为准
 [...(local.mealTemplates?.items||[]),...(cloud.mealTemplates?.items||[])]
  .forEach(t=>{if(t&&t.id)tm.set(t.id,t)});
 const cr=new Map(); // build383 用户上传食谱按 id 合并，云端同 id 为准，最多保留100道
 [...(local.customRecipes||[]),...(cloud.customRecipes||[])]
  .forEach(r=>{if(r&&r.id)cr.set(r.id,r)});
 const hm=new Map(); // build384 其他健身应用导入的逐日活动/睡眠按日期合并，云端同日期字段为准
 [...(local.healthDays||[]),...(cloud.healthDays||[])]
  .forEach(d=>{if(d&&typeof d.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d.date))hm.set(d.date,{...(hm.get(d.date)||{}),...d})});
 return {...local,...newer,
  mealTemplates:{v:1,items:[...tm.values()].slice(-20)},
  customRecipes:[...cr.values()].slice(-100),
  healthDays:[...hm.values()].sort((a,b)=>a.date.localeCompare(b.date)).slice(-3650),
  profile,
  entries:[...em.values()],weights:[...wm.values()],customFoods:[...cf.values()],
  favorites:union(local.favorites,cloud.favorites),avoid:union(local.avoid,cloud.avoid),
  demoSeeded:true,_updatedAt:Math.max(local._updatedAt||0,cloud._updatedAt||0,Date.now())};
}

// ===== v133: 中式菜做法档位 + 配料重算 =====
// oil/sugar/sodium 为相对「家常」档的倍率；做法越重口油盐糖越高。
export const CN_TIERS={
 light:{label:'少油',oil:0.5,sugar:0.7,sodium:0.8},
 home:{label:'家常',oil:1,sugar:1,sodium:1},
 takeout:{label:'外卖',oil:1.4,sugar:1.2,sodium:1.3},
 restaurant:{label:'饭店',oil:1.8,sugar:1.4,sodium:1.6}
};
// 主料（按标准食物成分表克数）+ 其他配料 + 烹调油/添加糖，全部按每 100g 成菜计。
export function dishNutrition({main=null,mainG=0,other={},oilG=0,sugarG=0,sodium=0}={}){
 const m=main&&mainG>0?scaleFood(main,mainG):{};
 const r1=v=>Math.round(v*10)/10;
 return {
  kcal:r1((m.kcal||0)+(other.kcal||0)+oilG*9+sugarG*4),
  protein:r1((m.protein||0)+(other.protein||0)),
  carbs:r1((m.carbs||0)+(other.carbs||0)+sugarG),
  fat:r1((m.fat||0)+(other.fat||0)+oilG),
  // build375 纤维/总糖缺值不折 0：主料或配料任一未知即 null（other 未建模糖时总糖一律 null，
  // 不把「添加糖」冒充总糖）；仅主料+配料糖全已知才输出主料糖+配料糖+添加糖
  fiber:(m.fiber==null&&main&&mainG>0)||other.fiber==null?null:r1((m.fiber||0)+other.fiber),
  sodium:Math.round(sodium||0),
  sugar:((main&&mainG>0&&m.sugar==null)||other.sugar==null)?null:r1((m.sugar||0)+other.sugar+sugarG),
  calcium:null,iron:null,vitC:null,potassium:null,gi:null,gl:null
 };
}

// build375 旧合成自定义食物占位迁移（纯函数）：仅明确合成来源，手工食物不误伤。
// milktea 糖为用户糖度推导保留；cheat/dish-*/拍照估算的纤维/钠/糖/微量/GI 均为旧占位 → null。
// 中式菜/cn- 沿用精确占位值匹配（钙60/铁1.8/维C6/钾250/GI55），不无条件清。
export function migrateLegacyPlaceholderFood(food){
 if(!food||typeof food!=='object')return food;
 const o={...food},id=String(o.id||''),src=String(o.source||'');
 const nulls=ks=>ks.forEach(k=>{o[k]=null});
 if(id==='milktea')nulls(['fiber','sodium','calcium','iron','vitC','potassium','gi']);
 else if(id==='cheat'||id.startsWith('dish-')||/拍照估算/.test(src))
  nulls(['fiber','sodium','sugar','calcium','iron','vitC','potassium','gi']);
 else if(/中式菜估算/.test(src)||id.startsWith('cn-')){
  [['calcium',60],['iron',1.8],['vitC',6],['potassium',250]].forEach(([k,v])=>{if(o[k]===v)o[k]=null});
  if(o.gi===55)o.gi=null;}
 return o;}

// ===== iter200-102 B功能纯函数（单测覆盖）：杯量/组合清洗、复制、导出行、本机隔离 =====
export function sanitizeWaterCupMl(v){
 return Number.isInteger(+v)&&+v>=50&&+v<=1000?+v:250;}
export function sanitizeMealTemplates(raw,meals=['早餐','午餐','晚餐','加餐','演示']){
 const num=(v,d,a,b)=>{v=+v;return Number.isFinite(v)?Math.min(b,Math.max(a,v)):d};
 return {v:1,items:(Array.isArray(raw?.items)?raw.items:[])
  .filter(t=>t&&typeof t.id==='string'&&t.id&&Array.isArray(t.items)&&t.items.length)
  .slice(-20).map(t=>({id:t.id,name:String(t.name||'常用餐组合').slice(0,30),
   meal:meals.includes(t.meal)?t.meal:'加餐',
   items:t.items.filter(i=>i&&typeof i.foodId==='string').slice(0,20)
    .map(i=>({foodId:i.foodId,grams:num(i.grams,100,1,5000)}))}))
  .filter(t=>t.items.length)};}
// 复制到日期：新 id 唯一、不带 demo/旧 id，只追加
export function copyEntriesToDate(src,date,seed=Date.now(),rand=Math.random){
 return (Array.isArray(src)?src:[]).map((e,i)=>({foodId:e.foodId,grams:e.grams,meal:e.meal,date,
  id:`c${seed}-${i}-${rand().toString(36).slice(2,8)}`}));}
// iter200-152 历史整天复制到今日：只取该日非演示条目，复用 copyEntriesToDate
// 生成新 id、不带 demo，只追加到目标日，不改历史；空/全演示返回空数组由 UI 禁用给原因
export function copyDayToDate(entries,fromDate,toDate,seed=Date.now(),rand=Math.random){
 const src=(Array.isArray(entries)?entries:[]).filter(e=>e&&e.date===fromDate&&!e.demo);
 return copyEntriesToDate(src,toDate,seed,rand);}
// CSV 行与 JSON 同源：同一 entries 数组，行数=条数+表头；scaled(e) 给名称与营养
export function buildExportCsv(entries,scaled){
 const rows=[['日期','餐次','食物','克数','热量kcal','蛋白质g','碳水g','脂肪g','纤维g','钠mg']];
 [...(entries||[])].sort((a,b)=>a.date.localeCompare(b.date)).forEach(e=>{
  const s=scaled(e);
  const _f=(v,d=1)=>v==null?'—':(+v).toFixed(d);
  rows.push([e.date,e.meal,s.name,e.grams,s.kcal==null?'—':Math.round(s.kcal),
   _f(s.protein),_f(s.carbs),_f(s.fat),
   s.fiber==null?'—':(+s.fiber).toFixed(1),s.sodium==null?'—':Math.round(s.sodium)]);}); // iter212 缺值不写 0
 return '\ufeff'+rows.map(r=>r.map(v=>{let t=String(v);if(/^[=+\-@\t\r]/.test(t))t="'"+t;
  return `"${t.replace(/"/g,'""')}"`}).join(',')).join('\n');}
// 仅本机数据（搜索历史/食谱收藏最近/购物勾选/照片历史）不进 state：
// 导入备份即使带这些字段也剥掉，导出/同步不携带、导入不覆盖本机历史。
export const LOCAL_ONLY_KEYS=['searchHistory','nutriscope-search-history-v1',
 'recipeFavorites','recipeRecent','shoppingChecked','photoHistory',
 'nutriscope-recipe-fav-v1','nutriscope-recipe-recent-v1',
 'nutriscope-shop-checked-v1','nutriscope-photo-history-v1','portionMemory','nutriscope-portion-memory-v1',
 // iter200-171/179 备份时间/忽略时间/食谱份数仅本机，导入不覆盖
 'lastBackupAt','backupReminderDismissedAt','nutriscope-last-backup-v1',
 'nutriscope-backup-dismissed-v1','servings','nutriscope-servings',
 // iter200-181 高对比仅本机，导入不覆盖
 'contrast','nutriscope-contrast-v1','fontSize','nutriscope-font-size-v1',
 // iter200-193 令牌类绝不进备份： crafted 导入带入也不得随导出/同步/Gist 再流出
 'gistToken','nutriscope-gist-token','nutriscope-gist-id','usdaKey','nutriscope-usda-key','apiKey','token'];
export function stripLocalOnlyKeys(raw){
 if(!raw||typeof raw!=='object')return raw;
 const out={...raw};LOCAL_ONLY_KEYS.forEach(k=>delete out[k]);return out;}
// iter200-193 导出/同步码/Gist 共用同一剥离口径；同步码=UTF-8 字节 base64（与旧 btoa(unescape(encodeURIComponent)) 同格式，旧码可解）
export function exportState(state){return stripLocalOnlyKeys(state)}
export function encodeSyncCode(state){
 const bytes=new TextEncoder().encode(JSON.stringify(exportState(state)));
 let bin='';bytes.forEach(b=>bin+=String.fromCharCode(b));return btoa(bin);}
export function decodeSyncCode(code){
 const bin=atob(String(code||'').trim());
 const bytes=Uint8Array.from(bin,c=>c.charCodeAt(0));
 return JSON.parse(new TextDecoder().decode(bytes));}

// ===== iter200-111 批量编辑纯函数：选择集/批量删除恢复/批量改餐次 =====
// 选择集为 entry id 数组（去重保序）；删除返回剩余与被删（含原下标）供撤销精确恢复
export function toggleBulkSelect(selected,id){
 const s=[...new Set(selected||[])];
 return s.includes(id)?s.filter(x=>x!==id):[...s,id];}
export function bulkDeleteEntries(entries,selectedIds,onlyDate=null){
 const sel=new Set(selectedIds||[]),kept=[],removed=[];
 (entries||[]).forEach((e,i)=>{if(sel.has(e.id)&&(!onlyDate||e.date===onlyDate))removed.push({entry:e,index:i});else kept.push(e)});
 return {entries:kept,removed};}
export function restoreBulkEntries(entries,removed){
 const out=[...(entries||[])];
 [...(removed||[])].sort((a,b)=>a.index-b.index)
  .forEach(({entry,index})=>out.splice(Math.min(index,out.length),0,entry));
 return out;}
export function bulkChangeMeal(entries,selectedIds,meal,meals=['早餐','午餐','晚餐','加餐'],onlyDate=null){
 if(!meals.includes(meal))return entries||[];
 const sel=new Set(selectedIds||[]);
 return (entries||[]).map(e=>sel.has(e.id)&&(!onlyDate||e.date===onlyDate)?{...e,meal}:e);}
// iter200-161 批量倍率改克数：只改选中（onlyDate 限定今日）条目的 grams，
// 倍率 0.1–10、结果 clamp 1–5000 保留 1 位；餐次/日期/id 不动；非法倍率/无命中 no-op。
// changed 记录原值供撤销精确恢复（按 id+date 匹配，跨日期同 id 不误伤）。
export function bulkScaleGrams(entries,selectedIds,factor,onlyDate=null){
 const f=+factor;
 if(!Number.isFinite(f)||f<0.1||f>10)return {entries:entries||[],changed:[]};
 const sel=new Set(selectedIds||[]),changed=[];
 const out=(entries||[]).map(e=>{
  if(!sel.has(e.id)||(onlyDate&&e.date!==onlyDate))return e;
  const grams=Math.min(5000,Math.max(1,Math.round((+e.grams||0)*f*10)/10));
  changed.push({id:e.id,date:e.date,from:e.grams,to:grams});
  return {...e,grams};});
 return changed.length?{entries:out,changed}:{entries:entries||[],changed:[]};}
export function restoreBulkGrams(entries,changed){
 const byKey=new Map((changed||[]).map(c=>[c.id+'|'+c.date,c.from]));
 if(!byKey.size)return entries||[];
 return (entries||[]).map(e=>byKey.has(e.id+'|'+e.date)?{...e,grams:byKey.get(e.id+'|'+e.date)}:e);}

// ===== iter200-163 体重记录纯函数：改/删单条 + 当前体重同步（不改趋势口径）=====
// kg 30–250 保留 1 位；非法/无此日期 no-op 返回原数组；同步取最新一条，
// 无记录时保持原 profile 体重不变（fallback）。
export function editWeightRecord(weights,date,kg){
 const v=Math.round(+kg*10)/10;
 if(!date||!Number.isFinite(v)||v<30||v>250)return weights||[];
 if(!(weights||[]).some(w=>w.date===date))return weights||[];
 return weights.map(w=>w.date===date?{...w,kg:v}:w);}
export function deleteWeightRecord(weights,date){
 if(!(weights||[]).some(w=>w.date===date))return weights||[];
 return weights.filter(w=>w.date!==date);}
export function latestWeightKg(weights,fallback=null){
 const ws=[...(weights||[])].filter(w=>w&&w.date&&Number.isFinite(+w.kg))
  .sort((a,b)=>String(a.date).localeCompare(String(b.date)));
 return ws.length?+ws.at(-1).kg:fallback;}

// ===== iter200-123 单条编辑纯函数：改克数/餐次，非法 no-op 不改原对象 =====
export function editEntry(entries,id,patch={},meals=['早餐','午餐','晚餐','加餐']){
 const grams=+patch.grams;
 if(!Number.isFinite(grams)||grams<1||grams>5000||!meals.includes(patch.meal))return entries||[];
 let hit=false;
 const out=(entries||[]).map(e=>{if(e.id!==id)return e;hit=true;return {...e,grams:Math.round(grams*10)/10,meal:patch.meal}});
 return hit?out:(entries||[]);}

// ===== iter200-125 常吃置顶纯函数：置顶项按置顶顺序排前，其余保序 =====
export function pinFirst(list,pins){
 const pin=[...new Set(pins||[])],byId=new Map((list||[]).map(f=>[f.id,f]));
 const head=pin.map(id=>byId.get(id)).filter(Boolean);
 const rest=(list||[]).filter(f=>!pin.includes(f.id));
 return [...head,...rest];}
export function togglePin(pins,id,cap=20){
 const p=[...new Set(pins||[])];
 return p.includes(id)?p.filter(v=>v!==id):[id,...p].slice(0,cap);}
// iter200-167 常吃快捷栏排序：置顶顺序 > 收藏 > 最近，去重、过滤失效、上限 6
export function quickFoodIds({pins=[],favorites=[],recent=[],exists=()=>true,limit=6}={}){
 const out=[];
 for(const id of [...(pins||[]),...(favorites||[]),...(recent||[])]){
  if(out.length>=limit)break;
  if(id&&!out.includes(id)&&exists(id))out.push(id);}
 return out;}

// ===== iter200-127 购物清单类别分组纯函数：固定组序，空组不出现，组内保序 =====
export const SHOP_GROUP_ORDER=['vegetable','fruit','protein','dairy','grain','fat','drink','other'];
export function groupShopping(items){
 const groups=new Map(SHOP_GROUP_ORDER.map(k=>[k,[]]));
 (items||[]).forEach(it=>{const k=groups.has(it.category)?it.category:'other';groups.get(k).push(it);});
 return SHOP_GROUP_ORDER.filter(k=>groups.get(k).length).map(k=>({category:k,items:groups.get(k)}));}

// ===== iter200-136 搜索类别筛选纯函数：all 不过滤，未知类别归 other，保序 =====
export function filterByCategory(list,cat){
 if(!cat||cat==='all')return [...(list||[])];
 const known=['grain','protein','dairy','vegetable','fruit','fat','drink','other'];
 return (list||[]).filter(f=>(known.includes(f.category)?f.category:'other')===cat);}

// ===== iter200-141 空查询类别浏览：全库该类别，置顶顺序>收藏>rank>名长，返回总数+前N =====
export function categoryBrowse(list,cat,{pins=[],favorites=[],limit=20}={}){
 const all=filterByCategory(list,cat);
 const pinIdx=new Map([...new Set(pins||[])].map((id,i)=>[id,i]));
 const fav=new Set(favorites||[]);
 const sorted=[...all].sort((a,b)=>(pinIdx.get(a.id)??1e9)-(pinIdx.get(b.id)??1e9)
  ||(fav.has(b.id)?1:0)-(fav.has(a.id)?1:0)
  ||(a._rank??1)-(b._rank??1)
  ||String(a.name||'').length-String(b.name||'').length);
 return {total:all.length,list:sorted.slice(0,Math.max(0,limit))};}

// ===== iter200-142 已记条目名称筛选纯函数：按食物名/中文别名过滤，保序不改原数组 =====
export function filterEntriesByName(entries,q){
 const s=String(q||'').trim().toLowerCase();
 if(!s)return [...(entries||[])];
 return (entries||[]).filter(e=>String(e?.name||'').toLowerCase().includes(s)
  ||String(e?.zh||'').toLowerCase().includes(s)
  ||String(e?.foodId||'').toLowerCase().includes(s));}


// ===== iter200-185 食物搜索增强纯函数：中文别名分段 + 拼音首字母 =====
// 只扩命中展示，不改排序权重/营养/推荐。别名来自现有 name/zh/alias 字段分段；
// 首字母：常用食物字显式表优先，其余用 Intl 中文拼音排序边界推导（离线、无新数据文件，
// 结果按字缓存）；排序器不可用或非拼音序时只用显式表，未知字跳过不误伤。
const _PY_GROUPS={
 a:'阿啊鹌',b:'八白包白菜百板半棒薄爆杯贝本饼菠卜不布荸',c:'菜餐草茶叉肠炒车陈橙吃赤翅虫臭初除厨川串床纯葱醋脆',
 d:'大带蛋当刀稻得地第点电调冬冻豆肚短断多',e:'鹅饿耳二鳄',f:'发番饭方芳肥肺粉风凤腐福',
 g:'干甘肝糕高膏格根更工公瓜关罐光广桂果锅国龟',h:'海含汉好号河黑红厚胡花华滑黄回火混活核馄',
 j:'鸡基级极集几记加家甲煎碱姜酱椒角饺脚酵节金斤今筋精韭酒菊橘卷决菌茭酵',k:'咖啡开烤可克空口苦块快筷宽矿葵',
 l:'拉辣腊兰蓝老乐类冷梨李里鲤荔栗莲凉粮两亮料列林淋铃菱榴柳龙芦卤绿萝卵',m:'麻马麦馒芒毛莓梅美门檬米蜜面苗明蘑魔抹茉木目牡',
 n:'拿奶南难脑内嫩泥年念鸟柠牛糯酿',o:'哦噢欧藕',p:'排派盘胖泡培配皮枇啤片票平苹瓶破葡蒲',
 q:'七期齐奇千签前芡腔强桥荞茄芹青清情秋球全泉群荠',r:'然染热人仁任日肉乳软润',
 s:'撒三桑色沙砂筛山扇善上烧少蛇舌舍生圣剩湿十石时食实柿是适收手瘦蔬熟薯树双水顺丝四松酥蒜酸碎笋肾',
 t:'他她台太汤糖桃特藤提蹄甜条调铁听通同筒头土兔团腿吞饨',w:'挖外弯丸晚碗万王网忘味胃温文问窝乌无五午武物',
 x:'西希虾下夏鲜咸香箱象小晓笑些鞋蟹心新星杏熊修秀袖雪血熏馅',y:'压鸭芽盐颜眼燕羊洋养样腰药椰叶夜一依已以蚁意薏银饮樱鹰迎油柚鱼渔愉玉芋郁元圆原源远月云匀孕',
 z:'杂灾再在枣早藻皂灶增渣炸榨摘窄粘沾展蘸张章长掌涨赵照折这珍真针蒸正芝枝知汁脂直植值纸指至制质中钟肿重粥周猪竹煮主助住注柱爪抓专转装壮状追准紫自字宗棕总粽走足族祖钻最醉榛',
 // 繁体常用（台湾库 name/alias）：魚蝦雞豬麵饅頭雙髻鯊鮸鯉等
};
const _PY_TRAD={魚:'y',蝦:'x',雞:'j',豬:'z',麵:'m',饅:'m',頭:'t',雙:'s',髻:'j',鯊:'s',鮸:'m',鯉:'l',鱅:'y',龍:'l',鳳:'f',乾:'g',濕:'s',鹽:'y',醬:'j',蔥:'c',薑:'j',蘿:'l',蘋:'p',檸:'n',櫻:'y',棗:'z',葡:'p',萄:'t',腸:'c',湯:'t',飯:'f',餃:'j',捲:'j',條:'t',絲:'s',餡:'x',餅:'b',腎:'s',臟:'z',肝:'g',腦:'n',腳:'j',翅:'c',胸:'x',脯:'p',臘:'l',燻:'x',滷:'l',鹵:'l',燒:'s',烤:'k',煎:'j',炸:'z',蒸:'z',煮:'z',燉:'d',炒:'c',拌:'b',醃:'y',漬:'z',乾:'g',鮮:'x',凍:'d',罐:'g',頭:'t',醬:'j',醋:'c',酒:'j',茶:'c',葉:'y',麥:'m',穀:'g',糧:'l',豆:'d',腐:'f',乳:'r',酪:'l',芝:'z',士:'s',蛋:'d',黃:'h',白:'b',青:'q',紅:'h',綠:'l',紫:'z',黑:'h',金:'j',銀:'y',銅:'t',鐵:'t',鈣:'g',鎂:'m',鉀:'j',鈉:'n',磷:'l',鋅:'x',硒:'x',碘:'d',維:'w',生:'s',素:'s'};
const _PY_MAP=new Map();
Object.entries(_PY_GROUPS).forEach(([k,chars])=>{for(const ch of chars)if(!_PY_MAP.has(ch))_PY_MAP.set(ch,k)});
Object.entries(_PY_TRAD).forEach(([ch,k])=>_PY_MAP.set(ch,k));
const _PY_BOUNDARY=[['a','阿'],['b','八'],['c','擦'],['d','搭'],['e','婀'],['f','发'],['g','嘎'],['h','哈'],['j','机'],['k','咔'],['l','拉'],['m','妈'],['n','拿'],['o','噢'],['p','趴'],['q','七'],['r','然'],['s','撒'],['t','他'],['w','挖'],['x','西'],['y','压'],['z','匝']];
let _pyCollator=null,_pyCollatorTried=false;
const _pyCache=new Map();
function _pyInitialOf(ch){
 if(_PY_MAP.has(ch))return _PY_MAP.get(ch);
 if(_pyCache.has(ch))return _pyCache.get(ch);
 let init='';
 if(!_pyCollatorTried){_pyCollatorTried=true;
  try{const c=new Intl.Collator('zh');
   // 拼音序自检：米(m) 应在妈(m)后、拿(n)前；非拼音序（如笔画）则禁用兜底
   if(c.compare('米','妈')>0&&c.compare('米','拿')<0&&c.compare('鸡','机')>0&&c.compare('鸡','咔')<0)_pyCollator=c;
  }catch{_pyCollator=null}}
 if(_pyCollator){
  for(const [k,b] of _PY_BOUNDARY){if(_pyCollator.compare(ch,b)>=0)init=k;else break}}
 _pyCache.set(ch,init);return init;}
export function pinyinInitials(text){
 let out='';
 for(const ch of String(text||'')){
  if(/[a-z0-9]/i.test(ch))out+=ch.toLowerCase();
  else if(/[\u4e00-\u9fff]/.test(ch))out+=_pyInitialOf(ch);}
 return out;}
const _searchSegments=food=>[food?.name,food?.zh,food?.alias]
 .flatMap(v=>String(v||'').split(/[,，、;；/·\s]+/)).map(v=>v.trim()).filter(Boolean);
export const normalizeSearchText=s=>String(s||'').toLowerCase().replace(/[\s,，、;；/·()（）\-_]+/g,'');
export function foodSearchKeys(food){
 const segs=_searchSegments(food);
 return {text:normalizeSearchText(segs.join(' ')),
  initials:[...new Set(segs.map(pinyinInitials).filter(Boolean))]};}
// 空查询不命中（调用方走默认列表）；单字母不做首字母匹配防误伤；
// 纯字母≥2 时首字母分段前缀命中（如 mf→米饭、nn→牛奶、jx→鸡胸肉；byjx 不误命中 jx）
export function matchFoodQuery(keysOrFood,query){
 const q=normalizeSearchText(query);
 if(!q)return false;
 const keys=keysOrFood&&Array.isArray(keysOrFood.initials)?keysOrFood:foodSearchKeys(keysOrFood||{});
 if(keys.text.includes(q))return true;
 if(/^[a-z]{2,}$/.test(q))return keys.initials.some(s=>s.startsWith(q));
 return false;}

// ===== iter200-144 本机数据概览纯函数：仅计数，不做营养计算 =====
export function localDataOverview({entries=[],favorites=[],pins=[],weights=[],storageBytes=0}={}){
 const es=Array.isArray(entries)?entries:[];
 return {entries:es.length,
  days:new Set(es.map(e=>e?.date).filter(Boolean)).size,
  demo:es.filter(e=>e?.demo).length,
  favorites:Array.isArray(favorites)?favorites.length:0,
  pins:Array.isArray(pins)?pins.length:0,
  weights:Array.isArray(weights)?weights.length:0,
  storageKb:Math.round(Math.max(0,+storageBytes||0)/102.4)/10};}

// ===== iter200-165 饮食摘要文本 formatter：查看日非演示条目，合计由调用方传入现有口径 =====
// entries: [{meal,name,grams,demo}]；totals: {kcal,protein,carbs,fat}（非演示合计）；
// waterMl 仅今天传入（null 不显示）。筛选不影响：调用方传全天条目。
export function formatDaySummary({date='',entries=[],totals={},waterMl=null}={}){
 const real=(entries||[]).filter(e=>e&&!e.demo);
 const g=v=>{const n=Math.round((+v||0)*10)/10;return Number.isInteger(n)?String(n):n.toFixed(1)};
 const lines=[`食衡饮食摘要 ${date}`];
 const meals=['早餐','午餐','晚餐','加餐',
  ...new Set(real.map(e=>e.meal).filter(m=>m&&!['早餐','午餐','晚餐','加餐'].includes(m)))];
 let any=false;
 meals.forEach(m=>{
  const items=real.filter(e=>(e.meal||'加餐')===m);
  if(!items.length)return;any=true;
  lines.push(`${m}：${items.map(e=>`${e.name} ${g(e.grams)}g`).join('、')}`);});
 if(!any)lines.push('暂无记录');
 const _mv=(k,v,u)=>{const st=nutrientMissingState(totals,k);
  return st==='all'?`—${u}（数据不足）`:(st==='partial'?'≥':'')+(k==='kcal'?Math.round(+v||0):g(v))+u}; // iter212 摘要同缺值语义
 lines.push(`总计：${_mv('kcal',totals.kcal,' kcal')} · 蛋白 ${_mv('protein',totals.protein,'g')} · 碳水 ${_mv('carbs',totals.carbs,'g')} · 脂肪 ${_mv('fat',totals.fat,'g')}`);
 if(waterMl!=null&&Number.isFinite(+waterMl))lines.push(`饮水：${Math.round(+waterMl)} mL`);
 return lines.join('\n');}

// ===== iter200-146 食物份量上次记忆纯函数：本机 id->克数，上限200，非法丢弃 =====
export function sanitizePortionMemory(raw,cap=200){
 const out={};
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return out;
 for(const [id,g] of Object.entries(raw)){
  const v=+g;
  if(id&&Number.isFinite(v)&&v>=1&&v<=2000)out[id]=Math.round(v*10)/10;}
 const keys=Object.keys(out);
 keys.slice(0,Math.max(0,keys.length-cap)).forEach(k=>delete out[k]);
 return out;}
export function rememberPortion(mem,id,grams,cap=200){
 const base=sanitizePortionMemory(mem,cap),v=+grams;
 if(!id||!Number.isFinite(v)||v<1||v>2000)return base;
 delete base[id];base[id]=Math.round(v*10)/10;
 return sanitizePortionMemory(base,cap);}
export function lastPortion(mem,id,fallback=150){
 const v=+sanitizePortionMemory(mem)[id];
 return Number.isFinite(v)&&v>=1?v:fallback;}

// ===== iter200-171 备份提醒纯函数：距上次备份超 14 天提醒，从未备份且有记录提醒 =====
// 忽略后 7 天内不再提醒；有新备份（lastBackupAt 晚于忽略时间）后忽略失效、
// 且天数重新起算。时间戳非法/未来按未备份/0 天处理，不抛错。
export function backupReminder({lastBackupAt=0,dismissedAt=0,hasRecords=false,now=Date.now()}={}){
 const DAY=864e5,last=+lastBackupAt||0,dis=+dismissedAt||0,t=+now||0;
 const daysSince=last>0?Math.max(0,Math.floor((t-last)/DAY)):null;
 const reason=!hasRecords?null:last<=0?'never':daysSince>14?'stale':null;
 if(!reason)return {show:false,reason:null,daysSince};
 if(dis>0&&dis>=last&&t-dis<7*DAY)return {show:false,reason,daysSince};
 return {show:true,reason,daysSince};}

// ===== iter200-173 连续记录里程碑纯函数：非演示记录的当前连续/最长连续/累计天数 =====
// 当前连续截至今天或昨天（今天还没记不算断）；未来日期条目不计；同日多条算一天。
export function recordStreaks(entries,today){
 const dayNum=d=>{const t=Date.parse(d);return Number.isFinite(t)?Math.round(t/864e5):null};
 const t=dayNum(today);
 if(t==null)return {current:0,longest:0,totalDays:0,lastDate:null};
 const days=new Set();
 (entries||[]).forEach(e=>{if(!e||e.demo)return;const n=dayNum(e.date);
  if(n!=null&&n<=t)days.add(n);});
 if(!days.size)return {current:0,longest:0,totalDays:0,lastDate:null};
 const sorted=[...days].sort((a,b)=>a-b);
 let longest=1,run=1;
 for(let i=1;i<sorted.length;i++){run=sorted[i]===sorted[i-1]+1?run+1:1;
  if(run>longest)longest=run;}
 let current=0;
 for(let n=days.has(t)?t:t-1;days.has(n);n--)current++;
 const last=sorted.at(-1);
 return {current,longest,totalDays:sorted.length,
  lastDate:new Date(last*864e5).toISOString().slice(0,10)};}

// ===== iter200-175 体重目标进度纯算术：起点=最早体重记录，当前=最新一条 =====
// 现有数据未存「目标设定时体重」，故以最早记录为起点（UI 明示口径）；
// 方向由起点→目标定（起点=目标时按当前→目标），已达标进度 100%，
// 反向偏离进度钳 0。无目标/无记录分别返回状态供 UI 引导，不编造数字。
export function weightGoalProgress({weights=[],goal=null}={}){
 const g=+goal;
 const ws=[...(weights||[])].filter(w=>w&&w.date&&Number.isFinite(+w.kg)&&+w.kg>=30&&+w.kg<=250)
  .sort((a,b)=>String(a.date).localeCompare(String(b.date)));
 const r1=v=>Math.round(v*10)/10;
 if(!Number.isFinite(g)||g<30||g>250)
  return {state:'no-goal',goal:null,start:ws.length?r1(+ws[0].kg):null,
   current:ws.length?r1(+ws.at(-1).kg):null,diff:null,absDiff:null,pct:null,direction:null};
 if(!ws.length)
  return {state:'no-record',goal:r1(g),start:null,current:null,diff:null,absDiff:null,pct:null,direction:null};
 const start=r1(+ws[0].kg),current=r1(+ws.at(-1).kg),diff=r1(current-g);
 const direction=start>g?'lose':start<g?'gain':current>g?'lose':current<g?'gain':null;
 const reached=direction==='lose'?current<=g:direction==='gain'?current>=g:true;
 const span=start-g;
 const pct=reached?100:span===0?0
  :Math.min(100,Math.max(0,Math.round((start-current)/span*100)));
 return {state:reached?'reached':'in-progress',goal:r1(g),start,current,
  diff,absDiff:Math.abs(diff),pct,direction};}

// ===== iter200-179 食谱份数记忆钳制：现有下拉选项 0.5–3 份 =====
// 存量坏值（越界/非数字）钳到上下限并吸附到最近选项，下拉不空白；不改营养算法。
export const SERVINGS_OPTIONS=[0.5,1,1.5,2,3];
export function clampServings(v){
 if(v==null||v==='')return 1;
 const n=+v;
 if(!Number.isFinite(n))return 1;
 const c=Math.min(3,Math.max(0.5,n));
 return SERVINGS_OPTIONS.reduce((best,o)=>Math.abs(o-c)<Math.abs(best-c)?o:best,1);}

// ===== build383 用户上传食谱：文字识别解析（本地纯函数，不联网） =====
// 支持“食材：鸡胸肉150g、西兰花200g”“- 鸡蛋 1个”“盐 少许”等常见写法。
// 只有 g/kg/ml 换算为数值克数；个/勺/少许等无法确定克数的保留为 amount（grams=null），不编造重量。
function _recipeQty(raw){
 const s=String(raw||'').trim();
 if(/^\d+\/\d+$/.test(s)){const [a,b]=s.split('/').map(Number);return b?a/b:null;}
 if(/^\d+(\.\d+)?$/.test(s))return +s;
 if(s==='半')return .5;
 const cn={零:0,一:1,二:2,两:2,三:3,四:4,五:5,六:6,七:7,八:8,九:9};
 if(cn[s]!=null)return cn[s];
 if(/^十[一二三四五六七八九]?$/.test(s))return 10+(cn[s.slice(1)]||0);
 if(/^[一二两三四五六七八九]十[一二三四五六七八九]?$/.test(s))return cn[s[0]]*10+(s[2]?cn[s[2]]:0);
 return null;
}
export function parseIngredientLine(line){
 let s=String(line??'').replace(/^[\s\-*•·]+/,'').replace(/^\d+[.、)）]\s*/,'').trim();
 s=s.replace(/^(食材|配料|用料|材料|调料|调味料)\s*[:：]\s*/,'').trim();
 if(!s)return null;
 const m=s.match(/(\d+\/\d+|\d+(?:\.\d+)?|半|[一二两三四五六七八九十]+)\s*(千克|公斤|kg|毫升|ml|克|g|汤匙|大勺|小勺|茶匙|勺|个|颗|枚|片|根|把|杯|碗|只|块|条|袋|盒|份)/i);
 let name=s,grams=null,amount='';
 if(m){
  const qty=_recipeQty(m[1]),unit=m[2].toLowerCase();
  amount=m[0].trim();
  name=(s.slice(0,m.index)+' '+s.slice(m.index+m[0].length)).replace(/\s+/g,' ').trim();
  if(qty!=null){
   if(unit==='g'||unit==='克')grams=qty;
   else if(unit==='kg'||unit==='千克'||unit==='公斤')grams=qty*1000;
   else if(unit==='ml'||unit==='毫升')grams=qty; // 食谱估算按 1 mL≈1 g 记，仅作规划参考
   if(grams!=null)grams=Math.round(grams*10)/10;
  }
 }else{
  const a=s.match(/(适量|少许|少量|一小把|一把)\s*$/);
  if(a){amount=a[1];name=s.slice(0,a.index).trim();}
 }
 name=name.replace(/^[约大概～~≈\s]+/,'').replace(/[，,、:：;；\s]+$/,'').replace(/^[，,、:：;；]+/,'').trim();
 if(!name)return null;
 return {name:name.slice(0,40),grams,amount:amount||(grams!=null?`${grams}g`:'')};
}
export function parseIngredientLines(text){
 const out=[];
 for(let line of String(text||'').split(/\r?\n/)){
  line=line.trim();if(!line)continue;
  line=line.replace(/^(食材|配料|用料|材料|调料|调味料)\s*[:：]\s*/,'').trim();
  if(!line)continue;
  const parts=line.split(/[，,、；;]+/).map(x=>x.trim()).filter(Boolean);
  const qtyParts=parts.filter(p=>/(\d+\/\d+|\d+(?:\.\d+)?|[一二两三四五六七八九十]+)\s*(千克|公斤|kg|毫升|ml|克|g|汤匙|大勺|小勺|茶匙|勺|个|颗|枚|片|根|把|杯|碗|只|块|条|袋|盒|份)/i.test(p));
  const useParts=parts.length>1&&qtyParts.length>1?parts:[line];
  for(const p of useParts){const it=parseIngredientLine(p);if(it)out.push(it);}
  if(out.length>=30)break;
 }
 return out.slice(0,30);
}
export function parseRecipeText(text){
 const clean=String(text||'').replace(/\r\n?/g,'\n').trim();
 if(!clean)return {name:'我的食谱',time:20,tags:[],ingredients:[],steps:''};
 const raw=clean.split('\n').map(x=>x.trim().replace(/^#{1,6}\s+/,'')).filter(Boolean);
 const tags=[];
 const addTag=t=>{t=String(t||'').replace(/^#/,'').trim().slice(0,12);if(t&&!tags.includes(t)&&tags.length<4)tags.push(t)};
 for(const l of clean.split('\n'))for(const m of l.matchAll(/#([^\s#，,。！!？?]+)/g))addTag(m[1]);
 let time=null;
 const tm=clean.match(/(\d+(?:\.\d+)?)\s*(?:分钟|min(?:ute)?s?)/i);
 if(tm){const n=+tm[1];if(n>=5&&n<=180)time=Math.round(n);}
 const headerRe=/^(食材|配料|用料|材料|调料|调味料|标签|tag|做法|步骤|制作方法|烹饪步骤)\s*[:：]?/i;
 const titleLine=raw.find(l=>l&&!headerRe.test(l)&&!/^#[^#\s]+/.test(l)&&!/^[-*•·]/.test(l)
  &&!(parseIngredientLine(l)?.grams!=null&&l.length<=42));
 let name=titleLine?titleLine.replace(/^[#\s]+/,'').replace(/#[^\s#，,。！!？?]+/g,'').replace(/^[【\[]|[】\]]$/g,'').replace(/[（(]?\d+\s*(?:分钟|min(?:ute)?s?)[）)]?/i,'').trim().slice(0,60):'';
 let section='';const ingLines=[],stepLines=[];
 for(const l of raw){
  if(!l)continue;
  const tagM=l.match(/^(?:标签|tag)\s*[:：]\s*(.+)$/i);
  if(tagM){tagM[1].split(/[，,、\s#]+/).forEach(addTag);continue;}
  const ingM=l.match(/^(?:食材|配料|用料|材料|调料|调味料)\s*[:：]?\s*(.*)$/);
  if(ingM){section='ing';if(ingM[1].trim())ingLines.push(ingM[1].trim());continue;}
  const stepM=l.match(/^(?:做法|步骤|制作方法|烹饪步骤)\s*[:：]?\s*(.*)$/);
  if(stepM){section='step';if(stepM[1].trim())stepLines.push(stepM[1].trim());continue;}
  if(/^(?:#[^\s#，,。！!？?]+\s*)+$/.test(l))continue;
  if(l===titleLine)continue;
  if(section==='ing'){ingLines.push(l);continue;}
  if(section==='step'){stepLines.push(l);continue;}
  if(ingLines.length<20){
   const t=parseIngredientLine(l),qtyLike=t&&((t.grams!=null)||/^[约\d半一二两三四五六七八九十]/.test(t.amount||''));
   if(qtyLike&&l.length<=48){ingLines.push(l);continue;}
  }
  stepLines.push(l);
 }
 const ingredients=parseIngredientLines(ingLines.join('\n'));
 if(!name)name=ingredients[0]?.name?`${ingredients[0].name}食谱`:'我的食谱';
 const steps=stepLines.map(l=>l.replace(/^\s*[-*•·]\s*/,'').replace(/^\d+[.、)）]\s*/,'').trim()).filter(Boolean).join('\n').slice(0,2000);
 return {name:name.slice(0,80),time:time||20,tags,ingredients,steps};
}

// build388：按历史记录次数为「蛋白质 / 膳食纤维」快捷弹窗挑选常吃食物。
// 只统计非演示记录；每次入账实际提供的目标营养素 >= minPerServing 才计入，
// 避免米饭、蔬菜等低贡献食物挤占高蛋白/高纤维名单；按出现次数降序、同次数最近优先。
export function nutrientRanking(entries, foods, key, {limit=6,minPerServing=2}={}){
 const byId=new Map((foods||[]).map(f=>[f&&f.id,f]));
 const stats=new Map();
 (entries||[]).forEach((e,i)=>{
  if(!e||e.demo||!e.foodId)return;
  const f=byId.get(e.foodId);if(!f)return;
  const per100=+f[key];if(!Number.isFinite(per100)||per100<=0)return;
  const g=+e.grams;if(!Number.isFinite(g)||g<=0)return;
  if(per100*g/100<minPerServing)return;
  const cur=stats.get(e.foodId)||{id:e.foodId,count:0,last:-1,lastGrams:g};
  cur.count++;cur.last=i;cur.lastGrams=g;stats.set(e.foodId,cur);
 });
 const n=Math.max(0,Math.floor(+limit||0));
 return [...stats.values()].sort((a,b)=>b.count-a.count||b.last-a.last).slice(0,n);
}
