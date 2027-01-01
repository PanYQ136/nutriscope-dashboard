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
  out.gl=food.gi?food.gi*Math.max(0,(out.carbs||0)-(out.fiber||0))/100:0;
  out.category=food.category; out.name=food.name;
  return out;
}
export function sumEntries(entries){
  const t={grams:0,kcal:0,protein:0,carbs:0,fat:0,fiber:0,sodium:0,sugar:0,calcium:0,iron:0,vitC:0,potassium:0,gl:0,missing:{}};
  for(const e of entries)for(const k in t){if(k==='missing')continue;
    if(e[k]==null)t.missing[k]=(t.missing[k]||0)+1;else t[k]+=e[k]||0;}
  return t;
}
export function adequacy(intake,target){return target>0?clamp(intake/target,0,1):0}
export function dietScore(totals,targets,categoryGrams){
  // Transparent 0–100 planning score (NOT a validated clinical index like HEI).
  // Components and weights are documented in docs/indicators.md.
  const energy=targets.kcal>0?25*(1-clamp(Math.abs(totals.kcal-targets.kcal)/targets.kcal,0,1)):0;
  const protein=20*adequacy(totals.protein,targets.proteinG);
  const fiber=15*adequacy(totals.fiber,targets.fiber);
  const vegFruit=15*adequacy((categoryGrams.vegetable||0)+(categoryGrams.fruit||0),500);
  const sodium=10*(totals.sodium<=2000?1:clamp(1-(totals.sodium-2000)/2000,0,1));
  const sugar=10*(totals.sugar<=25?1:clamp(1-(totals.sugar-25)/50,0,1));
  const diversity=5*clamp(Object.keys(categoryGrams).filter(k=>categoryGrams[k]>0).length/6,0,1);
  return Math.round(energy+protein+fiber+vegFruit+sodium+sugar+diversity);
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

// 演示数据生成（纯函数，可单测）：今天 + 过去 29 天，三套菜单轮换，
// 早/午/晚/加餐分布；只用内置 starter 食物 id（库未加载完也能注入）。
// 今日热量按当前目标动态缩放：目标×0.82 并钳制在 1800–2000 kcal
// （默认档案目标 2357 → 约 1933）；过去每天在 0.86–1.04 倍间确定性波动，
// 让周/月趋势有形状。foods 传内置食物表用于算热量缩放，缺失 id 直接跳过。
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
];
export function buildDemoEntries({today,targetKcal=2357,foods=[],days=30}={}){
  const kcalOf=new Map(foods.map(f=>[f.id,f.kcal||0]));
  const desired=clamp((targetKcal||2357)*0.82,1800,2000);
  const base=new Date(today+'T12:00:00');
  const out=[];
  for(let d=days-1;d>=0;d--){
    const menu=DEMO_MENUS[d%DEMO_MENUS.length].filter(([,id])=>kcalOf.has(id));
    const baseKcal=menu.reduce((a,[,id,g])=>a+kcalOf.get(id)*g/100,0)||1;
    // 今天精确落在 desired；过去确定性波动 0.86–1.04
    const factor=d===0?1:0.86+((d*37)%19)/100;
    const scale=desired*factor/baseKcal;
    const date=localDate(new Date(base.getTime()-d*864e5));
    for(const [meal,foodId,g] of menu)
      out.push({foodId,grams:Math.max(5,Math.round(g*scale/5)*5),meal,date,demo:true});
  }
  return out;
}

// ===== 失衡状态判定（v120，文献口径，纯函数）=====
// 返回 null=正常不标；否则 {level:1轻|2中|3重, dir:'low'|'high', text}。
// 文案：轻「失衡 · 偏低/偏高」中「明显失衡 · …」重「重度失衡 · …」（点号前后留空）；
// BMI 保留体重语义：过低/超重/肥胖（仍带失衡前缀体系）。
// 边界取舍：区间左闭右开（下限含、上限不含），正好达标值不标；
// 补齐规则：蛋白质/纤维/饮水低侧 60–80% 中度、<60% 重度（与能量同体系）。
const _imb=(level,dir,word)=>({level,dir,
 text:`${level===3?'重度失衡':level===2?'明显失衡':'失衡'} · ${word||(dir==='low'?'偏低':'偏高')}`});
// 低侧三档（ratio=实际/目标）：[0.8,1)轻 [0.6,0.8)中 <0.6重，>=1 正常
const _low3=r=>r>=1-1e-9?null:r>=0.8-1e-9?_imb(1,'low'):r>=0.6-1e-9?_imb(2,'low'):_imb(3,'low'); // epsilon 防 9.6/12=0.7999… 误档
export function imbalanceEnergy(ratio){ // 占目标：100%正常，80–100轻偏低，100–120轻偏高
 if(!Number.isFinite(ratio))return null;
 if(ratio===1)return null;
 if(ratio<1)return _low3(ratio);
 return ratio<=1.2?_imb(1,'high'):ratio<=1.5?_imb(2,'high'):_imb(3,'high');
}
export function imbalanceProtein(grams,{sex='male',kcal=0}={}){
 const rni=sex==='female'?55:65, pctE=kcal>0?grams*4/kcal*100:0;
 if(pctE>30)return _imb(3,'high');
 if(pctE>20)return _imb(2,'high');
 if(grams>rni)return null; // 超 RNI 且 ≤20%E 达标
 return _low3(grams/rni); // 80–100%轻、60–80中、<60重（=RNI 时 _low3 返回 null）
}
export function imbalanceFiber(grams){return _low3(grams/25)} // AI 取 25g 下限判定
export function imbalanceWater(ml,{sex='male'}={}){return _low3(ml/(sex==='female'?1500:1700))}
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
export function imbalanceDensity(v){ // kcal/g
 if(v<=1.5)return null;
 return v<=2.0?_imb(2,'high'):_imb(3,'high');
}
// ===== v121 扩展：营养素达成率 / 宏量供能 / 膳食宝塔 =====
// AMDR 供能比：相对超出幅度分档——低于下限差 (lo-p)/lo、高于上限超 (p-hi)/hi；
// <20% 轻、20–50% 中、>50% 重。蛋白质高侧例外沿用 v120 核心规则（>20%E 中、>30%E 重），
// 低侧仍按 RNI 三档（imbalanceProtein），保证指标卡/营养素行/宏量图例三处一致。
export function imbalanceAm(pct,lo,hi){
 if(!Number.isFinite(pct))return null;
 if(pct<lo){const d=(lo-pct)/lo;return _imb(d<.2?1:d<=.5?2:3,'low')}
 if(pct>hi){const d=(pct-hi)/hi;return _imb(d<.2?1:d<=.5?2:3,'high')}
 return null;
}
export function imbalanceMacro(kind,pct,grams=0,{sex='male',kcal=0}={}){
 if(!Number.isFinite(pct)||kcal<=0)return null; // 无摄入不判定，避免 0% 全标
 if(kind==='protein')return imbalanceProtein(grams,{sex,kcal});
 if(kind==='carbs')return imbalanceAm(pct,50,65);
 if(kind==='fat')return imbalanceAm(pct,20,30);
 return null;
}
// 微量元素：低侧同体系（80–100%RNI 轻、60–80 中、<60 重）；
// 高侧超 UL：超 ≤50% 中、>50% 重（文案「过量」）；RNI–UL 之间不标。缺值 null 不标。
const _micro=(v,rni,ul)=>{
 if(v==null||!Number.isFinite(v))return null;
 if(ul&&v>ul)return _imb(v>ul*1.5?3:2,'high','过量');
 return _low3(v/rni);
};
export function imbalanceCalcium(mg){return _micro(mg,800,2000)}
export function imbalanceIron(mg,{sex='male'}={}){return _micro(mg,sex==='female'?18:12,42)} // RNI 女18/男12（与卡面目标一致），UL42
export function imbalanceVitC(mg){return _micro(mg,100,2000)}
export function imbalancePotassium(mg){return mg==null||!Number.isFinite(mg)?null:_low3(mg/2000)} // AI2000 无UL，超不标
export function imbalanceSodium(mg){ // 上限2000：2000–2400轻 2400–3000中 >3000重
 if(mg==null||!Number.isFinite(mg)||mg<=2000)return null;
 return _imb(mg<=2400?1:mg<=3000?2:3,'high');
}
export function imbalanceSugar(g){ // 添加糖：≤25不标 25–50中 >50重（总糖近似，见页面注）
 if(g==null||!Number.isFinite(g)||g<=25)return null;
 return _imb(g<=50?2:3,'high');
}
// 膳食宝塔区间：低于下限差<20%轻 20–40%中 >40%重；高于上限超<20%轻 20–50%中 >50%重；区间内不标。
export function imbalanceRange(v,lo,hi){
 if(v==null||!Number.isFinite(v))return null;
 if(v<lo){const d=(lo-v)/lo;return _imb(d<.2?1:d<=.4?2:3,'low')}
 if(v>hi){const d=(v-hi)/hi;return _imb(d<.2?1:d<=.5?2:3,'high')}
 return null;
}
export const PAGODA_RANGE={grain:[200,300],vegetable:[300,500],fruit:[200,350],protein:[120,200],dairy:[300,500],fat:[25,35]};
