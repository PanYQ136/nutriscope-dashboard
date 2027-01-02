import {FOODS,RECIPES,CATEGORY_LABEL} from './data.js?v=390';
import * as C from './calc.js?v=390';
import {recognizeLocally,importTransformers} from './photo.js?v=390';
import {BRAND_ITEMS,CN_STAPLES} from './brands.js?v=390';
import {CN_STAPLE_CFC} from './cfc-data.js?v=390';
import {DRINK_ITEMS,DRINK_TYPES,drinkWaterMl,bottleNutrition,drinkTypeLabel,waterRanking} from './drinks.js?v=390';
import {initSettings} from './settings.js?v=390';
import * as F from './fitness.js?v=390';
import {animateNumber,tweenValue,peekValue,resetValue,isAnimating,formatNum,easeOutQuart,reducedMotion,peekMetric,resetMetric,animateMetricCard,bindCountups,resetCountups} from './countup.js?v=390';
import {foodImage,recipeImage,thumbImg} from './food-images.js?v=390';
const $=s=>document.querySelector(s);
// canvas 图表字体与 CSS --font-display/--font-body 同一系统衬线栈（v114 字体统一）
const FONT_STACK="Georgia,'Songti SC','STSong','Noto Serif SC',serif";
// localStorage 读写全走 try/catch：隐私模式/配额满/旧 WebKit 抛错不中断功能（主题尤其）。
const lsGet=k=>{try{return localStorage.getItem(k)}catch{return null}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
const fetchT=(u,ms=9000)=>{const c=new AbortController();const t=setTimeout(()=>c.abort(),ms);return fetch(u,{signal:c.signal}).finally(()=>clearTimeout(t))};
const nv=(v,d=1)=>v==null?'—':(+v).toFixed(d);
// v119 全站数字补间助手：cu(key,值,小数位) 生成 data-cu 标记，
// render 后由 bindCountups 统一扫描绑定（450ms easeOutCubic、续接、不变不播、
// reduced 直达终值）；初始文本写当前显示值，DOM 重建不闪终值/不跳回。
// key 必须按「展示位置+实体」唯一（同 key 两处会互相抢回调）。
const cu=(key,val,dec=0,delay=0,group=false)=>`<span class="cu-num" data-cu="${key}" data-cu-to="${+val||0}" data-cu-dec="${dec}"${group?' data-cu-group="1"':''}${delay?` data-cu-delay="${delay}"`:''}>${formatNum(peekValue(key)??0,dec,group)}</span>`;
const cun=(key,val,dec=1)=>val==null?'—':cu(key,val,dec); // 缺值显示 — 不动画
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const foodThumbHtml=(f,extra='')=>`<span class="ns-thumb ${extra}">${thumbImg(foodImage(f),f?.name||'食物')}</span>`;
const markErr=(sel,on=true)=>{const e=$(sel);if(e)e.classList.toggle('is-error',!!on)}; // iter200-192 错误态统一标记（aria-live 由元素自身承担）
function toast(msg){document.querySelector('#appToast')?.remove();const t=document.createElement('div');t.id='appToast';t.textContent=msg;t.setAttribute('role','status');document.body.appendChild(t);let tm=setTimeout(()=>{t.classList.add('leaving');setTimeout(()=>t.remove(),260)},3000);t.onmouseenter=()=>clearTimeout(tm);t.onmouseleave=()=>{tm=setTimeout(()=>{t.classList.add('leaving');setTimeout(()=>t.remove(),260)},1200)}}
// iter200-162 通用撤销 toast（批量倍率/体重修改删除共用，8 秒可撤销）
function showUndoToast(labelText,onUndo,undoneText){
 document.querySelector('#undoToast')?.remove();
 const t=document.createElement('div');t.id='undoToast';t.setAttribute('aria-live','polite');
 const label=document.createElement('span');label.textContent=labelText;
 const undo=document.createElement('button');undo.textContent='撤销';
 undo.onclick=()=>{onUndo();t.remove();if(undoneText)toast(undoneText)};
 t.append(label,undo);document.body.appendChild(t);setTimeout(()=>t.remove(),8000);}
const localDate=C.localDate;
let today=localDate(); // 跨零点后由 refreshToday 更新，见文件末尾监听
const defaultState={profile:{sex:'male',age:23,heightCm:175,weightKg:70,waistCm:82,activity:'light',goal:'maintain',stage:'none',waterMl:0,waterDate:today},
 entries:[{foodId:'oats',grams:50,meal:'早餐',date:today},{foodId:'milk',grams:250,meal:'早餐',date:today},{foodId:'rice',grams:200,meal:'午餐',date:today},{foodId:'chicken',grams:120,meal:'午餐',date:today},{foodId:'broccoli',grams:200,meal:'午餐',date:today}],
 history:[0.92,1.05,0.88,1.0,0.97,1.08].map((f,i)=>({date:localDate(new Date(Date.now()-(6-i)*864e5)),factor:f}))};
const _num=(v,d,a,b)=>{v=+v;return Number.isFinite(v)?Math.min(b,Math.max(a,v)):d};
const _dateOk=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!isNaN(Date.parse(v));
function sanitizeState(raw){
 if(!raw||typeof raw!=='object')return null;
 raw=C.stripLocalOnlyKeys(raw); // iter200-102 搜索历史等仅本机，导入不覆盖/导出不携带
 const p=raw.profile||{};
 const profile={sex:p.sex==='female'?'female':'male',age:_num(p.age,23,18,100),
  heightCm:_num(p.heightCm,175,120,220),weightKg:_num(p.weightKg,70,30,250),
  waistCm:_num(p.waistCm,82,40,200),activity:['sedentary','light','moderate','heavy'].includes(p.activity)?p.activity:'light',
  goal:['lose','maintain','gain'].includes(p.goal)?p.goal:'maintain',
  stage:['none','pregnancy','lactation'].includes(p.stage)?p.stage:'none',waterMl:_num(p.waterMl,0,0,6000),
  waterCupMl:C.sanitizeWaterCupMl(p.waterCupMl)}; // iter200-91/102 常用杯量
 const meals=['早餐','午餐','晚餐','加餐','演示'];
 const entries=C.ensureEntryIds((Array.isArray(raw.entries)?raw.entries:[]).filter(e=>e&&typeof e.foodId==='string'&&_dateOk(e.date))
  .map(e=>({...(typeof e.id==='string'&&e.id?{id:e.id}:{}),foodId:e.foodId,grams:_num(e.grams,100,1,5000),meal:meals.includes(e.meal)?e.meal:'加餐',date:e.date,...(e.demo?{demo:true}:{})})));
 // v149 饮水按日归属：新的一天自动归零；旧版无 waterDate 的数据按当天记录/最后保存时间迁移
 const _water=C.dailyWaterState({waterMl:profile.waterMl,waterDate:p.waterDate,updatedAt:+raw._updatedAt||0,entries,today});
 profile.waterMl=_water.waterMl;profile.waterDate=_water.waterDate;
 const nut=['kcal','protein','carbs','fat','fiber','sodium','sugar','calcium','iron','vitC','potassium'];
 const _cfSeen=new Map();(Array.isArray(raw.customFoods)?raw.customFoods:[]).forEach(f=>{if(f&&f.id&&f.name){_cfSeen.delete(f.id);_cfSeen.set(f.id,f)}});
 const customFoods=[..._cfSeen.values()].slice(-200)
  .map(f=>{const o={id:String(f.id),name:String(f.name),category:String(f.category||'other'),source:f.source?String(f.source):undefined,gi:f.gi==null?null:_num(f.gi,null,0,110)}; // iter211 GI 未知保持 null，不默认 55
   nut.forEach(k=>o[k]=f[k]==null?null:_num(f[k],0,0,100000));
   // build375 旧合成自定义食物（中式菜/cn-/milktea/cheat/dish-*/拍照估算）占位迁移 null，手工食物不误伤
   return C.migrateLegacyPlaceholderFood(o)});
 const period={type:['today','week','month','custom'].includes(raw.period?.type)?raw.period.type:'today',
  start:_dateOk(raw.period?.start)?raw.period.start:localDate(new Date(Date.now()-13*864e5)),
  end:_dateOk(raw.period?.end)?raw.period.end:today};
 if(period.end>today)period.end=today;
 if(period.start>period.end)period.start=period.end;
 if((Date.parse(period.end)-Date.parse(period.start))/864e5>365)
  period.start=localDate(new Date(Date.parse(period.end)-365*864e5));
 const ct=raw.customTargets||{};
 // build383 用户上传食谱：只保留结构完整的条目；每道最多30种已匹配食材 + 30条未匹配文字，名/步骤截断，上限100道。
 const _crSeen=new Map();
 (Array.isArray(raw.customRecipes)?raw.customRecipes:[]).forEach(r=>{
  if(!r||typeof r!=='object')return;
  const id=typeof r.id==='string'?r.id.trim().slice(0,80):'';const name=String(r.name||'').trim().slice(0,80);
  if(!id||!name)return;
  const items=[];
  (Array.isArray(r.items)?r.items:[]).slice(0,30).forEach(it=>{if(Array.isArray(it)&&typeof it[0]==='string'&&Number.isFinite(+it[1]))items.push([it[0],Math.min(2000,Math.max(1,Math.round(+it[1])))])});
  const extra=(Array.isArray(r.extra)?r.extra:[]).slice(0,30).map(e=>e&&typeof e==='object'?{name:String(e.name||'').trim().slice(0,60),amount:String(e.amount||'').trim().slice(0,30)}:null).filter(e=>e&&e.name);
  const steps=String(r.steps||'').trim().slice(0,2000);
  if(!items.length&&!extra.length&&!steps)return;
  const tags=(Array.isArray(r.tags)?r.tags:[]).filter(t=>typeof t==='string'&&t.trim()).slice(0,4).map(t=>t.trim().slice(0,12));
  _crSeen.delete(id);_crSeen.set(id,{id,name,time:_num(r.time,20,5,180),tags:tags.length?tags:['我的'],items,extra,steps,source:'user',createdAt:+r.createdAt||Date.now()});
 });
 const customRecipes=[..._crSeen.values()].slice(-100);
 return {...raw,profile,entries,customFoods,customRecipes,period,
  customTargets:{kcal:_num(ct.kcal,600,0,4000),protein:_num(ct.protein,40,0,500),fiber:_num(ct.fiber,10,0,200),
   calcium:_num(ct.calcium,300,0,5000),iron:_num(ct.iron,5,0,200),vitC:_num(ct.vitC,50,0,2000)},
  favorites:Array.isArray(raw.favorites)?raw.favorites.filter(v=>typeof v==='string'):[],
  avoid:Array.isArray(raw.avoid)?raw.avoid.filter(v=>typeof v==='string'&&v):[],
  weights:(Array.isArray(raw.weights)?raw.weights:[]).filter(w=>w&&_dateOk(w.date)&&+w.kg>=30&&+w.kg<=250)
   .map(w=>({date:w.date,kg:+w.kg})),
  healthDays:F.sanitizeHealthDays(raw.healthDays), // build384 其他健身应用导入的逐日活动/睡眠数据
  weightGoal:+raw.weightGoal>=30&&+raw.weightGoal<=250?+raw.weightGoal:null,
  modes:{period:!!raw.modes?.period,night:!!raw.modes?.night},
  mealTemplates:C.sanitizeMealTemplates(raw.mealTemplates,meals), // iter200-99/102 versioned，旧数据兼容为空
  _updatedAt:+raw._updatedAt||0,
  demoSeeded:raw.demoSeeded===true};}
// v133 数据层：localStorage 作为同步快缓存，IndexedDB 作主存储（突破 5MB 限额）。
// 模块顶层 await：启动时先读 IDB；LS 为空而 IDB 有时从 IDB 恢复；
// 老用户只有 LS 时迁移写入 IDB；两者都不可用时退回纯内存。
let _idbOk=true;
const _idbOpen=()=>new Promise((res,rej)=>{if(!('indexedDB' in window))return rej(new Error('no indexedDB'));
 const r=indexedDB.open('nutriscope-db',1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('kv'))r.result.createObjectStore('kv')};
 r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
async function _idbGet(){try{const db=await _idbOpen();return await new Promise((res,rej)=>{
 const q=db.transaction('kv','readonly').objectStore('kv').get('state');q.onsuccess=()=>res(q.result||null);q.onerror=()=>rej(q.error)})}catch{_idbOk=false;return null}}
let _idbWriteT=null;
function _idbPut(json){if(!_idbOk)return;clearTimeout(_idbWriteT);
 _idbWriteT=setTimeout(async()=>{try{const db=await _idbOpen();
  const tx=db.transaction('kv','readwrite');tx.objectStore('kv').put({json,savedAt:Date.now()},'state')}catch(e){console.warn('IDB 保存失败',e)}},120)}
let _idbRec=null;try{_idbRec=await _idbGet()}catch{}
let state,_fresh=false;
const _lsState=(()=>{try{return sanitizeState(JSON.parse(lsGet('nutriscope')||'null'))}catch{return null}})();
const _idbState=(()=>{try{return _idbRec?.json?sanitizeState(JSON.parse(_idbRec.json)):null}catch{return null}})();
state=(_lsState&&_idbState)
 ?((_idbState._updatedAt||0)>(_lsState._updatedAt||0)?_idbState:_lsState)
 :(_lsState||_idbState||null);
if(!state){state=sanitizeState(structuredClone(defaultState));_fresh=true;state._updatedAt=Date.now()}
if(!_idbRec&&_lsState)_idbPut(JSON.stringify(_lsState)); // 老数据迁移到 IDB
let _saveWarned=false;
let _stateVer=0,_computedCache=null;
const save=()=>{_stateVer++;state.entries=C.ensureEntryIds(state.entries||[]);state._updatedAt=Date.now();const json=JSON.stringify(state);
 let lsOk=true;try{lsSet('nutriscope',json)}catch(e){lsOk=false}
 _idbPut(json);
 if(!lsOk&&!_saveWarned){_saveWarned=true;
  if(_idbOk)setTimeout(()=>toast('localStorage 已满，最新修改已改存 IndexedDB，刷新不会丢'),300);
  else setTimeout(()=>toast('本机存储已满，最新修改可能没保存——请导出备份后清理浏览器数据'),300)}
 if(_idbOk&&lsOk)_saveWarned=false;
 scheduleAutoBackup();};
let refreshExtras=null;
state.customFoods=state.customFoods||[];
state.customRecipes=state.customRecipes||[]; // build383 用户上传食谱
state.customTargets=state.customTargets||{kcal:600,protein:40,fiber:10,calcium:300,iron:5,vitC:50};
state.period=state.period||{type:'today'};
state.period.start=state.period.start||localDate(new Date(Date.now()-13*864e5));
state.period.end=state.period.end||today;
if(_fresh&&!state.demoSeeded){ // demo history so week/month views have shape; clearable in 我的
 const pat=[['oats',50],['milk',250],['rice',220],['chicken',120],['broccoli',180],['egg',60],['apple',150],['tofu',120]];
 for(let d=29;d>=1;d--){const date=localDate(new Date(Date.now()-d*864e5));
  const f=0.85+((d*37)%40)/100;
  pat.forEach(([foodId,g],i)=>{if((d+i)%5!==0)state.entries.push({foodId,grams:Math.round(g*f),meal:'演示',date,demo:true})});}
 state.demoSeeded=true;save();}else if(!state.demoSeeded){state.demoSeeded=true;save();}
const brandMetaPer100=(meta,g,k)=>meta?.[k]==null?null:meta[k]/g*100; // 官方 meta 为每份值，转每100g
const per100=(v,g)=>v==null?null:v/g*100; // build377 官方只公布部分营养素时保持缺失，不按0计
const BRAND_FOODS=BRAND_ITEMS.map(([brand,name,g,kcal,protein,carbs,fat,sugar,meta],i)=>({
 id:'brand-'+i,name:`${brand} ${name}`,zh:name,category:'drink',
 source:meta?.source||(name.includes('（官方）')?'品牌官方公布值':'品牌菜单估算（非官方）'), // build376 meta.source 记录官方来源/糖是否估算
 kcal:per100(kcal,g),protein:per100(protein,g),carbs:per100(carbs,g),fat:per100(fat,g),sugar:per100(sugar,g),
 fiber:null,sodium:brandMetaPer100(meta,g,'sodium'),calcium:brandMetaPer100(meta,g,'calcium'),iron:brandMetaPer100(meta,g,'iron'),vitC:brandMetaPer100(meta,g,'vitC'),potassium:brandMetaPer100(meta,g,'potassium'),gi:meta?.gi??null,serving:g})); // build376 仅写入官方公布微量/GI，其余保持 null
// build385：瓶装水与健身饮品独立数据模块。数值为每100mL，serving/volumeMl 为单瓶容量；记录时按 mL≈g 计入，
// hydrate 标记供 computed() 折算今日饮水（不写入 profile.waterMl，删除/编辑/撤销会自动回退）。
const DRINK_FOODS=DRINK_ITEMS.map(d=>({
 id:d.id,name:`${d.brand} ${d.name}`,zh:d.aliases||`${d.brand} ${d.name} ${drinkTypeLabel(d.type)}`,
 brandName:d.brand,shortName:d.name,drinkType:d.type,drinkTypeLabel:drinkTypeLabel(d.type),
 category:'drink',kcal:d.kcal,protein:d.protein,carbs:d.carbs,fat:d.fat,fiber:d.fiber,sugar:d.sugar,
 sodium:d.sodium,calcium:d.calcium,iron:d.iron,vitC:d.vitC,potassium:d.potassium,
 magnesium:d.magnesium,zinc:d.zinc,chloride:d.chloride,bicarbonate:d.bicarbonate??null,sulfate:d.sulfate??null,
 silica:d.silica??null,metasilicic:d.metasilicic??null,b6:d.b6??null,b12:d.b12??null,ve:d.ve??null,niacin:d.niacin??null,
 caffeine:d.caffeine??null,taurine:d.taurine??null,inositol:d.inositol??null,carnitine:d.carnitine??null,
 electrolytes:d.electrolytes??null,drinkNote:d.note||'',gi:null,serving:d.vol,volumeMl:d.vol,hydrate:true,
 source:d.source||'品牌官方营养标签'}));
const CN_FOODS=CN_STAPLES.map(([name,category,kcal,protein,carbs,fat,fiber],i)=>{ // build376 优先使用中国食物成分表第6版核对条目（每100g可食部），无核对项保留估算
 const c=CN_STAPLE_CFC[i];
 if(c)return {id:'cn-staple-'+i,name,zh:name,category,
  kcal:c.kcal,protein:c.protein,carbs:c.carbs,fat:c.fat,fiber:c.fiber,
  sodium:c.sodium,sugar:c.sugar??null,calcium:c.calcium,iron:c.iron,vitC:c.vitC,potassium:c.potassium,gi:c.gi??null,
  source:c.source||'中国食物成分表第6版'};
 return {id:'cn-staple-'+i,name,zh:name,category,source:'中式常见食物（参考值·估算）',
  kcal,protein,carbs,fat,fiber,sodium:null,sugar:null,calcium:null,iron:null,vitC:null,potassium:null,gi:null};});
let ALL_FOODS=[...FOODS,...BRAND_FOODS,...CN_FOODS,...DRINK_FOODS,...state.customFoods];let selectedFoodId='rice';
// customFoods 只存用户真正选中/入账的食物，上限 200 条 LRU 淘汰（最旧先出）
const CUSTOM_CAP=200;let _onlineFound=[];
function rememberCustom(food){if(!food||!food.id)return;
 state.customFoods=state.customFoods.filter(f=>f.id!==food.id);
 state.customFoods.push(food);
 if(state.customFoods.length>CUSTOM_CAP)state.customFoods.splice(0,state.customFoods.length-CUSTOM_CAP);}
let dbState='loading';
let _foodCat='all';
const _foodDetailOpen=new Set(); // iter200-156 食物详情展开态（多开互不冲突，重渲染保留）
const mealCollapsed=()=>{try{const o=JSON.parse(lsGet('nutriscope-meal-collapsed-v1')||'{}');return o&&typeof o==='object'?o:{}}catch{return{}}}; // iter200-138 餐次折叠本机记忆 // iter200-136 搜索类别筛选
const logReadonly=()=>!!_logDate&&_logDate!==today; // iter200-141 历史只读写入守卫（隐藏入口之外再防程序触发）
function expandMeal(meal){const o=mealCollapsed();if(!o[meal])return false;delete o[meal];lsSet('nutriscope-meal-collapsed-v1',JSON.stringify(o));return true} // iter200-141 加入/改餐后自动展开目标餐次，新条目不被折叠藏住
let _bulkMode=false,_bulkSel=[],_bulkEscBound=false,_editId=null,_logDate=null,_entryFilter='',_weightEditDate=null,_selectFoodRef=null; // iter200-163 体重内联修改态 // iter200-168 常吃栏复用 selectFood // iter200-142 已记名称筛选（不持久化） // iter200-132 历史只读查看日期（null=今天） // iter200-123 单条编辑态 // iter200-112 批量编辑选择态（不持久化）
function mergeFoods(extra){const seen=new Map();
 [...FOODS,...BRAND_FOODS,...CN_FOODS,...DRINK_FOODS,...extra,..._onlineFound,...state.customFoods].forEach(f=>seen.set(f.id,f));
 ALL_FOODS=[...seen.values()];
 // 预建轻量搜索索引：小写名+中文别名拼一次，搜索时不再逐条 toLowerCase
 ALL_FOODS.forEach(f=>{f._q=(f.name+' '+(f.zh||'')).toLowerCase();
  f._keys=C.foodSearchKeys(f); // iter200-186 别名分段+拼音首字母预建，搜索时不逐条算
  f._rank=(f.id.startsWith('cn-')||f.id.startsWith('brand-')||f.volumeMl)?0:1;});
 _stateVer++;}
const foodById=id=>ALL_FOODS.find(f=>f.id===id)||state.customFoods.find(f=>f.id===id)||{id,name:'（已删除食物）',category:'other',kcal:null,protein:null,carbs:null,fat:null,fiber:null,sodium:null,sugar:null,calcium:null,iron:null,vitC:null,potassium:null,gi:null}; // iter212 已删除食物数值未知，不当 0
function computed(){
 if(_computedCache&&_computedCache.ver===_stateVer&&_computedCache.day===today)return _computedCache.val;
 const p=state.profile,b=C.bmi(p.weightKg,p.heightCm),bmr=C.bmrMifflin(p),tdee=C.tdee(bmr,p.activity);let kcal=C.targetCalories(tdee,p.goal);if(state.modes?.period)kcal+=150;if(state.modes?.night)kcal+=200;
 const protein=C.proteinTarget(p);
 // v133 目标按年龄/性别/特殊阶段细分（中国 DRIs），并同步宏量目标
 const targets=C.buildTargets(p,{kcal,proteinG:protein});
 kcal=targets.kcal; // v134 使用取整后的能量目标，页面/进度条/失衡判定同一口径
 const scaled=state.entries.filter(e=>e.date===today).map(e=>({...C.scaleFood(foodById(e.foodId),e.grams),meal:e.meal,foodId:e.foodId,id:e.id}));
 const totals=C.sumEntries(scaled),cat={};
 scaled.forEach(e=>cat[e.category]=(cat[e.category]||0)+e.grams);
 const scoreDetail=C.dietScoreDetail(totals,targets,cat,{count:scaled.length}); // iter213 评分覆盖率
 // build385：今日饮水 = 手动饮水 + 已记录的瓶装水/健身饮品容量（按 mL≈g 折算；删记录/改克数/撤销自动回退）
 const drinkWater=drinkWaterMl(state.entries,foodById,today);
 const manualWater=state.profile.waterDate===today?+state.profile.waterMl||0:0;
 const waterMl=Math.min(6000,manualWater+drinkWater);
 const val={p,b,bmr,tdee,kcal,targets,scaled,totals,cat,scoreDetail,score:scoreDetail.coverage>=0.6?scoreDetail.score:null,waterMl,drinkWaterMl:drinkWater,manualWater};
 _computedCache={ver:_stateVer,day:today,val};return val;
}
const imbTag=imb=>imb?`<em class="imbalance lv${imb.level}" role="status" aria-label="${imb.text}">${imb.text.replace(' · ','<span class="imb-dot">·</span>')}</em>`:'';
// v143 核心指标卡失衡标签恢复上下两行：第一行程度词、第二行方向词，无「·」；
// aria-label 保留完整语义，列表类标签仍用单行 imbTag。
const imbTagCard=imb=>imb?`<em class="imbalance lv${imb.level}" role="status" aria-label="${imb.text}">${imb.text.split(' · ').map(s=>`<span class="imb-line">${s}</span>`).join('')}</em>`:'';
function metric(label,value,sub,ratio=0,status='ok',cu=null,imb=null,opts={}){
 // cu={key,num,dec,unit}：8 张指标卡全部走同步补间——主数值/顶部填充/百分比同帧同 progress。
 // 初始渲染写当前显示帧（首次 0），render 后由 animateMetricCard 接管续接。
 const _cur=cu?(peekMetric(cu.key)??{value:0,ratio:0}):null;
 const _fill=_cur?Math.max(0,Math.min(100,_cur.ratio*100)):Math.max(0,Math.min(100,ratio*100));
 const _v=cu?`<span class="cu-num" data-metric-num>${formatNum(_cur.value,cu.dec||0,!!cu.group)}</span>${cu.unit?` <small class="unit">${cu.unit}</small>`:''}`
  :String(value).replace(/\s(kcal\/g|kcal|g|mL)$/,' <small class="unit">$1</small>');
 const _attrs=cu?` data-metric="${cu.key}" data-metric-to="${cu.num}" data-metric-ratio="${ratio}" data-metric-dec="${cu.dec||0}"${cu.group?' data-metric-group="1"':''}`:'';
 const _pct=_cur?Math.round(_cur.ratio*100):Math.round(ratio*100);
 const _pctHtml=opts.insufficient?'<small class="pct">数据不足</small>':opts.partial&&!opts.period?`<small class="pct">≥${_pct}%</small>`:`<small class="pct">${_pct}%</small>`; // iter212 全缺不显示0%，今日部分缺下限；build375 周期完整日均值不加≥
 const _imb=imbTagCard(imb);
 const _stCls=(imb?` imb-${imb.dir} lv${imb.level}`:'')+(!imb&&!ratio?' is-zero':''); // iter200-5 零值未记录：百分比不用绿色
 return `<article class="metric ${status}${_stCls}${opts.insufficient?' is-insufficient':''}"${opts.insufficient?'':_attrs} style="--p:${opts.insufficient?0:_fill}%"><span class="metric-head"><span class="metric-title">${label}</span>${_pctHtml}</span><span class="metric-status">${_imb}</span><b>${_v}</b><span class="metric-sub">${sub}</span></article>`}
function runCountups(root=document){return bindCountups(root);} // v119 通用绑定（含进度条）
function runMetricTweens(root=document){root.querySelectorAll('[data-metric]').forEach(card=>{
 if(card.getClientRects&&!card.getClientRects().length)return; // v147 隐藏页指标卡不空转补间，切回今日页时再播
 animateMetricCard(card,card.dataset.metric,
  {value:+card.dataset.metricTo,ratio:+card.dataset.metricRatio},
  {decimals:+card.dataset.metricDec||0,group:card.dataset.metricGroup==='1'});});} // 450ms easeOutCubic，数值/填充/百分比同源
function bars(rows,missing={},prefix='bar',count=0,opts={}){return rows.map(([n,v,t,u,k,imb,tLabel,dec=0])=>{ // build375 opts.period: 周期完整日均值标签
 const _allMiss=!!k&&count>0&&(missing[k]||0)>=count; // iter212 有记录但全缺：—/数据不足，不0%不进度不失衡
 const _partial=!!k&&!_allMiss&&(missing[k]||0)>0;
 const rnd=x=>+((+x||0).toFixed(dec));const dv=rnd(v),dt=rnd(t);
 const pct=_allMiss?0:Math.min(100,dt?dv/dt*100:0);const rawPct=dt?dv/dt*100:0;const key=`${prefix}-${k||n}`;
 const _curW=_allMiss?0:(peekValue(key+'-w')??0);
 const _imb=(_allMiss||(imb&&_partial&&imb.dir==='low'))?null:imb; // 部分缺只允许高侧提示
 const _grp=prefix==='nutrient';
 const _per=_partial&&opts.period; // 周期部分缺失：完整日均值非下限，不加≥，标完整 X/Y 天
 const _covTxt=_per?`（完整 ${opts.coverageDays?.[k]??0}/${opts.recordedDays??0} 天均值）`:'';
 const _pctHtml=_allMiss?'<small class="bar-pct bar-pct-name">数据不足</small>'
  :`<small class="bar-pct bar-pct-name">${_partial&&!opts.period?'≥':''}${rawPct>999?'999%+':cu(key+'-pct',Math.round(rawPct))+'%'}</small>`;
 const _barCls=[!_allMiss&&dv>dt?'over':'',_imb?`imb-${_imb.dir} lv${_imb.level}`:''].filter(Boolean).join(' ');
 const _valHtml=_allMiss?`— / ${tLabel||cu(key+'-t',dt,dec,0,_grp)} ${u}（数据不足）`
  :`${_partial&&!opts.period?'≥':''}${cu(key+'-v',dv,dec,0,_grp)}${_partial?'*':''} / ${tLabel||cu(key+'-t',dt,dec,0,_grp)} ${u}${_covTxt}`;
 return `<div class="bar-row${_allMiss?' is-insufficient':''}"><span class="bar-name"><span class="bar-title">${n}${_pctHtml}</span><span class="bar-imb-row">${_imb?imbTag(_imb):''}</span></span><div class="bar"><i class="${_barCls}" data-cu-bar="${key}-w" data-cu-bar-to="${pct}" style="--w:${_curW}%"></i></div><span class="bar-val">${_valHtml}</span></div>`}).join('')
 +(Object.keys(missing).length?(opts.period?'<p class="muted small">* 周期均值只平均该营养素完整记录日，缺值日已排除（完整 X/Y 天均值，非下限）；无完整日显示「数据不足」，不按 0 计算。</p>':'<p class="muted small">* 部分食物该营养素源数据缺失，未计入（显示为下限 ≥）；全缺显示「数据不足」，不按 0 计算。</p>'):'')}
let _weekGeom=null,_weekPickDate=null,_weekTarget=null,_weekArgs=null,_weekFocused=false;
function renderWeekDetail(date){
 const wd=$('#weekDetail');if(!wd||!_weekGeom)return;
 const d=_weekGeom.data.find(o=>o.date===date);if(!d){wd.hidden=true;wd.innerHTML='';return}
 const target=_weekTarget??0,diff=(d.v||0)-target;
 wd.hidden=false;
 wd.innerHTML=`<span><b>${d.label==='今日'?'今日':d.date.slice(5)}</b>：摄入 ${formatNum(d.v||0,0,true)} kcal · 目标 ${formatNum(target,0,true)} · ${d.v<1?'暂无记录':Math.abs(diff)<1?'接近目标':diff>0?`超 ${formatNum(diff,0,true)} kcal`:`差 ${formatNum(-diff,0,true)} kcal`}</span> <button type="button" class="ghost small-btn" data-open-day="${d.date}">查看当天记录</button>`;
 wd.querySelector('[data-open-day]')?.addEventListener('click',()=>openDayLog(d.date));
}
function showWeekPick(date){_weekPickDate=date;renderWeekDetail(date);if(_weekArgs)drawWeek(_weekArgs[0],_weekArgs[1]);} /* iter200-84 选中柱重绘高亮 */
function drawWeek(x,pd,prog=1){_weekArgs=[x,pd];
 const c=$('#weekChart');if(!c.clientWidth)return;const ctx=c.getContext('2d');
 const w=c.clientWidth,h=c.clientHeight||200;c.width=w*2;c.height=h*2;ctx.scale(2,2);
 const data=((pd?pd.series:[{label:'今日',v:x.totals.kcal,date:today}])||[]).map(d=>({...d,date:d.date||(d.label==='今日'?today:'')}));
 const max=Math.max(x.kcal,...data.map(d=>d.v),1)*1.15;
 const _cs=getComputedStyle(document.body),_acc=_cs.getPropertyValue('--accent').trim()||'#b5502a',_grn=_cs.getPropertyValue('--green').trim()||'#4d6b4f',_ink=_cs.getPropertyValue('--ink').trim()||'#20241f',_mut=_cs.getPropertyValue('--muted').trim()||'#6b6f66',_line=_cs.getPropertyValue('--line').trim()||'#d8d0bd';
 const L=44,R=w-6,T=22,B=h-24 /* iter200-70 轴标签12px后左距+4防刻度裁切 */,ph=B-T,Y=v=>B-(v/max)*ph;
 // 网格 + Y 轴刻度（0 / 半程 / 顶）
 _weekGeom={data,L,R};_weekTarget=x.kcal;
 if(_weekPickDate&&!data.some(d=>d.date===_weekPickDate))_weekPickDate=null;
 const _wd=$('#weekDetail');if(_wd){if(_weekPickDate){if(prog>=1)renderWeekDetail(_weekPickDate)}else{_wd.hidden=true;_wd.innerHTML=''}}
 ctx.font='12px '+FONT_STACK;ctx.textAlign='right';
 [0,.5,1].forEach(f=>{const v=max*f,y=Y(v);ctx.strokeStyle=_line;ctx.globalAlpha=f?0.55:1;ctx.lineWidth=1;
  ctx.beginPath();ctx.moveTo(L,y+.5);ctx.lineTo(R,y+.5);ctx.stroke();ctx.globalAlpha=1;
  ctx.fillStyle=_mut;ctx.fillText(formatNum(v,0,true),L-6,y+4);});
 ctx.textAlign='left';ctx.fillStyle=_mut;ctx.fillText('kcal',2,12);
 // 目标虚线 + 标签（右端）
 const ty=Y(x.kcal);ctx.strokeStyle=_acc;ctx.setLineDash([5,5]);ctx.beginPath();ctx.moveTo(L,ty);ctx.lineTo(R,ty);ctx.stroke();ctx.setLineDash([]);
 ctx.fillStyle=_acc;ctx.textAlign='right';ctx.fillText('目标 '+formatNum(x.kcal,0,true),R,ty-5);ctx.textAlign='left';
 const _wt=$('#weekTable');if(_wt)_wt.innerHTML='<caption>能量摄入数据</caption><tr><th>日期</th><th>摄入 kcal</th></tr>'+data.map(d=>`<tr><td>${esc(d.label)}</td><td>${formatNum(d.v,0,true)}</td></tr>`).join('')+`<tr><td>目标</td><td>${formatNum(x.kcal,0,true)}</td></tr>`;
 const empty=data.every(d=>d.v<1);
 if(empty){ctx.fillStyle=_mut;ctx.font='13px '+FONT_STACK;ctx.textAlign='center';
  ctx.fillText('暂无记录 · 记一餐后这里显示摄入柱',L+(R-L)/2,T+ph/2-12);ctx.textAlign='left';}
 data.forEach((d,i)=>{const slot=(R-L)/data.length;
  const bw=data.length===1?Math.min(76,slot*.5):Math.max(3,Math.min(44,slot-10));
  const px=L+i*slot+(slot-bw)/2,bh=(d.v/max)*ph*prog;
  if(d.v>=1){ctx.fillStyle=i===data.length-1?_acc:_grn;ctx.globalAlpha=i===data.length-1?1:.82;
   ctx.beginPath();if(ctx.roundRect)ctx.roundRect(px,B-bh,bw,Math.max(0,bh),[3,3,0,0]);else ctx.rect(px,B-bh,bw,Math.max(0,bh));ctx.fill();ctx.globalAlpha=1;}
  if(_weekPickDate&&d.date===_weekPickDate){ /* iter200-84 键盘/点选柱视觉高亮 */
   ctx.strokeStyle=_acc;ctx.lineWidth=_weekFocused?2.5:2;ctx.setLineDash([]);
   const hy=Math.min(B-14,B-bh-4);
   ctx.beginPath();if(ctx.roundRect)ctx.roundRect(px-3,hy,bw+6,B-hy+2,4);else ctx.rect(px-3,hy,bw+6,B-hy+2);ctx.stroke();}
  ctx.fillStyle=_ink;ctx.font='12px '+FONT_STACK;ctx.textAlign='center';
  if(data.length<=10||i%Math.ceil(data.length/10)===0||i===data.length-1)ctx.fillText(d.label,px+bw/2,h-7);
  if(data.length<=10&&d.v>=1)ctx.fillText(formatNum(d.v,0,true),px+bw/2,Math.max(12,B-bh-6));
  ctx.textAlign='left';});
}
$('#weekChart')?.addEventListener('click',e=>{
 const c=$('#weekChart'),g=_weekGeom;if(!g||!g.data?.length)return;
 const x=e.clientX-c.getBoundingClientRect().left,n=g.data.length;
 const idx=Math.max(0,Math.min(n-1,Math.floor((x-g.L)/(g.R-g.L)*n)));
 const d=g.data[idx];if(d?.date)showWeekPick(d.date);
});
let _legendSig='';
function drawMacro(x,pt,prog=1,displayKcal=null){pt=pt||x.totals;
 const c=$('#macroChart');if(c.width!==440){c.width=440;c.height=440} /* iter200-74 Retina 2x 背板，CSS 仍190 */ const ctx=c.getContext('2d');ctx.setTransform(2,0,0,2,0,0);const vals=[pt.protein*4,pt.carbs*4,pt.fat*9],raw=vals.reduce((a,b)=>a+b,0),sum=raw||1,colors=[getComputedStyle(document.body).getPropertyValue('--green').trim()||'#4d6b4f',getComputedStyle(document.body).getPropertyValue('--gold').trim()||'#b98a2f',getComputedStyle(document.body).getPropertyValue('--accent').trim()||'#b5502a'];let a=-Math.PI/2;
 const _cs=getComputedStyle(document.body),_ink=_cs.getPropertyValue('--ink').trim()||'#20241f',_mut=_cs.getPropertyValue('--muted').trim()||'#6b6f66',_line=_cs.getPropertyValue('--line').trim()||'#d8d0bd',_card=_cs.getPropertyValue('--card').trim()||'#fbf8f0';
 ctx.clearRect(0,0,220,220);
 if(raw<1){ // 0 值：淡环 + 说明，不画零弧（旧版零弧描边成多余竖线）
  ctx.beginPath();ctx.arc(110,110,76,0,Math.PI*2);ctx.strokeStyle=_line;ctx.lineWidth=34;ctx.globalAlpha=.55;ctx.stroke();ctx.globalAlpha=1;
 }else{
  vals.forEach((v,i)=>{if(v<=0)return;const sweep=v/sum*Math.PI*2*prog;ctx.beginPath();ctx.moveTo(110,110);ctx.arc(110,110,96,a,a+sweep);ctx.closePath();ctx.fillStyle=colors[i];ctx.fill();ctx.strokeStyle=_card;ctx.lineWidth=2;ctx.stroke();a+=sweep});
  ctx.beginPath();ctx.arc(110,110,56,0,Math.PI*2);ctx.fillStyle=_card;ctx.fill();
 }
 ctx.fillStyle=_ink;ctx.font='700 24px '+FONT_STACK;ctx.textAlign='center';ctx.fillText(formatNum(displayKcal??pt.kcal,0,true),110,raw<1?108:112);
 ctx.font='12px '+FONT_STACK;ctx.fillStyle=_mut;ctx.fillText(raw<1?'kcal · 暂无记录':'kcal',110,raw<1?128:132);
 const _pctE=[pt.kcal>0?pt.protein*4/pt.kcal*100:0,pt.kcal>0?pt.carbs*4/pt.kcal*100:0,pt.kcal>0?pt.fat*9/pt.kcal*100:0];
 const _rows=[['蛋白质','protein',pt.protein,vals[0]/sum*100,'10–20%'],['碳水','carbs',pt.carbs,vals[1]/sum*100,'50–65%'],['脂肪','fat',pt.fat,vals[2]/sum*100,'20–30%']]
  .map((r,i)=>[...r,raw<1?null:C.imbalanceMacro(r[1],_pctE[i],r[2],{sex:x.p.sex,kcal:pt.kcal})]);
 const _sig=_rows.map(r=>r[2].toFixed(1)+'/'+r[3].toFixed(1)+'/'+(r[5]?.text||'')).join('|');
 if(_sig!==_legendSig){_legendSig=_sig; // 值没变不重建，避免动画帧里反复触发
  $('#macroLegend').innerHTML=_rows
   .map(([n,k,g,p,r,imb],i)=>`<li><span class="macro-main"><i style="color:${colors[i]}" aria-hidden="true">■</i> ${n} ${cu('macro-'+k+'-pct',raw<1?0:p,1,i*40)}% · ${cu('macro-'+k,g,0,i*40)} g <span class="muted">（AMDR ${r}）</span></span><span class="macro-imb-row">${imbTag(imb)}</span></li>`).join('');
  runCountups($('#macroLegend')); // 三大宏量错峰 40ms
 }
}
function recipeNutrition(r){return C.sumEntries(r.items.map(([id,g])=>C.scaleFood(foodById(id),g)))}
// build383 用户上传食谱并入食谱库（我的食谱在前端合并，不写入 data.js 静态内置表）
const myRecipes=()=>Array.isArray(state.customRecipes)?state.customRecipes:[];
const allRecipes=()=>[...RECIPES,...myRecipes()];
// build380 食谱随机推荐：按缺口得分取前 12 道为候选池，用本轮种子随机抽 3 道。
// 选定后缓存这批 id：加入/收藏/重绘都不跳；进入食谱页或点「随机换一批」才重新抽。
let recipePickSeed=(Math.random()*1e9)>>>0, recipeBatchIds=null, recipeAvoidKey='', recipeRecentIds=[];
function recipePick3(sorted){
 const n=Math.min(3,sorted.length);if(!n)return[];
 if(Array.isArray(recipeBatchIds)&&recipeBatchIds.length===n){const cached=recipeBatchIds.map(id=>sorted.find(o=>o.r.id===id));if(cached.every(Boolean))return cached;}
 const top=sorted.slice(0,Math.min(24,sorted.length));
 // 优先避开最近几批已展示的食谱（最多记12道）；候选不够时退回完整候选池
 let pool=top.filter(o=>!recipeRecentIds.includes(o.r.id));if(pool.length<n)pool=top.slice();else pool=pool.slice();
 const out=[];let seed=(recipePickSeed>>>0)||1;
 for(let k=0;k<n;k++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;out.push(pool.splice(seed%pool.length,1)[0]);}
 let key=out.map(o=>o.r.id).join(',');
 if(key===recipeAvoidKey&&top.length>n){const used=new Set(out.map(o=>o.r.id)),swap=top.find(o=>!used.has(o.r.id));if(swap){out[0]=swap;key=out.map(o=>o.r.id).join(',');}}
 recipeBatchIds=out.map(o=>o.r.id);recipeRecentIds=[...recipeBatchIds,...recipeRecentIds.filter(id=>!recipeBatchIds.includes(id))].slice(0,12);
 return out;
}
function refreshRecipeBatch(){recipeAvoidKey=(recipeBatchIds||[]).join(',');recipeBatchIds=null;recipePickSeed=(Math.random()*1e9)>>>0;}
// 食物名中文优先：有 zh 别名时主名用中文、英文作副名；纯英文数据保留原名，不编造翻译。
function foodLabel(f){
 const en=String(f?.name||'').trim();
 // 部分 USDA 食物 zh 是整串别名（"黑甜菜,乌甜(田)菜,..."），主名只取第一段，避免卡片被超长名撑开。
 let zh=String(f?.zh||'').trim();
 if(zh){const first=zh.split(/[，,、;；]/)[0].trim();if(first)zh=first;}
 if(zh&&zh!==en)return{main:zh,sub:en};
 return{main:en||zh||'—',sub:''};
}
const hasZhName=f=>/[\u4e00-\u9fff]/.test(String(f?.zh||f?.name||''));
// iter200-103 食谱收藏/最近仅存本机（不进 state/导出，不改推荐排序算法）
const _localList=(k,cap)=>{try{const a=JSON.parse(lsGet(k)||'[]');
 return Array.isArray(a)?a.filter(v=>typeof v==='string').slice(0,cap):[]}catch{return[]}};
const recipeFavs=()=>_localList('nutriscope-recipe-fav-v1',50);
const foodPins=()=>_localList('nutriscope-food-pin-v1',20); // iter200-125 常吃置顶仅本机
const portionMemory=()=>{try{return C.sanitizePortionMemory(JSON.parse(lsGet('nutriscope-portion-memory-v1')||'{}'))}catch{return{}}}; // iter200-146 份量记忆仅本机
function syncPortionHint(){const h=$('#portionHint'),b=$('#portionReset');if(!h&&!b)return;
 const mem=portionMemory(),has=Object.prototype.hasOwnProperty.call(mem,selectedFoodId);
 const cur=+($('#foodGrams')?.value);const f=foodById(selectedFoodId),unit=f?.volumeMl?'mL':'g';
 if(h)h.textContent=has?`上次份量 ${formatNum(mem[selectedFoodId],Number.isInteger(mem[selectedFoodId])?0:1)}${unit}${cur===mem[selectedFoodId]?'（已回填）':''}`:(f?.volumeMl?`默认一瓶 ${f.volumeMl} ${unit} · 可改毫升数`:'');
 if(b)b.hidden=!has;} // iter200-147/151 提示按当前克数：等于记忆才写已回填，否则只报上次份量
const recipeRecent=()=>_localList('nutriscope-recipe-recent-v1',10);
function bindRecipeActions(root){
 root.querySelectorAll('[data-recipe]').forEach(btn=>btn.onclick=()=>{
  const r=allRecipes().find(v=>v.id===btn.dataset.recipe);if(!r)return;
  if(!r.items||!r.items.length){toast('这份食谱还没匹配到食物库食材，请先点「编辑」修改食材名或补克数');return}
  const k=+($('#servings')?.value||1),meal=$('#mealSelect').value;
  r.items.forEach(([foodId,grams])=>state.entries.push({foodId,grams:Math.round(grams*k),meal,date:today}));expandMeal(meal);
  lsSet('nutriscope-recipe-recent-v1',JSON.stringify([r.id,...recipeRecent().filter(id=>id!==r.id)].slice(0,10)));
  save();render();const _extraN=(r.extra||[]).length;
  toast('食谱已加入今日'+meal+(_extraN?`（${_extraN} 项未匹配食材未加入）`:''));
  const nb=document.querySelector(`[data-recipe="${r.id}"]`);
  if(nb){nb.classList.add('done');const t=nb.textContent;nb.textContent='已加入 ✓';
   setTimeout(()=>{nb.classList.remove('done');nb.textContent=t},1600)}});
 root.querySelectorAll('[data-recipe-fav]').forEach(btn=>btn.onclick=()=>{
  const id=btn.dataset.recipeFav,favs=recipeFavs(),on=favs.includes(id);
  lsSet('nutriscope-recipe-fav-v1',JSON.stringify(on?favs.filter(v=>v!==id):[id,...favs].slice(0,50)));
  render();toast(on?'已取消收藏':'已收藏食谱（只存本机）');});
 root.querySelectorAll('[data-myrecipe-edit]').forEach(btn=>btn.onclick=e=>{e.stopPropagation();openMyRecipeEditor(btn.dataset.myrecipeEdit);});
 root.querySelectorAll('[data-myrecipe-del]').forEach(btn=>btn.onclick=e=>{e.stopPropagation();deleteMyRecipe(btn.dataset.myrecipeDel);});}
function renderRecipeFavRecent(){ // iter200-104 收藏与最近（仅本机，不改推荐排序）
 const box=$('#recipeFavRecent');if(!box)return;
 const favs=recipeFavs(),recent=recipeRecent(),pool=allRecipes();
 const ids=[...new Set([...favs,...recent])].filter(id=>pool.some(r=>r.id===id)).slice(0,8);
 box.innerHTML='<h4 class="rec-h">收藏与最近使用</h4>'+(ids.length?ids.map(id=>{
  const r=pool.find(v=>v.id===id),tag=favs.includes(id)?'★ 收藏':'最近';
  return `<div class="tpl-row"><span class="tpl-name"><b>${esc(r.name)}</b> <span class="muted small">${tag} · ${r.time} 分钟</span></span><span class="tpl-actions"><button type="button" class="ghost small-btn" data-recipe="${r.id}">加入今日</button><button type="button" class="ghost small-btn" data-recipe-fav="${r.id}" aria-pressed="${favs.includes(id)}">${favs.includes(id)?'取消收藏':'收藏'}</button></span></div>`}).join('')
  :'<p class="empty-state">点食谱卡上的「☆ 收藏」或加入一次食谱后，这里会出现快捷入口（只存本机）。</p>');
 bindRecipeActions(box);}
const _recipeDetailOpen=new Set(); // build390 食谱详情展开态（重渲染后保持）
function recipeCardHtml(r,n,{prefix='recipe',titlePrefix='',extraTag='',extraNutrition=false,compact=false}={}){
 const user=r.source==='user',extraItems=Array.isArray(r.extra)?r.extra:[],noItems=user&&!(r.items&&r.items.length);
 const fav=recipeFavs().includes(r.id),expOpen=_recipeDetailOpen.has(r.id);
 const ing=(r.items||[]).map(([id,g])=>{const l=foodLabel(foodById(id));return `<span class="ing-chip"><b>${esc(l.main)}</b><span>${formatNum(g,Number.isInteger(g)?0:1)}g</span></span>`}).join('')
  +extraItems.map(e=>`<span class="ing-chip ing-extra" title="未匹配食物库，不计入营养"><b>${esc(e.name)}</b><span>${esc(e.amount||'未计')}</span></span>`).join('');
 const base=`${prefix}-${r.id}`;
 const img=recipeImage(r);
 const tags=(r.tags||[]).slice(0,2).map(t=>`<span class="tag">${esc(t)}</span>`).join('');
 const metrics=noItems
  ?`<div class="rc-metrics"><div class="rc-metric rc-kcal"><span>营养</span><b>— <small>待匹配</small></b></div></div>`
  :`<div class="rc-metrics">
   <div class="rc-metric rc-kcal"><span>热量</span><b>${formatNum(n.kcal,0)} <small>kcal</small></b></div>
   <div class="rc-metric"><span>蛋白质</span><b>${formatNum(n.protein,1)} <small>g</small></b></div>
   <div class="rc-metric"><span>膳食纤维</span><b>${formatNum(n.fiber,1)} <small>g</small></b></div>
   <div class="rc-metric"><span>钙</span><b>${formatNum(n.calcium,0)} <small>mg</small></b></div>
  </div>
  ${extraNutrition?`<div class="rc-extra"><span>铁 ${formatNum(n.iron,1)} mg</span><span>维生素C ${formatNum(n.vitC,0)} mg</span></div>`:''}`;
 return `<article class="recipe recipe-card ns-recipe-card${user?' my-recipe-card':''}${compact?' ns-compact':''}" data-recipe-card="${r.id}">
  <div class="ns-rc-media">
   <img class="ns-rc-img" src="${img}" alt="${esc(r.name)} 菜品图" width="640" height="360" loading="lazy" decoding="async">
   <span class="ns-rc-kcal"><b>${noItems?'—':cu(base+'-kcal',n.kcal)}</b> kcal</span>
   <button type="button" class="rc-fav ns-rc-fav${fav?' on':''}" data-recipe-fav="${r.id}" aria-pressed="${fav}" aria-label="${fav?'取消收藏':'收藏'} ${esc(r.name)}">${fav?'★':'☆'}</button>
  </div>
  <div class="ns-rc-body">
   <div class="ns-rc-title"><h4>${esc(titlePrefix+r.name)}</h4><span class="ns-rc-time">${r.time} 分钟</span></div>
   <div class="ns-rc-tags">${tags}${extraTag}</div>
   <div class="ns-rc-macros">${noItems?'<span>待匹配食材后可加入今日</span>':`<span>蛋白 <b>${cu(base+'-protein',n.protein)}</b>g</span><span>纤维 <b>${cu(base+'-fiber',n.fiber,1)}</b>g</span><span>${compact?'':`<b>${cu(base+'-kcal3',n.kcal)}</b> kcal`}</span>`}</div>
   <div class="ns-rc-actions">
    ${noItems?'':`<button type="button" class="primary rc-action ns-rc-add" data-recipe="${r.id}">加入今日</button>`}
    <button type="button" class="ghost ns-rc-expand" data-recipe-expand="${r.id}" aria-expanded="${expOpen}" aria-controls="ns-rd-${esc(prefix)}-${esc(r.id)}">${expOpen?'收起食材与做法':'食材与做法'}</button>
   </div>
   <div class="ns-rc-details" id="ns-rd-${esc(prefix)}-${esc(r.id)}"${expOpen?'':' hidden'}>
    ${metrics}
    <div class="rc-ingredients">${ing}</div>
    ${user&&extraItems.length?`<p class="muted small my-recipe-warn">未匹配食物库的食材只保留文字，不计入营养${noItems?'；点「编辑」修改食材名或补克数后即可加入今日':''}。</p>`:''}
    <p class="rc-steps muted small">${esc(r.steps)}</p>
    ${user?`<div class="my-recipe-actions"><button type="button" class="ghost small-btn" data-myrecipe-edit="${esc(r.id)}">编辑</button><button type="button" class="ghost small-btn" data-myrecipe-del="${esc(r.id)}">删除</button></div>`:''}
   </div>
  </div>
 </article>`;
}
// build390: 食谱详情展开（食材/做法/营养明细默认收起，首屏只保留菜品图与核心动作）
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-recipe-expand]');if(!b)return;
 e.preventDefault();e.stopPropagation();
 const card=b.closest('.ns-recipe-card'),panel=card?.querySelector('.ns-rc-details');if(!panel)return;
 const open=panel.hidden;panel.hidden=!open;
 const rid=b.dataset.recipeExpand;
 if(rid){if(open)_recipeDetailOpen.add(rid);else _recipeDetailOpen.delete(rid);}
 document.querySelectorAll(`.ns-recipe-card [data-recipe-expand="${rid}"]`).forEach(x=>{x.setAttribute('aria-expanded',String(open));x.textContent=open?'收起食材与做法':'食材与做法';const p=x.closest('.ns-recipe-card')?.querySelector('.ns-rc-details');if(p)p.hidden=!open;});
});
// build390: 全部食谱图卡库（展开时才渲染，避免每次 render 构建 120 张卡）
function renderAllRecipes(){
 const box=$('#allRecipes'),fold=$('#allRecipesFold');if(!box||!fold||!fold.open)return;
 const pool=allRecipes().filter(r=>r.items&&r.items.length&&!r.items.some(([id])=>avoided(foodById(id))));
 const cnt=$('#allRecipeCount');if(cnt)cnt.textContent=`${pool.length} 道`;
 box.innerHTML=pool.map(r=>recipeCardHtml(r,recipeNutrition(r),{prefix:'allrecipe',compact:true})).join('')||'<p class="empty-state">暂无可浏览的食谱。</p>';
 bindRecipeActions(box);bindCountups(box);
}
$('#allRecipesFold')?.addEventListener('toggle',()=>{if($('#allRecipesFold')?.open)renderAllRecipes();});
// ===== build383 我的食谱：上传图片/粘贴文字识别、保存、编辑、删除、导出 =====
let _myRecipeEditingId=null,_myRecipeImgBusy=false;
const MY_RECIPE_OIL_ALIAS={橄榄油:'oil',花生油:'oil',菜籽油:'oil',玉米油:'oil',色拉油:'oil',食用油:'oil',烹调油:'oil',葵花籽油:'oil',山茶油:'oil',椰子油:'oil'};
function myRecipeResolve(text){
 const parsed=C.parseIngredientLines(text),items=[],extra=[],merged=new Map();
 for(const it of parsed){
  let food=null;
  if(it.grams!=null){try{food=MY_RECIPE_OIL_ALIAS[it.name]?ALL_FOODS.find(f=>f.id===MY_RECIPE_OIL_ALIAS[it.name]):C.matchFoodByName(it.name,ALL_FOODS)}catch{}}
  if(food){const id=food.id,g=Math.round((Number(it.grams)||0)*10)/10;if(merged.has(id))merged.set(id,merged.get(id)+g);else merged.set(id,g);}
  else extra.push({name:it.name,amount:it.amount||(it.grams!=null?`${it.grams}g`:'')});
 }
 for(const [id,g] of merged)items.push([id,Math.round(g*10)/10]);
 return {parsed,items,extra};
}
function myRecipePreview(){
 const box=$('#myRecipeMatchPreview');if(!box)return;
 const raw=($('#myRecipeIngredients')?.value||'').trim();
 if(!raw){box.textContent='每行一种食材，写克数才能计入营养（如 鸡胸肉 150g）；只写“1个/少许”会保留文字、不计热量。';return;}
 const {items,extra}=myRecipeResolve(raw);
 const names=items.slice(0,6).map(([id,g])=>`${foodLabel(foodById(id)).main} ${formatNum(g,Number.isInteger(g)?0:1)}g`).join('、');
 box.textContent=`将计入营养 ${items.length} 种${names?'：'+names+(items.length>6?'…':'') : ''}${extra.length?`；未匹配/无克数 ${extra.length} 项（仅保留文字，不计热量）：${extra.slice(0,4).map(e=>e.name).join('、')}${extra.length>4?'…':''}`:''}`;
}
function setMyRecipeEditorOpen(open){
 const ed=$('#myRecipeEditor'),btn=$('#myRecipeToggle');if(!ed)return;
 ed.hidden=!open;if(btn){btn.setAttribute('aria-expanded',String(open));btn.textContent=open?'收起上传':'上传 / 识别食谱';}
 if(open)setTimeout(()=>{$('#myRecipeName')?.focus?.({preventScroll:true})},50);
}
function resetMyRecipeEditor(){
 _myRecipeEditingId=null;
 const set=(sel,v)=>{const el=$(sel);if(el)el.value=v};
 set('#myRecipeText','');set('#myRecipeName','');set('#myRecipeTime','20');set('#myRecipeTags','');set('#myRecipeIngredients','');set('#myRecipeSteps','');
 const st=$('#myRecipeImageStatus');if(st){st.textContent='上传食谱截图/照片识别（图片仅用于识别，不保存）；也可粘贴文字识别';st.classList.remove('is-error');}
 const img=$('#myRecipeImage');if(img)img.value='';
 myRecipePreview();
}
function fillMyRecipeForm(data){
 const set=(sel,v)=>{const el=$(sel);if(el)el.value=v};
 set('#myRecipeName',data.name||'');set('#myRecipeTime',String(data.time||20));
 set('#myRecipeTags',(data.tags||[]).filter(t=>t&&t!=='我的').join(', '));
 const lines=(data.ingredients||[]).map(it=>`${it.name}${it.grams!=null?` ${formatNum(it.grams,Number.isInteger(it.grams)?0:1)}g`:(it.amount?` ${it.amount}`:'')}`);
 set('#myRecipeIngredients',lines.join('\n'));set('#myRecipeSteps',data.steps||'');
 myRecipePreview();setMyRecipeEditorOpen(true);
}
function openMyRecipeEditor(id){
 if(!id){resetMyRecipeEditor();setMyRecipeEditorOpen(true);return;}
 const r=myRecipes().find(v=>v.id===id);if(!r)return;
 _myRecipeEditingId=id;
 const lines=[...(r.items||[]).map(([fid,g])=>`${foodLabel(foodById(fid)).main} ${formatNum(g,Number.isInteger(g)?0:1)}g`),
  ...(r.extra||[]).map(e=>`${e.name}${e.amount?' '+e.amount:''}`)];
 fillMyRecipeForm({name:r.name,time:r.time,tags:r.tags,ingredients:[],steps:r.steps});
 const ta=$('#myRecipeIngredients');if(ta)ta.value=lines.join('\n');myRecipePreview();
 const ed=$('#myRecipeEditor');ed?.scrollIntoView({behavior:reducedMotion()?'auto':'smooth',block:'center'});
}
function closeMyRecipeEditor(){setMyRecipeEditorOpen(false);_myRecipeEditingId=null;}
function deleteMyRecipe(id){
 const r=myRecipes().find(v=>v.id===id);if(!r)return;
 if(!confirm(`删除我的食谱「${r.name}」？`))return;
 state.customRecipes=myRecipes().filter(v=>v.id!==id);
 try{lsSet('nutriscope-recipe-fav-v1',JSON.stringify(recipeFavs().filter(v=>v!==id)));lsSet('nutriscope-recipe-recent-v1',JSON.stringify(recipeRecent().filter(v=>v!==id)))}catch{}
 save();render();toast('已删除我的食谱');
}
function saveMyRecipeForm(e){
 e.preventDefault();
 const name=$('#myRecipeName')?.value.trim()||'';
 if(!name){toast('请填写食谱名');markErr('#myRecipeName');$('#myRecipeName')?.focus();return}
 markErr('#myRecipeName',false);
 const ingText=$('#myRecipeIngredients')?.value||'',steps=$('#myRecipeSteps')?.value.trim().slice(0,2000)||'';
 const {parsed,items,extra}=myRecipeResolve(ingText);
 if(!parsed.length&&!steps){toast('至少填写食材或做法');$('#myRecipeIngredients')?.focus();return}
 const time=Math.min(180,Math.max(5,Math.round(+($('#myRecipeTime')?.value)||20)));
 const rawTags=($('#myRecipeTags')?.value||'').split(/[,，、\s#]+/).map(t=>t.trim()).filter(Boolean).slice(0,4);
 const tags=[...new Set(['我的',...rawTags])].slice(0,4);
 const now=Date.now(),list=myRecipes().slice();
 if(_myRecipeEditingId){
  const i=list.findIndex(r=>r.id===_myRecipeEditingId);
  if(i>=0){const old=list[i];list[i]={...old,name:name.slice(0,80),time,tags,items,extra,steps,source:'user'};}
  state.customRecipes=list.slice(-100);save();resetMyRecipeEditor();closeMyRecipeEditor();render();
  toast(`已更新「${name.slice(0,20)}」：计入营养 ${items.length} 种${extra.length?`，${extra.length} 项仅保留文字`:''}`);return;
 }
 const id=`user-r-${now.toString(36)}-${Math.random().toString(36).slice(2,6)}`;
 list.push({id,name:name.slice(0,80),time,tags,items,extra,steps,source:'user',createdAt:now});
 state.customRecipes=list.slice(-100);save();resetMyRecipeEditor();closeMyRecipeEditor();render();
 toast(`已保存「${name.slice(0,20)}」：计入营养 ${items.length} 种${extra.length?`，${extra.length} 项仅保留文字`:''}`);
}
async function compressRecipeImage(file){
 let bmp=null;
 try{bmp=await createImageBitmap(file,{imageOrientation:'from-image'})}catch{try{bmp=await createImageBitmap(file)}catch{bmp=null}}
 if(!bmp){bmp=await new Promise((res,rej)=>{const img=new Image(),url=URL.createObjectURL(file);img.onload=()=>{URL.revokeObjectURL(url);res(img)};img.onerror=e=>{URL.revokeObjectURL(url);rej(e)};img.src=url})}
 const w0=bmp.width||bmp.naturalWidth,h0=bmp.height||bmp.naturalHeight;let scale=Math.min(1,1800/Math.max(w0,h0)),quality=.86,url='';
 for(let a=0;a<3;a++){const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w0*scale));c.height=Math.max(1,Math.round(h0*scale));c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);url=c.toDataURL('image/jpeg',quality);if(url.length<=2.8*1024*1024)break;scale*=.8;quality=Math.max(.55,quality-.15)}
 bmp.close?.();return url;
}
async function recognizeMyRecipeImage(file){
 if(_myRecipeImgBusy)return;if(!file)return;
 const st=$('#myRecipeImageStatus'),inp=$('#myRecipeImage');_myRecipeImgBusy=true;if(inp)inp.disabled=true;
 try{
  if(st){st.classList.remove('is-error');st.textContent='正在压缩图片并识别食谱文字…'}
  const image=await compressRecipeImage(file);
  const ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),35000);let res,data;
  try{res=await fetch('/api/recognize',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({type:'recipe',image}),signal:ctl.signal});data=await res.json().catch(()=>null)}finally{clearTimeout(tm)}
  if(res.status===503)throw new Error('云端图片识别未配置或暂不可用，请改用下方「粘贴文字识别」或直接手填');
  if(res.status===429)throw new Error('今日识别次数已达上限，请稍后再试或改用文字识别');
  if(!res.ok||!data||!data.recipe)throw new Error((data&&data.message)||('识别返回 '+res.status));
  fillMyRecipeForm(data.recipe);
  if(st){st.classList.remove('is-error');st.textContent=`图片识别完成：${data.recipe.name||'我的食谱'}（${(data.recipe.ingredients||[]).length} 种食材），请核对下方内容后保存`;}
  toast('图片识别完成，请核对食材与克数后保存');
 }catch(err){
  const msg=err?.name==='AbortError'?'图片识别超时':err.message||'图片识别失败';
  if(st){st.classList.add('is-error');st.textContent=`${msg}${/[。.!！]$/.test(msg)?'':'。'}${/改用|手填/.test(msg)?'':'可改用文字识别或直接手动填写。'}`;}
  toast(msg);
 }finally{_myRecipeImgBusy=false;if(inp){inp.disabled=false;inp.value=''}}
}
function myRecipeExportList(){
 return allRecipes().map(r=>{
  const user=r.source==='user',n=(r.items&&r.items.length)?recipeNutrition(r):null;
  return {...r,source:user?'user':'builtin',
   ingredients:[...(r.items||[]).map(([id,g])=>({foodId:id,foodName:foodLabel(foodById(id)).main,grams:g})),...(r.extra||[]).map(e=>({name:e.name,amount:e.amount||'',unmatched:true}))],
   nutrition:n?{kcal:Math.round(n.kcal),protein:Math.round(n.protein*10)/10,carbs:Math.round(n.carbs*10)/10,fat:Math.round(n.fat*10)/10,fiber:Math.round(n.fiber*10)/10,calcium:Math.round(n.calcium)}:null};
 });
}
function buildRecipeExportJson(){
 const recipes=myRecipeExportList();
 return JSON.stringify({app:'NutriScope',kind:'recipes',version:1,exportedAt:new Date().toISOString(),builtinCount:RECIPES.length,customCount:myRecipes().length,recipes},null,2);
}
function buildRecipeExportMd(){
 const recipes=myRecipeExportList(),L=[];
 L.push(`# 食衡 NutriScope 食谱（内置 ${RECIPES.length} 道 + 我的 ${myRecipes().length} 道）`,`导出时间：${new Date().toLocaleString('zh-CN')}`,'');
 recipes.forEach((r,i)=>{
  L.push(`## ${i+1}. ${r.name}${r.source==='user'?'（我的）':''}`);
  L.push(`- 标签：${(r.tags||[]).join(' / ')||'—'} · 时间：${r.time} 分钟`);
  if(r.nutrition)L.push(`- 营养（按已匹配食材估算）：${r.nutrition.kcal} kcal · 蛋白质 ${r.nutrition.protein} g · 碳水 ${r.nutrition.carbs} g · 脂肪 ${r.nutrition.fat} g · 膳食纤维 ${r.nutrition.fiber} g · 钙 ${r.nutrition.calcium} mg`);
  else L.push('- 营养：未匹配到食物库食材，未计算');
  const ing=r.ingredients.map(x=>x.unmatched?`${x.name}${x.amount?' '+x.amount:''}`:`${x.foodName} ${x.grams}g`).join('、');
  L.push(`- 食材：${ing||'—'}`);
  L.push(`- 做法：${String(r.steps||'').replace(/\n+/g,'；')||'—'}`,'');
 });
 return L.join('\n');
}
async function shareOrDownloadRecipeFile(name,text,mime){
 const blob=new Blob([text],{type:mime}),file=new File([blob],name,{type:mime});
 try{if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:name.replace(/\.[^.]+$/,'')});toast('已打开系统分享，可保存到手机或电脑');return}}catch(e){if(e?.name==='AbortError')return}
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(a.href),4000);toast('已导出 '+name);
}
function renderMyRecipes(){
 const box=$('#myRecipeList');if(!box)return;
 const list=myRecipes().slice().sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
 const cnt=$('#myRecipeCount');if(cnt)cnt.textContent=`内置 ${RECIPES.length} 道 · 我的 ${list.length} 道`;
 const note=$('#recipeExportNote');if(note)note.textContent=`导出包含内置 ${RECIPES.length} 道 + 我的 ${list.length} 道；手机上支持系统分享保存，电脑上直接下载。`;
 if(!list.length){box.innerHTML='<p class="empty-state">还没有自己的食谱。点上方「上传 / 识别食谱」，可上传食谱截图/照片识别，也可以复制文字粘贴后自动识别，再核对保存。</p>';return}
 box.innerHTML=list.map(r=>recipeCardHtml(r,recipeNutrition(r),{prefix:'myrecipe'})).join('');
 bindRecipeActions(box);
}
function initMyRecipeUI(){
 const toggle=$('#myRecipeToggle');if(!toggle)return;
 toggle.onclick=()=>{const ed=$('#myRecipeEditor');if(!ed)return;if(ed.hidden){if(_myRecipeEditingId==null&&!$('#myRecipeName')?.value&&!$('#myRecipeIngredients')?.value)resetMyRecipeEditor();setMyRecipeEditorOpen(true);}else closeMyRecipeEditor();};
 $('#myRecipeCancel')?.addEventListener('click',()=>{resetMyRecipeEditor();closeMyRecipeEditor();});
 $('#myRecipeForm')?.addEventListener('submit',saveMyRecipeForm);
 $('#myRecipeParseText')?.addEventListener('click',()=>{
  const ta=$('#myRecipeText'),st=$('#myRecipeImageStatus'),txt=ta?.value||'';
  if(!txt.trim()){toast('先粘贴食谱文字');ta?.focus();return}
  const p=C.parseRecipeText(txt);fillMyRecipeForm(p);
  if(st){st.classList.remove('is-error');st.textContent=`文字识别完成：${p.ingredients.length} 种食材${p.steps?'、步骤已提取':'（未识别到做法）'}，请核对后保存`;}
  toast(`文字识别完成：${p.ingredients.length} 种食材`);
 });
 $('#myRecipeIngredients')?.addEventListener('input',myRecipePreview);
 $('#myRecipeImage')?.addEventListener('change',e=>{const f=e.target.files&&e.target.files[0];if(f)recognizeMyRecipeImage(f);});
 $('#recipeExportMd')?.addEventListener('click',()=>shareOrDownloadRecipeFile(`nutriscope-recipes-${today}.md`,buildRecipeExportMd(),'text/markdown;charset=utf-8'));
 $('#recipeExportJson')?.addEventListener('click',()=>shareOrDownloadRecipeFile(`nutriscope-recipes-${today}.json`,buildRecipeExportJson(),'application/json;charset=utf-8'));
 myRecipePreview();
}
initMyRecipeUI();
function renderFavPinManage(){ // iter200-134/135 收藏与置顶集中管理（取消/清空，搜索同步）
 const box=$('#favPinManage');if(!box)return;
 const exists=id=>ALL_FOODS.some(f=>f.id===id)||state.customFoods.some(f=>f.id===id);
 const row=(id,kind)=>`<div class="tpl-row"><span class="tpl-name"><b>${exists(id)?esc(foodLabel(foodById(id)).main):'（已删除食物）'}</b> <span class="muted small">${kind==='pin'?'📌 置顶':'★ 收藏'}</span></span><span class="tpl-actions"><button type="button" class="ghost small-btn" data-fp-remove="${kind}:${esc(id)}" aria-label="取消${kind==='pin'?'置顶':'收藏'} ${exists(id)?esc(foodById(id).name):esc(id)}">取消</button></span></div>`;
 const favs=state.favorites||[],pins=foodPins();
 box.innerHTML=`<div class="form-row"><span class="small">★ 收藏 ${favs.length} 项</span><button type="button" class="ghost small-btn" id="favClear" ${favs.length?'':'disabled'}>清空收藏</button>
  <span class="small">📌 置顶 ${pins.length} 项</span><button type="button" class="ghost small-btn" id="pinClear" ${pins.length?'':'disabled'}>清空置顶</button></div>`+
  (pins.length||favs.length?[...pins.map(id=>row(id,'pin')),...favs.filter(id=>!pins.includes(id)).map(id=>row(id,'fav'))].join('')
   :'<p class="empty-state">还没有收藏或置顶食物，在记录页搜索结果里点「置顶」，或选中食物后点「收藏」。</p>');
 const sync=()=>{save();render();showFoodResults($('#foodSearch').value.trim().toLowerCase())};
 box.querySelectorAll('[data-fp-remove]').forEach(btn=>btn.onclick=()=>{
  const [kind,id]=btn.dataset.fpRemove.split(/:(.+)/);
  if(kind==='pin')lsSet('nutriscope-food-pin-v1',JSON.stringify(foodPins().filter(v=>v!==id)));
  else state.favorites=state.favorites.filter(v=>v!==id);
  toast(kind==='pin'?'已取消置顶':'已取消收藏');sync();});
 const fc=$('#favClear');if(fc)fc.onclick=()=>{if(!confirm('清空全部收藏食物？'))return;state.favorites=[];toast('收藏已清空');sync()};
 const pc=$('#pinClear');if(pc)pc.onclick=()=>{if(!confirm('清空全部置顶食物？'))return;lsSet('nutriscope-food-pin-v1','[]');toast('置顶已清空');sync()};}
function renderDataOverview(){ // iter200-144/145 本机数据概览：仅计数，空态提示
 const el=$('#dataOverview');if(!el)return;
 let bytes=0;try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);bytes+=(k.length+(localStorage.getItem(k)||'').length)*2}}catch{}
 const o=C.localDataOverview({entries:state.entries,favorites:state.favorites,pins:foodPins(),weights:state.weights,storageBytes:bytes});
 const rows=[['记录条数',o.entries,'条'],['有记录天数',o.days,'天'],['演示记录',o.demo,'条'],
  ['收藏食物',o.favorites,'项'],['置顶食物',o.pins,'项'],['体重记录',o.weights,'条'],
  ['本机存储约',o.storageKb,'KB']];
 el.innerHTML=(o.entries?'':'<p class="muted small">还没有记录，去记录页记下第一餐后这里会统计。</p>')
  +`<div class="mine-summary-grid" role="list" aria-label="本机数据计数">${rows.map(([k,v,u],i)=>`<div class="mine-summary-item" role="listitem" aria-label="${k} ${v} ${u}"><span>${k}</span><b>${cu('dataOv-'+i,v,i===6?1:0)} <small>${u}</small></b></div>`).join('')}</div>`
  +'<p class="muted small">存储为本机 localStorage 估算（IndexedDB 另存一份），导出备份在设置里。</p>';}
// iter200-172 备份提醒：导出 JSON/生成同步码/Gist 成功时记本机时间戳（CSV 报表不可恢复不算备份），
// 超 14 天或从未备份且有真实记录时在「我的」数据概览与设置数据区轻提醒，可忽略 7 天。
function markBackup(){lsSet('nutriscope-last-backup-v1',String(Date.now()));
 lsSet('nutriscope-backup-dismissed-v1','');renderBackupReminder();}
function renderBackupReminder(){
 const last=+lsGet('nutriscope-last-backup-v1')||0;
 const r=C.backupReminder({lastBackupAt:last,
  dismissedAt:+lsGet('nutriscope-backup-dismissed-v1')||0,
  hasRecords:(state.entries||[]).some(e=>e&&!e.demo)});
 const text=r.reason==='never'?'还没有备份过本机记录，导出 JSON 或复制同步码留一份，换机/清缓存不丢。'
  :`距上次备份已 ${r.daysSince} 天（${localDate(new Date(last))}），建议再导出一份。`;
 [['#backupRemindMine',true],['#backupRemindSettings',false]].forEach(([sel,goBtn])=>{
  const el=$(sel);if(!el)return;el.hidden=!r.show;if(!r.show){el.innerHTML='';return}
  el.innerHTML=`<span class="demo-dot" aria-hidden="true"></span><span class="demo-text">${text}</span><span class="demo-actions">${goBtn?'<button type="button" class="ghost small-btn" data-backup-go>去备份</button>':''}<button type="button" class="ghost small-btn" data-backup-dismiss aria-label="忽略备份提醒，7 天后再提醒">忽略 7 天</button></span>`;
  el.querySelector('[data-backup-go]')?.addEventListener('click',()=>setTab('settings'));
  el.querySelector('[data-backup-dismiss]').addEventListener('click',()=>{
   lsSet('nutriscope-backup-dismissed-v1',String(Date.now()));renderBackupReminder();
   toast('备份提醒已忽略，7 天后再提醒');});});}
// iter200-174 连续记录里程碑：纯展示（当前连续截至今天或昨天/最长/累计），空态引导首记
function renderStreaks(){
 const el=$('#streakBox');if(!el)return;
 const s=C.recordStreaks(state.entries,today);
 if(!s.totalDays){el.innerHTML='<p class="muted small">还没有真实记录（演示记录不计），去记录页记下第一餐，连续天数从今天开始算。</p>';return}
 const rows=[['当前连续',s.current],['最长连续',s.longest],['累计记录',s.totalDays]];
 const next=[7,14,30,60,100,180,365].find(m=>m>s.current);
 const note=s.current>0
  ?(next?`已连续 ${s.current} 天，离 ${next} 天里程碑还差 ${next-s.current} 天，今天记一餐别断。`:`已连续 ${s.current} 天，里程碑全达成，继续保持。`)
  :`连续已中断（上次记录 ${s.lastDate}），今天记一餐重新开始。`;
 el.innerHTML=`<div class="mine-summary-grid" role="list" aria-label="连续记录天数">${rows.map(([k,v],i)=>`<div class="mine-summary-item" role="listitem" aria-label="${k} ${v} 天"><span>${k}</span><b>${cu('streak-'+i,v)} <small>天</small></b></div>`).join('')}</div><p class="muted small">${note}</p>`;}
// iter200-176 体重目标进度：距目标差值+进度条，起点=最早记录（未存目标设定时体重，文案明示）
function renderWeightGoalProgress(){
 const el=$('#weightGoalProgress');if(!el)return;
 const p=C.weightGoalProgress({weights:state.weights,goal:state.weightGoal});
 const kg=v=>formatNum(v,1)+' kg';
 if(p.state==='no-goal'){
  el.innerHTML='<p class="muted small">未设目标体重：在上方填「目标体重」并点「记录」后，这里显示距目标差值与进度。</p>';
  return}
 if(p.state==='no-record'){
  el.innerHTML=`<p class="muted small">目标 ${kg(p.goal)}，还没有体重记录，先记一次今日体重再算进度。</p>`;return}
 const head=p.state==='reached'
  ?`已达标：当前 ${kg(p.current)}，目标 ${kg(p.goal)}`
  :`${p.direction==='gain'?'增重':'减重'}中：距目标还差 ${kg(p.absDiff)}（当前 ${kg(p.current)} · 目标 ${kg(p.goal)}）`;
 el.innerHTML=`<p class="small">${head} · 进度 ${p.pct}%</p>`
  +`<div class="bar" role="progressbar" aria-label="体重目标进度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${p.pct}"><i style="width:${p.pct}%"></i></div>`
  +`<p class="muted small">进度以最早体重记录 ${kg(p.start)} 为起点（现有数据未存目标设定时体重）。</p>`;}
function renderMineSummary(x){
 const el=$('#mineSummary');if(!el)return;
 const goalMap={lose:'减脂',maintain:'维持',gain:'增肌'},actMap={sedentary:'久坐',light:'轻体力',moderate:'中体力',heavy:'重体力'};
 const badge=$('#mineSummaryBadge');if(badge)badge.textContent=`${actMap[x.p.activity]||'轻体力'} · ${goalMap[x.p.goal]||'维持'}`;
 const wSub=state.weightGoal?`目标 ${formatNum(state.weightGoal,1)} kg`:'未设目标体重';
 const rows=[
  ['每日能量',formatNum(Math.round(x.kcal),0,true),'kcal',`${actMap[x.p.activity]||'轻体力'}方案`],
  ['蛋白质',Math.round(x.targets.proteinG),'g',`膳食纤维 ${Math.round(x.targets.fiber)} g`],
  ['饮水',formatNum(x.targets.water,0,true),'mL',`今日已喝 ${formatNum(x.waterMl,0,true)} mL${x.drinkWaterMl>0?`（含饮品 ${formatNum(x.drinkWaterMl,0,true)} mL）`:''}`],
  ['当前体重',formatNum(x.p.weightKg,1),'kg',wSub]
 ];
 el.innerHTML=rows.map(([k,v,u,sub])=>`<div class="mine-summary-item"><span>${k}</span><b>${v} <small>${u}</small></b><small>${sub}</small></div>`).join('');
}

function periodRange(){
 const now=new Date(),p=state.period;let start,days,label;
 if(p.type==='week'){const dow=(now.getDay()+6)%7;start=new Date(now-dow*864e5);days=dow+1;label='本周';}
 else if(p.type==='month'){start=new Date(now.getFullYear(),now.getMonth(),1);days=now.getDate();label='本月';}
 else if(p.type==='custom'){start=new Date(p.start+'T00:00:00');
   days=Math.max(1,Math.round((new Date(p.end+'T00:00:00')-start)/864e5)+1);
   label=`${p.start.slice(5)} 至 ${p.end.slice(5)}`;}
 else{start=now;days=1;label='今日';}
 return{start:localDate(start),days,label};}
function periodData(x){
 const{start,days,label}=periodRange();
 const endDate=state.period.type==='custom'?state.period.end:today;
 const inRange=state.entries.filter(e=>e.date>=start&&e.date<=endDate);
 const scaled=inRange.map(e=>C.scaleFood(foodById(e.foodId),e.grams));
 const sum=C.sumEntries(scaled),avg={};
 // iter212 周期均值：按「该营养素当日全已知」的天数平均，缺值日排除不折 0；无全已知日 avg=null
 const _byDay={};inRange.forEach((e,i)=>{(_byDay[e.date]??=[]).push(scaled[i])});
 const _daySums=Object.values(_byDay).map(es=>C.sumEntries(es));
 avg.missing={...sum.missing};avg.count=sum.count;avg.known={...sum.known};avg.coverageDays={};
 ['grams','kcal','protein','carbs','fat','fiber','sodium','sugar','calcium','iron','vitC','potassium','gl'].forEach(k=>{
  const full=_daySums.filter(d=>!(d.missing[k]>0));
  avg.coverageDays[k]=full.length;
  avg[k]=full.length?full.reduce((a,d)=>a+d[k],0)/full.length:null;});
 avg.recordedDays=_daySums.length;
 const recorded=new Set(inRange.map(e=>e.date)).size;
 const catAvg={};scaled.forEach(e=>catAvg[e.category]=(catAvg[e.category]||0)+e.grams/days);
 const endMs=state.period.type==='custom'?new Date(state.period.end+'T00:00:00').getTime():Date.now();
 const series=[];for(let i=days-1;i>=0;i--){const date=localDate(new Date(endMs-i*864e5));
   const v=state.entries.filter(e=>e.date===date).reduce((a,e)=>a+(C.scaleFood(foodById(e.foodId),e.grams).kcal||0),0);
   series.push({label:i===0&&date===today?'今日':date.slice(5),v,date});}
 return{avg,days,label,recorded,series,catAvg};}
function computeNextAction(x,remain){
 const t=x.totals,tg=x.targets;
 if(t.kcal<1)return{text:'还没记录，先记下今天第一餐',go:'去记录',action:'log'};
 const pGap=tg.proteinG-t.protein;
 if(pGap>=5)return{text:`还差约 ${Math.round(pGap)} g 蛋白，看看高蛋白搭配`,go:'看食谱',action:'recipes'};
 const vegGap=Math.max(0,300-(x.cat.vegetable||0));
 if(vegGap>=50)return{text:`蔬菜还差约 ${Math.round(vegGap)} g，看看怎么补`,go:'看食谱',action:'recipes'};
 const waterGap=tg.water-x.waterMl;
 if(waterGap>0&&x.waterMl<tg.water*.75)return{text:`饮水还差 ${formatNum(waterGap,0,true)} mL`,go:`点我 +${cupMl()} mL`,action:'water'};
 if(remain<-150)return{text:`已超出约 ${formatNum(-remain,0,true)} kcal，下一餐清淡些`,go:'去记录',action:'log'};
 if(remain>250)return{text:`还可摄入约 ${formatNum(remain,0,true)} kcal，看看怎么搭配`,go:'看食谱',action:'recipes'};
 const fGap=tg.fiber-t.fiber;
 if(fGap>=3)return{text:`膳食纤维还差约 ${formatNum(fGap,1)} g，来点高纤维`,go:'看食谱',action:'recipes'};
 return{text:'今天搭配不错，记下下一餐保持住',go:'去记录',action:'log'};
}
function syncNextAction(x,remain){
 const b=$('#nextAction');if(!b)return;const a=computeNextAction(x,remain);
 b.hidden=false;b.dataset.action=a.action;b.innerHTML=`<span class="na-dot" aria-hidden="true">→</span><span class="na-text">${a.text}</span><span class="na-go">${a.go} ›</span>`;
}
function cupMl(){const v=+state.profile.waterCupMl;return Number.isInteger(v)&&v>=50&&v<=1000?v:250}
function addWater(ml=cupMl()){
 refreshToday();
 if(state.profile.waterDate!==today)state.profile.waterMl=0;
 state.profile.waterDate=today;
 state.profile.waterMl=Math.min(6000,(+state.profile.waterMl||0)+ml);
}
function renderBulkBar(){ // iter200-112 批量条（113 全选/清空，114 删除）
 const bar=$('#bulkBar');if(!bar)return;bar.hidden=!_bulkMode;
 if(!_bulkMode)return;
 const total=state.entries.filter(e=>e.date===today).length;
 _bulkSel=_bulkSel.filter(id=>state.entries.some(e=>e.date===today&&e.id===id)); // 单条删除后修剪失效选择
 bar.innerHTML=`<span class="small" aria-live="polite">已选 ${_bulkSel.length} / ${total} 条</span>
  <button type="button" class="ghost small-btn" id="bulkAll">全选</button>
  <button type="button" class="ghost small-btn" id="bulkNone" ${_bulkSel.length?'':'disabled'}>清空选择</button>
  <button type="button" class="ghost small-btn" id="bulkDel" ${_bulkSel.length?'':'disabled'}>批量删除</button>
  <label class="small">改到<select id="bulkMeal" aria-label="批量改到餐次"><option>早餐</option><option>午餐</option><option>晚餐</option><option>加餐</option></select></label>
  <button type="button" class="ghost small-btn" id="bulkMealBtn" ${_bulkSel.length?'':'disabled'}>改餐次</button>
  <button type="button" class="ghost small-btn" id="bulkCopy" ${_bulkSel.length?'':'disabled'}>复制所选</button>
  <span class="bulk-scale" role="group" aria-label="批量倍率改克数"><span class="small">克数倍率</span>${[0.5,0.75,1.5,2].map(f=>`<button type="button" class="ghost small-btn" data-bulk-factor="${f}" ${_bulkSel.length?'':'disabled'} aria-label="选中条目克数乘 ${f} 倍">×${f}</button>`).join('')}<label class="small">自定义<input id="bulkFactor" type="number" min="0.1" max="10" step="0.1" inputmode="decimal" placeholder="0.1–10" aria-label="自定义倍率 0.1 到 10" ${_bulkSel.length?'':'disabled'}></label><button type="button" class="ghost small-btn" id="bulkFactorBtn" ${_bulkSel.length?'':'disabled'}>应用倍率</button></span>`;
 $('#bulkAll').onclick=()=>{_bulkSel=state.entries.filter(e=>e.date===today).map(e=>e.id);render()};
 $('#bulkNone').onclick=()=>{_bulkSel=[];render()};
 $('#bulkDel').onclick=()=>{if(!_bulkSel.length)return;
  const {entries,removed}=C.bulkDeleteEntries(state.entries,_bulkSel,today); // iter200-121 仅选中今日条目
  state.entries=entries;_bulkSel=[];save();render();
  document.querySelector('#undoToast')?.remove();
  const t=document.createElement('div');t.id='undoToast';t.setAttribute('aria-live','polite');
  const label=document.createElement('span');label.textContent=`已批量删除 ${removed.length} 条`;
  const undo=document.createElement('button');undo.textContent='撤销';
  undo.onclick=()=>{state.entries=C.restoreBulkEntries(state.entries,removed);save();render();t.remove();toast('已撤销批量删除')};
  t.append(label,undo);document.body.appendChild(t);setTimeout(()=>t.remove(),8000)};
 $('#bulkMealBtn').onclick=()=>{if(!_bulkSel.length)return;const meal=$('#bulkMeal').value;
  const n=new Set(_bulkSel.filter(id=>state.entries.some(e=>e.date===today&&e.id===id))).size; // 去重后准确条数
  state.entries=C.bulkChangeMeal(state.entries,_bulkSel,meal,undefined,today);_bulkSel=[];expandMeal(meal);save();render();toast(`已把 ${n} 条改到${meal}`)};
 $('#bulkCopy').onclick=()=>{const items=state.entries.filter(e=>e.date===today&&_bulkSel.includes(e.id));
  if(items.length)openCopyBar(items,`复制所选 ${items.length} 条`)};
 // iter200-162 批量倍率：只改选中今日条目克数（历史只读守卫），可撤销恢复原值
 const applyFactor=f=>{
  if(logReadonly()){toast('历史日期只读，返回今天再记录');return}
  if(!_bulkSel.length){toast('先勾选要改克数的条目');return}
  const v=+f;
  if(!Number.isFinite(v)||v<0.1||v>10){toast('倍率填 0.1–10');$('#bulkFactor')?.focus();return}
  const {entries,changed}=C.bulkScaleGrams(state.entries,_bulkSel,v,today);
  if(!changed.length){toast('没有可改的今日条目');return}
  state.entries=entries;save();render();
  showUndoToast(`已把 ${changed.length} 条克数 ×${v}`,
   ()=>{state.entries=C.restoreBulkGrams(state.entries,changed);save();render()},
   '已撤销倍率修改');};
 bar.querySelectorAll('[data-bulk-factor]').forEach(b=>b.onclick=()=>applyFactor(b.dataset.bulkFactor));
 $('#bulkFactorBtn').onclick=()=>applyFactor($('#bulkFactor').value);
 $('#bulkFactor').addEventListener('keydown',e=>{
  if(e.key==='Enter'){e.preventDefault();applyFactor(e.target.value)}});}
function render(){
 const x=computed(),remain=x.kcal-x.totals.kcal;document.title=`食衡 · 还可摄入 ${Math.max(0,Math.round(remain))} kcal`;
 const pd=periodData(x),pt=state.period.type==='today'?x.totals:pd.avg;
 const suf=C.periodMeanSuffix(state.period.type); // v129 今日无后缀/本周周均/本月月均/自定义日均，数值口径不变
 const sufWord=suf.replace(/[（）()]/g,''); // v136 指标卡标题旁放百分比，周期后缀移到副行避免窄屏截断
 const _sc=$('#score'),_scoreChanged=peekValue('score')!==x.score;
 if(x.score==null){_sc.textContent='—';resetValue('score');} // iter213 无记录/coverage<60 显示—，不显示20分
 else animateNumber(_sc,'score',x.score,{decimals:0});
 const _scNote=$('#scoreNote');if(_scNote)_scNote.textContent=!x.scaled.length?'今日暂无记录 · 透明公式 · 非临床诊断'
  :x.score==null?`数据覆盖率 ${Math.round(x.scoreDetail.coverage*100)}% · 数据不足 · 非临床诊断`
  :`数据覆盖率 ${Math.round(x.scoreDetail.coverage*100)}% · 透明公式 · 非临床诊断`;
 if(_scoreChanged&&x.score!=null){_sc.classList.remove('pulse');void _sc.offsetWidth;_sc.classList.add('pulse');}
 const _scBox=_sc.closest('.score'),_band=x.score==null?'none':x.score>=80?'good':x.score>=60?'mid':'low'; // build375 无记录/数据不足中性色，不画成差评分
 if(_scBox){_scBox.dataset.band=_band;_scBox.style.setProperty('--score-color',_band==='good'?'var(--green)':_band==='mid'?'var(--gold-strong)':_band==='low'?'var(--imb-1)':'var(--muted)');}
 $('#verdict').innerHTML=x.totals.kcal<1?'今日还没开始记录':remain>250?`还可摄入约 <span class="nowrap">${cu('verdictRemain',remain,0,0,true)} kcal</span>`:remain<-150?`今日已超出约 <span class="nowrap">${cu('verdictRemain',-remain,0,0,true)} kcal</span>`:'今日能量接近目标';
 const _known=k=>C.nutrientMissingState(x.totals,k)==='known'; // iter212 缺失不当0推荐
 const gaps=[];
 if(x.scaled.length&&_known('protein')&&x.totals.protein<x.targets.proteinG*.8)gaps.push('蛋白质');
 if(x.scaled.length&&_known('fiber')&&x.totals.fiber<x.targets.fiber*.8)gaps.push('膳食纤维');
 if(x.scaled.length&&(x.cat.vegetable||0)<300)gaps.push('蔬菜');
 if(x.scaled.length&&_known('calcium')&&x.totals.calcium<x.targets.calcium*.75)gaps.push('钙');
 if(x.scaled.length&&_known('iron')&&x.totals.iron<x.targets.iron*.75)gaps.push('铁');
 if(x.scaled.length&&_known('vitC')&&x.totals.vitC<x.targets.vitC*.75)gaps.push('维C');
 const _microMiss=['calcium','iron','vitC','potassium'].some(k=>C.nutrientMissingState(x.totals,k)!=='known'&&x.scaled.length);
 const _fmtTot=(k,v,u,dec=0,grp=false)=>{const st=C.nutrientMissingState(x.totals,k);
  return st==='all'||st==='empty'?`${k==='gl'?'GL':'<span class="nowrap">'+({sodium:'钠',sugar:'糖'}[k]||k)} —（${k==='gl'?'GI 未提供':'未提供'}）${k==='gl'?'':'</span>'}`
   :`<span class="nowrap">${{sodium:'钠',sugar:'糖',gl:'GL'}[k]} ${st==='partial'?'≥':''}${cu('verdict'+k[0].toUpperCase()+k.slice(1),v,dec,0,grp)} ${u}</span>`};
 $('#verdictSub').innerHTML=!x.scaled.length?'记下第一餐后，这里给出优先补什么与钠/糖/GL 概况。'
  :(x.totals.sodium>x.targets.sodium&&C.nutrientMissingState(x.totals,'sodium')!=='all'?`钠已超 <span class="nowrap">${formatNum(x.targets.sodium,0,true)} mg</span> 上限，下一餐清淡些。`:'')
  +(gaps.length?`优先补：${gaps.join('、')}。`:'主要缺口不明显，保持食物多样。')
  +`${_fmtTot('sodium',x.totals.sodium,'mg',0,true)}，${_fmtTot('sugar',x.totals.sugar,'g')}，${_fmtTot('gl',x.totals.gl,'')}。`
  +(_microMiss?'部分食物微量营养素数据不足，未纳入优先补判断。':'');
 syncNextAction(x,remain);
 const whtr=C.waistHeightRatio(x.p.waistCm,x.p.heightCm);
 const density=x.totals.grams?x.totals.kcal/x.totals.grams:0;
 tweenValue('scoreFill',x.score??0,{duration:450,onUpdate:v=>document.querySelector('.hero')?.style.setProperty('--p',v+'%')});
 const _ptState=k=>state.period.type==='today'?C.nutrientMissingState(x.totals,k)
  :!pd.recorded?'empty':(pt.coverageDays?.[k]===0?'all':(pt.missing?.[k]>0?'partial':'known')); // iter212 周期覆盖
 const _ptMissing={...(pt.missing||{})};
 if(state.period.type!=='today')Object.keys(pt.coverageDays||{}).forEach(k=>{if(pt.coverageDays[k]===0&&pd.recorded)_ptMissing[k]=pt.count});
 const _ptCount=state.period.type==='today'?x.scaled.length:pt.count;
 const _isPeriod=state.period.type!=='today';
 const _cover=k=>_isPeriod&&_ptState(k)==='partial'?` · 完整 ${pt.coverageDays?.[k]??0}/${pd.recorded} 天均值`:'';
 const _ge=k=>!_isPeriod&&_ptState(k)==='partial'?'≥':'';
 const _cardOpts=k=>({insufficient:_ptState(k)==='all',partial:_ptState(k)==='partial',period:_isPeriod});
 const _cards=[
  metric('BMI',x.b.toFixed(1),`${C.bmiClassChina(x.b)} · 健康上限 24`,x.b/24,(x.b>=18.5&&x.b<24)?'ok':'over',{key:'metricBmi',num:x.b,dec:1,unit:''},C.imbalanceBmi(x.b)),
  metric('腰高比',whtr.toFixed(2),'建议 < 0.50',whtr/0.5,whtr<0.5?'ok':'over',{key:'metricWhtr',num:whtr,dec:2,unit:''},C.imbalanceWhtr(whtr)),
  metric('基础代谢 BMR',Math.round(x.bmr)+' kcal','占每日总消耗',x.bmr/x.tdee,'ok',{key:'metricBmr',num:x.bmr,dec:0,unit:'kcal',group:true},C.imbalanceBmr(null,x.bmr)),
  metric('摄入能量',pt.kcal==null?'— kcal':Math.round(pt.kcal)+' kcal',`${sufWord?sufWord+' · ':''}${_cover('kcal')?_cover('kcal').slice(3)+' · ':''}目标 ${cu('metricIntakeTarget',x.kcal,0,0,true)} kcal · TDEE ${cu('metricTdee',x.tdee,0,0,true)}`,(pt.kcal||0)/x.kcal,pt.kcal!=null&&pt.kcal<=x.kcal?'ok':'over',{key:'intakeKcal',num:pt.kcal||0,dec:0,unit:'kcal',group:true},_ptState('kcal')==='all'||!_ptCount?null:C.imbalanceEnergy(x.kcal?(pt.kcal||0)/x.kcal:0),_cardOpts('kcal')),
  metric('蛋白质',pt.protein==null?'— g':_ge('protein')+pt.protein.toFixed(0)+' g',`${sufWord?sufWord+' · ':''}${_cover('protein')?_cover('protein').slice(3)+' · ':''}目标 ${cu('metricProteinTarget',x.targets.proteinG)} g`,(pt.protein||0)/x.targets.proteinG,pt.protein!=null&&pt.protein<=x.targets.proteinG*1.3?'ok':'over',{key:'metricProtein',num:pt.protein||0,dec:0,unit:'g'},_ptState('protein')==='all'||!_ptCount||(_ptState('protein')==='partial'&&C.imbalanceProtein(pt.protein,x.targets.proteinG)?.dir==='low')?null:C.imbalanceProtein(pt.protein||0,x.targets.proteinG),_cardOpts('protein')),
  metric('膳食纤维',pt.fiber==null?'— g':_ge('fiber')+pt.fiber.toFixed(1)+' g',`${sufWord?sufWord+' · ':''}${_cover('fiber')?_cover('fiber').slice(3)+' · ':''}目标 ${cu('metricFiberTarget',x.targets.fiber,1)} g`,(pt.fiber||0)/x.targets.fiber,'ok',{key:'metricFiber',num:pt.fiber||0,dec:1,unit:'g'},_ptState('fiber')==='all'||!_ptCount||(_ptState('fiber')==='partial'&&C.imbalanceFiber(pt.fiber,x.targets.fiber)?.dir==='low')?null:C.imbalanceFiber(pt.fiber||0,x.targets.fiber),_cardOpts('fiber')),
  metric('饮水',formatNum(x.waterMl,0,true)+' mL',`目标 ${cu('metricWaterTarget',x.targets.water,0,0,true)} mL${x.drinkWaterMl>0?` · 含饮品 ${formatNum(x.drinkWaterMl,0,true)} mL`:''}`,x.waterMl/x.targets.water,'ok',{key:'metricWater',num:x.waterMl,dec:0,unit:'mL',group:true},C.imbalanceWater(x.waterMl,x.targets.water)),
  metric('能量密度',density.toFixed(2)+' kcal/g','参考上限 1.5，越低越饱腹',density/1.5,density<=1.5?'ok':'over',{key:'metricDensity',num:density,dec:2,unit:'kcal/g'},C.imbalanceDensity(density))];
 $('#metricMain').innerHTML=[_cards[3],_cards[4],_cards[5],_cards[6]].join('');runMetricTweens($('#metricMain'));
 const _wc=$('#metricMain .metric:last-child');
 if(_wc){const _cup=cupMl();_wc.classList.add('water-card');_wc.title=`点卡片 +${_cup} mL 手动饮水；长按打开常喝快捷${x.drinkWaterMl>0?`（当前含饮品 ${x.drinkWaterMl} mL）`:''}`;_wc.style.cursor='pointer';_wc.setAttribute('role','group');_wc.setAttribute('aria-label',`饮水，今日 ${formatNum(x.waterMl,0,true)} 毫升${x.drinkWaterMl>0?`（含饮品 ${formatNum(x.drinkWaterMl,0,true)} 毫升）`:''}，目标 ${formatNum(x.targets.water,0)} 毫升；长按打开常喝快捷`);
  const _addWater=()=>{addWater();save();render();const nw=document.querySelector('#metricMain .metric:last-child');if(nw){const f=document.createElement('span');f.className='water-float';f.textContent=`+${_cup} mL`;nw.appendChild(f);setTimeout(()=>f.remove(),1150)}};
  let _waterPressTimer=null,_waterPressStart=null,_waterLongFired=false;
  const _clearWaterPress=()=>{if(_waterPressTimer){clearTimeout(_waterPressTimer);_waterPressTimer=null}_waterPressStart=null};
  _wc.addEventListener('pointerdown',e=>{
   if(e.pointerType==='mouse'&&e.button!==0)return;
   if(e.target.closest('.water-actions'))return;
   _clearWaterPress();_waterLongFired=false;_waterPressStart=[e.clientX,e.clientY];
   _waterPressTimer=setTimeout(()=>{
    _waterPressTimer=null;_waterPressStart=null;_waterLongFired=true;
    document.addEventListener('pointerup',()=>{setTimeout(()=>{_waterLongFired=false},350)},{once:true,capture:true});
    try{navigator.vibrate?.(15)}catch{}
    openWaterQuick();
   },520);
  });
  _wc.addEventListener('pointermove',e=>{
   if(!_waterPressTimer||!_waterPressStart)return;
   if(Math.hypot(e.clientX-_waterPressStart[0],e.clientY-_waterPressStart[1])>10)_clearWaterPress();
  });
  ['pointerup','pointercancel','pointerleave'].forEach(ev=>_wc.addEventListener(ev,_clearWaterPress));
  _wc.addEventListener('contextmenu',e=>e.preventDefault());
  _wc.onclick=e=>{if(e.target.closest('.water-actions'))return;if(_waterLongFired){_waterLongFired=false;return}_addWater();};
  const _wa=document.createElement('div');_wa.className='water-actions'; // build382 饮水卡底部独立 −/+ 按钮：不再与伪元素 +250 重叠
  const _wm=document.createElement('button');_wm.type='button';_wm.className='ghost small-btn water-minus'; // iter200-154 饮水撤销/减量：误点可回退，最低0，只改今日入账不改目标
  _wm.textContent=`−${_cup}`;_wm.title=`减少手动饮水 ${_cup} mL（饮品请编辑/删除对应记录）`;_wm.setAttribute('aria-label',`手动饮水减少 ${_cup} 毫升`);
  _wm.disabled=!(+state.profile.waterMl>0);
  _wm.onclick=e=>{e.stopPropagation();refreshToday();
   if(state.profile.waterDate!==today){state.profile.waterMl=0;state.profile.waterDate=today;save();render();toast('新的一天饮水已归零');return}
   const before=+state.profile.waterMl||0,after=Math.max(0,before-_cup);
   state.profile.waterMl=after;save();render();
   toast(after<before?`饮水 −${before-after} mL，今日共 ${after} mL`:'今日饮水已是 0 mL');};
  const _wp=document.createElement('button');_wp.type='button';_wp.className='ghost small-btn water-plus';
  _wp.textContent=`+${_cup}`;_wp.title=`增加 ${_cup} mL`;_wp.setAttribute('aria-label',`饮水增加 ${_cup} 毫升`);
  _wp.onclick=e=>{e.stopPropagation();_addWater();};
  _wa.append(_wm,_wp);_wc.appendChild(_wa);}
 bindNutrientQuickCard($('#metricMain .metric[data-metric="intakeKcal"]'),'energy',pt.kcal,x.kcal);
 bindNutrientQuickCard($('#metricMain .metric[data-metric="metricProtein"]'),'protein',pt.protein,x.targets.proteinG);
 bindNutrientQuickCard($('#metricMain .metric[data-metric="metricFiber"]'),'fiber',pt.fiber,x.targets.fiber);
 $('#metricSub').innerHTML=[_cards[0],_cards[1],_cards[2],_cards[7]].join('');runMetricTweens($('#metricSub'));
 const _pE=pt.kcal>0&&pt.protein!=null&&pt.carbs!=null&&pt.fat!=null?{protein:pt.protein*4/pt.kcal*100,carbs:pt.carbs*4/pt.kcal*100,fat:pt.fat*9/pt.kcal*100}:null;
 $('#nutrientBars').innerHTML=bars([
  ['能量',pt.kcal,x.kcal,'kcal','kcal',C.imbalanceEnergy(x.kcal?pt.kcal/x.kcal:0),null,0],
  ['蛋白质',pt.protein,x.targets.proteinG,'g','protein',C.imbalanceProtein(pt.protein,x.targets.proteinG),null,0],
  ['碳水',pt.carbs,x.targets.carbG,'g','carbs',pt.kcal<1?null:C.imbalanceRatio(x.targets.carbG?pt.carbs/x.targets.carbG:null),null,0],
  ['脂肪',pt.fat,x.targets.fatG,'g','fat',pt.kcal<1?null:C.imbalanceRatio(x.targets.fatG?pt.fat/x.targets.fatG:null),null,0],
  ['纤维',pt.fiber,x.targets.fiber,'g','fiber',C.imbalanceFiber(pt.fiber,x.targets.fiber),null,1],
  ['钙',pt.calcium,x.targets.calcium,'mg','calcium',C.imbalanceCalcium(pt.calcium,x.targets.calcium),null,0],
  ['铁',pt.iron,x.targets.iron,'mg','iron',C.imbalanceIron(pt.iron,{sex:x.p.sex,target:x.targets.iron}),null,1],
  ['维生素C',pt.vitC,x.targets.vitC,'mg','vitC',C.imbalanceVitC(pt.vitC),null,0],
  ['钾',pt.potassium,x.targets.potassium,'mg','potassium',C.imbalancePotassium(pt.potassium,x.targets.potassium),null,0],
  ['钠（上限）',pt.sodium,x.targets.sodium,'mg','sodium',C.imbalanceSodium(pt.sodium,x.targets.sodium),null,0],
  ['糖（控制）',pt.sugar,x.targets.sugar,'g','sugar',C.imbalanceSugar(pt.sugar,x.targets.sugar),null,0]],_ptMissing,'nutrient',_ptCount,{period:_isPeriod,coverageDays:pt.coverageDays,recordedDays:pd.recorded});
 const _pc=state.period.type==='today'?x.cat:pd.catAvg;
 $('#pagoda').innerHTML=(!(pt.kcal>=1)?'<p class="muted small">该周期还没记录，记一餐后这里对照膳食宝塔推荐量。</p>':'')
  +bars(Object.entries(C.PAGODA_RANGE).map(([k,[lo,hi]])=>[CATEGORY_LABEL[k],_pc[k]||0,(lo+hi)/2,'g',k,
    !(pt.kcal>=1)?null:C.imbalanceRange(_pc[k]||0,lo,hi),`${lo}–${hi}`]),{},'pagoda');
 const _nn=$('#nutrientNote');if(_nn)_nn.textContent=pd.label+suf+' / 目标 · 糖为总糖近似'+(_isPeriod?' · 周期均值只平均该营养素完整记录日，缺值日已排除':''); // build375
 const _dn=$('#driNote');if(_dn)_dn.textContent=`当前目标：能量 ${formatNum(x.kcal,0,true)} kcal · 蛋白 ${Math.round(x.targets.proteinG)} g · 钙 ${x.targets.calcium} mg · 铁 ${x.targets.iron} mg · 饮水 ${formatNum(x.targets.water,0,true)} mL。依据：${x.targets.dri?.source||'中国居民膳食营养素参考摄入量（2023版）'}；个体差异请以医生/营养师建议为准。`;
 renderExportPreview();renderTemplates();renderPhotoHistory();renderBulkBar();renderQuickFoods();renderDrinks();
 const _wci=$('#waterCupInput');if(_wci&&document.activeElement!==_wci)_wci.value=cupMl();
 const _fgw=$('#firstGuideWater');if(_fgw)_fgw.textContent=`点饮水卡 +${cupMl()} mL · 长按常喝快捷`;
 const _pn=$('#pagodaNote');if(_pn)_pn.textContent=pd.label+suf+'食物类别克数';
 const _vd=_logDate||today,_ro=_vd!==today; // iter200-132/133 历史日期只读
 const _viewScaled=_ro?state.entries.filter(e=>e.date===_vd).map(e=>({...C.scaleFood(foodById(e.foodId),e.grams),meal:e.meal,foodId:e.foodId,id:e.id})):x.scaled;
 const _viewTotals=_ro?C.sumEntries(_viewScaled):x.totals;
 const _et=$('#entryTitle');if(_et)_et.textContent=_ro?`${_vd} 记录（只读）`:'今日已记';
 const _ld=$('#logDate');if(_ld){_ld.max=today;if(document.activeElement!==_ld)_ld.value=_vd;
  const _shift=n=>{const d=new Date(_vd+'T00:00:00');d.setDate(d.getDate()+n);const v=localDate(d);_logDate=v>=today?null:v;_bulkMode=false;_bulkSel=[];_editId=null;render()};
  $('#logPrevDay').onclick=()=>_shift(-1);$('#logNextDay').onclick=()=>_shift(1);
  $('#logNextDay').disabled=!_ro;$('#logBackToday').hidden=!_ro;
  $('#logBackToday').onclick=()=>{_logDate=null;render()};
  _ld.onchange=()=>{const v=_ld.value;_logDate=!v||v>=today?null:v;_bulkMode=false;_bulkSel=[];_editId=null;render()};
  const _dayReal=_ro?state.entries.filter(e=>e.date===_vd&&!e.demo).length:0;
  const _dayAll=_ro?state.entries.filter(e=>e.date===_vd).length:0;
  const _cd=$('#logCopyDay'); // iter200-152 历史复制整天到今日：空/全演示禁用并给原因
  if(_cd){_cd.hidden=!_ro;_cd.disabled=!_dayReal;
   _cd.textContent=_dayReal?`复制整天到今日（${_dayReal} 条）`:'复制整天到今日';
   _cd.title=_dayReal?'把这天的真实记录只追加复制到今天（可撤销）':_dayAll?'这天只有演示记录，演示不复制':'这天没有记录可复制';
   _cd.onclick=()=>{ // iter200-153 只追加到今天、不覆盖不改历史、全部新 id、不带 demo，toast 可撤销
    const added=C.copyDayToDate(state.entries,_vd,today);
    if(!added.length){toast(_dayAll?'这天只有演示记录，演示不复制':'这天没有记录可复制');return}
    state.entries.push(...added);added.forEach(e=>expandMeal(e.meal));
    save();render();showCopyUndo(added,today);};}
  $('#logDateNote').textContent=_ro?('历史日期只读，不可编辑/删除/加入'+(_dayReal?'':_dayAll?'；只有演示记录，不可复制整天':'；当天无记录，不可复制整天')):'';
  document.querySelectorAll('.log-module').forEach(m=>{
   if(_ro){m.hidden=m.dataset.logModule!=='entries';return}
   if(m.id==='logPhotoSection'){m.hidden=!document.body.classList.contains('ns-show-photo');return}
   if(m.id==='logToolsSection'){m.hidden=!document.body.classList.contains('ns-show-tools');return}
   m.hidden=false;
  }); // build390 历史只读只留 entries；拍照与工具默认收起，由记录页快捷入口打开
  const _ltd=$('#logTopDate');if(_ltd)_ltd.textContent=_ro?_vd:'今天 · '+today.slice(5).replace('-','/');
  document.body.classList.toggle('ns-log-readonly',_ro);
  if(_ro&&document.body.classList.contains('ns-drawer-open'))nsCloseFoodDrawer();
  const _bt0=$('#bulkToggle');if(_bt0)_bt0.hidden=_ro;
  const _tb=$('#tplBlock');if(_tb)_tb.hidden=_ro;
  if(_ro){const _bb=$('#bulkBar');if(_bb)_bb.hidden=true;const _cb=$('#copyBar');if(_cb)_cb.hidden=true;}}
 const _meals=['早餐','午餐','晚餐','加餐',...new Set(_viewScaled.map(e=>e.meal).filter(m=>!['早餐','午餐','晚餐','加餐'].includes(m)))];
 const _ef=_bulkMode?'':_entryFilter.trim(); // iter200-143 批量模式禁用筛选
 const _shownIdx=new Set(C.filterEntriesByName(_viewScaled.map((e,i)=>({name:e.name,zh:foodById(e.foodId).zh,foodId:e.foodId,i})),_ef).map(o=>o.i));
 const _efc=$('#entryFilterCount');if(_efc)_efc.textContent=_ef?`显示 ${_shownIdx.size} / 共 ${_viewScaled.length} 条（小计与总热量按当日全部记录）`:'';
 const _efi=$('#entryFilter');if(_efi){_efi.disabled=_bulkMode;if(document.activeElement!==_efi&&_efi.value!==_entryFilter)_efi.value=_entryFilter;}
 const _efb=$('#entryFilterClear');if(_efb)_efb.hidden=!_entryFilter;
 $('#entryList').innerHTML=(_ef&&!_shownIdx.size?`<li class="empty-state" id="entryFilterEmpty" role="status">没有匹配「${esc(_ef)}」的条目，清空筛选看全部。</li>`:'')+_meals.map(m=>{const items=_viewScaled.map((e,i)=>({e,i})).filter(o=>o.e.meal===m);
   if(!items.length)return ''; // iter200-151 筛选时行/餐头保留 DOM 只 hidden，本地筛选可恢复不需整页 render
   const sub=items.reduce((a,o)=>a+(o.e.kcal||0),0),_subMiss=items.some(o=>o.e.kcal==null);
   const _mp=items.reduce((a,o)=>a+(o.e.protein||0),0),_mc=items.reduce((a,o)=>a+(o.e.carbs||0),0),_mf=items.reduce((a,o)=>a+(o.e.fat||0),0); // iter200-129 餐次宏量小计（条目和，不重算口径）
   const _mcol=!!mealCollapsed()[m];
   return `<li class="meal-head"${_ef&&!items.some(o=>_shownIdx.has(o.i))?' hidden':''}><button type="button" class="meal-toggle" data-meal-toggle="${m}" aria-expanded="${!_mcol}" aria-label="${_mcol?'展开':'收起'}${m}记录"><span aria-hidden="true">${_mcol?'▸':'▾'}</span> ${m} <span class="muted small">蛋白 ${cu('meal-p-'+m,_mp)}g · 碳水 ${cu('meal-c-'+m,_mc)}g · 脂肪 ${cu('meal-f-'+m,_mf)}g</span></button><span>${_subMiss?'≥':''}${cu('meal-sub-'+m,sub)} <span class="unit">kcal</span> ${_ro?'':`<button data-copy-meal="${m}" class="ghost" aria-label="复制${m}到其他日期">复制整餐</button>`}</span></li>`+
     items.map(({e,i})=>{const occ=_viewScaled.slice(0,i).filter(o=>o.foodId===e.foodId&&o.meal===e.meal).length;
      const ek=`entry-${e.meal}-${e.foodId}-${occ}`,_gd=Number.isInteger(e.grams)?0:1,_eu=foodById(e.foodId).volumeMl?'mL':'g';
      return `<li data-entry-idx="${i}" data-food-id="${esc(e.foodId)}" data-meal-row="${m}" data-filter-text="${esc((e.name+' '+(foodById(e.foodId).zh||'')+' '+e.foodId).toLowerCase())}"${_mcol||!_shownIdx.has(i)?' hidden':''}>${_bulkMode?`<label class="bulk-check"><input type="checkbox" data-bulk-sel="${esc(e.id||'')}" ${_bulkSel.includes(e.id)?'checked':''} aria-label="选择 ${esc(e.name)}"></label>`:''}<span class="en-name">${esc(e.name)} <span class="en-grams">${cu(ek+'-g',e.grams,_gd)}${_eu}</span></span><span class="en-kcal">${cun(ek+'-kcal',e.kcal,0)} <span class="unit">kcal</span> ${_ro?'':`<button data-edit="${esc(e.id||'')}" class="ghost" aria-label="编辑 ${esc(e.name)} 份量餐次">编辑</button> <button data-copy="${i}" class="ghost" aria-label="复制 ${esc(e.name)} 到其他日期">复制</button> <button data-del="${i}" class="ghost" aria-label="删除 ${esc(e.name)}" title="删除（可撤销）">删除</button>`}</span>${_editId===e.id?`<span class="entry-editor"><label>${_eu==='mL'?'毫升':'克数'}<input type="number" class="edit-grams" min="1" max="5000" value="${e.grams}" aria-label="${_eu==='mL'?'毫升':'克数'}"></label><label>餐次<select class="edit-meal" aria-label="餐次">${['早餐','午餐','晚餐','加餐'].map(m=>`<option${m===e.meal?' selected':''}>${m}</option>`).join('')}</select></label><button type="button" class="ghost small-btn edit-save">保存</button><button type="button" class="ghost small-btn edit-cancel">取消</button></span>`:''}</li>`}).join('')}).join('')||(_ef?'':`<li class="empty-state">${_ro?_vd+' 暂无记录。':'今日暂无记录——上方搜食物加入，或用快速估量一键记。'}</li>`);
 const _es=$('#entrySummary');if(_es)_es.innerHTML=_viewScaled.length?`· ${cu('entryCount',_viewScaled.length)} 项 · 共 ${_viewTotals.missing.kcal?'≥':''}${cu('entryTotalKcal',_viewTotals.kcal,0,0,true)} kcal`:'';
 document.querySelectorAll('[data-del]').forEach(btn=>btn.onclick=()=>{const todays=state.entries.filter(e=>e.date===today);const target=todays[+btn.dataset.del];state.entries.splice(state.entries.indexOf(target),1);save();render()});
 document.querySelectorAll('[data-copy]').forEach(btn=>btn.onclick=()=>{const todays=state.entries.filter(e=>e.date===today);const t=todays[+btn.dataset.copy];if(t)openCopyBar([t],`复制「${foodById(t.foodId).name}」`)});
 document.querySelectorAll('[data-edit]').forEach(btn=>btn.onclick=()=>{_editId=btn.dataset.edit;render();
   document.querySelector('.entry-editor .edit-grams')?.focus();document.querySelector('.entry-editor .edit-grams')?.select();});
 const _ed=document.querySelector('.entry-editor');
 if(_ed){const saveEdit=()=>{const prev=state.entries.find(e=>e.id===_editId);if(!prev)return;
   const grams=+_ed.querySelector('.edit-grams').value,meal=_ed.querySelector('.edit-meal').value;
   const out=C.editEntry(state.entries,_editId,{grams,meal});
   if(out===state.entries){toast('克数需 1–5000，餐次选四餐之一');return}
   const before={grams:prev.grams,meal:prev.meal},id=_editId;
   state.entries=out;_editId=null;expandMeal(meal);save();render();
   document.querySelector('#undoToast')?.remove();
   const t=document.createElement('div');t.id='undoToast';t.setAttribute('aria-live','polite');
   const label=document.createElement('span');label.textContent=`已改为 ${Math.round(grams*10)/10}g · ${meal}`; // iter200-131 与 editEntry 同一四舍五入值
   const undo=document.createElement('button');undo.textContent='撤销';
   undo.onclick=()=>{state.entries=C.editEntry(state.entries,id,before);save();render();t.remove();toast('已撤销编辑')};
   t.append(label,undo);document.body.appendChild(t);setTimeout(()=>t.remove(),8000)};
  _ed.querySelector('.edit-save').onclick=saveEdit;
  _ed.querySelector('.edit-cancel').onclick=()=>{const id=_editId;_editId=null;render();document.querySelector(`[data-edit="${id}"]`)?.focus()}; // iter200-124 焦点回编辑钮
  _ed.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();e.stopPropagation();saveEdit()}
   else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();const id=_editId;_editId=null;render();document.querySelector(`[data-edit="${id}"]`)?.focus();toast('已取消编辑')}});}
 document.querySelectorAll('[data-meal-toggle]').forEach(btn=>btn.onclick=()=>{ // iter200-139 餐头折叠/展开记忆
  const o=mealCollapsed();o[btn.dataset.mealToggle]=!o[btn.dataset.mealToggle];
  lsSet('nutriscope-meal-collapsed-v1',JSON.stringify(o));render();
  document.querySelector(`[data-meal-toggle="${btn.dataset.mealToggle}"]`)?.focus();});
 document.querySelectorAll('[data-copy-meal]').forEach(btn=>btn.onclick=()=>{const items=state.entries.filter(e=>e.date===today&&e.meal===btn.dataset.copyMeal);if(items.length)openCopyBar(items,`复制${btn.dataset.copyMeal}整餐 ${items.length} 条`)});

 const _bt=$('#bulkToggle');if(_bt){_bt.textContent=_bulkMode?'退出批量':'批量编辑';_bt.setAttribute('aria-pressed',String(_bulkMode));
  _bt.onclick=e=>{e.stopPropagation();_bulkMode=!_bulkMode;if(_bulkMode){_entryFilter='';const _f=$('#entryFilter');if(_f)_f.value=''}if(!_bulkMode)_bulkSel=[];render()};} // iter200-143 进批量清空并禁用筛选
 if(_bulkMode&&!_bulkEscBound){_bulkEscBound=1;document.addEventListener('keydown',e=>{
   // iter200-122 Esc：checkbox/按钮/批量条控件也可退出并回焦；文本输入保留自身 Esc
   const ae=document.activeElement,isText=ae&&(ae.tagName==='TEXTAREA'||
    (ae.tagName==='INPUT'&&!['checkbox','radio','button','submit'].includes(ae.type)));
   if(e.key==='Escape'&&_bulkMode&&!isText){
    _bulkMode=false;_bulkSel=[];render();$('#bulkToggle')?.focus();}});}
 document.querySelectorAll('[data-bulk-sel]').forEach(cb=>cb.onchange=()=>{_bulkSel=C.toggleBulkSelect(_bulkSel,cb.dataset.bulkSel);renderBulkBar()}); const _recipeAvoided=r=>r.items.some(([id])=>avoided(foodById(id)));
 const _rankedAll=allRecipes().filter(r=>r.items&&r.items.length&&!_recipeAvoided(r)).map(r=>{const n=recipeNutrition(r);let s=0;
   const _kn=k=>C.nutrientMissingState(x.totals,k)==='known'; // iter212 缺失不驱动推荐加权
   if(_kn('protein')&&x.totals.protein<x.targets.proteinG)s+=Math.min(30,n.protein||0); if(_kn('fiber')&&x.totals.fiber<x.targets.fiber)s+=n.fiber*2; if(_kn('calcium')&&x.totals.calcium<x.targets.calcium)s+=(n.calcium||0)/20;
   if(remain>0&&n.kcal>remain)s-=20; return {r,n,s}}).sort((a,b)=>b.s-a.s);
 const ranked=recipePick3(_rankedAll);
 $('#recipes').innerHTML=ranked.length?ranked.map(({r,n})=>recipeCardHtml(r,n,{prefix:'recipe'})).join(''):'<p class="empty-state" role="status">忌口把内置食谱都避开了——放宽忌口（设置里改），或用下方目标推荐手动搭配。</p>'; // iter200-191 原为空白无空态
 const _rpn=$('#recipePoolNote');if(_rpn)_rpn.textContent=ranked.length?`共 ${_rankedAll.length} 道可选 · 随机 3 道`:'暂无可选食谱';
 const _rrb=$('#recipeRandom');if(_rrb)_rrb.onclick=()=>{refreshRecipeBatch();render();toast('已随机换一批食谱');};
 bindRecipeActions($('#recipes'));renderRecipeFavRecent();renderMyRecipes();renderAllRecipes();
 const form=$('#profileForm');if(!form.contains(document.activeElement))Object.entries(x.p).forEach(([k,v])=>{if(form.elements[k])form.elements[k].value=v});
 renderMineSummary(x);renderFavPinManage();renderDataOverview();renderBackupReminder();renderStreaks();renderWeightGoalProgress();renderHealthPanel();
 renderCustom(x);
 $('#chartTitle').textContent=pd.label+'能量';
 const note=$('#periodNote');if(note)note.innerHTML=`${cu('periodDays',pd.days)} 天 · 有记录 ${cu('periodRecorded',pd.recorded)} 天（含演示记录，可在「我的」清除）`;
 // 能量环进度+柱状图 600ms easeOutQuart 同步启动；环中心数字 450ms easeOutCubic 续接补间。
 // 图表数据签名没变时不重播（普通 render 不闪），值变/切周期/首次加载才播。
 const _chartSig=[state.period.type,Math.round(pt.kcal),Math.round(pt.protein),Math.round(pt.carbs),Math.round(pt.fat),
  pd.series.map(d=>Math.round(d.v)).join(',')].join('|');
 // v147 今日页隐藏时不空转能量环/柱状图 600ms 重绘；留旧签名，切回今日页时再补播一次可见动画
 const _todayShown=!$('#weekChart')||typeof $('#weekChart').getClientRects!=='function'||$('#weekChart').getClientRects().length>0;
 if(!_todayShown){
 }else if(_chartSig!==render._chartSig&&!reducedMotion()){
  render._chartSig=_chartSig;let _prog=0,_center=peekValue('ringKcal')??0;
  const _draw=()=>{drawWeek(x,pd,_prog);drawMacro(x,pt,_prog,_center);};
  tweenValue('ringKcal',pt.kcal,{duration:450,onUpdate:v=>{_center=v;_draw();}});
  // 进度每次从 0 扫到 1：先清旧记录再补间（数字本身仍从当前显示值续接）
  resetValue('chartProg',0);
  tweenValue('chartProg',1,{duration:600,ease:easeOutQuart,
   onUpdate:v=>{_prog=v;_draw();}});
 }else{render._chartSig=_chartSig;
  if(!isAnimating('chartProg')){ // 扫过动画进行中且数据没变：不打断、不跳终帧
   tweenValue('ringKcal',pt.kcal,{duration:450,
    onUpdate:v=>drawMacro(x,pt,1,v)});
   drawWeek(x,pd);}}
 if(refreshExtras)refreshExtras();
 // v147 「我的」隐藏时不重建 28 天热力图 / 重绘趋势画布；切到「我的」由 setTab→render 立即补齐
 const _mineShown=!$('#heat28')||typeof $('#heat28').getClientRects!=='function'||$('#heat28').getClientRects().length>0;
 if(_mineShown)render28(x);
 bindCountups(document); // v119/v147：仅给当前可见的 data-cu 数字/进度条绑定补间
}
state.favorites=state.favorites||[];state.avoid=state.avoid||[];
function avoided(f){return state.avoid.some(a=>a&&(f.name.includes(a)||(f.zh||'').includes(a)))}
function defaultLogFoods(limit=6){
 const log=state.entries||[],hist=new Map();
 log.forEach((e,i)=>{if(!e.foodId)return;const o=hist.get(e.foodId)||{n:0,last:-1};o.n++;o.last=i;hist.set(e.foodId,o)});
 const ok=id=>(ALL_FOODS.some(f=>f.id===id)||state.customFoods.some(f=>f.id===id))&&!avoided(foodById(id)); // iter200-131 失效置顶/收藏显式跳过，不显示已删除食物
 const fav=(state.favorites||[]).filter(ok);
 const recent=[...hist.entries()].filter(([id])=>ok(id))
  .sort((a,b)=>{const na=a[1].n*2+a[1].last/Math.max(1,log.length),nb=b[1].n*2+b[1].last/Math.max(1,log.length);return nb-na})
  .map(([id])=>id);
 const out=[];const add=id=>{if(out.length<limit&&id&&ok(id)&&!out.includes(id))out.push(id)};
 foodPins().forEach(add);fav.slice(0,2).forEach(add);recent.forEach(add); // 置顶优先于收藏/最近
 if(out.length<limit){ALL_FOODS.filter(f=>!avoided(f)).sort((a,b)=>(a._rank??1)-(b._rank??1)||a.name.length-b.name.length).forEach(f=>add(f.id));}
 const label=foodPins().length?'置顶与常吃':fav.length&&recent.length?'收藏与最近常吃':fav.length?'收藏食物':recent.length?'最近常吃':'常吃推荐';
 return{list:out.map(foodById).filter(Boolean),label};
}
// iter200-168 常吃快捷栏：置顶顺序>收藏>最近（真实记录最近出现），6 chip，
// 点选只选中+份量记忆回填并滚到克数餐次，不自动加入；无项不显示
function renderQuickFoods(){
 const box=$('#quickFoods');if(!box)return;
 const lastIdx=new Map();
 (state.entries||[]).forEach((e,i)=>{if(e.foodId&&!e.demo)lastIdx.set(e.foodId,i)});
 const recent=[...lastIdx.entries()].sort((a,b)=>b[1]-a[1]).map(([id])=>id);
 const exists=id=>(ALL_FOODS.some(f=>f.id===id)||state.customFoods.some(f=>f.id===id))&&!avoided(foodById(id));
 const ids=C.quickFoodIds({pins:foodPins(),favorites:state.favorites||[],recent,exists,limit:6});
 box.hidden=!ids.length;
 if(!ids.length){box.innerHTML='';return}
 const pins=foodPins();
 box.innerHTML='<span class="quick-label ns-quick-label" aria-hidden="true">常吃</span>'+ids.map(id=>{
  const f=foodById(id),mark=pins.includes(id)?'📌 ':state.favorites.includes(id)?'★ ':'';
  const kc=f.kcal==null?'—':Math.round(f.kcal*100/100);
  return `<button type="button" class="ghost quick-chip ns-quick-card" data-quick-food="${esc(id)}" aria-pressed="${id===selectedFoodId}" aria-label="常吃 ${esc(f.name)}，点选后填克数餐次">${foodThumbHtml(f,'ns-thumb-q')}<span class="ns-qc-body"><b class="ns-qc-name">${mark}${esc(f.shortName||f.name)}</b><span class="ns-qc-kcal">${kc} kcal/100${f.volumeMl?'mL':'g'}</span></span></button>`}).join('');
 box.querySelectorAll('[data-quick-food]').forEach(b=>b.onclick=()=>{
  if(logReadonly()){toast('历史日期只读，返回今天再记录');return}
  if(_selectFoodRef)_selectFoodRef(b.dataset.quickFood); // 份量记忆在 selectFood 内回填
  if(typeof syncGramPresets==='function')syncGramPresets();
  renderQuickFoods();
  setTimeout(()=>{const gi=$('#foodGrams');
   gi?.scrollIntoView({behavior:reducedMotion()?'auto':'smooth',block:'center'});
   try{gi?.focus({preventScroll:true});gi?.select?.()}catch{}},80);});}
let _drinkType='all',_drinkQuery='';
const DRINK_QUICK_IDS=['nfsq-water-550','mizone-classic-lime-600','alien-lime-600','pocari-500','gatorade-orange-600','dongpeng-bushuila-grapefruit-555','jianjiao-isotonic-pomelo-550','cestbon-magic-lemon-500'];
function drinkMetaText(f){
 const bn=bottleNutrition({...f,vol:f.volumeMl});
 const n=(v,small=1)=>{if(v==null)return'';const a=Math.abs(v);const d=v===0?0:a<1?small:(a<10&&!Number.isInteger(v)?1:0);return formatNum(v,d)};
 const parts=[];
 if(f.drinkType==='water'){
  if((bn.calcium||0)>0||(bn.magnesium||0)>0){
   if((bn.calcium||0)>0)parts.push(`钙 ${n(bn.calcium,2)}mg`);
   if((bn.magnesium||0)>0)parts.push(`镁 ${n(bn.magnesium,2)}mg`);
   if((bn.sodium||0)>0)parts.push(`钠 ${n(bn.sodium,2)}mg`);
  }else parts.push('钠 0mg · 0糖0卡');
 }else if(f.drinkType==='electrolyte'||f.drinkType==='sport'){
  if(bn.sodium!=null)parts.push(`钠 ${n(bn.sodium,2)}mg`);
  if(bn.potassium!=null&&bn.potassium>0)parts.push(`钾 ${n(bn.potassium,2)}mg`);
  if(bn.zinc!=null&&bn.zinc>0)parts.push(`锌 ${n(bn.zinc,2)}mg`);
  if(f.electrolytes)parts.push(`电解质≥${f.electrolytes}mg/瓶`);
 }else if(f.drinkType==='vitamin'){
  if(bn.vitC!=null&&bn.vitC>0)parts.push(`维C ${n(bn.vitC)}mg`);
  if(bn.sodium!=null)parts.push(`钠 ${n(bn.sodium,2)}mg`);
  if(bn.sugar!=null&&bn.sugar>0)parts.push(`糖 ${n(bn.sugar,1)}g`);
 }else if(f.drinkType==='energy'){
  if(bn.taurine!=null&&bn.taurine>0)parts.push(`牛磺酸 ${n(bn.taurine,1)}mg`);
  if(bn.sodium!=null)parts.push(`钠 ${n(bn.sodium,2)}mg`);
  if(bn.sugar!=null&&bn.sugar>0)parts.push(`糖 ${n(bn.sugar,1)}g`);
 }else if(f.drinkType==='coconut'){
  if(bn.potassium!=null)parts.push(`钾 ${n(bn.potassium)}mg`);
  if(bn.vitC!=null)parts.push(`维C ${n(bn.vitC)}mg`);
  if(bn.sodium!=null)parts.push(`钠 ${n(bn.sodium,2)}mg`);
 }else if(f.drinkType==='soda'){
  parts.push(`钠 ${n(bn.sodium,2)}mg · 0糖0卡`);
 }
 if(f.drinkType!=='water'&&f.drinkType!=='electrolyte'&&f.drinkType!=='sport'&&f.drinkType!=='vitamin'&&f.drinkType!=='energy'&&f.drinkType!=='coconut'&&f.drinkType!=='soda'){
  if(bn.sodium!=null)parts.push(`钠 ${n(bn.sodium,2)}mg`);
 }
 return parts.join(' · ')||'0 kcal';
}
function drinkCardHtml(f){
 const bn=bottleNutrition({...f,vol:f.volumeMl});
 const kcal=Math.round(bn.kcal);
 return `<button type="button" class="drink-card ns-drink-card" data-drink-add="${esc(f.id)}" aria-label="记录一瓶 ${esc(f.name)} ${f.volumeMl}毫升，同时计入饮水 ${f.volumeMl}毫升">
  ${foodThumbHtml(f,'ns-thumb-d')}
  <span class="dc-body"><span class="dc-top"><span class="dc-brand">${esc(f.brandName||'')}</span><span class="dc-kcal">${kcal} kcal</span></span>
  <b class="dc-name">${esc(f.shortName||f.name)}</b>
  <span class="dc-meta">${esc(drinkMetaText(f))}</span>
  <span class="dc-action">＋1 瓶 · 水 +${f.volumeMl} mL</span></span>
 </button>`;
}
function renderDrinkList(){
 const box=$('#drinkList');if(!box)return;
 const q=_drinkQuery;
 const hits=DRINK_FOODS.filter(f=>(_drinkType==='all'||f.drinkType===_drinkType)&&(!q||(f.name+' '+f.zh+' '+f.brandName+' '+f.shortName).toLowerCase().includes(q)));
 box.innerHTML=hits.length?hits.map(drinkCardHtml).join(''):`<p class="empty-state">没找到匹配的瓶装水/饮品，换个品牌名或口味试试。</p>`;
 const lc=$('#drinkListCount');if(lc)lc.textContent=hits.length===DRINK_FOODS.length?`共 ${hits.length} 款`:`筛出 ${hits.length} / ${DRINK_FOODS.length} 款`;
}
function renderDrinks(){
 const quick=$('#drinkQuick'),chips=$('#drinkTypeChips');if(!quick)return;
 const total=DRINK_FOODS.length;
 const cnt=$('#drinkCount');if(cnt)cnt.textContent=`共 ${total} 款`;
 const ac=$('#drinkAllCount');if(ac)ac.textContent=`（${total} 款）`;
 quick.innerHTML=DRINK_QUICK_IDS.map(id=>{const f=DRINK_FOODS.find(x=>x.id===id);return f?drinkCardHtml(f):''}).join('');
 if(chips){
  const types=['all',...Object.keys(DRINK_TYPES)];
  chips.innerHTML=types.map(t=>{const n=t==='all'?total:DRINK_FOODS.filter(f=>f.drinkType===t).length;
   return `<button type="button" data-drink-type="${t}" aria-pressed="${_drinkType===t}">${t==='all'?'全部':DRINK_TYPES[t]} ${n}</button>`}).join('');
 }
 renderDrinkList();
}
function addDrinkFood(id){
 if(logReadonly()){toast('历史日期只读，返回今天再记录');return}
 const f=foodById(id);
 if(!f||!f.hydrate||!f.volumeMl){toast('未找到该饮品');return}
 if(avoided(f)){toast('「'+f.name+'」在你的忌口里，未加入');return}
 const grams=Math.min(5000,Math.max(1,Math.round(f.volumeMl)));
 const meal=$('#drinkMeal')?.value||'加餐';
 state.entries.push({id:C.newEntryId(),foodId:id,grams,meal,date:today});
 expandMeal(meal);save();render();
 const kcal=Math.round((f.kcal||0)*grams/100);
 toast(`已记 ${f.name} ${grams}mL · 饮水 +${grams} mL`);
 const fb=$('#drinkFeedback');if(fb)fb.textContent=`已记：${f.name} ${grams} mL · 约 ${kcal} kcal · 饮水已自动 +${grams} mL${f.electrolytes?` · 每瓶电解质≥${f.electrolytes}mg`:''}`;
}
if($('#drinksPanel')){
 $('#drinksPanel').addEventListener('input',e=>{if(e.target.id==='drinkSearch'){_drinkQuery=e.target.value.trim().toLowerCase();renderDrinkList();}});
 $('#drinksPanel').addEventListener('click',e=>{
  const chip=e.target.closest('[data-drink-type]');if(chip){_drinkType=chip.dataset.drinkType;renderDrinks();return}
  const add=e.target.closest('[data-drink-add]');if(add){e.preventDefault();addDrinkFood(add.dataset.drinkAdd);}
 });
}
// build386：长按今日页饮水卡打开「常喝快捷」弹窗（最常喝的瓶装水优先，未录过用常备水补足；点卡片记一瓶，点杯量只加饮水）
const WATER_FALLBACK_IDS=['nfsq-water-550','cestbon-pure-555','ganten-570','wahaha-pure-596','evian-500','nfsq-water-1500'];
let _waterQuickPrevFocus=null,_waterQuickHideT=null;
function waterQuickItems(){
 const ranked=waterRanking(state.entries,DRINK_FOODS,{limit:6}).map(x=>({id:x.id,count:x.count}));
 for(const id of WATER_FALLBACK_IDS){if(ranked.length>=6)break;if(!ranked.some(x=>x.id===id)&&DRINK_FOODS.some(f=>f.id===id))ranked.push({id,count:0});}
 return ranked;
}
function renderWaterQuickList(){
 const box=$('#waterQuickList');if(!box)return;
 const items=waterQuickItems();
 box.innerHTML=items.map(({id,count})=>{
  const f=DRINK_FOODS.find(x=>x.id===id);if(!f||!f.volumeMl)return '';
  return `<button type="button" class="water-quick-item ns-quick-modal-item" data-water-quick-add="${esc(f.id)}" aria-label="记录一瓶 ${esc(f.name)} ${f.volumeMl}毫升，今日饮水加 ${f.volumeMl}毫升">
   ${foodThumbHtml(f,'ns-thumb-wq')}
   <span class="wq-main"><span class="wq-brand">${esc(f.brandName||'')}</span><b class="wq-name">${esc(f.shortName||f.name)}</b></span>
   <span class="wq-meta">${count>0?`已记 ${count} 次 · `:'常备 · '}${esc(drinkMetaText(f))}</span>
   <span class="wq-add">＋${f.volumeMl} mL</span>
  </button>`;
 }).join('');
}
function updateWaterQuickStatus(msg){
 const el=$('#waterQuickStatus');if(!el)return;
 if(msg){el.textContent=msg;return}
 const x=computed();
 el.textContent=`今日饮水 ${formatNum(x.waterMl,0,true)} mL${x.drinkWaterMl>0?`（含饮品 ${formatNum(x.drinkWaterMl,0,true)} mL）`:''} · 目标 ${formatNum(x.targets.water,0,true)} mL`;
}
function openWaterQuick(){
 const dlg=$('#waterQuick');if(!dlg)return;
 clearTimeout(_waterQuickHideT);_waterQuickHideT=null;
 if(!dlg.hidden&&dlg.classList.contains('show'))return;
 _waterQuickPrevFocus=document.activeElement;
 renderWaterQuickList();
 const cup=cupMl(),cm=$('#waterQuickCupMl');if(cm)cm.textContent=String(cup);
 updateWaterQuickStatus();
 const card=dlg.querySelector('.water-quick-card');if(card)card.scrollTop=0;
 dlg.hidden=false;
 if(card)void card.offsetWidth;
 requestAnimationFrame(()=>{dlg.classList.add('show');const first=dlg.querySelector('.water-quick-item')||$('#waterQuickClose');first?.focus?.()});
}
function closeWaterQuick(){
 const dlg=$('#waterQuick');if(!dlg||dlg.hidden)return;
 dlg.classList.remove('show');clearTimeout(_waterQuickHideT);
 const reduce=!!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
 _waterQuickHideT=setTimeout(()=>{dlg.hidden=true;_waterQuickHideT=null},reduce?30:280);
 if(_waterQuickPrevFocus&&_waterQuickPrevFocus.isConnected)_waterQuickPrevFocus.focus?.();
}
function addWaterQuickFood(id){
 const f=foodById(id);if(!f||!f.volumeMl||!f.hydrate){toast('未找到该瓶装水');return}
 if(avoided(f)){toast('「'+f.name+'」在你的忌口里，未加入');return}
 const grams=Math.round(f.volumeMl);
 state.entries.push({id:C.newEntryId(),foodId:id,grams,meal:'加餐',date:today});
 save();render();
 updateWaterQuickStatus(`已记 ${f.name} ${grams} mL · 饮水 +${grams} mL`);
 toast(`已记 ${f.name} · 饮水 +${grams} mL`);
 try{navigator.vibrate?.(12)}catch{}
}
function addWaterQuickCup(){
 const cup=cupMl();addWater(cup);save();render();
 updateWaterQuickStatus(`手动饮水 +${cup} mL`);
 toast(`饮水 +${cup} mL`);
}
$('#waterQuickClose')?.addEventListener('click',closeWaterQuick);
$('#waterQuick')?.addEventListener('click',e=>{
 if(e.target.id==='waterQuick'){closeWaterQuick();return}
 const item=e.target.closest('[data-water-quick-add]');if(item){e.preventDefault();addWaterQuickFood(item.dataset.waterQuickAdd);return}
 if(e.target.closest('#waterQuickCup')){addWaterQuickCup();return}
 if(e.target.closest('#waterQuickGoLog')){closeWaterQuick();setTab('log');setTimeout(()=>{const p=$('#drinksPanel');if(p){document.documentElement.style.scrollBehavior='auto';window.scrollTo(0,Math.max(0,p.getBoundingClientRect().top+scrollY-12));}},120);}
});
document.addEventListener('keydown',e=>{
 const dlg=$('#waterQuick');if(!dlg||dlg.hidden||!dlg.classList.contains('show'))return;
 if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();closeWaterQuick();return}
 if(e.key==='Tab'){
  const focusables=[...dlg.querySelectorAll('button,[href],input,select,textarea,[tabindex]:not([tabindex="-1"])')].filter(el=>!el.disabled&&el.getClientRects().length);
  if(!focusables.length)return;
  const first=focusables[0],last=focusables[focusables.length-1];
  if(e.shiftKey&&(document.activeElement===first||!dlg.contains(document.activeElement))){e.preventDefault();last.focus();}
  else if(!e.shiftKey&&(document.activeElement===last||!dlg.contains(document.activeElement))){e.preventDefault();first.focus();}
 }
},true);
// build388：点按 / 长按今日页「摄入能量」「蛋白质」「膳食纤维」指标卡 → 快捷记录弹窗
// 按历史记录次数挑选常吃的高能量 / 高蛋白 / 高纤维食物（每次入账贡献须达到阈值，避免水、调料等低贡献食物挤占）；
// 历史不足用常备食物补足；点一下按常用份量记入今日加餐并即时累计营养素。
const NUTRIENT_QUICK={
 energy:{key:'kcal',unit:'kcal',dec:0,title:'能量快捷',kicker:'ENERGY QUICK',nutrientName:'能量',statusName:'摄入能量',shortName:'能量',
  sub:'最常吃的食物 · 点一下记一份，摄入能量同步增加',
  note:'按历史记录次数排序（每份至少含 20 kcal 才计入）；没吃过的显示常备推荐。点卡片按常用份量记入今日加餐，可到记录页改餐次或删除；点按或长按摄入能量卡可再次打开。',
  minPerServing:20,
  fallback:[['rice',150],['egg',50],['chicken',100],['milk',250],['oats',40],['apple',200]]},
 protein:{key:'protein',unit:'g',dec:1,title:'蛋白快捷',kicker:'PROTEIN QUICK',nutrientName:'蛋白质',statusName:'蛋白质',shortName:'蛋白',
  sub:'最常吃的高蛋白食物 · 点一下记一份，蛋白质同步增加',
  note:'按历史记录次数排序（每份至少含 6 g 蛋白质才计入）；没吃过的显示常备推荐。点卡片按常用份量记入今日加餐，可到记录页改餐次或删除；点按或长按蛋白质卡可再次打开。',
  minPerServing:6,
  fallback:[['egg',50],['chicken',100],['milk',250],['tofu',100],['beef',100],['yogurt',150]]},
 fiber:{key:'fiber',unit:'g',dec:1,title:'纤维快捷',kicker:'FIBER QUICK',nutrientName:'膳食纤维',statusName:'膳食纤维',shortName:'纤维',
  sub:'最常吃的高纤维食物 · 点一下记一份，膳食纤维同步增加',
  note:'按历史记录次数排序（每份至少含 2 g 膳食纤维才计入）；没吃过的显示常备推荐。点卡片按常用份量记入今日加餐，可到记录页改餐次或删除；点按或长按膳食纤维卡可再次打开。',
  minPerServing:2,
  fallback:[['oats',40],['bread',60],['broccoli',150],['apple',200],['sweetpotato',150],['almonds',20]]}
};
let _nqMode=null,_nqPrevFocus=null,_nqHideT=null;
function fmtQuickQty(v,dec=1){const p=Math.pow(10,dec),n=Math.round((+v||0)*p)/p;return Number.isInteger(n)?String(n):n.toFixed(dec)}
function nutrientQuickItems(mode){
 const cfg=NUTRIENT_QUICK[mode];if(!cfg)return [];
 const pool=ALL_FOODS.filter(f=>!avoided(f));
 const ranked=C.nutrientRanking(state.entries,pool,cfg.key,{limit:6,minPerServing:cfg.minPerServing});
 const out=ranked.map(r=>{const g=Math.max(1,Math.min(2000,Math.round(+r.lastGrams*10)/10||100));return{id:r.id,count:r.count,grams:g}});
 for(const [id,serving] of cfg.fallback){
  if(out.length>=6)break;
  if(out.some(x=>x.id===id))continue;
  const f=pool.find(x=>x.id===id);if(!f)continue;
  const per=+f[cfg.key];if(!Number.isFinite(per)||per<=0||per*serving/100<cfg.minPerServing)continue;
  out.push({id,count:0,grams:serving});
 }
 return out;
}
function renderNutrientQuickList(mode){
 const cfg=NUTRIENT_QUICK[mode],box=$('#nutrientQuickList');if(!cfg||!box)return;
 const items=nutrientQuickItems(mode);
 const unitWord=cfg.unit==='kcal'?'千卡':'克';
 box.innerHTML=items.map(it=>{
  const f=foodById(it.id),per=+f[cfg.key],inc=per*it.grams/100;
  const cat=CATEGORY_LABEL[f.category]||'食物';
  const gTxt=fmtQuickQty(it.grams,1),incTxt=fmtQuickQty(inc,cfg.dec);
  return `<button type="button" class="water-quick-item ns-quick-modal-item" data-nutrient-quick-add="${esc(f.id)}" data-nutrient-quick-grams="${it.grams}" aria-label="记录一份 ${esc(f.name)} ${gTxt}克，${cfg.nutrientName}加 ${incTxt}${unitWord}">
   ${foodThumbHtml(f,'ns-thumb-wq')}
   <span class="wq-main"><span class="wq-brand">${esc(cat)}</span><b class="wq-name">${esc(f.name)}</b></span>
   <span class="wq-meta">${it.count>0?`已记 ${it.count} 次 · `:'常备 · '}一份 ${gTxt} g · ${cfg.shortName} ${incTxt} ${cfg.unit}</span>
   <span class="wq-add">＋${gTxt} g</span>
  </button>`;
 }).join('');
}
function updateNutrientQuickStatus(msg,mode){
 const el=$('#nutrientQuickStatus'),cfg=NUTRIENT_QUICK[mode||_nqMode];if(!el||!cfg)return;
 if(msg){el.textContent=msg;return}
 const x=computed();
 const cur=cfg.key==='kcal'?x.totals.kcal:cfg.key==='protein'?x.totals.protein:x.totals.fiber;
 const tgt=cfg.key==='kcal'?x.kcal:cfg.key==='protein'?x.targets.proteinG:x.targets.fiber;
 const miss=C.nutrientMissingState(x.totals,cfg.key);
 const curTxt=miss==='all'?'—':(miss==='partial'?'≥':'')+fmtQuickQty(Math.max(0,+cur||0),cfg.dec);
 el.textContent=`今日${cfg.statusName} ${curTxt} ${cfg.unit} · 目标 ${fmtQuickQty(tgt,cfg.dec)} ${cfg.unit}`;
}
function openNutrientQuick(mode){
 const cfg=NUTRIENT_QUICK[mode],dlg=$('#nutrientQuick');if(!cfg||!dlg)return;
 const wasOpen=!dlg.hidden&&dlg.classList.contains('show');
 if(wasOpen&&_nqMode===mode)return;
 if(!wasOpen)_nqPrevFocus=document.activeElement;
 _nqMode=mode;
 clearTimeout(_nqHideT);_nqHideT=null;
 const setTxt=(sel,v)=>{const el=$(sel);if(el)el.textContent=v};
 setTxt('#nutrientQuickKicker',cfg.kicker);setTxt('#nutrientQuickTitle',cfg.title);setTxt('#nutrientQuickSub',cfg.sub);setTxt('#nutrientQuickNote',cfg.note);
 const list=$('#nutrientQuickList');if(list)list.setAttribute('aria-label',`${cfg.title}食物列表`);
 renderNutrientQuickList(mode);updateNutrientQuickStatus(null,mode);
 const card=dlg.querySelector('.water-quick-card');if(card)card.scrollTop=0;
 dlg.hidden=false;
 if(card)void card.offsetWidth;
 requestAnimationFrame(()=>{dlg.classList.add('show');const first=dlg.querySelector('.water-quick-item')||$('#nutrientQuickClose');first?.focus?.()});
}
function closeNutrientQuick(){
 const dlg=$('#nutrientQuick');if(!dlg||dlg.hidden)return;
 dlg.classList.remove('show');clearTimeout(_nqHideT);
 const reduce=!!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
 _nqHideT=setTimeout(()=>{dlg.hidden=true;_nqHideT=null},reduce?30:280);
 if(_nqPrevFocus&&_nqPrevFocus.isConnected)_nqPrevFocus.focus?.();
}
function addNutrientQuickFood(id,grams){
 const mode=_nqMode,cfg=NUTRIENT_QUICK[mode];if(!cfg)return;
 const f=foodById(id),per=f?+f[cfg.key]:NaN;
 if(!f||!Number.isFinite(per)||per<=0){toast('未找到该食物');return}
 if(avoided(f)){toast('「'+f.name+'」在你的忌口里，未加入');return}
 const g=Math.max(1,Math.min(2000,Math.round((+grams||100)*10)/10));
 const inc=per*g/100;
 const gTxt=fmtQuickQty(g,1),incTxt=fmtQuickQty(inc,cfg.dec);
 state.entries.push({id:C.newEntryId(),foodId:id,grams:g,meal:'加餐',date:today});
 expandMeal('加餐');save();render();
 updateNutrientQuickStatus(`已记 ${f.name} ${gTxt} g · ${cfg.nutrientName} +${incTxt} ${cfg.unit}`,mode);
 toast(`已记 ${f.name} ${gTxt} g · ${cfg.nutrientName} +${incTxt} ${cfg.unit}`);
 try{navigator.vibrate?.(12)}catch{}
}
function bindNutrientQuickCard(el,mode,curVal,targetVal){
 const cfg=NUTRIENT_QUICK[mode];if(!el||!cfg)return;
 el.classList.add('nutrient-card');
 el.title=`点按或长按打开${cfg.title}：按常用份量快速记一份${cfg.nutrientName}`;
 const unitWord=cfg.unit==='kcal'?'千卡':'克';
 const curTxt=curVal==null||!Number.isFinite(+curVal)?'暂无记录':fmtQuickQty(curVal,cfg.dec)+' '+unitWord;
 const tgtTxt=targetVal==null||!Number.isFinite(+targetVal)?'':`，目标 ${fmtQuickQty(targetVal,cfg.dec)} ${unitWord}`;
 el.setAttribute('aria-label',`${cfg.statusName} ${curTxt}${tgtTxt}；点按或长按打开${cfg.title}`);
 let timer=null,start=null,longFired=false;
 const clear=()=>{if(timer){clearTimeout(timer);timer=null}start=null};
 el.addEventListener('pointerdown',e=>{
  if(e.pointerType==='mouse'&&e.button!==0)return;
  if(e.target.closest(SUBSELECTOR_IGNORE_PRESS))return;
  clear();longFired=false;start=[e.clientX,e.clientY];
  timer=setTimeout(()=>{
   timer=null;start=null;longFired=true;
   document.addEventListener('pointerup',()=>{setTimeout(()=>{longFired=false},350)},{once:true,capture:true});
   try{navigator.vibrate?.(15)}catch{}
   openNutrientQuick(mode);
  },520);
 });
 el.addEventListener('pointermove',e=>{
  if(!timer||!start)return;
  if(Math.hypot(e.clientX-start[0],e.clientY-start[1])>10)clear();
 });
 ['pointerup','pointercancel','pointerleave'].forEach(ev=>el.addEventListener(ev,clear));
 el.addEventListener('contextmenu',e=>e.preventDefault());
 el.addEventListener('click',e=>{
  if(e.target.closest('button,a'))return;
  if(longFired){longFired=false;return}
  openNutrientQuick(mode);
 });
}
const SUBSELECTOR_IGNORE_PRESS='button,a,input,textarea,select,label,.water-actions';
$('#nutrientQuickClose')?.addEventListener('click',closeNutrientQuick);
$('#nutrientQuick')?.addEventListener('click',e=>{
 if(e.target.id==='nutrientQuick'){closeNutrientQuick();return}
 const item=e.target.closest('[data-nutrient-quick-add]');
 if(item){e.preventDefault();addNutrientQuickFood(item.dataset.nutrientQuickAdd,+item.dataset.nutrientQuickGrams||100);return}
 if(e.target.closest('#nutrientQuickGoLog')){
  closeNutrientQuick();setTab('log');
  setTimeout(()=>{const p=document.querySelector('[data-log-module="log"]');
   if(p){document.documentElement.style.scrollBehavior='auto';window.scrollTo(0,Math.max(0,p.getBoundingClientRect().top+scrollY-12))}
   const s=$('#foodSearch');try{s?.focus({preventScroll:true})}catch{}}
  ,140);
 }
});
document.addEventListener('keydown',e=>{
 const dlg=$('#nutrientQuick');if(!dlg||dlg.hidden||!dlg.classList.contains('show'))return;
 if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();closeNutrientQuick();return}
 if(e.key==='Tab'){
  const focusables=[...dlg.querySelectorAll('button,[href],input,select,textarea,[tabindex]:not([tabindex="-1"])')].filter(el=>!el.disabled&&el.getClientRects().length);
  if(!focusables.length)return;
  const first=focusables[0],last=focusables[focusables.length-1];
  if(e.shiftKey&&(document.activeElement===first||!dlg.contains(document.activeElement))){e.preventDefault();last.focus();}
  else if(!e.shiftKey&&(document.activeElement===last||!dlg.contains(document.activeElement))){e.preventDefault();first.focus();}
 }
},true);
function foodDetailHtml(f){ // iter200-156 每100g已有字段完整展示，不新增营养计算；缺失字段不显示；build385 饮品按每100mL并展示电解质/微量元素
 const isDrink=!!f.volumeMl;
 const baseRows=[['能量',f.kcal,'kcal',0],['蛋白质',f.protein,'g',1],['碳水',f.carbs,'g',1],['脂肪',f.fat,'g',1],
  ['纤维',f.fiber,'g',1],['糖',f.sugar,'g',1],['钠',f.sodium,'mg',0],['钙',f.calcium,'mg',0],
  ['铁',f.iron,'mg',1],['维生素C',f.vitC,'mg',0],['钾',f.potassium,'mg',0],['GI',f.gi,'',0]];
 const drinkRows=[['镁',f.magnesium,'mg',2],['锌',f.zinc,'mg',2],['氯',f.chloride,'mg',0],['维生素B6',f.b6,'mg',2],
  ['维生素B12',f.b12,'μg',2],['维生素E',f.ve,'mg',2],['烟酸',f.niacin,'mg',2],['咖啡因',f.caffeine,'mg',1],
  ['牛磺酸',f.taurine,'mg',0],['肌醇',f.inositol,'mg',1],['左旋肉碱',f.carnitine,'mg',1],
  ['偏硅酸',f.metasilicic,'mg',2],['二氧化硅',f.silica,'mg',2],['碳酸氢根',f.bicarbonate,'mg',1],['硫酸根',f.sulfate,'mg',1]];
 const fmtDrink=v=>{const n=+v;if(n===0)return '0';const a=Math.abs(n);if(a<1)return n.toFixed(2);if(a<10)return String(Math.round(n*100)/100);return n.toFixed(0);};
 const rows=(isDrink?[...baseRows,...drinkRows]:baseRows)
  .filter(([,v])=>v!=null&&Number.isFinite(+v))
  .map(([k,v,u,d])=>`<span class="fd-item">${k} <b>${isDrink?fmtDrink(v):(+v).toFixed(d)}</b>${u?' '+u:''}</span>`).join('');
 const extra=(isDrink
  ? [`类别 ${CATEGORY_LABEL[f.category]||f.category}`,`一瓶约 ${f.volumeMl}mL`,`每100mL`,`别名 ${f.zh||f.name}`,`来源 ${f.source||'品牌标签'}`,f.electrolytes?`每瓶电解质≥${f.electrolytes}mg（标签宣称）`:'']
  : [f.category?`类别 ${CATEGORY_LABEL[f.category]||f.category}`:'',f.serving?`一份约 ${f.serving}g`:'',f.zh?`别名 ${f.zh}`:'',f.source?`来源 ${f.source}`:'',f.fdcId?`USDA FDC ${f.fdcId}`:''])
  .filter(Boolean).join(' · ');
 const _src=f.source||'';const _off=/官方|官网/.test(_src);const _est=/估算|参考值/.test(_src);const _onlyKcal=/仅热量|仅能量|其余估算/.test(_src);const _sugarEst=/糖估算|糖为估算|糖按碳水近似/.test(_src);const _thirdRef=/nckfhsm|第三方/.test(_src);const _mediaRef=/媒体/.test(_src);const _miss=['fiber','sugar','sodium','calcium','iron','vitC','potassium','gi'].filter(k=>f[k]==null);
 const _heatSrc=_thirdRef?'第三方菜单聚合 nckfhsm.com（非品牌官方，选项/糖度未注明）':(_mediaRef?'媒体引用的品牌小程序/官方小红书公示':'品牌官网公示');
 const _base=isDrink?`<p class="muted small fd-extra">${esc(f.drinkNote|| (f.electrolytes?`每瓶电解质≥${f.electrolytes}mg（品牌宣称）；未公布项目保持未知。`:'数值来自品牌标签/产品库；标签未单列的项目保持未知，不按 0 计。'))}</p><p class="muted small fd-extra">${_sugarEst?'糖按碳水近似；':''}未标示的微量/纤维按标签缺省处理，详见来源。</p>`:(_onlyKcal?`<p class="muted small fd-extra">热量来自${_heatSrc}${/其余估算/.test(_src)?'，其余宏量为估算':'，其他营养素未公布'}。</p>`:(_off?`<p class="muted small fd-extra">${_sugarEst?'能量/宏量等来自品牌官方；糖为估算，门店配方可能调整。':'品牌官方公布值，门店配方可能调整。'}</p>`:(_est?`<p class="muted small fd-extra">规划参考、非官方检测值；品种/做法/油盐差异大。</p>`:'')));
 const _missNote=_miss.length?`<p class="muted small fd-extra">未提供/未知（不按 0 计算）：${_miss.map(k=>({fiber:'纤维',sugar:'糖',sodium:'钠',calcium:'钙',iron:'铁',vitC:'维C',potassium:'钾',gi:'GI'}[k])).join('、')}。</p>`:'';const _note=_base+_missNote; // iter212 缺值明示
 return `<p class="fd-title">每 100${isDrink?'mL':'g'}</p><div class="fd-grid">${rows}</div>${extra?`<p class="muted small fd-extra">${esc(extra)}</p>`:''}${_note}`;}
function showFoodResults(q=''){
 const _t0=performance.now(),_fav=new Set(state.favorites);
 let hits,total,metaLine='',isDefault=false;
 if(!q&&_foodCat!=='all'){ // iter200-141 空查询选类别：展示全库该类别（置顶/收藏优先+默认排序前20+总数），不再只过滤常吃4条
  isDefault=true;
  const r=C.categoryBrowse(ALL_FOODS.filter(f=>!avoided(f)),_foodCat,{pins:foodPins(),favorites:state.favorites,limit:20});
  hits=r.list;total=r.total;
  const note=dbState==='loading'?'常用食物索引加载中…':dbState==='index'?'完整食物库加载中，条数还会增加':dbState==='failed'?'<span class="state-error" role="status">本地食物库加载失败，仅内置食物可用（刷新重试）</span>':'';
  metaLine=`<p class="muted small food-default-hint">该类别共 ${cu('foodTotal',total)} 条${total>20?'，显示前 20 条':''}（📌置顶在前，★收藏次之）${note?' · '+note:''}</p>`;
 }else if(!q){
  isDefault=true;
  const w=defaultLogFoods(6);hits=w.list;total=hits.length;
  const note=dbState==='loading'?'常用食物索引加载中…':dbState==='failed'?'<span class="state-error" role="status">本地食物库加载失败，仅内置食物可用（刷新重试）</span>':'';
  metaLine=`<p class="muted small food-default-hint">${w.label} · 输入关键词搜索更多${note?' · '+note:''}</p>`;
 }else{
  hits=ALL_FOODS.filter(f=>!avoided(f)&&C.matchFoodQuery(f._keys||f,q)); // iter200-186 别名/拼音首字母命中，排序权重不变
  const _pre=f=>q&&(f._q.startsWith(q)||(f.zh||'').startsWith(q))?0:1;
  // iter200-131 置顶按 pin 顺序 tie-break
  const _pinIdx=new Map(foodPins().map((id,i)=>[id,i]));hits.sort((a,b)=>(_pinIdx.get(a.id)??1e9)-(_pinIdx.get(b.id)??1e9)||(_fav.has(b.id)?1:0)-(_fav.has(a.id)?1:0)||_pre(a)-_pre(b)||(a._rank??1)-(b._rank??1)||a.name.length-b.name.length);
  hits=C.filterByCategory(hits,_foodCat);total=hits.length;hits=hits.slice(0,20);
  const note=dbState==='loading'?'常用食物索引加载中，先显示内置食物…':dbState==='index'?'已显示常用中餐小索引，完整约 1 万条正在加载（可继续搜索）':dbState==='failed'?'<span class="state-error" role="status">本地食物库加载失败，仅内置食物可用（刷新重试）</span>':'';
  metaLine=`<p class="muted small" style="flex-basis:100%">找到 ${cu('foodTotal',total)} 条${total>20?'，显示前 20 条':''}（中文/品牌优先，📌置顶在前，★收藏次之；可搜别名或拼音首字母如 mf）${note?' '+note:''}</p>`;
 }
 document.body.dataset.searchMs=Math.round(performance.now()-_t0);
 const itemsHtml=hits.map(f=>{const isDrink=!!f.volumeMl;
  const unit=isDrink?'mL':'g';
  const portionBtns=isDrink?[[f.volumeMl,`1瓶 ${f.volumeMl}mL`],[Math.max(1,Math.round(f.volumeMl/2)),`半瓶 ${Math.max(1,Math.round(f.volumeMl/2))}mL`],[100,'100mL']]:[[100,'100g'],[150,'150g'],[200,'200g']];
  const kc=f.kcal==null?'—':Math.round(f.kcal);
  const metaBits=[`${kc} kcal /100${unit}`];
  if(isDrink&&f.volumeMl)metaBits.push(`一瓶 ${f.volumeMl}mL`);
  if(f.protein!=null)metaBits.push(`蛋白 ${Math.round(f.protein*10)/10}g`);
  if(f.fiber!=null&&f.fiber>0)metaBits.push(`纤维 ${Math.round(f.fiber*10)/10}g`);
  if(isDrink&&f.electrolytes)metaBits.push(`电解质≥${f.electrolytes}mg/瓶`);
  const _al=(f.zh||'').split(' ').filter(t=>t&&t!==f.name&&!f.name.includes(t)).slice(0,2).join(' ');
  const _showAl=!isDrink&&!!_al;
  const detailId=`fd-${esc(String(f.id).replace(/[^a-zA-Z0-9_-]/g,'-'))}`;
  const _open=_foodDetailOpen.has(f.id);
  return `<div class="food-item ns-food-row" data-food-row="${esc(f.id)}">
   <button type="button" class="ghost food-hit ns-food-main${f.id===selectedFoodId?' selected':''}" data-food="${esc(f.id)}" aria-pressed="${f.id===selectedFoodId}">
    ${foodThumbHtml(f,'ns-thumb-row')}
    <span class="ns-food-copy"><span class="fh-name">${foodPins().includes(f.id)?'<span aria-hidden="true">📌 </span><span class="sr-only">已置顶 </span>':''}${state.favorites.includes(f.id)?'<span aria-hidden="true">★ </span><span class="sr-only">已收藏 </span>':''}${esc(f.name)}${_showAl?` <span class="muted fh-alias">${esc(_al)}</span>`:''}</span>
    <span class="fh-meta">${esc(metaBits.join(' · '))}${f.serving&&!isDrink?` · 一份约 ${cu('food-'+f.id+'-serving',f.serving)}g`:''}</span></span>
    <span class="ns-row-add" aria-hidden="true">＋</span>
   </button>
   <button type="button" class="ghost ns-row-more" data-food-detail="${esc(f.id)}" aria-expanded="${_open}" aria-controls="${detailId}" aria-label="${_open?'收起':'展开'} ${esc(f.name)} 详情">${_open?'收起':'详情'}</button>
   <div class="food-detail ns-food-detail" id="${detailId}" data-detail-panel="${esc(f.id)}"${_open?'':' hidden'}>${foodDetailHtml(f)}<div class="fh-quick" aria-label="常用份量快选">${portionBtns.map(([g,label])=>`<button type="button" class="ghost small-btn" data-portion-food="${esc(f.id)}" data-portion-grams="${g}">${label}</button>`).join('')}<button type="button" class="ghost small-btn" data-pin-food="${esc(f.id)}" aria-pressed="${foodPins().includes(f.id)}" aria-label="${foodPins().includes(f.id)?'取消置顶':'置顶'} ${esc(f.name)}">${foodPins().includes(f.id)?'📌 已置顶':'📌 置顶'}</button></div></div>
  </div>`}).join('');
 $('#foodResults').innerHTML=metaLine+(itemsHtml||`<p class="empty-state" role="status">${!q&&_foodCat!=='all'?'食物库里还没有这个类别的食物，换个类别看看':_foodCat!=='all'?'该类别下没找到，换个类别或关键词试试':'没找到，换个关键词试试（中英文、别名、拼音首字母都可以）'}</p>`);
 /* iter200-69 搜索结果数读屏播报 + 输入框 expanded 状态（只播计数，不播整列） */
 const _fs=$('#foodSearch');if(_fs)_fs.setAttribute('aria-expanded',String(!!q&&hits.length>0));
 const _live=$('#foodCountLive');if(_live&&q)_live.textContent=total?`找到 ${total} 条，显示前 ${hits.length} 条`:'没找到，换个关键词试试';
 bindCountups($('#foodResults'));
 document.querySelectorAll('#foodResults [data-food]').forEach(b=>b.onclick=()=>selectFood(b.dataset.food));
 document.querySelectorAll('#foodResults [data-pin-food]').forEach(b=>b.onclick=e=>{e.stopPropagation();
  const pins=C.togglePin(foodPins(),b.dataset.pinFood);
  lsSet('nutriscope-food-pin-v1',JSON.stringify(pins));
  toast(pins.includes(b.dataset.pinFood)?'已置顶，常吃列表排最前':'已取消置顶');
  showFoodResults($('#foodSearch').value.trim().toLowerCase());});
 document.querySelectorAll('#foodResults [data-portion-food]').forEach(b=>b.onclick=e=>{
  e.stopPropagation();
  const id=b.dataset.portionFood,grams=+b.dataset.portionGrams||100;
  selectFood(id,{grams});
  const gi=$('#foodGrams');if(gi)gi.value=Math.min(2000,Math.max(1,grams));
  if(typeof syncGramPresets==='function')syncGramPresets();
  syncPortionHint(); // iter200-151 快选克数后按新食物+当前克数刷新提示
 });
 document.querySelectorAll('#foodResults [data-food-detail]').forEach(b=>b.onclick=e=>{
  e.stopPropagation();const id=b.dataset.foodDetail;
  _foodDetailOpen.has(id)?_foodDetailOpen.delete(id):_foodDetailOpen.add(id);
  const open=_foodDetailOpen.has(id);b.setAttribute('aria-expanded',String(open));
  const panel=b.closest('.food-item')?.querySelector('[data-detail-panel]');if(panel)panel.hidden=!open;
  b.closest('.food-item')?.classList.toggle('expanded',open);
  b.textContent=open?'收起':'详情';
  b.setAttribute('aria-label',`${open?'收起':'展开'} ${foodById(id).name} 详情`);});
 document.querySelectorAll('#foodResults .food-item').forEach(item=>{ // iter200-157 Esc 收起详情并回焦详情钮
  item.addEventListener('keydown',e=>{if(e.key!=='Escape')return;
   const b=item.querySelector('[data-food-detail]');if(!b||b.getAttribute('aria-expanded')!=='true')return;
   e.preventDefault();e.stopPropagation();_foodDetailOpen.delete(b.dataset.foodDetail);
   b.setAttribute('aria-expanded','false');
   const panel=item.querySelector('[data-detail-panel]');if(panel)panel.hidden=true;b.focus();});});
 function openFoodDrawer(open=true){const d=$('#foodDrawer');if(!d)return;d.classList.toggle('open',!!open);document.body.classList.toggle('ns-drawer-open',!!open);}
 function closeFoodDrawer(){openFoodDrawer(false);}
 function selectFood(foodId,opts={}){
  selectedFoodId=foodId;recordSearchHistory($('#foodSearch').value);const _of=_onlineFound.find(f=>f.id===selectedFoodId);if(_of){rememberCustom(_of);save();}
  document.querySelectorAll('#foodResults [data-food]').forEach(v=>{v.classList.toggle('selected',v.dataset.food===selectedFoodId);v.setAttribute('aria-pressed',String(v.dataset.food===selectedFoodId))});
  const f=foodById(selectedFoodId),isDrink=!!f.volumeMl,unit=isDrink?'mL':'g';
  const kc=f.kcal==null?'—':Math.round(f.kcal),pr=f.protein==null?'—':Math.round(f.protein*10)/10,ca=f.carbs==null?'—':Math.round(f.carbs*10)/10,fi=f.fiber==null?'—':Math.round(f.fiber*10)/10;
  const fav=state.favorites.includes(f.id);
  $('#selectedFood').innerHTML=`<div class="fd-selected-row">${foodThumbHtml(f,'ns-thumb-fd')}<div class="fd-selected-copy"><b class="fd-sel-name">${esc(f.name)}</b><span class="fd-sel-meta">每100${unit} ${kc} kcal · 蛋白 ${pr}g · 碳水 ${ca}g${fi!=='—'?` · 纤维 ${fi}g`:''}</span><span class="fd-sel-meta fd-sel-sub">${isDrink?`一瓶 ${f.volumeMl}mL · 记入自动补水${f.electrolytes?` · 电解质≥${f.electrolytes}mg`:''}`:(f.serving?`一份约 ${f.serving}g`:'')}${f.source?` · ${esc(f.source)}`:''}</span></div><button class="ghost small-btn fd-fav" id="favBtn" type="button" aria-pressed="${fav}">${fav?'★ 已收藏':'☆ 收藏'}</button></div>`;
  $('#foodResults').classList.add('picked');
  openFoodDrawer(true);
  if(!opts.grams){const _def=f.volumeMl?f.volumeMl:150;const _lp=C.lastPortion(portionMemory(),f.id,_def);const _gi=$('#foodGrams');if(_gi){_gi.value=_lp;_gi.setAttribute('aria-label',isDrink?'毫升（约等于克）':'克数');}}
  const _pr=$('#portionReset');if(_pr)_pr.textContent=isDrink?`恢复默认 ${f.volumeMl}mL`:'恢复 150g';
  if(typeof syncGramPresets==='function')syncGramPresets();
  syncPortionHint();
  $('#favBtn').onclick=e=>{e.currentTarget.classList.add('pop');state.favorites=state.favorites.includes(f.id)?
   state.favorites.filter(v=>v!==f.id):[...state.favorites,f.id];save();
   const on=state.favorites.includes(f.id);e.currentTarget.textContent=on?'★ 已收藏':'☆ 收藏';e.currentTarget.setAttribute('aria-pressed',String(on));
   showFoodResults($('#foodSearch').value.trim().toLowerCase());};
 }
 _selectFoodRef=selectFood; // iter200-168 常吃栏点选复用同一选中/份量回填路径
 renderQuickFoods(); // 置顶/收藏变更后快捷栏同步
}
// build390: 记录页抽屉、拍照入口、快捷跳转
function nsShowLogPhoto(open=true){
 const sec=$('#logPhotoSection');if(!sec)return;
 document.body.classList.toggle('ns-show-photo',!!open);
 sec.hidden=!open;
 if(open){sec.classList.remove('closed');sec.scrollIntoView({behavior:reducedMotion()?'auto':'smooth',block:'start'});}
}
function nsToggleLogTools(show){
 const sec=$('#logToolsSection');if(!sec)return;
 const next=show==null?!document.body.classList.contains('ns-show-tools'):!!show;
 document.body.classList.toggle('ns-show-tools',next);
 if(next){sec.hidden=false;sec.classList.remove('closed');setTimeout(()=>sec.scrollIntoView({behavior:reducedMotion()?'auto':'smooth',block:'start'}),40);}
 const b=$('#logModeBtn');if(b){const last=b.lastElementChild;if(last)last.textContent=next?'收起工具':'更多工具';}
}
function nsCloseFoodDrawer(){
 document.body.classList.remove('ns-drawer-open');
 const dg=$('#foodDrawer');if(dg)dg.classList.remove('open');
}
$('#foodDrawerClose')?.addEventListener('click',nsCloseFoodDrawer);
$('#foodDrawerBackdrop')?.addEventListener('click',nsCloseFoodDrawer);
$('#logPhotoJump')?.addEventListener('click',()=>nsShowLogPhoto(true));
$('#logPhotoJump2')?.addEventListener('click',()=>nsShowLogPhoto(true));
$('#logModeBtn')?.addEventListener('click',()=>nsToggleLogTools());
document.querySelectorAll('[data-log-jump]').forEach(b=>b.addEventListener('click',()=>{
 const target=b.dataset.logJump==='drinks'?$('#drinksPanel'):b.dataset.logJump==='entries'?$('#logEntriesSection'):null;
 if(target){target.hidden=false;target.scrollIntoView({behavior:reducedMotion()?'auto':'smooth',block:'start'});}
}));
document.addEventListener('keydown',e=>{
 if(e.key!=='Escape')return;
 if(document.body.classList.contains('ns-drawer-open')){e.preventDefault();nsCloseFoodDrawer();}
},false);
let _sqT;
const CATMAP={'穀物類':'grain','澱粉類':'grain','蔬菜類':'vegetable','菇類':'vegetable','藻類':'vegetable','水果類':'fruit','乳品類':'dairy','油脂類':'fat','堅果及種子類':'fat','飲料類':'drink','魚貝類':'protein','肉類':'protein','蛋類':'protein','豆類':'protein'};
const _twMap=(list)=>list.map(f=>({...f,zh:f.alias||'',category:CATMAP[f.cat]||f.category||'other'}));
let _fullLoading=false;
// v133 首屏只取约 100KB 的常用中餐小索引（420 条），USDA/台湾全量 3.3MB 延迟到
// 搜索框聚焦/输入或进入记录页时再加载，首屏更快可搜。
const _setBusy=v=>{const el=$('#foodResults');if(el)el.setAttribute('aria-busy',String(v))};
// iter200-81 aria-busy 状态竞争：index/full 可并发，统一按两者状态同步，
// 任一先完成不误报不忙；重复 no-op 调用不置 true 卡死。
const _syncBusy=()=>_setBusy(dbState==='loading'||_fullLoading);
function loadIndexDB(){
 if(dbState!=='loading'){_syncBusy();return Promise.resolve();}
 _syncBusy();
 return fetch('data/foods-index.json?v=390').then(r=>r.json()).then(list=>{
  if(dbState==='loading'){mergeFoods(_twMap(list).map(f=>({...f,source:'台湾食品营养成分资料库'})));
   dbState='index';showFoodResults($('#foodSearch').value.trim().toLowerCase());render();}
  _syncBusy();
 }).catch(()=>{if(dbState==='loading'){dbState='failed';showFoodResults();render();}_syncBusy();});
}
function loadFullDB(){
 if(dbState==='ok'||_fullLoading){_syncBusy();return;}
 _fullLoading=true;_syncBusy();
 Promise.allSettled([fetch('data/foods-usda.json').then(r=>r.json()),fetch('data/foods-tw.json').then(r=>r.json())]).then(([u,t])=>{
  const usda=u.status==='fulfilled'?u.value.foods.map(f=>({...f,source:'USDA SR Legacy'})):[];
  const tw=t.status==='fulfilled'?_twMap(t.value):[];
  const ok=u.status==='fulfilled'||t.status==='fulfilled';
  if(ok){mergeFoods([...tw,...usda]);dbState='ok';}
  else if(dbState==='loading')dbState='failed';
  _fullLoading=false;_syncBusy();showFoodResults($('#foodSearch').value.trim().toLowerCase());render();});
}
$('#foodSearch').addEventListener('focus',()=>{$('#foodResults').classList.remove('picked');loadFullDB();renderSearchHistory()});
$('#foodSearch').oninput=e=>{$('#foodResults').classList.remove('picked');loadFullDB();renderSearchHistory();clearTimeout(_sqT);const v=e.target.value.trim().toLowerCase();_sqT=setTimeout(()=>showFoodResults(v),120)};
$('#foodResults').innerHTML='<div class="skeleton" role="status" aria-label="食物库加载中"><i></i><i></i><i></i></div><p class="muted small">常用食物索引加载中…</p>';
if('requestIdleCallback' in window)requestIdleCallback(loadIndexDB,{timeout:300});else setTimeout(loadIndexDB,60);
showFoodResults();
$('#foodSearch').addEventListener('keydown',e=>{if(e.key==='Enter'&&!document.querySelector('#foodResults .kbd-focus')){e.preventDefault();recordSearchHistory(e.target.value);$('#addFood').click()}});
$('#foodGrams').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();$('#addFood').click()}});
$('#addFood').onclick=()=>{if(logReadonly()){toast('历史日期只读，返回今天再记录');return}const f=foodById(selectedFoodId),isDrink=!!f.volumeMl;
 let g=Math.min(2000,Math.max(1,+$('#foodGrams').value||(isDrink?f.volumeMl:100)));
 lsSet('nutriscope-portion-memory-v1',JSON.stringify(C.rememberPortion(portionMemory(),selectedFoodId,g)));syncPortionHint(); // iter200-147 加入成功更新上次份量（记输入克数/毫升数，生重换算前）
 const raw=!isDrink&&$('#rawCooked').checked;if(raw)g=Math.min(5000,Math.round(g/0.75));
 state.entries.push({id:C.newEntryId(),foodId:selectedFoodId,grams:g,meal:$('#mealSelect').value,date:today});expandMeal($('#mealSelect').value);save();render();nsCloseFoodDrawer();toast(isDrink?`已加入今日 · 饮水自动 +${g} mL`:'已加入今日');document.querySelector(`#entryList li[data-entry-idx="${state.entries.filter(e=>e.date===today).length-1}"]`)?.classList.add('just-added');
 const kcal=f.kcal*g/100,u=C.photoUncertainty(kcal),unit=isDrink?'mL':'g';
 $('#photoResult').innerHTML=`已入账 ${esc(f.name)} ${formatNum(g,Number.isInteger(g)?0:1)}${unit}${raw?'（生重换算）':''}：约 ${cu('addKcal',kcal,0,0,true)} kcal${isDrink?`；已同步饮水 +${g} mL`:''}。若来自照片估算，合理区间约 ${cu('addLow',u.low,0,0,true)}–${cu('addHigh',u.high,0,0,true)} kcal（±25%）。`;
 bindCountups($('#photoResult'));};
// v133 候选选择改为两步：先「核对配料与份量」→ 在确认卡里确认主料/份量再入账，避免误记。
// iter200-107 照片识别历史：只存候选文本（不存原图），仅本机上限10
function photoHistory(){try{const a=JSON.parse(lsGet('nutriscope-photo-history-v1')||'[]');
 return Array.isArray(a)?a.filter(v=>v&&Array.isArray(v.items)).slice(0,10):[]}catch{return[]}}
function recordPhotoHistory(cands){
 const items=cands.map(c=>({name:String(c.name||'').slice(0,40),foodId:c.food?.id||'',
  grams:Math.round(+c.grams||0),confidence:Math.round((+c.confidence||0)*100)/100,
  note:c.note?String(c.note).slice(0,60):'',ai:!!c.ai})).filter(i=>i.name&&i.foodId);
 if(!items.length)return;
 const sig=items.map(i=>i.foodId+':'+i.grams).join('|');
 const list=[{ts:Date.now(),sig,items},...photoHistory().filter(v=>v.sig!==sig)].slice(0,10);
 lsSet('nutriscope-photo-history-v1',JSON.stringify(list));renderPhotoHistory();}
function renderPhotoHistory(){
 const box=$('#photoHistory');if(!box)return;const list=photoHistory();
 box.innerHTML='<div class="panel-head section-gap"><h3>识别历史</h3><span class="muted">只存候选文本，不存照片</span></div>'+
  (list.length?list.map((v,i)=>`<div class="tpl-row"><span class="tpl-name"><b>${v.items.map(x=>esc(x.name)+' '+x.grams+'g').join('、')}</b> <span class="muted small">${new Date(v.ts).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})}${v.items[0]?.ai?' · AI':''}</span></span><span class="tpl-actions"><button type="button" class="ghost small-btn" data-photo-hist="${i}">重新打开</button><button type="button" class="ghost small-btn" data-photo-hist-del="${i}" aria-label="删除这条识别历史">删除</button></span></div>`).join('')
   +'<button type="button" class="ghost small-btn" id="photoHistClear">清空识别历史</button>'
  :'<p class="empty-state">还没有识别历史，识别一次后候选会出现在这里（只存本机）。</p>');
 box.querySelectorAll('[data-photo-hist]').forEach(b=>b.onclick=()=>{
  const v=photoHistory()[+b.dataset.photoHist];if(!v)return;
  // iter200-116 foodById 有 fallback 不能判存在：显式查 ALL_FOODS/customFoods
  const _exists=id=>ALL_FOODS.some(f=>f.id===id)||state.customFoods.some(f=>f.id===id);
  const cands=v.items.filter(x=>_exists(x.foodId)).map(x=>({name:x.name,food:foodById(x.foodId),grams:x.grams,
   confidence:x.confidence,note:x.note,ai:x.ai,minG:1,maxG:2000}));
  const _gone=v.items.length-cands.length;
  if(!cands.length){toast('历史里的食物已不在食物库');return}
  if(_gone)toast(`有 ${_gone} 项已不在食物库，已跳过`);
  renderPhotoCandidates(cands,false);
  $('#photoResult').textContent='已重新打开识别历史候选，核对配料与份量后入账。';});
 box.querySelectorAll('[data-photo-hist-del]').forEach(b=>b.onclick=()=>{
  const list2=photoHistory();list2.splice(+b.dataset.photoHistDel,1);
  lsSet('nutriscope-photo-history-v1',JSON.stringify(list2));renderPhotoHistory();toast('已删除识别历史')});
 const clr=$('#photoHistClear');if(clr)clr.onclick=()=>{
  if(!confirm('清空全部识别历史？'))return;
  lsSet('nutriscope-photo-history-v1','[]');renderPhotoHistory();toast('识别历史已清空')};}
function renderPhotoCandidates(cands,record=true){
 if(record)recordPhotoHistory(cands);
 $('#photoCandidates').innerHTML=cands.map((c,i)=>{const kcal=(c.food.kcal||0)*c.grams/100,u=C.photoUncertainty(kcal);
  const badge=c.ai?'<span class="ai-badge">AI 识别</span> ':'';
  const matched=c.ai&&c.food.name!==c.name?` · 匹配食物库：${esc(c.food.name)}`:'';
  const note=c.note?` · ${esc(c.note)}`:'';
  return `<div class="candidate"><span>${badge}<b>${esc(c.name)}</b>${matched} 置信度 ${cu('cand-'+i+'-'+c.food.id+'-conf',c.confidence*100)}% · 约 ${cu('cand-'+i+'-'+c.food.id+'-kcal',kcal)} kcal（${cu('cand-'+i+'-'+c.food.id+'-low',u.low)}–${cu('cand-'+i+'-'+c.food.id+'-high',u.high)}）${note}</span> <label>克数 <input type="number" value="${c.grams}" min="${c.minG||10}" max="${c.maxG||1500}" id="cand-${i}"></label> <button class="ghost" data-cand-check="${i}">核对配料</button></div><div class="photo-confirm" id="photoConfirm-${i}" hidden></div>`}).join('');
 bindCountups($('#photoCandidates'));
 document.querySelectorAll('[data-cand-check]').forEach(b=>b.onclick=()=>{
  const i=+b.dataset.candCheck,c=cands[i],box=document.querySelector('#photoConfirm-'+i);
  document.querySelectorAll('.photo-confirm').forEach(el=>{if(el!==box)el.hidden=true});
  const g=Math.min(c.maxG||1500,Math.max(c.minG||10,+document.querySelector('#cand-'+i).value||c.grams));
  const f=c.food;
  box.hidden=false;
  box.innerHTML=`<div class="confirm-card"><b>确认配料与份量</b>
   <p class="muted small">识别：${esc(c.name)}${c.ai&&f.name!==c.name?` → 匹配食物：${esc(f.name)}`:''} · 主料约 <span id="confirmGramsLabel-${i}"></span>g · 蛋白 <span id="confirmProtein-${i}"></span> · 估算 <span id="confirmKcal-${i}"></span> kcal（<span id="confirmRange-${i}"></span>）</p>
   <p class="muted small">照片只用于给候选，请核对食物与份量无误后再入账；中式菜可按「中式菜快速选」里的做法档位与油量重算。</p>
   <div class="form-row"><label>确认份量 g<input type="number" id="confirmGrams-${i}" min="${c.minG||10}" max="${c.maxG||1500}" value="${g}"></label><button class="ghost primary" data-cand-yes="${i}">确认入账</button><button class="ghost" data-cand-no="${i}">取消</button></div></div>`;
  // v134 确认卡份量实时联动：改克数时摘要里的克数/蛋白/热量区间同步刷新，与最终入账口径一致
  const refreshConfirm=()=>{
   const inp=box.querySelector('#confirmGrams-'+i),gi=Math.min(c.maxG||1500,Math.max(c.minG||10,+inp.value||g));
   const k2=(f.kcal||0)*gi/100,u2=C.photoUncertainty(k2);
   const q=sel=>box.querySelector(sel);
   q('#confirmGramsLabel-'+i).textContent=formatNum(gi,Number.isInteger(gi)?0:1);
   q('#confirmProtein-'+i).textContent=f.protein==null?'—':((f.protein||0)*gi/100).toFixed(1)+'g';
   q('#confirmKcal-'+i).textContent=formatNum(k2,0,true);
   q('#confirmRange-'+i).textContent=formatNum(u2.low,0,true)+'–'+formatNum(u2.high,0,true);
  };
  box.querySelector('#confirmGrams-'+i).oninput=refreshConfirm;refreshConfirm();
  box.querySelector('[data-cand-no]').onclick=()=>{box.hidden=true};
  box.querySelector('[data-cand-yes]').onclick=()=>{if(logReadonly()){toast('历史日期只读，返回今天再记录');return}
   const {_q,_rank,...food}=c.food;rememberCustom(food);
   const grams=Math.min(c.maxG||1500,Math.max(c.minG||10,+box.querySelector('#confirmGrams-'+i).value||g));
   state.entries.push({foodId:c.food.id,grams,meal:$('#mealSelect').value,date:today});expandMeal($('#mealSelect').value);
   save();render();box.hidden=true;
   markErr('#photoResult',false);$('#photoResult').textContent=`已入账 ${c.name}（拍照估算 ±25% 区间，份量已确认 ${formatNum(grams,Number.isInteger(grams)?0:1)}g）。`;
   toast('已确认入账 '+c.name);};
 });}
async function runLocalCandidates(prefix=''){
 markErr('#photoResult',false); // iter201 本地识别开始清错误态（云端回退本地成功同样经此清除）
 const cands=await recognizeLocally($('#photoPreview').src,t=>$('#photoResult').textContent=prefix+t);
 markErr('#photoResult',false);$('#photoResult').textContent=prefix+'本地识别完成。选最像的一个，改克数后入账（热量区间 ±25%）：';
 renderPhotoCandidates(cands);}
$('#localModel').onclick=async()=>{
 if(!photoFile){markErr('#photoResult',false);$('#photoResult').textContent='先拍摄/选择一张食物照片。';return}
 try{await runLocalCandidates()}
 catch(err){markErr('#photoResult');$('#photoResult').textContent='本地模型加载/推理失败：'+err.message+'（首次需联网下载模型，之后离线可用）'}};
// v131 云端 AI 识别（智谱 GLM-4V-Flash，经 /api/recognize 代理，密钥在服务端）。
// 前端先压缩到最长边约 1024px、JPEG 0.8；失败/未配置/超时自动回退本地候选。
async function compressPhoto(file){
 let bmp=null;
 try{bmp=await createImageBitmap(file,{imageOrientation:'from-image'})}
 catch{try{bmp=await createImageBitmap(file)}catch{bmp=null}}
 if(!bmp){bmp=await new Promise((res,rej)=>{const img=new Image();
  const url=URL.createObjectURL(file);
  img.onload=()=>{URL.revokeObjectURL(url);res(img)};
  img.onerror=e=>{URL.revokeObjectURL(url);rej(e)};img.src=url;});}
 const w0=bmp.width||bmp.naturalWidth,h0=bmp.height||bmp.naturalHeight;
 let scale=Math.min(1,1024/Math.max(w0,h0)),quality=0.8,dataUrl='';
 for(let attempt=0;attempt<3;attempt++){
  const canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(w0*scale));canvas.height=Math.max(1,Math.round(h0*scale));
  canvas.getContext('2d').drawImage(bmp,0,0,canvas.width,canvas.height);
  dataUrl=canvas.toDataURL('image/jpeg',quality);
  if(dataUrl.length<=2.8*1024*1024)break;
  scale*=0.75;quality=Math.max(0.5,quality-0.15);}
 bmp.close?.();
 return dataUrl;}
function aiMatchPool(){
 const dishes=(typeof CN_DISHES!=='undefined'?CN_DISHES:[]).map(d=>({id:'cn-'+d[0],name:d[0],category:'protein',
  kcal:d[1],protein:d[2],carbs:d[3],fat:d[4],fiber:d[5],sodium:null,sugar:null,calcium:null,iron:null,vitC:null,potassium:null,gi:null})); // iter211 AI 中式菜候选微量未知
 return [...dishes,...ALL_FOODS];}
// v133 识别缓存（同图 24 小时内复用，最多 20 张）+ 限流提示
const _photoKey=s=>{let h=5381;for(let i=0;i<s.length;i+=97)h=((h<<5)+h)^s.charCodeAt(i);return (h>>>0).toString(36)+'-'+s.length};
function photoCacheGet(k){try{const o=JSON.parse(lsGet('nutriscope-photo-cache')||'{}');const r=o[k];if(r&&Date.now()-r.ts<864e5&&Array.isArray(r.items))return r.items}catch{}return null}
function photoCacheSet(k,items){try{const o=JSON.parse(lsGet('nutriscope-photo-cache')||'{}');o[k]={ts:Date.now(),items};
 const ks=Object.keys(o).sort((a,b)=>o[b].ts-o[a].ts).slice(0,20),out={};ks.forEach(x=>out[x]=o[x]);lsSet('nutriscope-photo-cache',JSON.stringify(out))}catch{}}
$('#aiModel').onclick=async()=>{
 if(!photoFile){markErr('#photoResult',false);$('#photoResult').textContent='先拍摄/选择一张食物照片。';return}
 const btn=$('#aiModel');btn.disabled=true;const label=btn.textContent;btn.textContent='AI 识别中…';
 let prefix='',cacheNote='';
 try{
  markErr('#photoResult',false);$('#photoResult').textContent='正在压缩照片并发送云端 AI 识别…';
  const image=await compressPhoto(photoFile);
  const ck=_photoKey(image);let data=null;const cached=photoCacheGet(ck);
  if(cached){data={items:cached};cacheNote=' · 命中本机识别缓存（未重复消耗额度）';}
  else{
   const ctl=new AbortController();const tm=setTimeout(()=>ctl.abort(),30000);
   let res;try{res=await fetch('/api/recognize',{method:'POST',
    headers:{'Content-Type':'application/json'},body:JSON.stringify({image}),signal:ctl.signal});}
   finally{clearTimeout(tm)}
   data=await res.json().catch(()=>null);
   if(res.status===429)throw new Error('今日照片识别次数已达上限（限流），请稍后再试或改用「本地模型识别」');
   if(!res.ok||!data||!Array.isArray(data.items)||!data.items.length)
    throw new Error(data?.message||('云端识别返回 '+res.status));
   photoCacheSet(ck,data.items);
  }
  // 等完整食物库（USDA/台湾约 1 万种）加载完再匹配；最多等 4 秒，超时用当前已加载的索引
  if(dbState!=='ok'){loadFullDB();for(let i=0;i<40&&dbState!=='ok';i++)await new Promise(r=>setTimeout(r,100));}
  const pool=aiMatchPool(),matched=[],unmatched=[];
  for(const item of data.items){
   const food=C.matchFoodByName(item.name,pool);
   if(food)matched.push({name:item.name,food,grams:item.grams,confidence:item.confidence||0,
    note:item.note,ai:true,minG:1,maxG:2000});
   else unmatched.push(item.name);}
  if(unmatched.length)
   prefix=unmatched.map(n=>`AI 识别到 ${n}，但食物库未收录，可手动搜索添加。`).join('');
  if(!matched.length)throw new Error('AI 候选均未匹配到食物库');
  markErr('#photoResult',false);$('#photoResult').textContent=prefix+'AI 识别完成，请逐个点「核对配料」确认食物与份量后再入账（热量区间 ±25%）'+cacheNote;
  renderPhotoCandidates(matched);
 }catch(err){
  const limited=/上限|限流/.test(err.message||'');
  const msg=prefix+(limited?err.message+'，已改用本地候选。':'云端识别暂不可用，已用本地候选。');
  toast(limited?'识别次数已达上限，已改用本地候选':'云端识别暂不可用，已用本地候选');
  try{await runLocalCandidates(msg)}
  catch(localErr){markErr('#photoResult');$('#photoResult').textContent=msg+'本地模型也失败：'+localErr.message+'（首次需联网下载模型，之后离线可用）'}}
 btn.disabled=false;btn.textContent=label;};
$('#profileForm').onsubmit=e=>{e.preventDefault();const _prevDay=today;refreshToday();if(_prevDay!==today&&e.target.elements.waterMl)e.target.elements.waterMl.value=state.profile.waterMl;const fd=new FormData(e.target);const p={sex:fd.get('sex'),age:+fd.get('age'),heightCm:+fd.get('heightCm'),weightKg:+fd.get('weightKg'),waistCm:+fd.get('waistCm'),activity:fd.get('activity'),goal:fd.get('goal'),stage:fd.get('stage')||'none',waterMl:+fd.get('waterMl'),waterDate:today,waterCupMl:cupMl()};if(!(p.age>=18&&p.age<=100&&p.heightCm>=120&&p.heightCm<=220&&p.weightKg>=30&&p.weightKg<=250&&p.waistCm>=40&&p.waistCm<=200&&p.waterMl>=0&&p.waterMl<=6000)){toast('参数超出合理范围（腰围 40–200、水 0–6000），未保存');return}if(!['none','pregnancy','lactation'].includes(p.stage))p.stage='none';if(p.sex!=='female'&&p.stage!=='none'){toast('孕期/哺乳期仅适用于女性，已按普通成人计算');p.stage='none'}state.profile=p;save();render();toast('已按最新 DRIs 目标重新计算')};
let photoFile=null;
$('#photoInput').onchange=e=>{photoFile=e.target.files[0];if(!photoFile)return;if(!photoFile.type.startsWith('image/')){markErr('#photoResult');$('#photoResult').textContent='请选择图片文件。';photoFile=null;return}if(photoFile.size>25*1024*1024){markErr('#photoResult');$('#photoResult').textContent='照片超过 25MB，请压缩或换一张。';photoFile=null;return}const img=$('#photoPreview');if(img.dataset.url)URL.revokeObjectURL(img.dataset.url);img.dataset.url=URL.createObjectURL(photoFile);img.src=img.dataset.url;img.hidden=false;markErr('#photoResult',false);$('#photoResult').textContent='照片已载入。识别候选出现后，请校正食物与克数再入账。'};
$('#analyzePhoto').onclick=async()=>{const url=$('#photoEndpoint').value.trim();
 if(!photoFile){markErr('#photoResult',false);$('#photoResult').textContent='先选择一张食物照片。';return}
 if(!url){markErr('#photoResult',false);$('#photoResult').textContent='未配置识别服务：请在上方手动选择最接近的食物并校正克数。本地模型接入格式见 docs/photo-recognition.md。';return}
 markErr('#photoResult',false);try{new URL(url);const fd=new FormData();fd.append('image',photoFile);
  const ctl=new AbortController();const tm=setTimeout(()=>ctl.abort(),30000);
  const res=await fetch(url,{method:'POST',body:fd,signal:ctl.signal}).finally(()=>clearTimeout(tm));
  if(!res.ok)throw new Error('服务返回 '+res.status);const data=await res.json();
  if(!Array.isArray(data.items)||!data.items.length)throw new Error('服务未返回候选（期望 {items:[{name,grams,confidence}]}）');
  markErr('#photoResult',false);$('#photoResult').innerHTML='识别候选：'+data.items.map((i,ix)=>`${esc(i.name)} ${cu('svcCand-'+ix+'-g',i.grams)}g（置信度 ${cu('svcCand-'+ix+'-conf',(i.confidence||0)*100)}%）`).join('；')+'。请校正后入账。';
  bindCountups($('#photoResult'));
 }catch(err){markErr('#photoResult');$('#photoResult').textContent='识别服务调用失败：'+err.message}};
// iter200-95 导出预览与文件共用同一序列化，预览数字即文件内容
function exportJSONText(){return JSON.stringify(C.exportState(state),null,2)} // iter200-193 导出剥离本机键/令牌
function exportRange(){const ds=(state.entries||[]).map(e=>e.date).filter(Boolean).sort();
 return ds.length?`${ds[0]} 至 ${ds[ds.length-1]}`:'暂无记录'}
let _dataErr=''; // iter200-192 导入/同步失败内联报错不被重渲染冲掉，成功导出后清
function renderExportPreview(){const el=$('#exportPreview');if(!el)return;
 if(_dataErr){el.textContent=_dataErr;el.classList.add('is-error');return}
 const n=(state.entries||[]).length,tpl=state.mealTemplates?.items?.length||0;
 const kb=Math.max(1,Math.round(new Blob([exportJSONText()]).size/1024));
 el.classList.remove('is-error');el.textContent=`导出预览：JSON 备份 ${n} 条记录（${exportRange()}，约 ${kb} KB）${tpl?` · 含 ${tpl} 个常用餐组合`:''}；CSV 报表 ${n} 行（不含表头），同日期范围。`}
$('#exportBtn').onclick=()=>{_dataErr='';renderExportPreview();const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([exportJSONText()],{type:'application/json'}));a.download='nutriscope-data.json';a.click();markBackup();setTimeout(()=>URL.revokeObjectURL(a.href),4000)};
$('#importFile').onchange=async e=>{try{const file=e.target.files[0];if(!file)return;
 if(file.size>5*1024*1024)throw new Error('备份文件超过 5MB');
 const d=sanitizeState(JSON.parse(await file.text()));
 if(!d)throw new Error('不是 NutriScope 备份文件');
 if(!confirm(`导入将覆盖本机数据（备份含 ${d.entries.length} 条记录），继续？`))return;
 d.demoSeeded=true;state=d;save();location.reload()}catch(err){_dataErr='导入失败：'+err.message+'（本机数据未改动）';renderExportPreview();toast('导入失败：'+err.message)}}; // iter200-192 去 alert，aria-live 内联报错
// ===== build384 其他健身/健康应用数据导入（本机解析） =====
let _fitnessParsed=null;
function setFitnessStatus(msg,isErr=false){const el=$('#fitnessImportStatus');if(!el)return;el.textContent=msg;el.classList.toggle('is-error',!!isErr);}
function renderHealthPanel(){
 const sum=$('#healthSummary'),recent=$('#healthRecent'),note=$('#healthSourceNote');if(!sum)return;
 const days=[...(state.healthDays||[])].sort((a,b)=>a.date.localeCompare(b.date));
 if(!days.length){if(note)note.textContent='未导入';sum.innerHTML='<p class="muted small">还没有运动健康数据。点下方「导入其他应用数据」，支持 Apple 健康、华为/小米运动健康、Zepp、Garmin、Strava、Keep、Health Auto Export 等导出的文件。</p>';if(recent)recent.innerHTML='';return}
 const latestDate=days[days.length-1].date;
 const sources=[...new Set(days.flatMap(d=>String(d.source||'').split(' + ').filter(Boolean)))].slice(0,3).join('、')||'其他应用';
 if(note)note.textContent=`${days.length} 天 · ${sources}`;
 const startDate=localDate(new Date(new Date(latestDate+'T00:00:00').getTime()-6*864e5));
 const win=days.filter(d=>d.date>=startDate&&d.date<=latestDate);
 const sdays=win.filter(d=>d.steps!=null),avgSteps=sdays.length?Math.round(sdays.reduce((s,d)=>s+d.steps,0)/sdays.length):null;
 const workMin=win.reduce((s,d)=>s+(d.workoutMin||0),0);
 const slp=win.filter(d=>d.sleepH!=null),avgSleep=slp.length?Math.round(slp.reduce((s,d)=>s+d.sleepH,0)/slp.length*10)/10:null;
 const td=days.find(d=>d.date===today);
 const rows=[['今日步数',td?.steps!=null?formatNum(td.steps,0,true):'—',td?.steps!=null?'步':'未记录'],
  ['近7天日均步数',avgSteps!=null?formatNum(avgSteps,0,true):'—',avgSteps!=null?`步 · ${sdays.length}天`:'步'],
  ['近7天运动',formatNum(Math.round(workMin),0,true),'分钟'],
  ['近7天睡眠',avgSleep!=null?formatNum(avgSleep,1):'—',avgSleep!=null?'小时 · 平均':'小时']];
 sum.innerHTML=`<div class="mine-summary-grid" role="list" aria-label="运动活动摘要">${rows.map(([k,v,u])=>`<div class="mine-summary-item" role="listitem"><span>${k}</span><b>${v} <small>${u}</small></b></div>`).join('')}</div><p class="muted small">统计窗口截至 ${latestDate}（最新导入数据日期）· 来源：${esc(sources)}；仅作活动参考，不自动改每日能量目标。</p>`;
 const list=[...days].reverse().slice(0,7);
 recent.innerHTML=`<ul class="health-day-list" aria-label="最近 7 条运动与活动记录">${list.map(d=>{
  const parts=[];if(d.steps!=null)parts.push(`${formatNum(d.steps,0,true)} 步`);if(d.activeKcal!=null)parts.push(`活动 ${formatNum(d.activeKcal,0,true)} kcal`);if(d.workoutMin)parts.push(`运动 ${d.workoutMin} 分钟`);if(d.distanceKm!=null&&d.distanceKm>0)parts.push(`距离 ${formatNum(d.distanceKm,d.distanceKm>=10?0:1)} km`);if(d.sleepH!=null)parts.push(`睡眠 ${formatNum(d.sleepH,1)} 小时`);if(d.restingHr!=null)parts.push(`静息心率 ${d.restingHr}`);
  return `<li><span class="hd-date">${d.date.slice(5)}</span><span class="hd-vals">${parts.join(' · ')||'—'}</span></li>`;}).join('')}</ul>`;
}
function renderFitnessPreview(){
 const box=$('#fitnessPreview');if(!box)return;
 const p=_fitnessParsed;if(!p){box.hidden=true;box.innerHTML='';return}
 const s=F.summarizeFitness(p),av=F.fitnessKindsAvailable(p),rows=[];
 const rng=a=>a&&a.length?`${a[0]}${a.length>1?` 至 ${a[a.length-1]}`:''}`:'';
 if(av.weights)rows.push(`<label class="fitness-check"><input type="checkbox" data-fit-kind="weights" checked><span><b>体重记录 ${s.weights} 条</b><small>${rng(s.weightDates)} · 同日期会覆盖食衡原记录</small></span></label>`);
 if(av.activity){const n=Math.max(1,s.activityDays);rows.push(`<label class="fitness-check"><input type="checkbox" data-fit-kind="activity" checked><span><b>步数与活动消耗 ${s.activityDays} 天</b><small>日均约 ${formatNum(Math.round(s.totalSteps/n),0,true)} 步 · 活动 ${formatNum(Math.round(s.totalActiveKcal/n),0,true)} kcal（多设备已去重）</small></span></label>`);}
 if(av.workouts)rows.push(`<label class="fitness-check"><input type="checkbox" data-fit-kind="workouts" checked><span><b>运动记录 ${s.workoutCount||s.workoutDays} ${s.workoutCount?'次':'天'}</b><small>合计 ${s.workoutMin} 分钟${s.workoutDays?` · ${s.workoutDays} 个运动日`:''}</small></span></label>`);
 if(av.sleep){
  if(s.sleepDays&&s.heartDays)rows.push(`<label class="fitness-check"><input type="checkbox" data-fit-kind="sleep" checked><span><b>睡眠 ${s.sleepDays} 晚、静息心率 ${s.heartDays} 天</b><small>平均睡眠 ${s.sleepAvg} 小时</small></span></label>`);
  else if(s.sleepDays)rows.push(`<label class="fitness-check"><input type="checkbox" data-fit-kind="sleep" checked><span><b>睡眠 ${s.sleepDays} 晚</b><small>平均 ${s.sleepAvg} 小时</small></span></label>`);
  else rows.push(`<label class="fitness-check"><input type="checkbox" data-fit-kind="sleep" checked><span><b>静息心率 ${s.heartDays} 天</b><small>取每主来源日均值</small></span></label>`);
 }
 box.innerHTML=`<div class="fitness-preview-head"><b>识别为 ${esc(p.source)}</b>${s.start?`<span class="muted small">${esc(s.start)}${s.end&&s.end!==s.start?` 至 ${esc(s.end)}`:''}</span>`:''}<span class="muted small">${esc(p.fileName||'')}</span></div><div class="fitness-checks">${rows.join('')}</div><p class="muted small">按日期合并：同日期体重覆盖食衡原记录（档案体重取最新一条）；步数/活动消耗/运动/睡眠以本次导入为准；只写入勾选的数据类型，不修改每日能量目标。</p>${p.notes?.length?`<p class="muted small">${esc(p.notes.join('；'))}</p>`:''}<div class="form-row"><button id="fitnessApply" class="primary" type="button">导入选中数据</button><button id="fitnessCancel" class="ghost" type="button">取消</button></div>`;
 box.hidden=false;
 box.querySelector('#fitnessCancel').onclick=()=>{_fitnessParsed=null;const f=$('#fitnessFile');if(f)f.value='';renderFitnessPreview();setFitnessStatus('已取消本次导入，本机数据未改动。')};
 box.querySelector('#fitnessApply').onclick=applyFitnessImport;
}
function applyFitnessImport(){
 const p=_fitnessParsed;if(!p)return;
 const sel={};['weights','activity','workouts','sleep'].forEach(k=>{sel[k]=!!$(`#fitnessPreview [data-fit-kind="${k}"]`)?.checked});
 if(!Object.values(sel).some(Boolean)){toast('至少勾选一类数据');return}
 const s=F.summarizeFitness(p),done=[];
 try{
  if(sel.weights&&p.weights.length){
   state.weights=F.mergeFitnessWeights(state.weights||[],p.weights);
   state.profile={...state.profile,weightKg:C.latestWeightKg(state.weights,state.profile.weightKg)};
   done.push(`体重 ${p.weights.length} 条`);
  }
  if((sel.activity||sel.workouts||sel.sleep)&&p.days.length){
   state.healthDays=F.mergeHealthDays(state.healthDays||[],p.days,{activity:sel.activity,workouts:sel.workouts,sleep:sel.sleep});
   if(sel.activity&&s.activityDays)done.push(`活动 ${s.activityDays} 天`);
   if(sel.workouts&&(s.workoutCount||s.workoutDays))done.push(`运动 ${s.workoutCount||s.workoutDays} ${s.workoutCount?'次':'天'}`);
   if(sel.sleep&&(s.sleepDays||s.heartDays))done.push(s.sleepDays?`睡眠 ${s.sleepDays} 晚${s.heartDays?`、静息心率 ${s.heartDays} 天`:''}`:`静息心率 ${s.heartDays} 天`);
  }
  if(!done.length){toast('没有可导入的数据');return}
  save();render();try{renderWeightHistory();drawWeight();}catch{}
  _fitnessParsed=null;const inp=$('#fitnessFile');if(inp)inp.value='';renderFitnessPreview();
  setFitnessStatus(`已导入：${done.join('、')}。可在「我的 → 运动与活动」查看。`);
  toast(`已导入：${done[0]}${done.length>1?' 等':''}`);
 }catch(err){setFitnessStatus('导入失败：'+(err?.message||err)+'（本机数据未改动）',true);toast('导入失败：'+(err?.message||err));}
}
$('#fitnessFile')?.addEventListener('change',async e=>{
 const file=e.target.files?.[0];if(!file)return;
 const name=file.name||'',lower=name.toLowerCase();
 const max=(lower.endsWith('.zip')||lower.endsWith('.xml'))?300*1024*1024:lower.endsWith('.fit')?50*1024*1024:30*1024*1024;
 if(file.size>max){const msg=`文件超过 ${Math.round(max/1024/1024)}MB，请精简/解压后再选择（Apple 健康可只保留 export.xml 或按年份拆分）`;setFitnessStatus('读取失败：'+msg,true);toast('文件过大，未导入');e.target.value='';return}
 const label=$('#fitnessFileLabel');label?.classList.add('is-loading');
 try{
  _fitnessParsed=null;renderFitnessPreview();setFitnessStatus('正在本机解析文件…（大文件可能需要几秒）');
  await new Promise(r=>setTimeout(r,30));
  const buf=await file.arrayBuffer();
  const res=await F.parseFitnessFile(name,buf,today);
  const av=F.fitnessKindsAvailable(res);
  if(!av.weights&&!av.activity&&!av.workouts&&!av.sleep)throw new Error('没有识别到可导入的体重/步数/运动/睡眠数据');
  _fitnessParsed=res;renderFitnessPreview();
  const s=F.summarizeFitness(res);
  setFitnessStatus(`解析完成：识别为 ${res.source}${s.start?`（${s.start}${s.end&&s.end!==s.start?` 至 ${s.end}`:''}）`:''}，请勾选要导入的数据后确认。`);
 }catch(err){const msg=err?.message||String(err);_fitnessParsed=null;renderFitnessPreview();setFitnessStatus('读取失败：'+msg,true);toast('读取失败：'+msg);e.target.value='';}
 finally{label?.classList.remove('is-loading');}
});
$('#healthImportBtn')?.addEventListener('click',()=>{
 setTab('settings');
 setTimeout(()=>{const g=$('#fitnessGroup');if(g)g.scrollIntoView({block:'start',behavior:reducedMotion()?'auto':'smooth'});setFitnessStatus('选择导出文件开始导入（文件只在本机解析，不上传）。')},80);
});
let _rzT,_rzW=window.innerWidth;addEventListener('resize',()=>{if(window.innerWidth===_rzW)return;_rzW=window.innerWidth;clearTimeout(_rzT);_rzT=setTimeout(()=>render(),180)});
matchMedia('print').addEventListener?.('change',()=>render()); /* iter200-60 打印令牌回浅色后重绘canvas，否则深色图表浅字印白纸 */
// v142 PWA 更新提示：紧凑单行胶囊，动态读取版本号，按 Dock 实际位置避让
if('serviceWorker' in navigator){
 let _swReg=null;
 const placeSwBar=bar=>{const dock=document.querySelector('.tabbar');
  const dockVisible=dock&&getComputedStyle(dock).display!=='none';
  const dockTop=dockVisible?dock.getBoundingClientRect().top:innerHeight;
  const gap=dockVisible?12:16;
  bar.style.bottom=Math.max(gap,Math.round(innerHeight-dockTop+gap))+'px';};
 const showSwUpdate=()=>{if(document.querySelector('#swUpdateBar'))return;const bar=document.createElement('div');
  bar.id='swUpdateBar';bar.className='sw-update';bar.setAttribute('role','status');bar.setAttribute('aria-live','polite');
  bar.innerHTML='<span class="sw-msg"><i class="sw-dot" aria-hidden="true"></i><span id="swUpdateText">发现新版本</span></span><button type="button" id="swReload">立即刷新</button><button type="button" id="swLater" aria-label="稍后提醒">×</button>';
  document.body.appendChild(bar);placeSwBar(bar);
  fetch('version.json?t='+Date.now(),{cache:'no-store'}).then(r=>r.ok?r.json():null).then(d=>{const b=+((d||{}).build||0);if(b>0){const t=bar.querySelector('#swUpdateText');if(t)t.textContent='发现新版本 v'+(b/1000).toFixed(3);placeSwBar(bar);}}).catch(()=>{});
  bar.querySelector('#swReload').onclick=()=>{try{_swReg&&_swReg.waiting&&_swReg.waiting.postMessage({type:'SKIP_WAITING'})}catch(e){}location.reload()};
  bar.querySelector('#swLater').onclick=()=>bar.remove();};
 const repositionSwBar=()=>{const bar=document.querySelector('#swUpdateBar');if(bar)placeSwBar(bar);};
 window.addEventListener('resize',repositionSwBar,{passive:true});
 window.addEventListener('orientationchange',repositionSwBar,{passive:true});
 if(window.visualViewport)window.visualViewport.addEventListener('resize',repositionSwBar,{passive:true});
 navigator.serviceWorker.register('sw.js').then(reg=>{
  _swReg=reg;
  if(reg.waiting)showSwUpdate();
  reg.addEventListener('updatefound',()=>{const nw=reg.installing;if(!nw)return;
   nw.addEventListener('statechange',()=>{if(nw.state==='installed'&&navigator.serviceWorker.controller)showSwUpdate();});});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)reg.update().catch(()=>{});});
 }).catch(()=>{});
}
// First render happens in setTab() at the end, after all consts initialize.

// --- Custom-target recommendations: user sets desired intake, we rank
// recipes, single foods/ingredients, and greedily assemble a menu. ---
const CT_KEYS=['protein','fiber','calcium','iron','vitC'];
const CT_LABEL={kcal:'热量',protein:'蛋白质',fiber:'纤维',calcium:'钙',iron:'铁',vitC:'维生素C'};
const CT_UNIT={kcal:'kcal',protein:'g',fiber:'g',calcium:'mg',iron:'mg',vitC:'mg'};
function coverage(n,t){ // 0..1 mean capped coverage of nutrient targets
 const ks=CT_KEYS.filter(k=>t[k]>0); if(!ks.length)return 0;
 return ks.reduce((a,k)=>a+Math.min(1,(n[k]||0)/t[k]),0)/ks.length;}
function matchScore(n,t){ // coverage minus calorie overshoot penalty
 let s=coverage(n,t);
 if(t.kcal>0&&n.kcal>t.kcal)s-=Math.min(.5,(n.kcal-t.kcal)/t.kcal*.6);
 return s;}
const customMenuState={variant:0,exclude:new Set()};
function renderCustom(x){
 const t=state.customTargets, el=$('#customRec'); if(!el)return;
 syncTargetSummary();syncTargetUI();
 const recsAll=allRecipes().filter(r=>r.items&&r.items.length&&!r.items.some(([id])=>avoided(foodById(id))))
   .map(r=>{const n=recipeNutrition(r);return{r,n,s:matchScore(n,t)}})
   .sort((a,b)=>b.s-a.s);
 const recs=recsAll.slice(0,3);
 // Single foods/ingredients: nutrient yield toward targets per 100 kcal.
 // 中文食物库足够时只用中文名候选，避免自动拼配菜单混进 "Broccoli raab, cooked" 这类英文数据名。
 const _foodCand=ALL_FOODS.filter(f=>f.kcal>=20&&f.kcal<=450&&f.category!=='fat'&&!avoided(f))
   .map(f=>{const per100=100/f.kcal;
     const y=CT_KEYS.filter(k=>t[k]>0).reduce((a,k)=>a+Math.min(1,(f[k]||0)*per100/t[k]),0);
     return{f,y}});
 const _zhCand=_foodCand.filter(o=>hasZhName(o.f));
 const foodsPool=(_zhCand.length>=8?_zhCand:_foodCand).sort((a,b)=>b.y-a.y).slice(0,16);
 // v141 搭配建议可「去掉」单项、「换一项」重新拼配（不改目标，不写库）。
 const availFoods=foodsPool.filter(({f})=>!customMenuState.exclude.has('f:'+f.id));
 const vOff=availFoods.length?customMenuState.variant%availFoods.length:0;
 const foods=[...availFoods.slice(vOff),...availFoods.slice(0,vOff)].slice(0,8);
 const menuRecs=recsAll.slice(0,6).filter(o=>!customMenuState.exclude.has('r:'+o.r.id));
 const menuRec=menuRecs.length?menuRecs[customMenuState.variant%menuRecs.length]:null;
 // Greedy menu: best recipe + ingredient portions that most raise coverage
 // without blowing the calorie target by more than 10%.
 const menu=[]; let tot={kcal:0,protein:0,fiber:0,calcium:0,iron:0,vitC:0};
 const add=(name,n,foodId,grams,isRecipe=false,key='')=>{menu.push({name,n,foodId,grams,isRecipe,key});
   Object.keys(tot).forEach(k=>tot[k]+=n[k]||0);};
 if(menuRec&&coverage(menuRec.n,t)>0)add(menuRec.r.name,menuRec.n,menuRec.r.id,null,true,'r:'+menuRec.r.id);
 for(let step=0;step<4;step++){
   let best=null;
   for(const {f} of foods.slice(0,8))for(const g of [50,100,150,200]){
     const n=C.scaleFood(f,g);
     if(t.kcal>0&&tot.kcal+n.kcal>t.kcal*1.1)continue;
     const gain=coverage({...tot,protein:tot.protein+n.protein,fiber:tot.fiber+n.fiber,
       calcium:tot.calcium+n.calcium,iron:tot.iron+n.iron,vitC:tot.vitC+n.vitC},t)-coverage(tot,t);
     if(gain>0.01&&(!best||gain>best.gain))best={f,g,n,gain};}
   if(!best)break;
   add(foodLabel(best.f).main,best.n,best.f.id,best.g,false,'f:'+best.f.id);}
 const pct=k=>t[k]>0?cu('menuPct-'+k,tot[k]/t[k]*100)+'%':'—';
 const covKeys=['kcal',...CT_KEYS].filter(k=>(t[k]||0)>0);
 const gapLine=k=>{if(!(t[k]>0))return '';const diff=t[k]-tot[k],dec=['protein','fiber','iron'].includes(k)?1:0,tol=dec?0.05:0.5;
  if(Math.abs(diff)<=tol)return '<small class="cov-gap ok">正好达标</small>';
  return diff>0?`<small class="cov-gap under">差 ${formatNum(diff,dec)} ${CT_UNIT[k]}</small>`:`<small class="cov-gap over">超 ${formatNum(-diff,dec)} ${CT_UNIT[k]}</small>`;};
 const menuHtml=menu.length?`<article class="recipe recipe-card menu-card">
    <div class="rc-head"><div><h4>今日搭配建议</h4><div class="rc-tags"><span class="tag">自动拼配</span><span class="rc-time">共 ${menu.length} 项</span></div></div></div>
    <div class="rc-ingredients">${menu.map(m=>`<span class="ing-chip menu-chip"><b>${esc(m.name)}</b><span>${m.isRecipe?'整份':formatNum(m.grams,0)+'g'}</span><button type="button" class="chip-x" data-menu-exclude="${esc(m.key)}" aria-label="去掉 ${esc(m.name)}" title="去掉">×</button></span>`).join('')}</div>
    <p class="muted small menu-tip">点 × 去掉不想吃的，或点「换一项」重新搭配。</p>
    <div class="rc-metrics cov">${covKeys.map(k=>`<div class="rc-metric"><span>${CT_LABEL[k]}</span><b>${pct(k)}</b><small>${cu('menuTot-'+k,tot[k],k==='protein'||k==='fiber'?1:0)} / ${formatNum(t[k],Number.isInteger(t[k])?0:1)} ${CT_UNIT[k]}</small>${gapLine(k)}</div>`).join('')}</div>
    <div class="menu-actions"><button type="button" class="ghost small-btn" id="menuReroll">换一项</button><button class="ghost rc-action" id="addMenu">整套加入今日</button></div></article>`
  :covKeys.length?`<div class="menu-empty"><p class="muted small">搭配项都去掉了，点下面重新搭配。</p><button type="button" class="ghost small-btn" id="menuReroll">恢复自动搭配</button></div>`
  :'<p class="muted">目标太低或为 0——填上你想摄入的量，或点上方预设（补齐今日缺口等）。</p>';
 el.innerHTML=`
  <h4 class="rec-h">推荐菜单（自动拼配）</h4>
  ${menuHtml}
  <h4 class="rec-h">最匹配的食谱</h4>
  ${recs.length?recs.map(({r,n,s})=>recipeCardHtml(r,n,{prefix:'custom',extraTag:`<span class="tag rc-match">匹配 ${cu('custom-'+r.id+'-match',Math.max(0,s*100))}%</span>`,extraNutrition:true})).join(''):'<p class="empty-state" role="status">忌口把内置食谱都避开了，放宽忌口后这里会出现匹配食谱。</p>'}
  <h4 class="rec-h">高收益食物 / 原料（每 100 kcal 补得最多）</h4>
  ${foods.length?`<div class="food-hits">${foods.map(({f})=>{const l=foodLabel(f);return `<button class="ghost food-hit" data-ing="${esc(f.id)}"><span class="fh-name">${esc(l.main)}${l.sub?`<small class="fh-en">${esc(l.sub)}</small>`:''}</span><span class="fh-meta">蛋白 ${cun('ing-'+f.id+'-protein',f.protein)}g · 纤维 ${cun('ing-'+f.id+'-fiber',f.fiber)}g · 钙 ${cun('ing-'+f.id+'-calcium',f.calcium,0)}mg /100g</span></button>`}).join('')}</div>`:'<p class="empty-state" role="status">没有符合当前目标与忌口的原料，调高目标或放宽忌口试试。</p>'}`;
 bindCountups(el);
 const menuReroll=$('#menuReroll');
 if(menuReroll)menuReroll.onclick=()=>{customMenuState.variant++;if(!menu.length)customMenuState.exclude.clear();renderCustom(computed());toast('已换一组搭配')};
 el.querySelectorAll('[data-menu-exclude]').forEach(b=>b.onclick=()=>{customMenuState.exclude.add(b.dataset.menuExclude);renderCustom(computed());toast('已去掉这一项')});
 const addMenu=$('#addMenu');
 if(addMenu)addMenu.onclick=()=>{const k=+($('#servings')?.value||1),meal=$('#mealSelect').value;
   menu.forEach(m=>{
   if(m.grams)state.entries.push({foodId:m.foodId,grams:Math.round(m.grams*k),meal,date:today});
   else{const r=allRecipes().find(v=>v.id===m.foodId);r&&r.items.forEach(([foodId,grams])=>state.entries.push({foodId,grams:Math.round(grams*k),meal,date:today}));}});
   expandMeal(meal);save();render();toast('推荐菜单已加入今日'+meal);};
 bindRecipeActions(el);
 el.querySelectorAll('[data-ing]').forEach(btn=>btn.onclick=()=>{
   selectedFoodId=btn.dataset.ing;setTab('log');showFoodResults('');});
}
// v141 目标表单默认折叠成一行摘要，点修改才展开；状态记在本机。
let targetOpen=lsGet('nutriscope-target-open')==='1';
function syncTargetSummary(){
 const t=state.customTargets||{},s=$('#targetSummary');if(!s)return;
 s.innerHTML=[`${formatNum(t.kcal||0,0)} kcal`,`蛋白 ${formatNum(t.protein||0,0)} g`,`纤维 ${formatNum(t.fiber||0,0)} g`,`钙 ${formatNum(t.calcium||0,0)} mg`,`铁 ${formatNum(t.iron||0,0)} mg`,`维C ${formatNum(t.vitC||0,0)} mg`].map(x=>`<span class="ts-item">${x}</span>`).join(' · '); // iter200-36 每项不拆，数值与单位不分离
}
function syncTargetUI(){
 const ed=$('#targetEditor'),btn=$('#targetToggle');if(!ed||!btn)return;
 ed.hidden=!targetOpen;btn.textContent=targetOpen?'收起':'修改';btn.setAttribute('aria-expanded',String(targetOpen));
}
$('#targetToggle')?.addEventListener('click',()=>{targetOpen=!targetOpen;lsSet('nutriscope-target-open',targetOpen?'1':'0');syncTargetUI();});
function syncTargetInputs(){document.querySelectorAll('[data-ct]').forEach(i=>i.value=state.customTargets[i.dataset.ct]);}
document.querySelectorAll('[data-ct]').forEach(i=>i.oninput=()=>{
 state.customTargets[i.dataset.ct]=_num(i.value,0,0,{kcal:4000,protein:500,fiber:200,calcium:5000,iron:200,vitC:2000}[i.dataset.ct]||4000);save();render();});
document.querySelectorAll('[data-preset]').forEach(b=>b.onclick=()=>{
 const x=computed();
 const presets={
  gap:Object.fromEntries([['kcal',x.kcal],['protein',x.targets.proteinG],['fiber',x.targets.fiber],
       ['calcium',x.targets.calcium],['iron',x.targets.iron],['vitC',x.targets.vitC]]
       .map(([k,t])=>[k,C.nutrientMissingState(x.totals,k)==='known'?Math.max(0,Math.round(t-x.totals[k])):0])), // iter212 缺失营养素缺口不按0算
  protein:{kcal:650,protein:55,fiber:8,calcium:300,iron:6,vitC:40},
  fiber:{kcal:550,protein:30,fiber:16,calcium:450,iron:6,vitC:80},
  light:{kcal:380,protein:28,fiber:9,calcium:250,iron:4,vitC:70}};
 state.customTargets=presets[b.dataset.preset];save();syncTargetInputs();render();});
// iter200-180 食谱份数记忆：加载时回填上次份数（旧代码误写在预设按钮 onclick 内从不执行），
// 钳制到现有选项范围并回写规范值；仅本机 nutriscope-servings，不改营养算法。
{const sel=$('#servings');
 if(sel){const v=C.clampServings(lsGet('nutriscope-servings'));
  sel.value=String(v);lsSet('nutriscope-servings',String(v));
  sel.addEventListener('change',()=>lsSet('nutriscope-servings',String(C.clampServings(sel.value))));}}
syncTargetInputs();




// --- Period selector: today / this week / this month / custom span. ---
function syncPeriodUI(){
 document.querySelectorAll('[data-period]').forEach(b=>{b.classList.toggle('active',b.dataset.period===state.period.type);b.setAttribute('aria-pressed',b.dataset.period===state.period.type)});
 $('#customPeriod').hidden=state.period.type!=='custom';
 $('#periodStart').value=state.period.start;$('#periodEnd').value=state.period.end;
 $('#periodStart').max=today;$('#periodEnd').max=today;
 // 底栏第一个按钮文案随周期联动（自定义为起止日期上下两行）；切到其它 tab 也保持周期名
 const _tl=C.periodTabLabel(state.period),_lab=$('#todayTabLabel'),_btn=document.querySelector('.tabbar button[data-tab="today"]');
 if(_lab){_lab.classList.toggle('two',_tl.lines.length>1);
  _lab.innerHTML=_tl.lines.map(l=>`<span>${l}</span>`).join('');}
 if(_btn)_btn.setAttribute('aria-label',_tl.aria);}
document.querySelectorAll('[data-period]').forEach(b=>b.onclick=()=>{
 state.period.type=b.dataset.period;save();syncPeriodUI();animateData();});
$('#periodStart').onchange=e=>{if(e.target.value){state.period.start=e.target.value;
 if(state.period.start>state.period.end)state.period.end=state.period.start;save();syncPeriodUI();render();}};
$('#periodEnd').onchange=e=>{if(e.target.value){state.period.end=e.target.value>today?today:e.target.value;
 if(state.period.end<state.period.start)state.period.start=state.period.end;save();syncPeriodUI();render();}};
$('#clearDemo').onclick=()=>{const n=state.entries.filter(e=>e.demo).length;if(!n){toast('没有演示记录');return}if(!confirm(`清除 ${n} 条演示记录？你的真实记录不受影响。`))return;state.entries=state.entries.filter(e=>!e.demo);save();render();syncDemoBanner();toast('演示记录已清除')};
// 注入演示数据：先清旧 demo（重复点击不堆积），真实记录原样保留；
// 只用内置 FOODS 的 id，食物库未加载完也能注入且营养不回退。
function injectDemo(){
 const demo=C.buildDemoEntries({targetKcal:computed().kcal,foods:FOODS})
  .filter(e=>FOODS.some(f=>f.id===e.foodId));
 state.entries=[...state.entries.filter(e=>!e.demo),...demo];
 state.demoSeeded=true;lsSet('nutriscope-demo-banner','0');
 save();render();syncDemoBanner();
 toast(`已注入演示数据：2026-11-01 至 2027-01-01 · 62 天 · ${demo.length} 条（真实记录保留）`);}
$('#injectDemo').onclick=injectDemo;
$('#demoInject2')?.addEventListener('click',injectDemo);
function syncDemoBanner(){const b=$('#demoBanner');if(!b)return;
 b.hidden=!(state.entries.some(e=>e.demo)&&lsGet('nutriscope-demo-banner')!=='1');}
$('#demoDismiss')?.addEventListener('click',()=>{lsSet('nutriscope-demo-banner','1');syncDemoBanner();});
$('#demoClear2')?.addEventListener('click',()=>$('#clearDemo').click());
let _animT;function animateData(){document.body.classList.add('first-load');render();
 clearTimeout(_animT);_animT=setTimeout(()=>document.body.classList.remove('first-load'),1600);}
syncPeriodUI();syncDemoBanner();
document.body.classList.add('first-load');
setTimeout(()=>document.body.classList.remove('first-load'),1600);

// iter200-177 模块全部展开/收起：折叠注册表（今日/记录有折叠模块的页），
// 沿用各页现有折叠机制与本机记忆，不改模块顺序数据；食谱/我的模块无折叠机制不加。
const _foldPages={today:[],log:[]};
function updateFoldTools(page){
 const list=_foldPages[page]||[],open=list.filter(m=>!m.isClosed()).length;
 const c=document.querySelector(`[data-fold-count="${page}"]`);
 if(c)c.textContent=list.length?`模块 ${open}/${list.length} 已展开`:'';
 document.querySelectorAll(`[data-fold-all^="${page}:"]`).forEach(b=>{
  b.disabled=b.dataset.foldAll.endsWith(':open')?open===list.length:open===0;});}
function initFoldTools(page){
 document.querySelectorAll(`[data-fold-all^="${page}:"]`).forEach(b=>{
  b.addEventListener('click',()=>{
   const closed=b.dataset.foldAll.endsWith(':close');
   (_foldPages[page]||[]).forEach(m=>m.set(closed));
   if(page==='log')document.querySelectorAll('#logModules details.fold')
    .forEach(d=>{d.open=!closed}); // iter200-178 记录页快捷工具折叠区一并展开/收起（本身无记忆）
   updateFoldTools(page);});});
 updateFoldTools(page);}
// --- Collapsible Today modules: header stays, body folds. State persisted. ---
function initCollapse(){
 let saved={};try{saved=JSON.parse(lsGet('nutriscope-collapsed')||'{}')}catch{}
 document.querySelectorAll('#todayModules .module:not([data-module="hero"])').forEach(mod=>{
   const body=document.createElement('div');body.className='module-body';
   const inner=document.createElement('div');inner.className='module-inner';
   [...mod.childNodes].forEach(n=>inner.appendChild(n));body.appendChild(inner);
   const btn=document.createElement('button');btn.className='collapse-btn';
   btn.setAttribute('aria-label','折叠/展开 '+mod.dataset.label);
   btn.textContent='▾';
   mod.append(body);
   // Put the button beside the module's existing title when it has one;
   // otherwise pin it to the module's top-right corner. No extra title bar.
   const title=body.querySelector('.panel-head, .kicker');
   if(title){mod.insertBefore(title,body);title.appendChild(btn);}
   else{const row=document.createElement('div');row.className='module-tagrow';
     row.innerHTML=`<span>${mod.dataset.label}</span>`;row.appendChild(btn);
     mod.insertBefore(row,body);}
   const closed=saved[mod.dataset.module] ?? (mod.dataset.module==='sub');
   mod.classList.toggle('closed',!!closed);btn.setAttribute('aria-expanded',!closed);
   const setClosed=closed=>{
     if(mod.classList.contains('closed')===closed)return;
     mod.classList.toggle('closed',closed);
     saved[mod.dataset.module]=closed;btn.setAttribute('aria-expanded',!closed);
     lsSet('nutriscope-collapsed',JSON.stringify(saved));
     if(!mod.classList.contains('closed')){
       mod.classList.remove('animating');void mod.offsetWidth;mod.classList.add('animating');
       setTimeout(()=>mod.classList.remove('animating'),1400);
       // v119：手动收起→展开，区内全部数据数字（指标卡/百分比/小字/条）从 0 重滚；
       // 先重置记账起点并同步写 0 帧防闪终值，再统一补间（reduced 直达终值）。
       // 首次加载不走这里；普通 render 也不重置（从当前显示值续接不变）。
       resetCountups(mod);runMetricTweens(mod);bindCountups(mod);}
     if(!mod.classList.contains('closed')&&mod.dataset.module==='charts'){
       // 环中心数字（canvas）同样从 0 滚，环/柱进度 600ms easeOutQuart 同步重播
       const x=computed(),pd=periodData(x);
       const pt=state.period.type==='today'?x.totals:pd.avg;
       if(reducedMotion()){drawWeek(x,pd);drawMacro(x,pt);}
       else{let _prog=0,_center=0;resetValue('ringKcal',0);resetValue('chartProg',0);
        const _draw=()=>{drawWeek(x,pd,_prog);drawMacro(x,pt,_prog,_center);};
        _draw();
        tweenValue('ringKcal',pt.kcal,{duration:450,onUpdate:v=>{_center=v;_draw();}});
        tweenValue('chartProg',1,{duration:600,ease:easeOutQuart,onUpdate:v=>{_prog=v;_draw();}});}}
     updateFoldTools('today');};
   const toggle=()=>setClosed(!mod.classList.contains('closed'));
   _foldPages.today.push({isClosed:()=>mod.classList.contains('closed'),set:setClosed});
   btn.onclick=e=>{e.stopPropagation();toggle();};
   const head=mod.querySelector('.panel-head, .module-tagrow');
   if(head){head.style.cursor='pointer';head.onclick=toggle;}});
}
initCollapse();initFoldTools('today');
// --- v139: 记录页所有模块可收纳（收起只留标题栏，状态分别持久化）。 ---
function initLogCollapse(){
 const KEY='nutriscope-log-collapsed-v1';
 let saved={};try{saved=JSON.parse(lsGet(KEY)||'{}')}catch{}
 document.querySelectorAll('#logModules .module').forEach(mod=>{
   const id=mod.dataset.logModule;if(!id)return;
   const head=[...mod.children].find(el=>el.matches?.('.panel-head,.sub-head'));
   if(!head)return;
   let header=head;
   if(head.matches('.sub-head')){
     header=document.createElement('div');header.className='log-head-row';
     mod.insertBefore(header,head);header.appendChild(head);
   }
   const btn=document.createElement('button');btn.type='button';btn.className='collapse-btn';
   btn.setAttribute('aria-label','折叠/展开 '+mod.dataset.label);
   btn.textContent='▾';header.appendChild(btn);
   const body=document.createElement('div');body.className='module-body';
   const inner=document.createElement('div');inner.className='module-inner';
   [...mod.childNodes].filter(n=>n!==header).forEach(n=>inner.appendChild(n));
   body.appendChild(inner);mod.appendChild(body);
   const defaultClosed=id==='photo';
   const setClosed=(closed,animate)=>{
     mod.classList.toggle('closed',closed);
     btn.setAttribute('aria-expanded',String(!closed));
     body.toggleAttribute('inert',closed);
     if(animate&&!closed){
       mod.classList.remove('animating');void mod.offsetWidth;mod.classList.add('animating');
       setTimeout(()=>mod.classList.remove('animating'),1400);
       resetCountups(mod);bindCountups(mod);
     }
   };
   setClosed(saved[id]??defaultClosed,false);
   const set=closed=>{ // iter200-178 全部展开/收起沿用同一记忆键
     if(mod.classList.contains('closed')===closed)return;
     saved[id]=closed;lsSet(KEY,JSON.stringify(saved));setClosed(closed,true);
     updateFoldTools('log');};
   const toggle=()=>set(!mod.classList.contains('closed'));
   _foldPages.log.push({isClosed:()=>mod.classList.contains('closed'),set});
   btn.addEventListener('click',e=>{e.stopPropagation();toggle();});
   header.style.cursor='pointer';header.addEventListener('click',toggle);
 });
}
initLogCollapse();initFoldTools('log');
// v119：所有 <details> 折叠区（快捷工具/拍照/设置内工具等）展开时，
// 区内数据数字从 0 重滚；收起不倒滚，再展开重滚。
document.querySelectorAll('details.fold,details.photo-fold').forEach(d=>{
 d.addEventListener('toggle',()=>{
  if(!d.open)return;
  resetCountups(d);bindCountups(d);});});

// --- 长按模块拖动排序（今日 / 记录 / 食谱 / 我的；各页顺序分别保存）。 ---
const SORTABLE_CONTAINERS=[
 {sel:'#todayModules',key:'nutriscope-order-v3',legacy:'nutriscope-order-v2'},
 {sel:'#logModules',key:'nutriscope-log-order-v2',legacy:'nutriscope-log-order-v1'},
 {sel:'#recipesModules',key:'nutriscope-recipes-order-v1'},
 {sel:'#mineModules',key:'nutriscope-mine-order-v1'},
 {sel:'#panel-settings',key:'nutriscope-settings-order-v1'}
];
const SORT_IGNORE='button,a,input,textarea,select,option,label,video,audio,[contenteditable="true"],.collapse-btn,.water-card,.nutrient-card';
function initSortable(container,storageKey,legacyKey){
 const items=()=>[...container.children].filter(el=>el.matches('[data-sort-id]'));
 function restore(){
  let saved=null;
  for(const k of [storageKey,legacyKey]){
   if(!k)continue;
   try{const v=JSON.parse(lsGet(k)||'null');if(Array.isArray(v)&&v.length){saved=v;break}}catch{}}
  if(!saved)return;
  const list=items(),map=new Map(list.map(el=>[el.dataset.sortId,el])),order=[];
  saved.forEach(id=>{if(map.has(id)&&!order.includes(id))order.push(id)});
  // v140 新增“目标摘要”卡：老用户旧顺序里没有 summary，补在“我的”首位而不是排到末尾。
  list.forEach(el=>{const id=el.dataset.sortId;if(!order.includes(id)){if(storageKey==='nutriscope-mine-order-v1'&&id==='summary')order.unshift(id);else order.push(id)}});
  order.forEach(id=>container.appendChild(map.get(id)));
 }
 function save(){lsSet(storageKey,JSON.stringify(items().map(el=>el.dataset.sortId)));}
 restore();
 // iter200-82 键盘排序（方案二）：标题可聚焦，Alt+↑/↓ 移动 + aria-live 播报，零视觉占位
 let live=document.querySelector('#sortLive');
 if(!live){live=document.createElement('span');live.id='sortLive';live.className='sr-only';live.setAttribute('aria-live','polite');document.body.appendChild(live);}
 items().forEach(item=>{
  const head=item.querySelector('h2:not(.sr-only),h3:not(.sr-only),h4:not(.sr-only)')||item; /* iter200-85 sr-only 标题不作焦点 */
  head.tabIndex=0;head.classList.add('sort-head');
  head.setAttribute('aria-label',(item.dataset.label||head.textContent.trim())+'，按 Alt 加上下方向键调整顺序');
  head.dataset.sortHead=item.dataset.sortId;
 });
 container.addEventListener('keydown',e=>{
  if(!e.altKey||(e.key!=='ArrowUp'&&e.key!=='ArrowDown'))return;
  const head=e.target.closest?.('.sort-head');if(!head)return;
  const item=head.closest('[data-sort-id]');if(!item||item.parentNode!==container)return;
  e.preventDefault();
  const list=items(),i=list.indexOf(item),j=i+(e.key==='ArrowUp'?-1:1);
  const label=item.dataset.label||item.dataset.sortId;
  if(j<0||j>=list.length){live.textContent=label+(j<0?' 已在最前面':' 已在最后面');return;}
  if(e.key==='ArrowUp')container.insertBefore(item,list[j]);
  else container.insertBefore(list[j],item);
  save();
  live.textContent=label+' 已移到第 '+(j+1)+' 位，共 '+list.length+' 个模块';
  head.focus({preventScroll:true});
  item.scrollIntoView({block:'nearest',behavior:reducedMotion()?'auto':'smooth'});
 });
 const LONG=480,MOVE_TOL=8;
 let timer=null,active=null,dragging=false;
 const blockTouch=e=>{if(dragging&&e.cancelable)e.preventDefault()};
 const stopTouch=()=>window.removeEventListener('touchmove',blockTouch);
 const cancelPending=()=>{
  if(timer){clearTimeout(timer);timer=null}
  if(active&&!dragging){if(active.moveRaf)cancelAnimationFrame(active.moveRaf);active=null}
  stopTouch();
 };
 const isItem=el=>el&&el.parentNode===container&&el.matches?.('[data-sort-id]');
 function updatePlaceholder(st,y){
  const list=items().filter(el=>el!==st.item);
  let before=null;
  for(const el of list){const r=el.getBoundingClientRect();if(y<r.top+r.height/2){before=el;break}}
  if(before){if(st.ph.nextElementSibling!==before)container.insertBefore(st.ph,before);}
  else if(st.ph.nextElementSibling!==null){container.appendChild(st.ph);}
 }
 function beginDrag(st){
  dragging=true;st.lastY=st.startY;
  const rect=st.item.getBoundingClientRect();
  const ph=document.createElement('div');ph.className='reorder-placeholder';ph.style.height=rect.height+'px';
  st.item.parentNode.insertBefore(ph,st.item);
  st.item.classList.add('reorder-dragging');
  Object.assign(st.item.style,{position:'fixed',left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:rect.height+'px',margin:'0',transform:'translateY(0)',zIndex:'9000',pointerEvents:'none'});
  document.body.classList.add('reorder-active');
  st.ph=ph;st.rect=rect;
  try{navigator.vibrate?.(15)}catch{}
  const tick=()=>{
   if(!dragging||active!==st||!st.ph)return;
   const y=st.lastY,edge=90;let delta=0;
   if(y<edge)delta=-Math.ceil((edge-y)/edge*18);
   else if(y>innerHeight-edge)delta=Math.ceil((y-(innerHeight-edge))/edge*18);
   if(delta){const before=scrollY;window.scrollBy(0,delta);if(scrollY!==before)updatePlaceholder(st,y);}
   st.raf=requestAnimationFrame(tick);
  };
  st.raf=requestAnimationFrame(tick);
 }
 function endDrag(){
  if(!dragging||!active)return;
  dragging=false;const st=active;
  cancelAnimationFrame(st.raf);if(st.moveRaf)cancelAnimationFrame(st.moveRaf);stopTouch();
  if(st.ph?.parentNode){st.ph.parentNode.insertBefore(st.item,st.ph);st.ph.remove();}
  st.item.classList.remove('reorder-dragging');
  Object.assign(st.item.style,{position:'',left:'',top:'',width:'',height:'',margin:'',transform:'',zIndex:'',pointerEvents:''});
  document.body.classList.remove('reorder-active');
  st.item.classList.remove('reorder-dropped');void st.item.offsetWidth;st.item.classList.add('reorder-dropped');
  setTimeout(()=>st.item.classList.remove('reorder-dropped'),400);
  save();
  active=null;
  let swallowed=false;
  const stop=e=>{if(swallowed)return;swallowed=true;e.preventDefault();e.stopPropagation();document.removeEventListener('click',stop,true);};
  document.addEventListener('click',stop,true);
  setTimeout(()=>document.removeEventListener('click',stop,true),420);
 }
 container.addEventListener('pointerdown',e=>{
  if(dragging)return;
  if(e.pointerType==='mouse'&&e.button!==0)return;
  const item=e.target.closest?.('[data-sort-id]');
  if(!isItem(item))return;
  if(e.target.closest(SORT_IGNORE))return;
  const st={item,pointerId:e.pointerId,startX:e.clientX,startY:e.clientY,lastY:e.clientY};
  active=st;
  // 仅在触摸/按下排序项期间挂非被动 touchmove（拖动时拦截滚动），普通页面滚动零非被动监听
  window.addEventListener('touchmove',blockTouch,{passive:false});
  timer=setTimeout(()=>{timer=null;if(active!==st||dragging)return;beginDrag(st);},LONG);
 });
 window.addEventListener('pointermove',e=>{
  if(dragging&&active){
   if(active.pointerId!==e.pointerId)return;
   active.lastY=e.clientY;
   // 合并原始 pointermove 到 rAF：每帧只写一次 transform、只量一次占位位置
   if(!active.moveRaf)active.moveRaf=requestAnimationFrame(()=>{
    const st=active;if(!st||!dragging||st.moveRaf==null)return;st.moveRaf=null;
    st.item.style.transform=`translateY(${st.lastY-st.startY}px)`;
    updatePlaceholder(st,st.lastY);
   });
   return;
  }
  if(!active||e.pointerId!==active.pointerId)return;
  if(Math.hypot(e.clientX-active.startX,e.clientY-active.startY)>MOVE_TOL)cancelPending();
 },{passive:true});
 window.addEventListener('pointerup',e=>{
  if(dragging){if(active&&active.pointerId===e.pointerId)endDrag();return;}
  if(active&&e.pointerId===active.pointerId)cancelPending();
 });
 window.addEventListener('pointercancel',e=>{
  if(dragging){if(active&&active.pointerId===e.pointerId)endDrag();return;}
  if(active&&e.pointerId===active.pointerId)cancelPending();
 });
 container.addEventListener('contextmenu',e=>{if(e.target.closest?.('input,textarea'))return;e.preventDefault();});
}
SORTABLE_CONTAINERS.forEach(c=>{const el=$(c.sel);if(el)initSortable(el,c.key,c.legacy)});

// v148 首次打开功能指引（只提示一次）；当次看完指引后不再叠弹长按排序提示，留到下次打开。
let _firstGuideShown=false;
function initFirstGuide(){
 const KEY='nutriscope-first-guide-v1';
 if(lsGet(KEY)==='1')return;
 const guide=$('#firstGuide');if(!guide)return;
 _firstGuideShown=true;
 let closed=false;const prevFocus=document.activeElement; /* iter200-65 aria-modal 焦点入内/陷阱/还原 */
 const onKey=e=>{if(e.key==='Escape')close();
  if(e.key==='Tab'){e.preventDefault();$('#firstGuideOk')?.focus()}};
 const close=()=>{
  if(closed)return;closed=true;lsSet(KEY,'1');
  guide.classList.remove('show');
  setTimeout(()=>{guide.hidden=true},220);
  document.removeEventListener('keydown',onKey);
  prevFocus?.focus?.();
 };
 $('#firstGuideOk')?.addEventListener('click',close);
 guide.addEventListener('click',e=>{if(e.target===guide)close()});
 document.addEventListener('keydown',onKey);
 setTimeout(()=>{guide.hidden=false;requestAnimationFrame(()=>{guide.classList.add('show');$('#firstGuideOk')?.focus()})},500);
}
// 首次打开提示：长按模块拖动排序（只提示一次）。
function initReorderHint(){
 if(_firstGuideShown)return;
 const KEY='nutriscope-reorder-hint-v1';
 if(lsGet(KEY)==='1')return;
 const hint=$('#reorderHint');if(!hint)return;
 let closed=false;const prevFocus=document.activeElement;
 const onKey=e=>{if(e.key==='Escape')close();
  if(e.key==='Tab'){e.preventDefault();$('#reorderHintOk')?.focus()}};
 const close=()=>{
  if(closed)return;closed=true;lsSet(KEY,'1');
  hint.classList.remove('show');
  setTimeout(()=>{hint.hidden=true},220);
  document.removeEventListener('keydown',onKey);
  prevFocus?.focus?.();
 };
 $('#reorderHintOk')?.addEventListener('click',close);
 hint.addEventListener('click',e=>{if(e.target===hint)close()});
 document.addEventListener('keydown',onKey);
 setTimeout(()=>{hint.hidden=false;requestAnimationFrame(()=>{hint.classList.add('show');$('#reorderHintOk')?.focus()})},650);
}
initFirstGuide();
initReorderHint();
// iter200-148/149 快捷键帮助：设置/关于入口 + ? 打开，Esc 关闭回焦，焦点陷阱
let _shortcutPrevFocus=null,_shortcutHideT=null;
function openShortcutHelp(){
 const dlg=$('#shortcutHelp');if(!dlg)return;
 clearTimeout(_shortcutHideT);_shortcutHideT=null; // iter200-151 清旧隐藏定时器，关闭220ms内重开不被旧定时器藏掉
 if(!dlg.hidden&&dlg.classList.contains('show'))return;
 _shortcutPrevFocus=document.activeElement;
 dlg.hidden=false;requestAnimationFrame(()=>{dlg.classList.add('show');$('#shortcutHelpClose')?.focus()});}
function closeShortcutHelp(){
 const dlg=$('#shortcutHelp');if(!dlg||dlg.hidden)return;
 dlg.classList.remove('show');clearTimeout(_shortcutHideT);
 _shortcutHideT=setTimeout(()=>{dlg.hidden=true;_shortcutHideT=null},220);
 _shortcutPrevFocus?.focus?.();}
$('#shortcutHelpBtn')?.addEventListener('click',e=>{e.currentTarget.focus();openShortcutHelp()}); // Safari 点按钮不自动聚焦，先聚焦保证 Esc 回焦
$('#shortcutHelpClose')?.addEventListener('click',closeShortcutHelp);
$('#shortcutHelp')?.addEventListener('click',e=>{if(e.target.id==='shortcutHelp')closeShortcutHelp()});
document.addEventListener('keydown',e=>{
 const dlg=$('#shortcutHelp'),open=dlg&&!dlg.hidden&&dlg.classList.contains('show'); // iter200-151 关闭动画期(show已移除)按?可重开
 if(open){
  if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();closeShortcutHelp()} // 同为 document 监听，须 stopImmediate 防设置页 Esc 连带返回
  else if(e.key==='Tab'){e.preventDefault();e.stopImmediatePropagation();$('#shortcutHelpClose')?.focus()}
  return;}
 if(e.key!=='?'||e.metaKey||e.ctrlKey||e.altKey)return;
 const ae=document.activeElement;
 if(ae&&(/INPUT|TEXTAREA|SELECT/.test(ae.tagName)||ae.isContentEditable))return;
 e.preventDefault();openShortcutHelp();});

// Mobile bottom-tab navigation (desktop keeps the full dashboard).
function setTab(tab,opts={}){
  document.body.dataset.tab=tab;
  const navTab=tab==='settings'?'mine':tab; // 设置是「我的」的二级页，Dock 高亮仍归「我的」
  document.querySelectorAll('.tabbar button').forEach(b=>{const on=b.dataset.tab===navTab;
   b.classList.toggle('active',on);b.setAttribute('aria-selected',on);b.tabIndex=on?0:-1});
  if(opts.focus){const btn=document.querySelector(`.tabbar button[data-tab="${tab}"]`);
   if(btn)setTimeout(()=>btn.focus({preventScroll:true}),60);}
  lsSet('nutriscope-tab',navTab); // 设置页不作为恢复页，刷新回「我的」
  document.body.classList.remove('page-enter');void document.body.offsetWidth;document.body.classList.add('page-enter');
  setTimeout(()=>document.body.classList.remove('page-enter'),450);
  scrollTo({top:0,behavior:'instant'});
  if(tab==='recipes')refreshRecipeBatch(); // build380 每次进入食谱页随机换一批
  render();if(tab==='log')loadFullDB();
  if(tab==='mine'){if(matchMedia('(prefers-reduced-motion: reduce)').matches)drawWeight();
  else{let elapsed=0,last=null;const step=t=>{if(last!=null)elapsed+=Math.min(50,t-last);last=t;const k=Math.min(1,elapsed/700);drawWeight(1-Math.pow(1-k,3));if(k<1)requestAnimationFrame(step)};requestAnimationFrame(step);}} // iter200-189/190 帧间隔钳50ms：隐藏/卡顿回前台不跳帧，reduced 上面直达终帧
}
// iter200-88 tablist 键盘模式补 Home/End（ARIA tabs pattern）
document.querySelector('.tabbar')?.addEventListener('keydown',e=>{
 if(e.key!=='Home'&&e.key!=='End')return;
 e.preventDefault();setTab(e.key==='Home'?'today':'mine',{focus:true});});
document.querySelectorAll('.tabbar button').forEach(b=>b.onclick=()=>{
 if(typeof stopScan==='function')stopScan();
 // v141 再点一次当前 tab：不重渲染，平滑回顶
 if(document.body.dataset.tab===b.dataset.tab){window.scrollTo({top:0,behavior:reducedMotion()?'auto':'smooth'});return}
 setTab(b.dataset.tab);});
$('#nextAction')?.addEventListener('click',()=>{
 const b=$('#nextAction'),a=b?.dataset.action;if(!a)return;
 if(a==='water'){addWater();save();render();toast(`已加 ${cupMl()} mL 饮水`);}
 else if(a==='recipes')setTab('recipes');
 else setTab('log');
});
initSettings(setTab);
setTab(new URLSearchParams(location.search).get('tab')||lsGet('nutriscope-tab')||'today');
{const d=new Date();$('#todayLabel').textContent=`${d.getFullYear()} 年 ${d.getMonth()+1} 月 ${d.getDate()} 日 · 星期${'日一二三四五六'[d.getDay()]}`;const hr=d.getHours();$('#mealSelect').value=hr<10?'早餐':hr<15?'午餐':hr<21?'晚餐':'加餐';}

// ===== Weight trend =====
state.weights=state.weights||[];state.weightGoal=state.weightGoal||null;
function drawWeight(prog=1){
 const c=$('#weightChart');if(!c||!c.clientWidth)return;const ctx=c.getContext('2d');
 const data=[...state.weights].sort((a,b)=>a.date.localeCompare(b.date)).slice(-30);
 c.classList.toggle('is-empty',data.length<2); // iter200-34 空状态画布收矮，不留180px空白
 const w=c.clientWidth,h=data.length<2?96:180;c.width=w*2;c.height=h*2;ctx.scale(2,2);
 const _cs=getComputedStyle(document.body),_ink=_cs.getPropertyValue('--ink').trim()||'#20241f',_mut=_cs.getPropertyValue('--muted').trim()||'#6b6f66',_line=_cs.getPropertyValue('--line').trim()||'#d8d0bd',_acc=_cs.getPropertyValue('--accent').trim()||'#b5502a',_grn=_cs.getPropertyValue('--green').trim()||'#4d6b4f';
 const _wkg=v=>formatNum(v,Number.isInteger(+v)?0:1);
 const _wtab=$('#weightTable');if(_wtab)_wtab.innerHTML='<caption>体重记录数据</caption><tr><th>日期</th><th>体重 kg</th></tr>'+data.map(d=>`<tr><td>${d.date}</td><td>${formatNum(d.kg,1)}</td></tr>`).join('');
 const _wn=$('#weightNote'),_latest=data.length?data[data.length-1].kg:null;
 const _wsig=_latest==null?'none':_latest+'/'+(state.weightGoal||'');
 if(_wn.dataset.sig!==_wsig){_wn.dataset.sig=_wsig;
  if(_latest==null)_wn.textContent='还没有记录';
  else{_wn.innerHTML=`最新 <span class="cu-num" id="weightNow">${formatNum(peekValue('weightKg')??0,1)}</span> kg${state.weightGoal?` · 离目标 ${cu('weightDiff',Math.abs(_latest-state.weightGoal),1)} kg`:''}`;
   bindCountups(_wn);
   animateNumber($('#weightNow'),'weightKg',_latest,{decimals:1});}}
 if(data.length<2){ctx.strokeStyle=_line;ctx.setLineDash([4,4]);ctx.beginPath();ctx.moveTo(8,62.5);ctx.lineTo(w-8,62.5);ctx.stroke();ctx.setLineDash([]);
  ctx.fillStyle=_mut;ctx.font='13px '+FONT_STACK;ctx.textAlign='center';ctx.fillText('记录至少 2 天后显示趋势线',w/2,44);ctx.textAlign='left';return}
 // v134 体重趋势补 Y 轴刻度（min/中位/max）+ 首尾日期 + 最新值高亮，kg 统一 1 位小数
 const ks=data.map(d=>d.kg),goal=state.weightGoal;
 let lo=Math.min(...ks,goal||1e9),hi=Math.max(...ks,goal||0);
 const pad=Math.max(0.5,(hi-lo)*0.15);lo-=pad;hi+=pad;
 const L=44,R=w-16,T=20,B=h-28,X=i=>L+i*(R-L)/(data.length-1),Y=v=>B-(v-lo)/(hi-lo)*(B-T);
 ctx.font='12px '+FONT_STACK;
 [0,.5,1].forEach(f=>{const v=lo+(hi-lo)*f,y=Y(v);ctx.strokeStyle=_line;ctx.globalAlpha=f?.55:1;ctx.lineWidth=1;
  ctx.beginPath();ctx.moveTo(L,y+.5);ctx.lineTo(R,y+.5);ctx.stroke();ctx.globalAlpha=1;
  ctx.fillStyle=_mut;ctx.textAlign='right';ctx.fillText(formatNum(v,1),L-6,y+4);});
 ctx.textAlign='left';ctx.fillStyle=_mut;ctx.fillText('kg',2,14);
 if(goal){ctx.strokeStyle=_acc;ctx.setLineDash([5,5]);ctx.lineWidth=1;ctx.beginPath();
  ctx.moveTo(L,Y(goal));ctx.lineTo(R,Y(goal));ctx.stroke();ctx.setLineDash([]);
  ctx.fillStyle=_acc;ctx.textAlign='right';ctx.fillText('目标 '+_wkg(goal),R,Y(goal)-5);ctx.textAlign='left';}
 ctx.strokeStyle=_grn;ctx.lineWidth=2;ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath();
 const _n=Math.max(2,Math.ceil(data.length*prog));data.slice(0,_n).forEach((d,i)=>i?ctx.lineTo(X(i),Y(d.kg)):ctx.moveTo(X(i),Y(d.kg)));ctx.stroke();
 data.forEach((d,i)=>{const last=i===data.length-1;ctx.fillStyle=last?_acc:_grn;ctx.beginPath();ctx.arc(X(i),Y(d.kg),last?4.5:3,0,7);ctx.fill();});
 // 首尾日期（底轴左右对齐，避免右侧被裁）
 ctx.fillStyle=_mut;ctx.font='12px '+FONT_STACK;ctx.textAlign='left';ctx.fillText(data[0].date.slice(5),L,h-8);
 ctx.textAlign='right';ctx.fillText(data[data.length-1].date.slice(5),R,h-8);
 // 最新值高亮标签
 const lx=X(data.length-1),ly=Y(_latest);
 ctx.fillStyle=_acc;ctx.font='700 12px '+FONT_STACK;ctx.textAlign='right';ctx.fillText(_wkg(_latest)+' kg',lx-7,Math.min(B,Math.max(T+10,ly-7)));
 ctx.textAlign='left';
}
var _last28=null;
function _dayStats(date,x){
 const es=state.entries.filter(e=>e.date===date);
 if(!es.length)return {date,v:0,score:null,n:0};
 const scaled=es.map(e=>C.scaleFood(foodById(e.foodId),e.grams)),tot=C.sumEntries(scaled),cat={};
 scaled.forEach(e=>cat[e.category]=(cat[e.category]||0)+e.grams);
 return {date,v:tot.kcal,score:C.dietScore(tot,x.targets,cat),n:es.length};
}
function drawTrend28(data,x){
 const c=$('#trend28Chart');if(!c||!c.clientWidth||!data)return;
 const ctx=c.getContext('2d'),w=c.clientWidth,h=150;c.width=w*2;c.height=h*2;ctx.scale(2,2);
 const _cs=getComputedStyle(document.body),_acc=_cs.getPropertyValue('--accent').trim()||'#b5502a',_grn=_cs.getPropertyValue('--green').trim()||'#4d6b4f',_mut=_cs.getPropertyValue('--muted').trim()||'#6b6f66',_line=_cs.getPropertyValue('--line').trim()||'#d8d0bd';
 const max=Math.max(x.kcal,...data.map(d=>d.v),1)*1.15,L=8,R=w-8,T=14,B=h-20,ph=B-T,Y=v=>B-(v/max)*ph;
 const ty=Y(x.kcal);ctx.strokeStyle=_acc;ctx.setLineDash([4,4]);ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(L,ty);ctx.lineTo(R,ty);ctx.stroke();ctx.setLineDash([]);
 ctx.fillStyle=_mut;ctx.font='12px '+FONT_STACK;ctx.textAlign='right';ctx.fillText('目标 '+Math.round(x.kcal),R,ty-3);ctx.textAlign='left';
 const slot=(R-L)/data.length;
 data.forEach((d,i)=>{const px=L+i*slot+1,bw=Math.max(2,slot-2),bh=(d.v/max)*ph;
  if(d.v>=1){ctx.fillStyle=d.v>x.kcal*1.1?_acc:_grn;ctx.globalAlpha=d.v<1?0:0.85;
   ctx.beginPath();if(ctx.roundRect)ctx.roundRect(px,B-bh,bw,Math.max(1,bh),[2,2,0,0]);else ctx.rect(px,B-bh,bw,Math.max(1,bh));ctx.fill();}
  ctx.globalAlpha=1;ctx.strokeStyle=_line;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(px,B);ctx.lineTo(px,B+2);ctx.stroke();
  if(i===0||i===data.length-1||i===13){ctx.fillStyle=_mut;ctx.font='12px '+FONT_STACK;ctx.textAlign='center';ctx.fillText(d.date.slice(5).replace('-','/'),px+bw/2,h-5);ctx.textAlign='left';}
 });
}
function renderWeightHistory(){
 const el=$('#weightHistory');if(!el)return;
 const _wr=$('#weightRemind'); // iter200-110 页面内提醒：不请求通知权限、不弹系统通知
 if(_wr){const all=[...(state.weights||[])].sort((x,y)=>x.date.localeCompare(y.date));
  const last=all.at(-1);
  if(!last)_wr.textContent='提醒：还没有体重记录，记一次后这里会提示补录。';
  else if(last.date===today)_wr.textContent='今天已记录体重。';
  else{const days=Math.round((Date.parse(today)-Date.parse(last.date))/864e5);
   _wr.textContent=`提醒：今天还没记录体重（上次 ${last.date}，已 ${days} 天），可在上方选日期补录。`;}}
 const ws=[...(state.weights||[])].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,14);
 // iter200-163 内联修改单条 kg（保存/取消/撤销）；164 删除 confirm 可撤销；
 // 修改/删除后 profile.weightKg 同步最新一条，无记录不变
 el.innerHTML=ws.length?ws.map(w=>_weightEditDate===w.date
  ?`<li><span>${w.date}</span><label class="w-edit">体重 kg<input type="number" class="w-edit-input" step="0.1" min="30" max="250" inputmode="decimal" value="${formatNum(w.kg,1)}" aria-label="${w.date} 体重 kg"></label><button type="button" class="ghost small-btn" data-wsave="${w.date}">保存</button><button type="button" class="ghost small-btn" data-wcancel="${w.date}">取消</button></li>`
  :`<li><span>${w.date}</span><b>${formatNum(w.kg,1)} kg</b>${w.date===today?'<span class="tag">今日</span>':''}<button type="button" class="ghost small-btn" data-wedit="${w.date}" aria-label="修改 ${w.date} 体重记录">修改</button><button type="button" class="ghost small-btn" data-wdel="${w.date}" aria-label="删除 ${w.date} 体重记录">删除</button></li>`).join(''):'<li class="empty-state">还没有体重记录，记一次今日体重后这里保留最近 14 条历史。</li>';
 const syncWeightUI=()=>{save();render();drawWeight();
  const wi=$('#weightInput');if(wi&&document.activeElement!==wi)wi.value=state.profile.weightKg;};
 el.querySelectorAll('[data-wedit]').forEach(b=>b.onclick=()=>{
  _weightEditDate=b.dataset.wedit;renderWeightHistory();
  const inp=el.querySelector('.w-edit-input');inp?.focus();inp?.select();});
 el.querySelectorAll('[data-wcancel]').forEach(b=>b.onclick=()=>{
  const d=b.dataset.wcancel;_weightEditDate=null;renderWeightHistory();
  el.querySelector(`[data-wedit="${d}"]`)?.focus();toast('已取消修改体重')});
 const saveWeightEdit=date=>{
  const inp=el.querySelector('.w-edit-input'),kg=Math.round((+inp?.value)*10)/10;
  if(!kg||kg<30||kg>250){toast('体重填 30–250 kg');inp?.focus();return}
  const prevWeights=state.weights.map(w=>({...w})),prevKg=state.profile.weightKg;
  const out=C.editWeightRecord(state.weights,date,kg);
  if(out===state.weights){toast('这条体重记录已不存在');_weightEditDate=null;renderWeightHistory();return}
  state.weights=out;_weightEditDate=null;
  state.profile.weightKg=C.latestWeightKg(state.weights,state.profile.weightKg);
  syncWeightUI();
  showUndoToast(`体重已改 ${date} ${formatNum(kg,1)} kg`,
   ()=>{state.weights=prevWeights;state.profile.weightKg=prevKg;syncWeightUI()},
   '已撤销体重修改');};
 el.querySelectorAll('[data-wsave]').forEach(b=>b.onclick=()=>saveWeightEdit(b.dataset.wsave));
 const wInp=el.querySelector('.w-edit-input');
 if(wInp)wInp.addEventListener('keydown',e=>{
  if(e.key==='Enter'){e.preventDefault();saveWeightEdit(_weightEditDate)}
  else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();
   const d=_weightEditDate;_weightEditDate=null;renderWeightHistory();
   el.querySelector(`[data-wedit="${d}"]`)?.focus();toast('已取消修改体重')}});
 el.querySelectorAll('[data-wdel]').forEach(b=>b.onclick=()=>{
  const date=b.dataset.wdel,rec=state.weights.find(w=>w.date===date);
  if(!confirm(`删除 ${date} 的体重记录${rec?`（${formatNum(rec.kg,1)} kg）`:''}？`))return;
  const prevWeights=state.weights.map(w=>({...w})),prevKg=state.profile.weightKg;
  state.weights=C.deleteWeightRecord(state.weights,date);
  if(_weightEditDate===date)_weightEditDate=null;
  state.profile.weightKg=C.latestWeightKg(state.weights,state.profile.weightKg); // 无记录不变
  syncWeightUI();
  showUndoToast(`已删除 ${date} 体重记录`,
   ()=>{state.weights=prevWeights;state.profile.weightKg=prevKg;syncWeightUI()},
   '已撤销删除体重');});
}
function openDayLog(date){
 if(document.body.dataset.tab!=='log')setTab('log');
 const box=$('#dayLogView');if(!box)return;
 const es=state.entries.filter(e=>e.date===date);
 let tot=0;const rows=es.map(e=>{const f=foodById(e.foodId),s=C.scaleFood(f,e.grams);tot+=s.kcal||0;
  return `<li><span class="dl-what"><em>${esc(e.meal||'加餐')}</em> ${esc(foodLabel(f).main)} <span class="muted">${formatNum(e.grams,Number.isInteger(e.grams)?0:1)}g</span></span><b>${formatNum(s.kcal||0,0,true)} kcal</b></li>`}).join('');
 box.innerHTML=`<div class="panel-head"><h3>${date===today?'今日':date} 的记录</h3><button type="button" class="ghost small-btn" id="dayLogClose">关闭</button></div>${es.length?`<p class="muted small">共 ${es.length} 条 · 约 ${formatNum(tot,0,true)} kcal</p><ul class="day-log-list">${rows}</ul>`:'<p class="empty-state">这一天还没有记录。</p>'}`;
 box.hidden=false;
 $('#dayLogClose').onclick=()=>{box.hidden=true;box.innerHTML=''};
 setTimeout(()=>box.scrollIntoView({behavior:reducedMotion()?'auto':'smooth',block:'start'}),80);
}
function render28(x){
 const t=x||computed(),end=Date.now(),data=[];
 for(let i=27;i>=0;i--){const date=localDate(new Date(end-i*864e5));data.push(_dayStats(date,t));}
 _last28={data,kcal:t.kcal};
 const heat=$('#heat28');
 const hd=$('#heatDetail');if(hd){hd.hidden=true;hd.innerHTML='';}
 if(heat){const first=data[0]?.date,pad=first?(new Date(first+'T00:00:00').getDay()+6)%7:0; // 周一为一周起点
  heat.innerHTML='<span class="heat-blank" aria-hidden="true"></span>'.repeat(pad)+data.map(d=>{const cls=d.score==null?'none':d.score>=80?'hi':d.score>=60?'mid':'lo';
   return `<button type="button" class="heat-cell ${cls}" data-heat-date="${d.date}" aria-pressed="false" title="${d.date}：${d.score==null?(d.n?'数据不足':'无记录'):'评分 '+d.score+'，'+formatNum(d.v,0,true)+' kcal'}" aria-label="${d.date} ${d.score==null?(d.n?'数据不足':'无记录'):'评分 '+d.score+'，'+formatNum(d.v,0,true)+' 千卡'}">${d.date.slice(5).replace('-','/')}</button>`}).join('');
  // iter200-89 热力图 roving tabindex：28 格只占一个 Tab 位，方向键移动
  const _cells=[...heat.querySelectorAll('[data-heat-date]')];
  _cells.forEach((c,i)=>c.tabIndex=i===_cells.length-1?0:-1);
  heat.onkeydown=e=>{
   const cur=document.activeElement;if(!_cells.includes(cur))return;
   const i=_cells.indexOf(cur);let j=null;
   if(e.key==='ArrowLeft')j=i-1;else if(e.key==='ArrowRight')j=i+1;
   else if(e.key==='ArrowUp')j=i-7;else if(e.key==='ArrowDown')j=i+7;
   else if(e.key==='Home')j=0;else if(e.key==='End')j=_cells.length-1;
   if(j==null)return;e.preventDefault();
   j=Math.max(0,Math.min(_cells.length-1,j));
   _cells.forEach((c,k)=>c.tabIndex=k===j?0:-1);_cells[j].focus();};
  heat.querySelectorAll('[data-heat-date]').forEach(btn=>btn.onclick=()=>{
   const d=data.find(o=>o.date===btn.dataset.heatDate);if(!d||!hd)return;
   const wd='日一二三四五六'[new Date(d.date+'T00:00:00').getDay()];
   hd.hidden=false;hd.innerHTML=`<span>${d.date}（周${wd}）：${d.score==null?(d.n?`数据不足（覆盖率<60%） · ${formatNum(d.v,0,true)} kcal · ${d.n} 条记录`:'无记录'):`评分 ${d.score} 分 · ${formatNum(d.v,0,true)} kcal · ${d.n} 条记录`}</span> <button type="button" class="ghost small-btn" data-open-day="${d.date}">查看当天记录</button>`;
   hd.querySelector('[data-open-day]')?.addEventListener('click',()=>openDayLog(d.date));
   heat.querySelectorAll('.heat-cell').forEach(c=>{c.classList.toggle('selected',c===btn);c.setAttribute('aria-pressed',String(c===btn));c.tabIndex=c===btn?0:-1});});}
 const hn=$('#heatNote');if(hn){const scored=data.filter(d=>d.score!=null);
  hn.textContent=scored.length?`近 28 天有记录 ${scored.length} 天 · 平均评分 ${Math.round(scored.reduce((a,d)=>a+d.score,0)/scored.length)} · 绿色≥80 / 黄色60–79 / 赭色<60（无记录留白）`:'近 28 天暂无记录；记录后生成能量柱与评分热力图（绿色≥80 / 黄色60–79 / 赭色<60）。';}
 const _tt=$('#trend28Table');if(_tt)_tt.innerHTML='<caption>近 28 天能量摄入数据</caption><tr><th>日期</th><th>摄入 kcal</th><th>评分</th></tr>'+data.map(d=>`<tr><td>${d.date}</td><td>${formatNum(d.v,0,true)}</td><td>${d.score==null?(d.n?'数据不足':'无记录'):d.score}</td></tr>`).join('');
 drawTrend28(data,t);renderWeightHistory();
}
$('#weightDate').value=today;$('#weightDate').max=today;
$('#weightBtn').onclick=()=>{ // iter200-109 补录：选日期、同日替换确认、可撤销
 const kg=Math.round((+$('#weightInput').value)*10)/10;if(!kg||kg<30||kg>250){toast('体重填 30–250 kg');return}
 const date=$('#weightDate').value||today;
 if(!_dateOk(date)||date>today){toast('体重日期不能晚于今天');return}
 const exist=state.weights.find(w=>w.date===date);
 if(exist&&!confirm(`${date} 已有体重 ${formatNum(exist.kg,1)} kg，替换为 ${formatNum(kg,1)} kg？`))return;
 const _wg=Math.round((+$('#weightGoal').value)*10)/10;if(_wg){if(_wg<30||_wg>250){toast('目标体重填 30–250 kg');return}state.weightGoal=_wg}
 const prevWeights=state.weights.map(w=>({...w})),prevProfileKg=state.profile.weightKg;
 state.weights=state.weights.filter(w=>w.date!==date);state.weights.push({date,kg});
 const latest=[...state.weights].sort((a,b)=>a.date.localeCompare(b.date)).at(-1);
 if(latest)state.profile.weightKg=latest.kg; // 补录旧日期不改当前体重，取最新一条
 save();render();drawWeight();
 document.querySelector('#undoToast')?.remove();
 const t=document.createElement('div');t.id='undoToast';t.setAttribute('aria-live','polite');
 const label=document.createElement('span');
 label.textContent=`体重已${exist?'替换':'记录'} ${date} ${formatNum(kg,1)} kg`;
 const undo=document.createElement('button');undo.textContent='撤销';
 undo.onclick=()=>{state.weights=prevWeights;state.profile.weightKg=prevProfileKg;
  save();render();drawWeight();$('#weightInput').value=state.profile.weightKg; // iter200-117 撤销后输入框同步恢复值
  t.remove();toast('已撤销体重记录')};
 t.append(label,undo);document.body.appendChild(t);setTimeout(()=>t.remove(),8000);};
if(state.weightGoal)$('#weightGoal').value=state.weightGoal;
$('#weightInput').value=state.profile.weightKg;
$('#summaryWeightBtn')?.addEventListener('click',()=>{
 const wi=$('#weightInput'),card=document.querySelector('#mineModules [data-sort-id="weight"]');
 if(card)card.scrollIntoView({behavior:reducedMotion()?'auto':'smooth',block:'center'});
 setTimeout(()=>{try{wi?.focus({preventScroll:true});wi?.select?.()}catch{}},card?320:0);
});
// 桌面/手机图表点按明细的关闭：切换周期或离开今日页时清掉选中的日期
$('#weekChart')?.addEventListener('keydown',e=>{ // iter200-78 周柱键盘替代：←/→ 选日，Esc 清除
 if(!_weekGeom?.data?.length)return;
 if(e.key==='Escape'){_weekPickDate=null;const wd=$('#weekDetail');if(wd){wd.hidden=true;wd.innerHTML=''}if(_weekArgs)drawWeek(_weekArgs[0],_weekArgs[1]);return}
 if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
 e.preventDefault();const dates=_weekGeom.data.map(d=>d.date).filter(Boolean);if(!dates.length)return;
 let i=dates.indexOf(_weekPickDate);i=i<0?dates.length-1:Math.min(dates.length-1,Math.max(0,i+(e.key==='ArrowRight'?1:-1)));
 showWeekPick(dates[i]);});
$('#weekChart')?.addEventListener('dblclick',()=>{_weekPickDate=null;const wd=$('#weekDetail');if(wd){wd.hidden=true;wd.innerHTML=''}});
$('#weekChart')?.addEventListener('focus',()=>{_weekFocused=true;if(_weekArgs)drawWeek(_weekArgs[0],_weekArgs[1]);});
$('#weekChart')?.addEventListener('blur',()=>{_weekFocused=false;if(_weekArgs)drawWeek(_weekArgs[0],_weekArgs[1]);});

// ===== Barcode: camera scan (BarcodeDetector) + Open Food Facts lookup =====
async function lookupBarcode(code){
 const el=$('#barcodeResult');markErr('#barcodeResult',false);el.textContent='查询中…'; // iter202 条码查询开始/成功清错误态
 try{
  const r=await fetchT(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=product_name,nutriments`);
  const d=await r.json();
  if(d.status!==1){el.textContent='Open Food Facts 里没找到这个条码，可手动搜索食物。';return}
  const n=d.product.nutriments||{},name=d.product.product_name||('条码 '+code);
  if(!n['energy-kcal_100g']){el.textContent=`找到「${name}」，但没有热量数据，请手动搜索记录。`;return}
  const food={id:'off-'+code,name,category:'other',kcal:n['energy-kcal_100g']||0,
   protein:n.proteins_100g??null,carbs:n.carbohydrates_100g??null,fat:n.fat_100g??null,
   fiber:n.fiber_100g??null,sodium:n.sodium_100g==null?null:n.sodium_100g*1000,sugar:n.sugars_100g??null,
   calcium:n.calcium_100g==null?null:n.calcium_100g*1000,iron:n.iron_100g==null?null:n.iron_100g*1000,vitC:n['vitamin-c_100g']==null?null:n['vitamin-c_100g']*1000,
   potassium:n.potassium_100g==null?null:n.potassium_100g*1000,gi:null}; // iter211 条码源未提供字段保持 null，GI 未知
  rememberCustom(food);
  selectedFoodId=food.id;save();
  el.innerHTML=`${esc(name)}：${cu('barcode-'+code+'-kcal',food.kcal)} kcal · 蛋白 ${cun('barcode-'+code+'-protein',food.protein,1)}g /100g，已选中，填克数加入今日。`;
  bindCountups(el);
  showFoodResults('');
 }catch(e){markErr('#barcodeResult');el.textContent='查询失败（网络或条码问题）：'+e.message}}
$('#barcodeBtn').onclick=()=>{const v=$('#barcodeInput').value.trim();if(!/^\d{8,14}$/.test(v)){markErr('#barcodeResult');$('#barcodeResult').textContent='条形码应为 8–14 位数字。';return}markErr('#barcodeResult',false);lookupBarcode(v)}; // iter202 合法清错误、非法加错误
let _scanStop=null;
function stopScan(){if(_scanStop){try{_scanStop()}catch{}_scanStop=null}
 const v=$('#scanVideo');if(v){v.hidden=true;if(v.srcObject){v.srcObject.getTracks().forEach(t=>t.stop());v.srcObject=null}}}
$('#scanBtn').onclick=async()=>{
 const el=$('#barcodeResult'),video=$('#scanVideo');
 if(_scanStop||video.srcObject){stopScan();markErr('#barcodeResult',false);el.textContent='扫码已停止。';return}
 if(!('BarcodeDetector' in window)){
  // Fallback: ZXing JS decoder (works in iOS Edge/Safari via camera frames).
  markErr('#barcodeResult',false);el.textContent='正在加载扫码引擎…'; // iter202 扫码开始清错误态
  try{
   if(!window.ZXingBrowser){ // 多 CDN 轮换 + SRI 校验，国内/单点故障时自动换源
    const CDNS=['https://unpkg.com/@zxing/browser@0.1.5/umd/zxing-browser.min.js',
     'https://cdn.jsdelivr.net/npm/@zxing/browser@0.1.5/umd/zxing-browser.min.js',
     'https://fastly.jsdelivr.net/npm/@zxing/browser@0.1.5/umd/zxing-browser.min.js',
     'https://gcore.jsdelivr.net/npm/@zxing/browser@0.1.5/umd/zxing-browser.min.js'];
    let lastErr;for(const src of CDNS){try{await new Promise((res,rej)=>{
      const sc=document.createElement('script');sc.src=src;sc.crossOrigin='anonymous';
      sc.integrity='sha384-ylLhng89kD62+PVK1cjm4rAYg69zDlGrbbSfAE2Eb8Xqf8RoAQCMcRoUXZh7pAPC';
      sc.onload=res;sc.onerror=rej;document.head.appendChild(sc);});lastErr=null;break}
     catch(e){lastErr=e}}
    if(lastErr)throw new Error('扫码引擎所有 CDN 均加载失败');}
   video.hidden=false;
   const reader=new window.ZXingBrowser.BrowserMultiFormatReader();
   const controls=await reader.decodeFromVideoDevice(undefined,video,(result)=>{
     if(result){stopScan();
       $('#barcodeInput').value=result.getText();lookupBarcode(result.getText());}});
   _scanStop=()=>controls.stop();
   markErr('#barcodeResult',false);el.textContent='把条形码对准摄像头…';
  }catch(e){markErr('#barcodeResult');el.textContent='扫码引擎加载/摄像头失败：'+e.message+'，可手动输入条码数字。'}
  return}
 markErr('#barcodeResult',false);try{
  const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});
  video.srcObject=stream;video.hidden=false;await video.play();
  _scanStop=()=>stream.getTracks().forEach(t=>t.stop());
  const det=new BarcodeDetector({formats:['ean_13','ean_8','upc_a','upc_e','code_128']});
  const tick=async()=>{const codes=await det.detect(video).catch(()=>[]);
   if(codes.length){stopScan();
    $('#barcodeInput').value=codes[0].rawValue;lookupBarcode(codes[0].rawValue);return}
   if(!video.hidden)requestAnimationFrame(tick);};
  tick();
 }catch(e){markErr('#barcodeResult');el.textContent='摄像头打不开：'+e.message}};

// ===== Chinese dishes quick-pick (per 100g planning estimates) =====
const CN_DISHES=[['麻婆豆腐',110,7,5,7,1.5],['红烧肉',320,12,8,27,0],['宫保鸡丁',160,14,8,8,1],
['鱼香肉丝',150,10,10,8,1.5],['回锅肉',290,11,6,25,1],['糖醋排骨',260,13,18,15,0],
['西红柿炒鸡蛋',95,5,5,6,0.8],['青椒肉丝',130,11,5,8,1.2],['地三鲜',140,2,12,9,2],
['干煸豆角',150,3,8,12,3],['蒜蓉西兰花',55,3,4,3,2.5],['清蒸鲈鱼',105,18,1,3,0],
['白切鸡',170,20,0,9,0],['叉烧',280,16,20,15,0],['烧鸭',320,15,2,28,0],
['牛肉面',95,6,13,2.5,1],['兰州拉面',90,5,14,2,1],['刀削面',120,4,20,2.5,1],
['饺子（猪肉白菜）',210,8,24,9,1.5],['小笼包',230,9,25,10,1],['生煎包',250,8,27,12,1],
['肠粉',110,3,18,3,0.5],['炒河粉',170,5,24,6,1],['扬州炒饭',160,5,24,5,1],
['皮蛋瘦肉粥',55,3,7,1.5,0.3],['酸辣汤',45,2,5,2,0.8],['冬瓜排骨汤',60,4,2,4,0.5],
['紫菜蛋花汤',30,2,2,1.5,0.5],['凉拌黄瓜',35,1,4,1.5,1],['拍黄瓜',40,1,4,2,1],
['夫妻肺片',180,14,4,12,0.5],['口水鸡',190,18,3,12,0.3],['水煮鱼',150,13,4,9,0.8],
['酸菜鱼',110,12,3,5,0.8],['辣子鸡',240,18,6,16,1],['东坡肉',340,10,10,30,0]];
// v133 每道菜的主料（标准食物成分表）+ 主料克数 + 家常档油/糖/钠基准，用于配料重算
const CN_META={
 '麻婆豆腐':['tofu',60,5,1,600],'红烧肉':['porkbelly',55,4,4,650],'宫保鸡丁':['chicken',55,5,2,650],
 '鱼香肉丝':['porkloin',45,6,3,650],'回锅肉':['porkbelly',50,7,1,700],'糖醋排骨':['porkbelly',45,4,8,600],
 '西红柿炒鸡蛋':['egg',35,5,1,450],'青椒肉丝':['porkloin',45,5,1,600],'地三鲜':['eggplant',55,8,1,600],
 '干煸豆角':['greenbean',65,8,0,600],'蒜蓉西兰花':['broccoli',80,3,0,400],'清蒸鲈鱼':['fish',75,1.5,0,450],
 '白切鸡':['chickenleg',70,2,0,400],'叉烧':['porkloin',60,2,5,600],'烧鸭':['chickenleg',70,5,2,650],
 '牛肉面':['noodles',55,2,1,700],'兰州拉面':['noodles',60,1.5,1,700],'刀削面':['noodles',65,2,1,650],
 '饺子（猪肉白菜）':['dumpling',80,1,0,500],'小笼包':['dumpling',80,1,0,450],'生煎包':['dumpling',75,4,0,500],
 '肠粉':['rice',55,2,1,450],'炒河粉':['riceNoodles',65,4,1,650],'扬州炒饭':['rice',60,4,1,600],
 '皮蛋瘦肉粥':['rice',18,0.5,0,400],'酸辣汤':['egg',12,2,1,700],'冬瓜排骨汤':['porkloin',25,1,0,450],
 '紫菜蛋花汤':['egg',12,1,0,450],'凉拌黄瓜':['cucumber',85,3,1,450],'拍黄瓜':['cucumber',85,4,1,450],
 '夫妻肺片':['beef',50,6,1,800],'口水鸡':['chickenleg',65,6,1,700],'水煮鱼':['fish',65,8,0,800],
 '酸菜鱼':['fish',70,4,0,750],'辣子鸡':['chickenleg',60,9,1,650],'东坡肉':['porkbelly',55,5,6,700]};
let _dishState={name:null,tier:lsGet('nutriscope-dish-tier')||'home'};
if(!C.CN_TIERS[_dishState.tier])_dishState.tier='home';
function dishCompute(name,{tier=_dishState.tier,mainG=null,oilG=null,sugarG=null}={}){
 const d=CN_DISHES.find(v=>v[0]===name);if(!d)return null;
 const meta=CN_META[name]||['chicken',50,5,2,600];
 const [mainId,defMain,defOil,defSugar,defSodium]=meta;
 const tm=C.CN_TIERS[tier]||C.CN_TIERS.home;
 const main=foodById(mainId);
 const dm=C.scaleFood(main,defMain);
 const other={
  kcal:Math.max(0,d[1]-dm.kcal-defOil*9-defSugar*4),protein:Math.max(0,d[2]-dm.protein),
  carbs:Math.max(0,d[3]-dm.carbs-defSugar),fat:Math.max(0,d[4]-dm.fat-defOil),
  fiber:Math.max(0,d[5]-dm.fiber)};
 const otherSodium=Math.max(0,defSodium-(main.sodium||0));
 const mg=mainG==null?defMain:_num(mainG,defMain,0,200);
 const og=oilG==null?Math.round(defOil*tm.oil*10)/10:_num(oilG,defOil,0,50);
 const sg=sugarG==null?Math.round(defSugar*tm.sugar*10)/10:_num(sugarG,defSugar,0,50);
 const val=C.dishNutrition({main,mainG:mg,other,oilG:og,sugarG:sg,sodium:((main.sodium||0)+otherSodium)*tm.sodium});
 const food={id:`cn-${name}-${tier}-${Math.round(mg/5)}-${Math.round(og*10)}-${Math.round(sg*10)}`,
  name,category:['牛肉面','兰州拉面','刀削面','饺子（猪肉白菜）','小笼包','生煎包','肠粉','炒河粉','扬州炒饭'].includes(name)?'grain'
   :['地三鲜','干煸豆角','蒜蓉西兰花','凉拌黄瓜','拍黄瓜'].includes(name)?'vegetable':'protein',
  kcal:val.kcal,protein:val.protein,carbs:val.carbs,fat:val.fat,fiber:val.fiber,sodium:val.sodium,
  sugar:val.sugar,calcium:null,iron:null,vitC:null,potassium:null,gi:null, // build375 总糖/纤维无完整配料数据为 null（未提供），微量/GI 未知
  source:`中式菜估算 · ${tm.label}档（主料参考成分表重算，规划参考）`};
 return {d,meta,main,mainG:mg,oilG:og,sugarG:sg,tier,tm,val,food};
}
function dishPreviewText(r,servingG=150){
 const g=Math.max(20,Math.min(1000,+servingG||150)),f=g/100;
 const _nv=(v,u)=>v==null?'未提供':v.toFixed(1)+u; // build375 糖/纤维缺值显示未提供，不显示 0
 return `每100g：${Math.round(r.val.kcal)} kcal · 蛋白 ${r.val.protein.toFixed(1)}g · 碳水 ${r.val.carbs.toFixed(1)}g · 脂肪 ${r.val.fat.toFixed(1)}g · 纤维 ${_nv(r.val.fiber,'g')} · 糖 ${_nv(r.val.sugar,'g')} · 钠 ${Math.round(r.val.sodium)}mg（${r.tm.label}档：主料 ${r.mainG}g / 油 ${r.oilG}g / 添加糖 ${r.sugarG}g）｜本次 ${formatNum(g,Number.isInteger(g)?0:1)}g：约 ${formatNum(r.val.kcal*f,0)} kcal · 蛋白 ${(r.val.protein*f).toFixed(1)}g · 碳水 ${(r.val.carbs*f).toFixed(1)}g · 脂肪 ${(r.val.fat*f).toFixed(1)}g`;
}
function renderDishEditor(){
 const el=$('#dishEditor');if(!el||!_dishState.name)return;
 const name=_dishState.name,meta=CN_META[name]||['chicken',50,5,2,600],main=foodById(meta[0]);
 const r=dishCompute(name,{tier:_dishState.tier,mainG:_dishState.mainG,oilG:_dishState.oilG,sugarG:_dishState.sugarG});
 if(!r)return;
 const tiers=Object.entries(C.CN_TIERS).map(([k,v])=>`<option value="${k}"${k===_dishState.tier?' selected':''}>${v.label}（油×${v.oil} 糖×${v.sugar} 盐×${v.sodium}）</option>`).join('');
 el.hidden=false;
 el.innerHTML=`<div class="confirm-card dish-card"><b>${esc(name)}</b> <span class="muted small">按主料 + 油/糖重算（每 100g 成菜）</span>
  <div class="form-row"><label>做法档位<select id="dishTier">${tiers}</select></label>
  <label>主料（${esc(main.name)}）g<input id="dishMainG" type="number" min="0" max="200" step="5" value="${_dishState.mainG??meta[1]}"></label>
  <label>烹调油 g<input id="dishOilG" type="number" min="0" max="50" step="0.5" value="${_dishState.oilG??r.oilG}"></label>
  <label>添加糖 g<input id="dishSugarG" type="number" min="0" max="50" step="0.5" value="${_dishState.sugarG??r.sugarG}"></label></div>
  <p id="dishPreview" class="muted small">${dishPreviewText(r,150)}</p>
  <div class="form-row"><label>本次份量 g<input id="dishGrams" type="number" min="20" max="1000" step="10" value="150"></label>
  <button class="ghost primary" id="dishAdd" type="button">加入今日</button><button class="ghost" id="dishClose" type="button">收起</button></div>
  <p class="muted small">规划参考、非官方检测值：主料参考中国食物成分表第6版常见值，油/糖/盐为档位估算；品种/做法/油盐差异大，外卖/饭店档位按倍率放大。</p></div>`;
 const preview=()=>{const rr=dishCompute(name,{tier:$('#dishTier').value,mainG:+$('#dishMainG').value,oilG:+$('#dishOilG').value,sugarG:+$('#dishSugarG').value});
  if(rr){$('#dishPreview').textContent=dishPreviewText(rr,+$('#dishGrams').value||150);selectedFoodId=rr.food.id;rememberCustom(rr.food);}};
 $('#dishTier').onchange=()=>{_dishState.tier=$('#dishTier').value;lsSet('nutriscope-dish-tier',_dishState.tier);_dishState.mainG=null;_dishState.oilG=null;_dishState.sugarG=null;renderDishEditor();};
 ['#dishMainG','#dishOilG','#dishSugarG','#dishGrams'].forEach(id=>$(id).oninput=preview);
 selectedFoodId=r.food.id;rememberCustom(r.food);
 $('#dishAdd').onclick=()=>{if(logReadonly()){toast('历史日期只读，返回今天再记录');return}const r2=dishCompute(name,{tier:$('#dishTier').value,mainG:+$('#dishMainG').value,oilG:+$('#dishOilG').value,sugarG:+$('#dishSugarG').value});
  if(!r2)return;rememberCustom(r2.food);const g=Math.min(1000,Math.max(20,+$('#dishGrams').value||150));
  state.entries.push({foodId:r2.food.id,grams:g,meal:$('#mealSelect').value,date:today});expandMeal($('#mealSelect').value);
  save();render();toast(`已加入 ${name} ${formatNum(g,Number.isInteger(g)?0:1)}g（约 ${Math.round(r2.val.kcal*g/100)} kcal，${r2.tm.label}档估算）`);};
 $('#dishClose').onclick=()=>{el.hidden=true};
}
function showDishes(q=''){
 const hits=CN_DISHES.filter(d=>(!q||d[0].includes(q))&&!state.avoid.some(a=>a&&d[0].includes(a))).slice(0,12);
 $('#dishResults').innerHTML=hits.map(d=>{const r=dishCompute(d[0],{tier:'home'});
  return `<button class="ghost food-hit" data-dish="${esc(d[0])}"><span class="fh-name">${esc(d[0])}</span><span class="fh-meta">约 ${cu('dish-'+d[0]+'-kcal',r.val.kcal)} kcal · 蛋白 ${cu('dish-'+d[0]+'-protein',r.val.protein,1)}g /100g（家常档）</span></button>`}).join('');
 bindCountups($('#dishResults'));
 document.querySelectorAll('[data-dish]').forEach(b=>b.onclick=()=>{
  _dishState={name:b.dataset.dish,tier:_dishState.tier||'home',mainG:null,oilG:null,sugarG:null};
  renderDishEditor();$('#dishEditor')?.scrollIntoView({behavior:reducedMotion()?'auto':'smooth',block:'nearest'});});}
let _dqT;$('#dishSearch').oninput=e=>{clearTimeout(_dqT);const v=e.target.value.trim();_dqT=setTimeout(()=>showDishes(v),120)};
showDishes();

// ===== Weekly menu + shopping list =====
const WEEK_DAYS=['周一','周二','周三','周四','周五','周六','周日'];
let weekPicks=null,weekSeed=0,_shopOnlyUnchecked=false; // iter200-155 只看未勾（纯界面，换一道/重新生成重置）
function weekPool(){return allRecipes().filter(r=>r.items&&r.items.length&&!r.items.some(([id])=>avoided(foodById(id))))}
const shopChecked=()=>_localList('nutriscope-shop-checked-v1',100); // iter200-105 购物勾选仅本机
function renderWeekMenu(){
 const pool=weekPool(),box=$('#weekMenu');if(!box)return;
 if(!pool.length){weekPicks=null;box.innerHTML='<p class="empty-state" role="status">忌口把内置食谱全避开了——放宽忌口或用上方目标推荐。</p>';return}
 const _wn=Math.min(7,pool.length);
 if(!weekPicks||weekPicks.length!==_wn||weekPicks.some(id=>!pool.some(r=>r.id===id))){
   const wk=(Math.floor(Date.now()/(7*864e5))+weekSeed)>>>0;
   const idx=pool.map((_,i)=>i);let seed=(Math.imul(wk+1,2654435761)>>>0)||7;
   for(let i=idx.length-1;i>0;i--){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const j=seed%(i+1);[idx[i],idx[j]]=[idx[j],idx[i]];}
   weekPicks=idx.slice(0,_wn).map(i=>pool[i].id);
 }
 const picks=weekPicks.map(id=>pool.find(r=>r.id===id)||pool[0]);
 const shop={};picks.forEach(r=>r.items.forEach(([id,g])=>{shop[id]=(shop[id]||0)+g}));
 $('#weekMenu').innerHTML=picks.map((r,i)=>recipeCardHtml(r,recipeNutrition(r),{prefix:'week',titlePrefix:WEEK_DAYS[i]+' · ',extraTag:`<button type="button" class="ghost small-btn week-reroll" data-week-reroll="${i}">换一道</button>`})).join('')+
  `<p class="muted small">菜单按食谱轮换生成，营养为原料估算；忌口食物请自行替换。</p><h4 class="rec-h">一周购物清单</h4><div class="shop-list" id="shopList">${C.groupShopping(Object.entries(shop).map(([id,g])=>({id,g,category:foodById(id).category})))
   .map(gr=>`<h5 class="shop-group" data-shop-group="${gr.category}">${CATEGORY_LABEL[gr.category]||'其他'} <span class="muted" data-shop-group-progress></span></h5>`+gr.items.map(({id,g})=>{const key=id+':'+g,on=shopChecked().includes(key);
    return `<label class="shop-row${on?' done':''}" data-shop-cat="${gr.category}"><input type="checkbox" data-shop-check="${esc(key)}" ${on?'checked':''}><span class="shop-name">${esc(foodLabel(foodById(id)).main)}</span><span class="shop-grams">${cu('shop-'+id,g)}g</span></label>`}).join('')).join('')}</div>
   <p class="muted small" id="shopProgress"></p><button type="button" class="ghost small-btn" id="shopOnly" aria-pressed="${_shopOnlyUnchecked}">只看未勾</button> <button type="button" class="ghost small-btn" id="shopCopy">复制购物清单文本</button>`;
 bindCountups($('#weekMenu'));
 document.querySelectorAll('#weekMenu [data-week-reroll]').forEach(btn=>btn.onclick=e=>{
  e.stopPropagation();const i=+btn.dataset.weekReroll,poolNow=weekPool();if(poolNow.length<2)return;
  const cur=weekPicks[i],used=new Set(weekPicks);
  const fresh=poolNow.filter(r=>r.id!==cur&&!used.has(r.id));
  const cand=fresh.length?fresh[Math.floor(Math.random()*fresh.length)]:poolNow.find(r=>r.id!==cur)||poolNow[0];
  if(cand.id===cur)return;
  weekPicks[i]=cand.id;
  lsSet('nutriscope-shop-checked-v1','[]');_shopOnlyUnchecked=false;renderWeekMenu();toast('已换一道：'+WEEK_DAYS[i]+' · '+cand.name);});
 bindRecipeActions($('#weekMenu'));
 const _shopSync=()=>{const all=[...document.querySelectorAll('[data-shop-check]')];
  const done=all.filter(c=>c.checked).length;
  const pr=$('#shopProgress');if(pr)pr.textContent=`已勾选 ${done} / ${all.length} 项（只存本机，重新生成一周会重置）`;
  document.querySelectorAll('[data-shop-check]').forEach(c=>{const row=c.closest('.shop-row');if(row)row.hidden=_shopOnlyUnchecked&&c.checked;}); // iter200-155 只隐藏已勾行，进度/复制仍按全部
  document.querySelectorAll('[data-shop-group]').forEach(h=>{const rows=[...document.querySelectorAll(`[data-shop-cat="${h.dataset.shopGroup}"] input`)];
   const el=h.querySelector('[data-shop-group-progress]');if(el)el.textContent=`${rows.filter(c=>c.checked).length}/${rows.length}`;
   h.hidden=_shopOnlyUnchecked&&rows.length>0&&rows.every(c=>c.checked);});};
 const _so=$('#shopOnly');if(_so)_so.onclick=()=>{_shopOnlyUnchecked=!_shopOnlyUnchecked;_so.setAttribute('aria-pressed',String(_shopOnlyUnchecked));_shopSync();};
 document.querySelectorAll('[data-shop-check]').forEach(c=>c.onchange=()=>{
  const key=c.dataset.shopCheck,list=shopChecked();
  lsSet('nutriscope-shop-checked-v1',JSON.stringify(c.checked?[...new Set([key,...list])].slice(0,100):list.filter(v=>v!==key)));
  c.closest('.shop-row')?.classList.toggle('done',c.checked);_shopSync();});
 _shopSync();
 const _sc=$('#shopCopy');if(_sc)_sc.onclick=async()=>{ // iter200-106 分享文本：菜单+清单+勾选状态完整复制
  const lines=['食衡一周菜单',...picks.map((r,i)=>`${WEEK_DAYS[i]}：${r.name}`),'','购物清单',
   ...C.groupShopping(Object.entries(shop).map(([id,g])=>({id,g,category:foodById(id).category})))
    .flatMap(gr=>[`【${CATEGORY_LABEL[gr.category]||'其他'}】`,
     ...gr.items.map(({id,g})=>`${shopChecked().includes(id+':'+g)?'☑':'☐'} ${foodLabel(foodById(id)).main} ${g}g`)] )]; // iter200-128 复制文本按类别分组
  const text=lines.join('\n');
  try{await navigator.clipboard.writeText(text);toast('购物清单已复制，可粘贴分享')}
  catch{const ta=document.createElement('textarea');ta.value=text;ta.style.position='fixed';ta.style.opacity='0';
   document.body.appendChild(ta);ta.select();
   const ok=document.execCommand&&document.execCommand('copy');ta.remove();
   toast(ok?'购物清单已复制，可粘贴分享':'复制失败，请长按清单手动复制')}};
}
$('#weekBtn').onclick=()=>{weekSeed++;weekPicks=null;lsSet('nutriscope-shop-checked-v1','[]');_shopOnlyUnchecked=false;renderWeekMenu();}; // iter200-105 重新生成重置勾选

// ===== Reminders (while page open; no push server) =====
let remindTimers=[];
async function startReminders(water,log,announce=true){
 remindTimers.forEach(clearInterval);remindTimers=[];
 if(!water&&!log){if(announce)$('#remindNote').textContent='填一个间隔小时数再开启（0 = 关闭）。';return}
 if('Notification' in window&&Notification.permission==='default')await Notification.requestPermission();
 const notify=(title,body)=>{if('Notification' in window&&Notification.permission==='granted')
   new Notification(title,{body});else $('#remindNote').textContent=title+'：'+body;};
 if(water)remindTimers.push(setInterval(()=>notify('喝水提醒',`起来喝杯水，顺手点一下今日页饮水卡 +${cupMl()}ml`),water*3600e3));
 if(log)remindTimers.push(setInterval(()=>notify('记录提醒','这一餐记了吗？打开记录页补一下'),log*3600e3));
 lsSet('nutriscope-remind',JSON.stringify({water,log}));
 const denied='Notification' in window&&Notification.permission==='denied';
 $('#remindNote').textContent=`提醒已开启（页面打开时生效）：${water?`喝水每 ${water} 小时 `:''}${log?`记录每 ${log} 小时`:''}。${denied?'浏览器通知已被拒绝，到点只会在本页显示文字。':''}关掉页面后不推送——无服务器的本地优先取舍。`;}
$('#remindBtn').onclick=()=>startReminders(+$('#remindWater').value,+$('#remindLog').value);

// ===== Sync code (copy/paste between devices, no cloud) =====
$('#syncOut').onclick=async()=>{
 const code=C.encodeSyncCode(state); // iter200-193 同步码同剥离口径，格式与旧码兼容
 $('#syncText').value=code;markBackup();
 try{await navigator.clipboard.writeText(code);$('#syncText').placeholder='同步码已复制';toast('同步码已复制，去另一台粘贴恢复');}catch{toast('同步码已生成，手动复制文本框内容')}};
$('#syncIn').onclick=()=>{
 if($('#syncText').value.trim()&&!confirm('用同步码恢复会覆盖本机当前数据，继续？'))return;
 try{if(!$('#syncText').value.trim())throw new Error('先粘贴同步码');
  const data=sanitizeState(C.decodeSyncCode($('#syncText').value));
  if(!data)throw new Error('格式不对');
  data.demoSeeded=true;state=data;save();location.reload();}
 catch(e){_dataErr='同步码无效：'+e.message+'（本机数据未改动）';renderExportPreview();toast('同步码无效：'+e.message)}};
drawWeight();
try{const _rm=JSON.parse(lsGet('nutriscope-remind')||'null');if(_rm){$('#remindWater').value=_rm.water||0;$('#remindLog').value=_rm.log||0;if(_rm.water||_rm.log)startReminders(_rm.water||0,_rm.log||0,false)}}catch{}

// ===== Dark mode, copy yesterday, undo delete =====
// 主题三档：跟随系统（默认）/浅色/深色。
// 一次性迁移（v109）：无标记 nutriscope-theme-v2 时旧值一律重置为 system 并打标记，
// 只迁移一次，之后新手动选择保留。规则与 js/theme-init.js 严格同步，改一处改两处；
// theme-init 通常已先迁移，这里再跑一遍兜底（它加载失败时 app 仍正确）。
function readThemePref(){
 if(!lsGet('nutriscope-theme-v2')){
  lsSet('nutriscope-theme','system');lsSet('nutriscope-theme-v2','1');
  return 'system';}
 const saved=lsGet('nutriscope-theme');
 return ['system','light','dark'].includes(saved)?saved:'system';}
const themeMQ=matchMedia('(prefers-color-scheme: dark)');
let themePref=readThemePref();
function applyTheme(){
 const dark=themePref==='dark'||(themePref==='system'&&themeMQ.matches);
 document.documentElement.classList.toggle('dark',dark);
 document.body.classList.toggle('dark',dark);
 document.documentElement.dataset.themePref=themePref;
 document.documentElement.style.colorScheme=dark?'dark':'light';
 document.documentElement.style.backgroundColor=dark?'#171a16':'#f4efe4';
 // 跟随系统时恢复双 media 各自颜色；手动时两条都同步为当前实际主题
 document.querySelectorAll('meta[name=theme-color]').forEach(m=>{
  m.content=themePref==='system'
   ?((m.media||'').includes('dark')?'#171a16':'#f4efe4')
   :(dark?'#171a16':'#f4efe4');});
 document.querySelectorAll('.theme-seg [data-theme-pref]').forEach(b=>{
  const on=b.dataset.themePref===themePref;
  b.classList.toggle('active',on);b.setAttribute('aria-pressed',on);});
}
applyTheme();
const onThemeMQChange=()=>{if(themePref==='system'){applyTheme();render();drawWeight();}};
// 旧 iOS WebKit 的 MediaQueryList 没有 addEventListener，回退 addListener。
if(typeof themeMQ.addEventListener==='function')themeMQ.addEventListener('change',onThemeMQChange);
else if(typeof themeMQ.addListener==='function')themeMQ.addListener(onThemeMQChange);
document.querySelectorAll('.theme-seg [data-theme-pref]').forEach(b=>b.onclick=()=>{
 themePref=b.dataset.themePref;
 lsSet('nutriscope-theme',themePref);
 lsSet('nutriscope-theme-v2','1');
 applyTheme();render();drawWeight();});
// iter200-181 高对比开关：仅本机 nutriscope-contrast-v1，html/body 同步 data-contrast，
// CSS 只换文本/边框令牌；切换后重绘 canvas（图表读 body 令牌）
let contrastPref=lsGet('nutriscope-contrast-v1')==='high'?'high':'normal';
function applyContrast(){
 document.documentElement.dataset.contrast=contrastPref;
 document.body.dataset.contrast=contrastPref;
 const b=$('#contrastToggle');
 if(b){b.setAttribute('aria-pressed',String(contrastPref==='high'));
  b.textContent=contrastPref==='high'?'高对比：开':'高对比：关';}}
applyContrast();
{const b=$('#contrastToggle');if(b)b.onclick=()=>{
 contrastPref=contrastPref==='high'?'normal':'high';
 lsSet('nutriscope-contrast-v1',contrastPref);
 applyContrast();render();drawWeight();};}
// iter200-182 字号档：仅本机 nutriscope-font-size-v1，html/body 同步 data-font-size，
// CSS --font-scale 变量缩放文本（不做 transform）；切换后重绘避免图表标签错位
let fontSizePref=['large','xlarge'].includes(lsGet('nutriscope-font-size-v1'))?lsGet('nutriscope-font-size-v1'):'standard';
function applyFontSize(){
 document.documentElement.dataset.fontSize=fontSizePref;
 document.body.dataset.fontSize=fontSizePref;
 document.querySelectorAll('[data-font-size]').forEach(b=>{
  const on=b.dataset.fontSize===fontSizePref;
  b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));});}
applyFontSize();
document.querySelectorAll('[data-font-size]').forEach(b=>b.onclick=()=>{
 fontSizePref=b.dataset.fontSize;
 lsSet('nutriscope-font-size-v1',fontSizePref);
 applyFontSize();render();drawWeight();});
// iter200-97 条目/整餐复制到其他日期：只追加不覆盖，同日期重复复制即再加一份
let _copySrc=[];
function showCopyUndo(added,date){ // iter200-98 复制可撤销：按新条目 id 精确移除
 document.querySelector('#undoToast')?.remove();
 const t=document.createElement('div');t.id='undoToast';t.setAttribute('aria-live','polite');
 const label=document.createElement('span');
 label.textContent=`已复制 ${added.length} 条到 ${date}（只追加，未覆盖）${date>today?'，到该日可见':''}`; // iter200-101 未来日期提示
 const undo=document.createElement('button');undo.textContent='撤销';
 undo.onclick=()=>{const ids=new Set(added.map(e=>e.id));
  state.entries=state.entries.filter(e=>!ids.has(e.id));save();render();t.remove();toast('已撤销复制')};
 t.append(label,undo);document.body.appendChild(t);
 setTimeout(()=>t.remove(),8000);}
function openCopyBar(items,label){_copySrc=items.map(e=>({foodId:e.foodId,grams:e.grams,meal:e.meal}));
 const bar=$('#copyBar');if(!bar)return;$('#copyBarLabel').textContent=label;
 const d=$('#copyDate');if(!d.value)d.value=today;bar.hidden=false;
 bar.scrollIntoView({behavior:reducedMotion()?'auto':'smooth',block:'nearest'});d.focus();}
$('#copyCancel').onclick=()=>{$('#copyBar').hidden=true;_copySrc=[]};
$('#copyBar').addEventListener('keydown',e=>{if(e.key==='Escape'){$('#copyBar').hidden=true;_copySrc=[];toast('已取消复制')}}); // iter200-101 Esc 取消复制
$('#copyConfirm').onclick=()=>{const date=$('#copyDate').value;
 if(!_dateOk(date)){toast('先选一个有效日期');return}
 if(!_copySrc.length){toast('没有可复制的条目');return}
 const added=C.copyEntriesToDate(_copySrc,date); // iter200-102 新 id 唯一
 state.entries.push(...added);_copySrc=[];$('#copyBar').hidden=true;
 save();render();showCopyUndo(added,date);};
// iter200-99 常用餐组合：保存今日某餐、一键加入（条目独立副本）
function renderTemplates(){const box=$('#tplList');if(!box)return;
 const list=state.mealTemplates?.items||[];
 box.innerHTML=list.length?list.map(t=>`<div class="tpl-row"><span class="tpl-name"><b>${esc(t.name)}</b> <span class="muted small">${esc(t.meal)} · ${t.items.length} 项 · ${t.items.slice(0,3).map(i=>esc(foodById(i.foodId).name)+' '+i.grams+'g').join('、')}${t.items.length>3?' 等':''}</span></span><span class="tpl-actions"><button type="button" class="ghost small-btn" data-tpl-add="${esc(t.id)}">加入今日</button><button type="button" class="ghost small-btn" data-tpl-rename="${esc(t.id)}">改名</button><button type="button" class="ghost small-btn" data-tpl-del="${esc(t.id)}">删除</button></span></div>`).join('')
  :'<p class="empty-state">还没有组合：选餐次、起名，把今日这一餐存下来，下次一键加入。</p>';
 box.querySelectorAll('[data-tpl-add]').forEach(b=>b.onclick=()=>{if(logReadonly()){toast('历史日期只读，返回今天再记录');return}const t=list.find(v=>v.id===b.dataset.tplAdd);if(!t)return;
  t.items.forEach((i,ix)=>state.entries.push({foodId:i.foodId,grams:i.grams,meal:t.meal,date:today,
   id:`t${Date.now()}-${ix}-${Math.random().toString(36).slice(2,8)}`}));
  expandMeal(t.meal);save();render();toast(`「${t.name}」已加入今日${t.meal}`)});
 box.querySelectorAll('[data-tpl-del]').forEach(b=>b.onclick=()=>{const t=list.find(v=>v.id===b.dataset.tplDel);if(!t)return;
  if(!confirm(`删除组合「${t.name}」？已加入的记录不受影响。`))return;
  state.mealTemplates.items=list.filter(v=>v.id!==t.id);save();render();toast('组合已删除')});
 box.querySelectorAll('[data-tpl-rename]').forEach(b=>b.onclick=()=>{const t=list.find(v=>v.id===b.dataset.tplRename);if(!t)return;
  const row=b.closest('.tpl-row'),nameEl=row.querySelector('.tpl-name');
  nameEl.innerHTML=`<input class="tpl-rename-input" value="${esc(t.name)}" maxlength="30" aria-label="新组合名"> <button type="button" class="ghost small-btn tpl-rename-ok">保存</button>`;
  const inp=nameEl.querySelector('input');inp.focus();inp.select();
  inp.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();nameEl.querySelector('.tpl-rename-ok').click()}
   else if(e.key==='Escape'){e.preventDefault();renderTemplates();toast('已取消改名')}}); // iter200-101 改名 Enter 保存 / Esc 取消
  nameEl.querySelector('.tpl-rename-ok').onclick=()=>{const v=inp.value.trim().slice(0,30);
   if(!v){toast('组合名不能为空');inp.focus();return}
   t.name=v;save();render();toast('组合已改名')};});}
// iter200-151 筛选只切换条目区显隐+计数，不整页 render（不重绘图表/不重触发数字动画，输入不卡）
let _efRaf=0;
function applyEntryFilterLocal(){
 const q=_bulkMode?'':_entryFilter.trim().toLowerCase();
 const rows=[...document.querySelectorAll('#entryList li[data-entry-idx]')];
 const collapsed=mealCollapsed();let shown=0;const mealShown={};
 rows.forEach(li=>{const match=!q||(li.dataset.filterText||'').includes(q);
  if(match){shown++;mealShown[li.dataset.mealRow]=(mealShown[li.dataset.mealRow]||0)+1}
  li.hidden=!match||!!collapsed[li.dataset.mealRow];}); // 折叠餐次匹配行仍收起，与 render 口径一致
 document.querySelectorAll('#entryList li.meal-head').forEach(h=>{
  const m=h.querySelector('[data-meal-toggle]')?.dataset.mealToggle;
  h.hidden=!!q&&!mealShown[m];});
 let empty=$('#entryFilterEmpty');
 if(q&&!shown){if(!empty){empty=document.createElement('li');empty.id='entryFilterEmpty';empty.className='empty-state';empty.setAttribute('role','status');
   $('#entryList').prepend(empty)}
  empty.textContent=`没有匹配「${_entryFilter.trim()}」的条目，清空筛选看全部。`;empty.hidden=false;}
 else if(empty)empty.hidden=true;
 const c=$('#entryFilterCount');
 if(c)c.textContent=q?`显示 ${shown} / 共 ${rows.length} 条（小计与总热量按当日全部记录）`:'';
 const b=$('#entryFilterClear');if(b)b.hidden=!_entryFilter;}
$('#entryFilter').addEventListener('input',e=>{_entryFilter=e.target.value;
 cancelAnimationFrame(_efRaf);_efRaf=requestAnimationFrame(applyEntryFilterLocal);}); // rAF 合并连续输入，只刷条目区，焦点/小计/总热量不动
$('#entryFilterClear').onclick=()=>{_entryFilter='';$('#entryFilter').value='';applyEntryFilterLocal();$('#entryFilter').focus();};
// iter200-166 复制饮食摘要：查看日（今日/历史）非演示全天，筛选不影响；今天附饮水
$('#copySummaryBtn').onclick=async()=>{
 const date=_logDate||today;
 const real=state.entries.filter(e=>e.date===date&&!e.demo);
 const scaled=real.map(e=>C.scaleFood(foodById(e.foodId),e.grams));
 const text=C.formatDaySummary({date,
  entries:real.map(e=>({meal:e.meal,name:foodById(e.foodId).name,grams:e.grams})),
  totals:C.sumEntries(scaled),
  waterMl:date===today?computed().waterMl:null});
 const okMsg=`已复制 ${date} 饮食摘要（${real.length} 条）`;
 try{await navigator.clipboard.writeText(text);toast(okMsg)}
 catch{const ta=document.createElement('textarea');ta.value=text;
  ta.style.position='fixed';ta.style.opacity='0';ta.setAttribute('aria-hidden','true');
  document.body.appendChild(ta);ta.focus();ta.select();
  try{ta.setSelectionRange(0,text.length)}catch{} // iter200-169 iOS/旧浏览器选区兜底
  let ok=false;try{ok=!!(document.execCommand&&document.execCommand('copy'))}catch{}
  ta.remove();toast(ok?okMsg:'复制失败，请长按条目手动记录');}};
$('#tplName').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();$('#tplSave').click()}
 else if(e.key==='Escape'){e.target.value='';e.target.blur()}}); // iter200-101 组合名 Enter 保存 / Esc 清空
$('#tplSave').onclick=()=>{const meal=$('#tplMeal').value;
 const items=state.entries.filter(e=>e.date===today&&e.meal===meal&&!e.demo);
 if(!items.length){toast(`今日${meal}还没有真实记录，先记一餐再保存组合`);return}
 if((state.mealTemplates?.items?.length||0)>=20){toast('组合最多 20 个，先删一个再保存');return}
 const name=$('#tplName').value.trim().slice(0,30)||`${meal}组合${(state.mealTemplates.items.length+1)}`;
 state.mealTemplates.items.push({id:`tpl-${Date.now()}-${Math.random().toString(36).slice(2,8)}`,name,meal,
  items:items.map(e=>({foodId:e.foodId,grams:e.grams}))});
 $('#tplName').value='';save();render();toast(`组合「${name}」已保存`)};
$('#copyYesterday').onclick=()=>{if(logReadonly()){toast('历史日期只读，返回今天再记录');return}
 const y=localDate(new Date(Date.now()-864e5));
 const items=state.entries.filter(e=>e.date===y&&!e.demo);
 if(!items.length){toast('昨天没有可复制的记录（演示记录不复制）');return}
 items.forEach(e=>{state.entries.push({...e,date:today,demo:false,id:C.newEntryId()});expandMeal(e.meal)}); // iter200-121 复制昨天显式新 id
 save();render();toast(`已复制昨日 ${items.length} 条`);};
const deletedStack=[];
document.addEventListener('click',e=>{
 const btn=e.target.closest('[data-del]');if(!btn||btn.dataset.done)return;btn.dataset.done=1;
 const todays=state.entries.filter(en=>en.date===today);
 const target=todays[+btn.dataset.del];if(!target)return;
 deletedStack.push({entry:target,index:state.entries.indexOf(target)});
 setTimeout(()=>{
  document.querySelector('#undoToast')?.remove();
  const toast=document.createElement('div');toast.id='undoToast';toast.setAttribute('aria-live','polite'); /* iter200-68 读屏播报删除/撤销 */
  const label=document.createElement('span');
  label.textContent=`已删除 ${foodById(target.foodId).name}${deletedStack.length>1?`（共 ${deletedStack.length} 条可撤销）`:''}`;
  const undo=document.createElement('button');undo.textContent='撤销';
  undo.onclick=()=>{const last=deletedStack.pop();
   if(last){state.entries.splice(Math.min(last.index,state.entries.length),0,last.entry);save();render();}
   if(!deletedStack.length)toast.remove();
   else label.textContent=`还有 ${deletedStack.length} 条可撤销`;};
  toast.append(label,undo);document.body.appendChild(toast);
  setTimeout(()=>{toast.remove();deletedStack.length=0},6000);},50);},true);

// ===== Avoid list, CSV export, install prompt, offline banner =====
// iter200-158 设置搜索：只切换分组/行 hidden，不重建 DOM，输入焦点与控件状态不丢
const _settingsFoldOpened=new Set(); // iter200-159 搜索命中折叠区自动展开，清空时还原
function applySettingsSearch(){
 const inp=$('#settingsSearch');if(!inp)return;
 const q=inp.value.trim().toLowerCase();
 let groups=0,rows=0;
 document.querySelectorAll('#panel-settings .settings-group').forEach(g=>{
  const kids=[...g.children];
  if(!q){g.hidden=false;kids.forEach(k=>k.hidden=false);return}
  const head=kids[0];
  const titleHit=((g.dataset.label||'')+' '+(head?.textContent||'')).toLowerCase().includes(q);
  if(titleHit){g.hidden=false;kids.forEach(k=>k.hidden=false);groups++;rows+=kids.length-1;return}
  let vis=0;
  kids.forEach((k,i)=>{
   if(i===0){k.hidden=false;return} // 组标题保留作上下文
   const hit=(k.textContent||'').toLowerCase().includes(q)||
    [...k.querySelectorAll('input,textarea,select')].some(el=>((el.getAttribute('aria-label')||'')+' '+(el.placeholder||'')).toLowerCase().includes(q));
   // 小标题：自身命中或紧随其后的内容命中时保留
   const headCtx=k.classList.contains('panel-head')&&kids[i+1]&&(kids[i+1].textContent||'').toLowerCase().includes(q);
   k.hidden=!(hit||headCtx);if(!k.hidden&&!k.classList.contains('panel-head'))vis++;});
  g.hidden=vis===0;if(!g.hidden){groups++;rows+=vis;}});
 document.querySelectorAll('#panel-settings details.fold').forEach(d=>{
  if(q&&!d.hidden&&!d.closest('.settings-group')?.hidden){
   if(!d.open){d.open=true;_settingsFoldOpened.add(d)}}
  else if(!q&&_settingsFoldOpened.has(d)){d.open=false;_settingsFoldOpened.delete(d)}});
 const c=$('#settingsSearchCount');
 if(c)c.textContent=q?`找到 ${groups} 组 · ${rows} 项`:'';
 const e=$('#settingsSearchEmpty');if(e)e.hidden=!q||groups>0;
 const b=$('#settingsSearchClear');if(b)b.hidden=!inp.value;}
$('#settingsSearch')?.addEventListener('input',applySettingsSearch);
$('#settingsSearchClear')?.addEventListener('click',()=>{const i=$('#settingsSearch');i.value='';applySettingsSearch();i.focus();});
$('#settingsSearch')?.addEventListener('keydown',e=>{ // iter200-159 Esc 只清搜索，不连带退出设置页
 if(e.key==='Escape'&&e.target.value){e.preventDefault();e.stopPropagation();e.target.value='';applySettingsSearch();}});
// iter200-91 饮水快捷量：整数 50-1000，非法不保存；恢复默认 250
$('#waterCupBtn').onclick=()=>{const v=Number($('#waterCupInput').value);
 if(!Number.isInteger(v)||v<50||v>1000){toast('常用杯量填 50–1000 的整数 mL，未保存');$('#waterCupInput').value=cupMl();return}
 state.profile.waterCupMl=v;save();render();toast(`常用杯量已设为 ${v} mL，点饮水卡 +${v}`)};
$('#waterCupReset').onclick=()=>{state.profile.waterCupMl=250;save();render();toast('常用杯量已恢复默认 250 mL')};
$('#avoidInput').value=(state.avoid||[]).join(' ');
$('#avoidBtn').onclick=()=>{
 state.avoid=$('#avoidInput').value.trim().split(/\s+/).filter(Boolean);save();
 showFoodResults('');render();
 toast(state.avoid.length?'已保存忌口：'+state.avoid.join('、'):'忌口已清空');};
function exportCSVText(){ // iter200-96/102 CSV 与预览/JSON 同源同一 entries
 return C.buildExportCsv(state.entries,e=>{const f=foodById(e.foodId),k=e.grams/100;
  return{name:f.name,kcal:f.kcal*k,protein:f.protein*k,carbs:f.carbs*k,fat:f.fat*k,fiber:f.fiber*k,sodium:f.sodium*k}});}
$('#csvBtn').onclick=()=>{
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([exportCSVText()],{type:'text/csv'}));
 a.download='nutriscope-报表.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);};
let deferredInstall=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredInstall=e;});
$('#installBtn').onclick=async()=>{
 if(deferredInstall){deferredInstall.prompt();await deferredInstall.userChoice;deferredInstall=null;}
 else $('#installNote').textContent=/iPhone|iPad/.test(navigator.userAgent)?'iPhone：点浏览器分享按钮 → 添加到主屏幕。':'此浏览器没给出安装按钮：电脑 Edge/Chrome 看地址栏右侧安装图标，安卓看浏览器菜单「安装应用」。';};
function offlineBanner(){
 document.querySelector('#offlineBar')?.remove();
 if(navigator.onLine)return;
 const bar=document.createElement('div');bar.id='offlineBar';
 bar.setAttribute('role','status');bar.setAttribute('aria-live','polite');
 bar.textContent='当前离线：数据都在本机，记录和查看照常；联网功能（联网搜索、条码查询、云识别、云同步）暂停。';
 document.body.prepend(bar);}
window.addEventListener('online',offlineBanner);
window.addEventListener('offline',offlineBanner);
offlineBanner();

// ===== Pain-point features from Xiaohongshu fitness research (116 posts) =====
// 1) Quick portion estimate (fist/palm), oil tax, raw/cooked conversion
document.querySelectorAll('[data-quick]').forEach(b=>b.onclick=()=>{if(logReadonly()){toast('历史日期只读，返回今天再记录');return}
 const [foodId,g]=b.dataset.quick.split(',');
 if(avoided(foodById(foodId))){toast('「'+foodById(foodId).name+'」在你的忌口里，未加入');return}
 state.entries.push({foodId,grams:+g,meal:$('#mealSelect').value,date:today});expandMeal($('#mealSelect').value);
 save();render();toast('已加入今日');b.classList.add('done');setTimeout(()=>b.classList.remove('done'),900)});
// oil tax + raw/cooked apply to manual add
const _addFoodBtn=$('#addFood');
_addFoodBtn.addEventListener('click',()=>{
 if(logReadonly())return;
 if($('#oilTax').checked){state.entries.push({foodId:'oil',grams:13,meal:$('#mealSelect').value,date:today});save();render();}
},true);
// 2) Canteen / eating-out templates (light-food substitutes)
const TEMPLATES={
 canteen:[['rice',200],['chicken',120],['broccoli',200],['oil',10]],
 shaxian:[['rice',220],['chicken',130],['broccoli',80],['egg',55],['oil',8]],
 malatang:[['tofu',150],['spinach',150],['tomato',100],['shrimp',60],['oil',12]]};
document.querySelectorAll('[data-template]').forEach(b=>b.onclick=()=>{if(logReadonly()){toast('历史日期只读，返回今天再记录');return}
 const bad=TEMPLATES[b.dataset.template].find(([id])=>avoided(foodById(id)));
 if(bad){toast('模板含忌口「'+foodById(bad[0]).name+'」，未加入');return}
 TEMPLATES[b.dataset.template].forEach(([foodId,grams])=>
  state.entries.push({foodId,grams,meal:$('#mealSelect').value,date:today}));expandMeal($('#mealSelect').value);
 save();render();toast('模板已加入今日');b.classList.add('done');setTimeout(()=>b.classList.remove('done'),900)});
// 3) Milk-tea hidden calories
$('#teaBtn').onclick=()=>{
 const size=+$('#teaSize').value,base=size===350?180:260;
 const sugarKcal=+$('#teaSugar').value;
 const kcal=base+sugarKcal+ +$('#teaTopping').value;
 const sugarG=Math.round(sugarKcal/4);
 const food={id:'milktea',name:'奶茶（估算）',category:'drink',kcal:Math.round(kcal/size*100),
  protein:1,carbs:Math.round((sugarG+size*0.04)/size*100),fat:3,fiber:null,sodium:null,
  sugar:Math.round(sugarG/size*100),calcium:null,iron:null,vitC:null,potassium:null,gi:null,source:'奶茶估算（微量未提供）'}; // iter211
 rememberCustom(food);
 state.entries.push({foodId:'milktea',grams:size,meal:'加餐',date:today});
 save();render();
 $('#teaResult').innerHTML=`这杯约 ${cu('teaKcal',kcal)} kcal（${cu('teaSize',size)} mL，糖约 ${cu('teaSugar',sugarG)} g），已加入今日加餐。降两档糖度能省约 60-110 kcal。`;
 bindCountups($('#teaResult'));};
// 4) Protein cost-effectiveness (estimated prices, yuan per 100g)
const PROTEIN_PRICES=[['鸡蛋',1.2,13],['豆腐',0.8,8],['牛奶',1.0,3.3],['鸡胸肉',2.4,23],
 ['冷冻虾仁',6,18],['金枪鱼罐头',5,24],['瘦牛肉',7,20],['希腊酸奶',3.5,9],['大豆/豆浆',1.5,12],['蛋白粉',18,75]];
$('#proteinValue').innerHTML=[...PROTEIN_PRICES]
 .map(([name,price,protein])=>({name,per10:price/protein*10}))
 .sort((a,b)=>a.per10-b.per10)
 .map(v=>`<p class="muted small">${v.name}：每 10g 蛋白约 ¥${cu('pv-'+v.name,v.per10,2)}</p>`).join('')+
 '<p class="muted small">价格为常见零售估算，各地有差异；宿舍/食堂优先鸡蛋、豆腐、牛奶。</p>';
bindCountups($('#proteinValue'));
// 5) Plateau diagnosis from weekly average weight + intake
function plateauCheck(){
 const el=$('#plateauNote');if(!el)return;
 const ws=[...state.weights].sort((a,b)=>a.date.localeCompare(b.date));
 if(ws.length<7){el.textContent='体重记录满 7 天后，这里会用周均值判断是不是平台期（单日波动多是水分）。';return}
 const avg=a=>a.reduce((s,w)=>s+w.kg,0)/a.length;
 const last7=avg(ws.slice(-7)),prev7=avg(ws.slice(-14,-7).length?ws.slice(-14,-7):ws.slice(0,-7));
 const diff=last7-prev7;
 el.innerHTML=Math.abs(diff)<0.2?
  `近7天周均 ${cu('plateauAvg',last7,1)}kg，与前一周差 ${cu('plateauDiff',diff,2)}kg：像平台期。先查记录漏记（油/酱/零食）、睡眠和步数，别急着大砍热量；要调每次只动 100-150 kcal。`:
  `近7天周均 ${cu('plateauAvg',last7,1)}kg，比前一周 ${diff>0?'+':''}${cu('plateauDiff',diff,2)}kg：趋势在动，不算平台期，继续看周均别被单日数字吓到。`;
 bindCountups(el);}
plateauCheck();

// ===== Satiety score, period/night modes, cheat plan, gain snacks =====
state.modes=state.modes||{period:false,night:false};
$('#modePeriod').checked=state.modes.period;$('#modeNight').checked=state.modes.night;
function modeNote(){
 const tips=[];
 if(state.modes.period)tips.push('经期模式：目标已放宽 150 kcal，拉高碳水+脂肪稳食欲，热饮保暖；体重涨 1-2kg 多是水分，别砍热量。');
 if(state.modes.night)tips.push('熬夜模式：预留 200 kcal 夜宵（温牛奶/鸡蛋/半根香蕉）；先喝温水等 10 分钟分真饿还是嘴馋。');
 $('#modeNote').textContent=tips.join(' ')||'经期/熬夜时打开，目标自动放宽，先满足再控制，防暴食。';}
$('#modePeriod').onchange=e=>{state.modes.period=e.target.checked;save();modeNote();render();};
$('#modeNight').onchange=e=>{state.modes.night=e.target.checked;save();modeNote();render();};
modeNote();
// satiety: protein + fiber + food volume per 1000 kcal
const _renderSatiety=()=>{
 const x=computed();const t=x.totals;
 const grams=state.entries.filter(e=>e.date===today).reduce((s,e)=>s+e.grams,0);
 const per1000=t.kcal>0?1000/t.kcal:0;
 const score=Math.min(100,Math.round((t.protein*per1000)*1.2+(t.fiber*per1000)*2.2+(grams*per1000)/18));
 const el=$('#satietyNote');if(!el)return;
 el.innerHTML=t.kcal<200?'饱腹感：记录太少还看不出。':
  `饱腹感 ${cu('satietyScore',score)}/100（蛋白+纤维+食物体积）：${score>=70?'很顶饿，下午不容易找零食':score>=45?'中等，饿了先加蛋白或蔬菜体积':'偏低，容易饿馋——加蛋白、纤维和蔬菜体积，别只加热量'}`;
 bindCountups(el);};
_renderSatiety();
// cheat meal plan: weekly budget from daily deficit
function cheatPlan(){
 const x=computed();const daily=x.kcal;
 const deficit=Math.max(0,x.tdee-daily);
 const budget=Math.round(deficit*7*0.5/50)*50;
 $('#cheatPlan').innerHTML=deficit>0?
  `<p class="muted small">按当前缺口（约 ${cu('cheatDeficit',deficit)} kcal/天），每周可安排 1 顿放纵餐，预算约 <b>${cu('cheatBudget',budget)} kcal</b>（用掉一周缺口的一半，仍保持减脂）。计划内吃，不补偿、不液断，第二天正常吃+走动。</p>
   <button class="ghost" id="cheatBtn">记录一顿放纵餐（${cu('cheatBudgetBtn',budget)} kcal）</button>`:
  '<p class="muted small">当前不是减脂缺口状态，不需要放纵餐预算；想吃就正常吃，记下来即可。</p>';
 const btn=$('#cheatBtn');if(btn)btn.onclick=()=>{
  const food={id:'cheat',name:'放纵餐（计划内）',category:'protein',kcal:budget/5,protein:8,carbs:12,fat:6,
   fiber:null,sodium:null,sugar:null,calcium:null,iron:null,vitC:null,potassium:null,gi:null,source:'放纵餐预算估算（仅热量/宏量规划值）'}; // iter211
  rememberCustom(food);
  state.entries.push({foodId:'cheat',grams:500,meal:'晚餐',date:today});save();render();};
 bindCountups($('#cheatPlan'));}
cheatPlan();
refreshExtras=()=>{plateauCheck();cheatPlan();_renderSatiety()};
document.querySelectorAll('[data-snack]').forEach(b=>b.onclick=()=>{
 b.dataset.snack.split(';').forEach(part=>{const [foodId,g]=part.split(',');
  state.entries.push({foodId,grams:+g,meal:'加餐',date:today});});
 save();render();toast('加餐已加入今日');b.classList.add('done');setTimeout(()=>b.classList.remove('done'),900)});

// ===== Multi-source online search: Open Food Facts + wger (merged, source-tagged) =====
$('#onlineSearch').onclick=async()=>{
 const q=$('#foodSearch').value.trim();
 if(!q){toast('先在搜索框输入食物名（如 霸王茶姬 / cola / 鸡胸）');$('#foodSearch').focus();return}
 recordSearchHistory(q);
 const box=$('#foodResults');box.innerHTML='<p class="muted small" role="status">多源联网搜索中（USDA 全库含品牌食品 + Open Food Facts + wger + Fruityvice）…</p>';
 const found=[];
 const srcOFF=async()=>{
  const r=await fetchT(`https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=8&fields=product_name,brands,nutriments,code`);
  const d=await r.json();
  (d.products||[]).forEach(p=>{const n=p.nutriments||{};
   if(p.product_name&&n['energy-kcal_100g'])found.push({id:'off-'+(p.code||p.product_name),
    name:(p.brands?p.brands+' ':'')+p.product_name,category:'other',source:'Open Food Facts',
    kcal:n['energy-kcal_100g'],protein:n.proteins_100g??null,carbs:n.carbohydrates_100g??null,
    fat:n.fat_100g??null,fiber:n.fiber_100g??null,sodium:n.sodium_100g==null?null:n.sodium_100g*1000,sugar:n.sugars_100g??null,
    calcium:n.calcium_100g==null?null:n.calcium_100g*1000,iron:n.iron_100g==null?null:n.iron_100g*1000,vitC:n['vitamin-c_100g']==null?null:n['vitamin-c_100g']*1000,
    potassium:n.potassium_100g==null?null:n.potassium_100g*1000,gi:null});});}; // iter211 在线源缺字段=null
 const srcWger=async()=>{
  const r=await fetchT(`https://wger.de/api/v2/ingredient/search/?term=${encodeURIComponent(q)}`);
  const d=await r.json();
  (d.suggestions||[]).slice(0,8).forEach(sg=>{const v=sg.data||sg;
   if(v.name&&v.energy)found.push({id:'wger-'+v.id,name:v.name,category:'other',source:'wger',
    kcal:v.energy,protein:v.protein??null,carbs:v.carbohydrates??null,fat:v.fat??null,
    fiber:v.fiber??null,sodium:v.sodium??null,sugar:v.sugar??null,calcium:null,iron:null,vitC:null,potassium:null,gi:null});});};
 const srcUSDA=async()=>{
  const key=lsGet('nutriscope-usda-key')||'DEMO_KEY';
  const r=await fetchT(`https://api.nal.usda.gov/fdc/v1/foods/search?query=${encodeURIComponent(q)}&pageSize=8&api_key=${encodeURIComponent(key)}`);
  const d=await r.json();
  const NMAP={'Energy':'kcal','Protein':'protein','Carbohydrate, by difference':'carbs','Total lipid (fat)':'fat','Fiber, total dietary':'fiber','Sodium, Na':'sodium','Total Sugars':'sugar','Calcium, Ca':'calcium','Iron, Fe':'iron','Vitamin C, total ascorbic acid':'vitC','Potassium, K':'potassium'};
  (d.foods||[]).forEach(f=>{const food={id:'usda-'+f.fdcId,fdcId:f.fdcId,
    name:(f.brandName?f.brandName+' ':'')+f.description,category:'other',
    source:'USDA '+(f.dataType||'API'),kcal:null,protein:null,carbs:null,fat:null,fiber:null,sodium:null,sugar:null,calcium:null,iron:null,vitC:null,potassium:null,gi:null};
   (f.foodNutrients||[]).forEach(n=>{const k=NMAP[n.nutrientName];if(k&&n.value!=null)food[k]=n.value;});
   if(food.kcal)found.push(food);});};
 const srcFruit=async()=>{
  const r=await fetchT(`https://www.fruityvice.com/api/fruit/${encodeURIComponent(q.toLowerCase())}`);
  if(r.ok){const d=await r.json();const n=d.nutritions||{};
   if(n.calories)found.push({id:'fruit-'+d.id,name:d.name,category:'fruit',source:'Fruityvice',
    kcal:n.calories,protein:n.protein??null,carbs:n.carbohydrates??null,fat:n.fat??null,fiber:null,
    sodium:null,sugar:n.sugar??null,calcium:null,iron:null,vitC:null,potassium:null,gi:null});}};
 const _settled=await Promise.allSettled([srcOFF(),srcWger(),srcUSDA(),srcFruit()]);
 const _failed=_settled.filter(r=>r.status==='rejected').length; // iter200-192 全失败=网络错误，与「没查到」区分
 if(!found.length){const _msg=_failed===4?'联网搜索失败（四个联网源都无响应，多半是网络问题）。本地库结果：':'联网源没查到（Open Food Facts 中国商品覆盖少，匿名搜索可能被限流）。本地库结果：';
  showFoodResults(q.toLowerCase());
  box.insertAdjacentHTML('afterbegin',`<p class="empty-state${_failed===4?' is-error':''}" role="status">${_msg}</p>`);return}
 // 只进内存候选展示，不落盘；用户选中/入账时才 rememberCustom 保存
 _onlineFound=found;mergeFoods(ALL_FOODS);
 showFoodResults(q.toLowerCase());
 box.insertAdjacentHTML('afterbegin',`<p class="muted small">联网合并 ${cu('onlineFound',found.length)} 条（来源已标注）${_failed?`，${_failed} 个联网源无响应`:''}，与本地 USDA/品牌库一起显示：</p>`);
 bindCountups(box);};
$('#usdaKey').value=lsGet('nutriscope-usda-key')||'';
$('#usdaKeyBtn').onclick=()=>{
 lsSet('nutriscope-usda-key',$('#usdaKey').value.trim());
 toast($('#usdaKey').value.trim()?'USDA API Key 已保存（只存本机）':'已清空，使用 DEMO_KEY（每小时限流）');};

// ===== Offline mode: grey out online-only features with a clear toast =====
const ONLINE_ONLY=['#onlineSearch','#barcodeBtn','#scanBtn','#analyzePhoto','#clipBtn','#aiModel','#gistUp','#gistDown'];
function applyOfflineState(){
 ONLINE_ONLY.forEach(sel=>{const el=$(sel);if(el)el.classList.toggle('offline-disabled',!navigator.onLine);});}
document.addEventListener('click',e=>{
 if(navigator.onLine)return;
 const hit=e.target.closest(ONLINE_ONLY.join(','));
 if(!hit)return;
 e.preventDefault();e.stopImmediatePropagation();
 document.querySelector('#offlineToast')?.remove();
 const t=document.createElement('div');t.id='offlineToast';t.setAttribute('role','status');
 t.textContent='离线不可用 · 联网后恢复';
 document.body.appendChild(t);setTimeout(()=>t.remove(),2600);},true);
window.addEventListener('online',()=>{applyOfflineState();toast('已恢复联网')});
window.addEventListener('offline',applyOfflineState);
applyOfflineState();
document.querySelectorAll('[data-wxlink]').forEach(b=>b.onclick=async()=>{
 const link='#小程序://'+b.dataset.wxlink;
 try{await navigator.clipboard.writeText(link);
  b.textContent='已复制，正在打开微信…';
  setTimeout(()=>{location.href='weixin://';},400);}
 catch{prompt('复制这个链接到微信发送：',link);}
 setTimeout(()=>b.textContent='小程序',3000);});

// --- CLIP zero-shot Chinese dish recognition ---
const CLIP_LABELS=[['a bowl of rice','米饭'],['noodles in soup','汤面'],['fried noodles','炒面'],['dumplings','饺子'],
['steamed buns','包子'],['congee porridge','粥'],['hot pot','火锅'],['barbecue skewers','烧烤串'],
['stir fried vegetables','炒青菜'],['braised pork','红烧肉'],['steamed fish','清蒸鱼'],['fried chicken','炸鸡'],
['hamburger','汉堡'],['pizza','披萨'],['salad bowl','沙拉'],['milk tea bubble tea','奶茶'],
['coffee cup','咖啡'],['cake dessert','蛋糕'],['fruit plate','水果'],['fried rice','炒饭'],
['malatang spicy soup','麻辣烫'],['luosifen rice noodles','螺蛳粉'],['jianbing crepe','煎饼果子'],['wonton soup','馄饨']];
let _clipClf=null;
document.getElementById('clipBtn')?.addEventListener('click',async()=>{
 const img=document.getElementById('photoPreview');
 if(!img||img.hidden||!img.dataset.url){toast('先拍或选一张食物照片');return}
 const btn=document.getElementById('clipBtn');btn.disabled=true;btn.textContent=_clipClf?'识别中…':'模型加载中（首次约150MB）…';
 try{
  if(!_clipClf){
   const {pipeline}=await importTransformers();
   _clipClf=await pipeline('zero-shot-image-classification','Xenova/clip-vit-base-patch32',
    {progress_callback:p=>{if(p.status==='progress'&&p.total)
      btn.textContent=`模型下载中 ${Math.round(p.loaded/p.total*100)}%（首次约150MB）`;}});}
  const out=await _clipClf(img.src,CLIP_LABELS.map(l=>l[0]));
  const zh=Object.fromEntries(CLIP_LABELS);
  const box=document.getElementById('photoCandidates');
  box.innerHTML='<h3>中文菜识别（CLIP 零样本）</h3>'+
   out.slice(0,5).map(o=>`<p><b>${esc(zh[o.label]||o.label)}</b> · ${cu('clip-'+(zh[o.label]||o.label),o.score*100,1)}%
    <button class="ghost" data-clip-search="${esc(zh[o.label]||'')}">搜这个菜记录</button></p>`).join('')+
   '<p class="muted small">零样本匹配仅供参考，确认菜品后按克数记录。</p>';
  bindCountups(box);
  box.querySelectorAll('[data-clip-search]').forEach(b=>b.onclick=()=>{
   $('#foodSearch').value=b.dataset.clipSearch;
   $('#foodSearch').dispatchEvent(new Event('input',{bubbles:true}));
   $('#foodSearch').scrollIntoView({behavior:reducedMotion()?'auto':'smooth',block:'center'});});
 }catch(e){toast('识别失败：'+e.message)}
 btn.disabled=false;btn.textContent='中文菜识别（CLIP）';
});

// --- GitHub Gist cloud sync（v133：自动防抖备份/失败重试/时间戳提示/换清除令牌/按 ID 合并）---
const gistTokenEl=document.getElementById('gistToken');
const gistStatusEl=document.getElementById('gistStatus');
// var（而非 let）：模块启动时 save() 会先于本段求值调用 scheduleAutoBackup，
// 用 var 避免暂时性死区；自动备份定时器在模块求值完成后才真正执行。
var _gistBusy=false,_gistRetry=0,_autoT=null;
function gistSetStatus(msg){if(gistStatusEl)gistStatusEl.textContent=msg}
function gistToken(){return (gistTokenEl?.value||lsGet('nutriscope-gist-token')||'').trim()}
function gistRestoreUI(){
 const t=lsGet('nutriscope-gist-token')||'';if(gistTokenEl&&!gistTokenEl.value)gistTokenEl.value=t;
 const last=+lsGet('nutriscope-gist-last')||0;
 if(!gistStatusEl)return;
 if(!t)gistStatusEl.textContent='未绑定令牌：粘贴 gist 权限 Token 后点「备份到云端」；首次成功后自动开启改动防抖备份。';
 else gistStatusEl.textContent=(last?'上次备份 '+new Date(last).toLocaleString():'尚未备份')+
  (lsGet('nutriscope-gist-id')?' · 自动备份已开启（改动后约 3 秒同步）':' · 首次请点「备份到云端」创建云端备份')+
  ' · 云端与本机按记录 ID 合并';
}
gistTokenEl?.addEventListener('change',()=>{
 const v=gistTokenEl.value.trim(),old=lsGet('nutriscope-gist-token')||'';
 if(v&&v!==old){lsSet('nutriscope-gist-token',v);lsSet('nutriscope-gist-id','');lsSet('nutriscope-gist-last','0');}
 if(!v){lsSet('nutriscope-gist-token','');}
 gistRestoreUI();
});
async function gistUpload(auto=false){
 if(_gistBusy)return false;
 const token=gistToken();
 if(!token){if(!auto){gistSetStatus('先粘贴 GitHub Token');toast('先粘贴 GitHub Token')}return false}
 if(!navigator.onLine){if(!auto)gistSetStatus('当前离线：联网后再备份');return false}
 _gistBusy=true;if(!auto)gistSetStatus('备份中…');
 try{
  const prevToken=lsGet('nutriscope-gist-token')||'';
  if(prevToken&&prevToken!==token){lsSet('nutriscope-gist-id','');lsSet('nutriscope-gist-last','0');}
  lsSet('nutriscope-gist-token',token);
  const payload={...C.exportState(state),backupAt:Date.now()}; // iter200-193 Gist 不带本机键/令牌
  const gid=lsGet('nutriscope-gist-id');
  const r=await fetch(gid?`https://api.github.com/gists/${gid}`:'https://api.github.com/gists',{
   method:gid?'PATCH':'POST',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},
   body:JSON.stringify({description:'NutriScope backup',public:false,files:{'nutriscope.json':{content:JSON.stringify(payload)}}})});
  if(!r.ok)throw new Error('GitHub 返回 '+r.status+(r.status===401?'（Token 无效或已撤销）':r.status===403?'（限流或权限不足）':''));
  const g=await r.json();if(g.id)lsSet('nutriscope-gist-id',g.id);
  const now=Date.now();lsSet('nutriscope-gist-last',String(now));_gistRetry=0;markBackup();
  gistSetStatus('已备份到私有 Gist · '+new Date(now).toLocaleString()+' · 自动备份已开启');
  if(!auto)toast('已备份到私有 Gist');
  return true;
 }catch(e){
  if(auto&&_gistRetry<2){_gistRetry++;const wait=_gistRetry===1?8000:20000;
   gistSetStatus(`自动备份失败（${e.message}），${Math.round(wait/1000)} 秒后第 ${_gistRetry} 次重试…`);setTimeout(()=>gistUpload(true),wait);}
  else{gistSetStatus('备份失败：'+e.message);if(auto)_gistRetry=0;}
  return false;
 }finally{_gistBusy=false}
}
function scheduleAutoBackup(){
 if(_gistBusy)return;
 if(!lsGet('nutriscope-gist-token')||!lsGet('nutriscope-gist-id')||!navigator.onLine)return;
 clearTimeout(_autoT);_autoT=setTimeout(()=>{if(!_gistBusy)gistUpload(true)},3000);
}
document.getElementById('gistUp')?.addEventListener('click',async e=>{
 const btn=e.currentTarget;btn.disabled=true;try{await gistUpload(false)}finally{btn.disabled=false}});
document.getElementById('gistDown')?.addEventListener('click',async()=>{
 const token=gistToken();if(!token){gistSetStatus('先粘贴 GitHub Token');return}
 gistSetStatus('读取云端备份…');
 try{
  if(!lsGet('nutriscope-gist-id')){
   const r=await fetch('https://api.github.com/gists?per_page=50',{headers:{Authorization:`Bearer ${token}`}});
   if(!r.ok)throw new Error('GitHub 返回 '+r.status+'（Token 可能无效或权限不足）');
   const list=await r.json();const g=Array.isArray(list)?list.find(x=>x.files?.['nutriscope.json']):null;
   if(!g)throw new Error('没找到 NutriScope 备份');lsSet('nutriscope-gist-id',g.id);}
  const gid=lsGet('nutriscope-gist-id');
  const r=await fetch(`https://api.github.com/gists/${gid}`,{headers:{Authorization:`Bearer ${token}`}});
  if(!r.ok)throw new Error('GitHub 返回 '+r.status);
  const g=await r.json();const file=g.files?.['nutriscope.json'];
  if(!file)throw new Error('云端备份里没有 nutriscope.json');
  if(file.truncated)throw new Error('云端备份过大被截断，无法安全合并');
  const cloud=sanitizeState(JSON.parse(file.content));
  if(!cloud)throw new Error('云端备份格式不对，未改动本机数据');
  const cAt=+cloud.backupAt||+cloud._updatedAt||0,lAt=+state._updatedAt||0;
  const older=cAt&&lAt&&cAt<lAt-60000;
  const have=new Set((state.entries||[]).map(e=>e.id));
  const newN=(cloud.entries||[]).filter(e=>e.id&&!have.has(e.id)).length;
  const msg=(older?`注意：云端备份（${new Date(cAt).toLocaleString()}）早于本机最后修改（${new Date(lAt).toLocaleString()}），合并时同 ID 条目以云端为准。\n`:'')+
   `将按记录 ID 合并：云端 ${cloud.entries.length} 条 + 本机 ${(state.entries||[]).length} 条（约新增 ${newN} 条），本机独有记录不会删除。继续？`;
  if(!confirm(msg)){gistRestoreUI();return}
  const merged=C.mergeBackup(state,cloud);state=sanitizeState(merged);state._updatedAt=Date.now();
  save();gistSetStatus('已合并云端与本机记录，刷新中…');setTimeout(()=>location.reload(),600);
 }catch(e){gistSetStatus('合并失败：'+e.message)}
});
document.getElementById('gistClear')?.addEventListener('click',()=>{
 if(!confirm('清除本机保存的 Gist 令牌与绑定？（云端备份不会被删除）'))return;
 lsSet('nutriscope-gist-token','');lsSet('nutriscope-gist-id','');lsSet('nutriscope-gist-last','0');
 if(gistTokenEl)gistTokenEl.value='';clearTimeout(_autoT);_gistRetry=0;
 gistRestoreUI();toast('已清除 Gist 令牌与绑定');
});
gistRestoreUI();

// ===== Design iter 61-70: interaction wiring =====
// 64 keyboard: ←/→ switch tabs, Esc clears search
document.addEventListener('keydown',e=>{
 const tag=document.activeElement?.tagName||'';
 if(e.key==='Escape'&&document.activeElement?.id==='foodSearch'){
  e.preventDefault();$('#foodSearch').value='';syncSearchClear();showFoodResults('');return}
 if(/INPUT|TEXTAREA|SELECT/.test(tag)||e.metaKey||e.ctrlKey||e.altKey)return;
 const tabs=['today','log','recipes','mine'],cur=tabs.indexOf(document.body.dataset.tab);
 if(cur<0)return; // 设置二级页内不响应数字/方向切页，Esc 或返回退出
 if(e.key==='/'){e.preventDefault();setTab('log');setTimeout(()=>$('#foodSearch').focus(),50);return}
 if(/BUTTON|A|SUMMARY/.test(tag))return;
 if(e.key>='1'&&e.key<='4')setTab(tabs[+e.key-1],{focus:true});
 if(e.key==='ArrowRight')setTab(tabs[(cur+1)%4],{focus:true});
 if(e.key==='ArrowLeft')setTab(tabs[(cur+3)%4],{focus:true});});
// 65 search clear button
function syncSearchClear(){const b=$('#searchClear');if(b)b.hidden=!$('#foodSearch').value}
$('#foodSearch').addEventListener('input',syncSearchClear);
document.querySelectorAll('[data-food-cat]').forEach(b=>b.onclick=()=>{_foodCat=b.dataset.foodCat;
 document.querySelectorAll('[data-food-cat]').forEach(v=>v.setAttribute('aria-pressed',String(v===b)));
 showFoodResults($('#foodSearch').value.trim().toLowerCase());}); // iter200-137 类别 chips
$('#searchClear')?.addEventListener('click',()=>{$('#foodSearch').value='';syncSearchClear();showFoodResults('');$('#foodSearch').focus()});
// iter200-93 搜索历史：仅本机最近 10 条，聚焦且空输入时展示（不占首屏）
const SH_KEY='nutriscope-search-history-v1';
function searchHistory(){try{const a=JSON.parse(lsGet(SH_KEY)||'[]');
 return Array.isArray(a)?a.filter(v=>typeof v==='string'&&v.trim()).slice(0,10):[]}catch{return[]}}
function recordSearchHistory(q){q=String(q||'').trim().slice(0,40);if(!q)return;
 const list=[q,...searchHistory().filter(v=>v.toLowerCase()!==q.toLowerCase())].slice(0,10);
 lsSet(SH_KEY,JSON.stringify(list));}
function renderSearchHistory(){const box=$('#searchHistory');if(!box)return;
 const show=document.activeElement===$('#foodSearch')&&!$('#foodSearch').value.trim();
 box.hidden=!show;if(!show)return;
 const list=searchHistory();
 box.innerHTML=`<div class="sh-head"><span>搜索历史</span>${list.length?'<button type="button" class="ghost small-btn" id="shClear">清空</button>':''}</div>`+
  (list.length?`<div class="sh-chips">${list.map((v,i)=>`<span class="sh-chip"><button type="button" class="sh-term" data-sh="${i}">${esc(v)}</button><button type="button" class="sh-del" data-sh-del="${i}" aria-label="删除搜索历史 ${esc(v)}">×</button></span>`).join('')}</div>`
   :'<p class="empty-state">暂无搜索历史，搜过的词会出现在这里（只存本机）。</p>');
 box.querySelectorAll('[data-sh]').forEach(b=>b.onclick=()=>{const v=searchHistory()[+b.dataset.sh];if(!v)return;
  $('#foodSearch').value=v;syncSearchClear();renderSearchHistory();showFoodResults(v.toLowerCase());$('#foodSearch').focus();});
 box.querySelectorAll('[data-sh-del]').forEach(b=>b.onclick=()=>{const list=searchHistory();
  list.splice(+b.dataset.shDel,1);lsSet(SH_KEY,JSON.stringify(list));renderSearchHistory();$('#foodSearch').focus();});
 const cl=$('#shClear');if(cl)cl.onclick=()=>{lsSet(SH_KEY,'[]');renderSearchHistory();$('#foodSearch').focus();toast('搜索历史已清空')};}
$('#foodSearch').addEventListener('blur',()=>setTimeout(renderSearchHistory,180)); // iter200-94 失焦收起，延迟让 chip 点击先落地
// 66 grams stepper (±10, long values clamp)
const stepGrams=d=>{const i=$('#foodGrams');i.value=Math.min(2000,Math.max(1,(+i.value||0)+d));syncGramPresets();syncPortionHint()}; // iter200-151 步进改克数同步已回填文案
$('#gramsMinus')?.addEventListener('click',()=>stepGrams(-10));
$('#gramsPlus')?.addEventListener('click',()=>stepGrams(10));
// 67 gram presets
function syncGramPresets(){document.querySelectorAll('[data-grams]').forEach(b=>{const on=+b.dataset.grams===+$('#foodGrams').value;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))})}
document.querySelectorAll('[data-grams]').forEach(b=>b.onclick=()=>{
 $('#foodGrams').value=b.dataset.grams;syncGramPresets();syncPortionHint();});
$('#foodGrams').addEventListener('input',()=>{syncGramPresets();syncPortionHint()});syncGramPresets(); // iter200-151 手动改克数同步提示
$('#portionReset')?.addEventListener('click',()=>{const mem=portionMemory();delete mem[selectedFoodId];
 lsSet('nutriscope-portion-memory-v1',JSON.stringify(mem));const f=foodById(selectedFoodId),_def=f.volumeMl?f.volumeMl:150;$('#foodGrams').value=_def;syncGramPresets();syncPortionHint();toast(`已恢复默认 ${_def}${f.volumeMl?'mL':'g'}`)}); // iter200-147 恢复默认并清该食物记忆
// 69 long-press an entry to duplicate it
let _pressT=null,_pressXY=null;
document.addEventListener('pointermove',e=>{
 if(!_pressXY)return;
 if(Math.hypot(e.clientX-_pressXY[0],e.clientY-_pressXY[1])>12){
  clearTimeout(_pressT);_pressXY=null;
  document.querySelectorAll('.entries li.pressing').forEach(li=>li.classList.remove('pressing'));}},{passive:true});
document.addEventListener('pointerdown',e=>{_pressXY=[e.clientX,e.clientY];
 const li=e.target.closest('#entryList li:not(.meal-head)');
 if(!li||e.target.closest('button,input,select,.bulk-check,.entry-editor'))return; // iter200-122/131 长按排除批量/编辑区，不误复制
 li.classList.add('pressing');
 _pressT=setTimeout(()=>{li.classList.remove('pressing');
  const del=li.querySelector('[data-del]');if(!del)return;
  const todays=state.entries.filter(en=>en.date===today);
  const src=todays[+del.dataset.del];if(!src)return;
  state.entries.push({...src,id:C.newEntryId()});save();render();toast('已复制一份 '+foodById(src.foodId).name);},650);});
['pointerup','pointercancel','pointerleave'].forEach(ev=>
 document.addEventListener(ev,()=>{clearTimeout(_pressT);
  document.querySelectorAll('.entries li.pressing').forEach(li=>li.classList.remove('pressing'))}));

// 77 search results keyboard navigation: ↓/↑ move, Enter selects
let _kbdIdx=-1;
$('#foodSearch').addEventListener('keydown',e=>{
 const hits=[...document.querySelectorAll('#foodResults [data-food]')];
 if(!hits.length)return;
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){
  e.preventDefault();
  _kbdIdx=e.key==='ArrowDown'?Math.min(hits.length-1,_kbdIdx+1):Math.max(0,_kbdIdx-1);
  hits.forEach((h,i)=>h.classList.toggle('kbd-focus',i===_kbdIdx));
  hits[_kbdIdx]?.scrollIntoView({block:'nearest'});}
 else if(e.key==='Enter'&&_kbdIdx>=0&&hits[_kbdIdx]){
  e.preventDefault();e.stopImmediatePropagation();hits[_kbdIdx].click();_kbdIdx=-1;}});
$('#foodSearch').addEventListener('input',()=>{_kbdIdx=-1});


// Dock贴视觉视口底：iOS Edge 工具栏伸缩时 fixed bottom 会悬空，
// 用 visualViewport 实时校正 bottom（桌面 >1023 清除内联样式）。
(function(){const dock=document.querySelector('.tabbar');if(!dock||!window.visualViewport)return;
 let pinRaf=0,lastBottom=null;
 const pin=()=>{pinRaf=0;
  if(innerWidth>1023){if(dock.style.bottom)lastBottom=null,dock.style.bottom='';return}
  const vv=visualViewport;const gap=Math.max(0,innerHeight-(vv.offsetTop+vv.height));
  const v=Math.round(gap+6);if(v===lastBottom)return;lastBottom=v;dock.style.bottom=v+'px'};
 const schedulePin=()=>{if(!pinRaf)pinRaf=requestAnimationFrame(pin)};
 visualViewport.addEventListener('resize',schedulePin,{passive:true});
 visualViewport.addEventListener('scroll',schedulePin,{passive:true});
 addEventListener('resize',schedulePin,{passive:true});pin();})();
// v141 Dock 滚动避让：向下滚时略收小/下移一点，向上滑或停顿 500ms 恢复；不改变布局和点击区域。
(function(){const dock=document.querySelector('.tabbar');if(!dock)return;
 let lastY=scrollY,idleT=null,raf=0;
 const setQuiet=on=>dock.classList.toggle('dock-quiet',on);
 const update=()=>{raf=0;const y=scrollY,dy=y-lastY;lastY=y;
  if(y<100)setQuiet(false);
  else if(dy>9)setQuiet(true);
  else if(dy<-9)setQuiet(false);
  clearTimeout(idleT);idleT=setTimeout(()=>setQuiet(false),500);};
 addEventListener('scroll',()=>{if(!raf)raf=requestAnimationFrame(update)},{passive:true});
})();

// 跨零点：页面挂着过夜时刷新 today，新记录不再写进昨天
function refreshToday(){if(C.isNewDay(today)){today=localDate();
 if(state.period.end>today)state.period.end=today;
 state.profile.waterMl=0;state.profile.waterDate=today; // 新的一天饮水从 0 开始，不沿用昨天的量
 const d=new Date();$('#todayLabel').textContent=`${d.getFullYear()} 年 ${d.getMonth()+1} 月 ${d.getDate()} 日 · 星期${'日一二三四五六'[d.getDay()]}`;
 save();render();toast('已是新的一天，今日记录已切换');}}
document.addEventListener('visibilitychange',()=>{
 document.documentElement.classList.toggle('page-hidden',!!document.hidden); // iter200-189 隐藏页动效节流
 if(!document.hidden)refreshToday()});
window.addEventListener('focus',refreshToday);
setInterval(refreshToday,60000);
