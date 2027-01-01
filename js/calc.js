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
