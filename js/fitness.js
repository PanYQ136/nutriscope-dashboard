// 健身/健康 App 导出文件解析（build384）
// 全部在本机运行：支持 Apple 健康 export.xml/.zip、Health Auto Export JSON、
// 通用逐日 JSON/CSV（Keep/华为/小米/Zepp/Garmin/Strava 等导出）、FIT/TCX/GPX。
// 只导入体重、步数、活动消耗、运动记录、睡眠、静息心率；不导入饮食，避免与食衡餐次重复。
const DATE_RE=/^\d{4}-\d{2}-\d{2}$/;
const p2=n=>String(n).padStart(2,'0');
export function localDateOf(d=new Date()){return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate());}
function validDate(s){if(!DATE_RE.test(String(s||'')))return false;const d=new Date(s+'T00:00:00');return !isNaN(d)&&localDateOf(d)===s;}
export function dateFromValue(v){
 if(v==null)return null;
 if(typeof v==='number'&&Number.isFinite(v)){
  let ms=null;
  if(v>1e11)ms=v;else if(v>1e9)ms=v*1000;else if(v>20000&&v<80000)ms=(v-25569)*864e5;
  if(ms!=null){const d=new Date(ms);if(!isNaN(d))return localDateOf(d);}
  return null;}
 const s=String(v).trim();if(!s)return null;
 let m=s.match(/(\d{4})\s*[-/.年]\s*(\d{1,2})\s*[-/.月]\s*(\d{1,2})/);
 if(m){const d=`${m[1]}-${p2(+m[2])}-${p2(+m[3])}`;if(validDate(d))return d;}
 m=s.match(/^(\d{1,2})\s*[-/.]\s*(\d{1,2})\s*[-/.]\s*(\d{4})/);
 if(m){let a=+m[1],b=+m[2];const y=+m[3];let mo=a,da=b;if(a>12&&b<=12){mo=b;da=a;}const d=`${y}-${p2(mo)}-${p2(da)}`;if(validDate(d))return d;}
 if(/^\d{10,13}$/.test(s))return dateFromValue(+s);
 return null;
}
function msFromTs(s){
 if(s==null)return null;if(typeof s==='number')return s>1e11?s:s*1000;
 let t=String(s).trim();if(!t)return null;
 t=t.replace(/^(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?)/,'$1T$2').replace(/\s+([+-])(\d{2}):?(\d{2})$/,'$1$2:$3');
 const ms=Date.parse(t);return Number.isFinite(ms)?ms:null;
}
function num(v){
 if(v==null||v==='')return null;if(typeof v==='number')return Number.isFinite(v)?v:null;
 let s=String(v).trim();if(!s||/^[-—–]+$/.test(s))return null;
 s=s.replace(/,/g,'').replace(/[^\d.+-]/g,'');if(!s)return null;
 const n=parseFloat(s);return Number.isFinite(n)?n:null;
}
function txt(v){return String(v==null?'':v).trim();}
function round(v,d=2){const k=10**d;return Math.round(v*k)/k;}
function unit(u){return String(u||'').trim().toLowerCase();}
export function convertWeight(v,u){
 const n=num(v);if(n==null)return null;const s=unit(u);
 if(/^(lb|lbs|磅)$/.test(s)||s.includes('lb')||s.includes('磅'))return n*0.45359237;
 if(/^(g|gram|克)$/.test(s))return n/1000;
 if(s.includes('斤'))return n/2;
 return n;
}
export function convertDistance(v,u){
 const n=num(v);if(n==null)return null;const s=unit(u).replace(/\s+/g,'');
 if(/^(mi|mile|miles|英里)$/.test(s)||s==='mi')return n*1.609344;
 if(/^(yd|yard|码)$/.test(s))return n*0.0009144;
 if(/^(ft|feet|英尺)$/.test(s))return n*0.0003048;
 if(/^(m|meter|metre|米)$/.test(s)||s==='米')return n/1000;
 return n;
}
export function convertEnergy(v,u){
 const n=num(v);if(n==null)return null;const s=unit(u).replace(/\s+/g,'');
 if(s==='kj'||s.includes('千焦'))return n/4.184;
 if(s==='j'||s==='焦'||s==='焦耳')return n/4184;
 return n;
}
function toHours(v,u=''){
 const raw=txt(v);if(!raw)return null;const us=unit(u);
 const hm=raw.match(/(\d+(?:\.\d+)?)\s*(?:小时|h\b|hr|hour)/i),mm=raw.match(/(\d+(?:\.\d+)?)\s*(?:分钟|分|min|m\b)/i);
 if(hm||mm)return (hm?+hm[1]:0)+(mm?+mm[1]:0)/60;
 const n=num(raw);if(n==null)return null;
 if(/^(s|sec|秒)$/.test(us)||us.includes('秒')||us.includes('sec'))return n/3600;
 if(/^(min|分钟|分)$/.test(us)||us.includes('分钟')||us.includes('min'))return n/60;
 return n;
}
function unionHours(intervals){
 const arr=intervals.map(([s,e])=>[Math.min(s,e),Math.max(s,e)]).filter(x=>Number.isFinite(x[0])&&Number.isFinite(x[1])&&x[1]>x[0]).sort((a,b)=>a[0]-b[0]);
 if(!arr.length)return 0;let total=0,cs=arr[0][0],ce=arr[0][1];
 for(let i=1;i<arr.length;i++){const [s,e]=arr[i];if(s<=ce){if(e>ce)ce=e;}else{total+=ce-cs;cs=s;ce=e;}}
 total+=ce-cs;return total/36e5;
}
const CAPS={steps:[0,200000],activeKcal:[0,20000],distanceKm:[0,1000],workoutMin:[0,1440],workoutCount:[0,50],workoutKcal:[0,20000],sleepH:[0,24],restingHr:[25,220]};
function cleanDay(d){
 if(!d||!validDate(d.date))return null;const o={date:d.date};let any=false;
 for(const [k,[lo,hi]] of Object.entries(CAPS)){
  if(d[k]==null)continue;const v=+d[k];if(!Number.isFinite(v)||v<lo||v>hi)continue;
  if(v===0&&(k==='sleepH'||k==='workoutMin'||k==='workoutKcal'||k==='distanceKm'||k==='activeKcal'||k==='steps'))continue;
  o[k]=['steps','activeKcal','workoutMin','workoutCount','restingHr'].includes(k)?Math.round(v):round(v,k==='distanceKm'?2:1);any=true;}
 if(d.source)o.source=txt(d.source).slice(0,40);
 return any?o:null;
}
function cleanWeights(map){
 const out=[];
 for(const w of map.values()){const kg=round(+w.kg,1);if(validDate(w.date)&&kg>=30&&kg<=250)out.push({date:w.date,kg});}
 return out.sort((a,b)=>a.date.localeCompare(b.date));
}
function cleanDays(map){return [...map.values()].map(cleanDay).filter(Boolean).sort((a,b)=>a.date.localeCompare(b.date));}
export function sanitizeHealthDays(raw){
 const map=new Map();
 (Array.isArray(raw)?raw:[]).forEach(d=>{if(!d||!validDate(d.date))return;const c=cleanDay({...d,date:d.date,source:d.source?txt(d.source).slice(0,80):''});if(c)map.set(c.date,c);});
 return [...map.values()].sort((a,b)=>a.date.localeCompare(b.date)).slice(-3650);
}
function makeResult(format,source,fileName,weightsMap,daysMap,notes=[]){
 return {format,source,fileName:fileName||'',weights:cleanWeights(weightsMap),days:cleanDays(daysMap),notes};
}
function ensureDay(map,date){let d=map.get(date);if(!d){d={date};map.set(date,d);}return d;}

// ===== 通用累加器（CSV / 通用 JSON）=====
function newAcc(){return {weights:new Map(),days:new Map(),hr:new Map(),order:0};}
function setWeight(acc,date,kg){if(validDate(date)&&kg>=30&&kg<=250)acc.weights.set(date,{date,kg});}
function addDaily(acc,date,patch){
 if(!validDate(date))return;if(!patch)return;
 const has=Object.entries(patch).some(([k,v])=>v!=null&&k!=='restingHr');
 if(!has&&patch.restingHr==null)return;
 const d=ensureDay(acc.days,date);
 for(const k of ['steps','activeKcal','distanceKm','workoutMin','workoutKcal','sleepH']){if(patch[k]!=null&&Number.isFinite(+patch[k]))d[k]=(d[k]||0)+ +patch[k];}
 if(patch.workoutCount!=null)d.workoutCount=(d.workoutCount||0)+Math.abs(Math.round(+patch.workoutCount));
 if(patch.restingHr!=null&&Number.isFinite(+patch.restingHr)){const h=acc.hr.get(date)||{sum:0,n:0};h.sum+= +patch.restingHr;h.n++;acc.hr.set(date,h);}
 if(d.steps!=null)d.steps=Math.round(d.steps);if(d.activeKcal!=null)d.activeKcal=Math.round(d.activeKcal);
 if(d.workoutMin!=null)d.workoutMin=Math.round(d.workoutMin);if(d.workoutKcal!=null)d.workoutKcal=Math.round(d.workoutKcal);
 if(d.distanceKm!=null)d.distanceKm=round(d.distanceKm,2);if(d.sleepH!=null)d.sleepH=round(Math.min(24,d.sleepH),1);
}
function accToResult(acc,format,source,fileName){
 for(const [date,h] of acc.hr){const d=ensureDay(acc.days,date);if(h.n)d.restingHr=Math.round(h.sum/h.n);}
 for(const d of acc.days.values())d.source=d.source||source;
 return makeResult(format,source,fileName,acc.weights,acc.days);
}

// ===== Apple 健康 export.xml / export.zip =====
function addSum(map,metric,date,source,v){
 if(!validDate(date)||!Number.isFinite(v)||v<0)return;
 const key=metric+'|'+date+'|'+source;map.set(key,(map.get(key)||0)+v);
}
export function parseAppleHealthXML(xml,today=localDateOf()){
 const text=String(xml||''),t=today;
 const weightByDate=new Map(),sumMap=new Map(),sleepBySourceDate=new Map(),hrSums=new Map(),workoutByDate=new Map();
 const tagRe=/<(Record|Workout)\b([^>]*)>/g;let m,count=0;
 while((m=tagRe.exec(text))){
  if(++count>500000)break;
  const attrs={};const ar=/([A-Za-z_:][\w:.-]*)="([^"]*)"/g;let a;while((a=ar.exec(m[2])))attrs[a[1]]=a[2];
  if(m[1]==='Record'){
   const type=attrs.type||'';const startDate=attrs.startDate||attrs.endDate||'';const date=dateFromValue(startDate);
   const source=txt(attrs.sourceName||'Apple 健康').replace(/\|/g,'/').slice(0,40)||'Apple 健康';
   if(type==='HKCategoryTypeIdentifierSleepAnalysis'){
    const end=attrs.endDate||attrs.startDate||'';const sd=dateFromValue(end);if(!sd||sd>t)continue;
    const val=txt(attrs.value).toLowerCase();
    const asleep=/asleep/.test(val)||['1','3','4','5'].includes(val);
    const excluded=/inbed|awake/.test(val)||['0','2'].includes(val);
    if(asleep&&!excluded){const s=msFromTs(attrs.startDate),e=msFromTs(end);if(s!=null&&e!=null&&e>s){const key=sd+'|'+source;if(!sleepBySourceDate.has(key))sleepBySourceDate.set(key,[]);sleepBySourceDate.get(key).push([s,e]);}}
    continue;
   }
   if(!date||date>t)continue;
   if(type==='HKQuantityTypeIdentifierStepCount'){
    const v=num(attrs.value);if(v!=null&&v>=0)addSum(sumMap,'steps',date,source,v);
   }else if(type==='HKQuantityTypeIdentifierActiveEnergyBurned'){
    const v=num(attrs.value);if(v!=null&&v>=0)addSum(sumMap,'activeKcal',date,source,convertEnergy(v,attrs.unit));
   }else if(type==='HKQuantityTypeIdentifierDistanceWalkingRunning'){
    const v=num(attrs.value);if(v!=null&&v>=0)addSum(sumMap,'distanceKm',date,source,convertDistance(v,attrs.unit));
   }else if(type==='HKQuantityTypeIdentifierBodyMass'){
    const kg=convertWeight(num(attrs.value),attrs.unit);if(kg!=null&&kg>=30&&kg<=250){
     const ts=msFromTs(attrs.endDate||attrs.startDate)||0,prev=weightByDate.get(date);
     if(!prev||ts>=prev.ts)weightByDate.set(date,{date,kg:round(kg,1),ts});}
   }else if(type==='HKQuantityTypeIdentifierRestingHeartRate'){
    const v=num(attrs.value);if(v!=null&&v>=25&&v<=220){const key=date+'|'+source;const o=hrSums.get(key)||{sum:0,n:0};o.sum+=v;o.n++;hrSums.set(key,o);}
   }
  }else if(m[1]==='Workout'){
   const date=dateFromValue(attrs.startDate||attrs.endDate||'');if(!date||date>t)continue;
   const wd=workoutByDate.get(date)||{count:0,min:0,kcal:0,dist:0};wd.count++;
   const dur=num(attrs.duration);if(dur!=null&&dur>0){const u=unit(attrs.durationUnit||'min');wd.min+=u.startsWith('s')?dur/60:u.startsWith('h')?dur*60:dur;}
   const en=num(attrs.totalEnergyBurned);if(en!=null&&en>0)wd.kcal+=convertEnergy(en,attrs.totalEnergyBurnedUnit||'kcal');
   const ds=num(attrs.totalDistance);if(ds!=null&&ds>0)wd.dist+=convertDistance(ds,attrs.totalDistanceUnit||'km');
   workoutByDate.set(date,wd);
  }
 }
 const bestSum={steps:new Map(),activeKcal:new Map(),distanceKm:new Map()};
 for(const [key,val] of sumMap){const i=key.indexOf('|'),j=key.indexOf('|',i+1);const metric=key.slice(0,i),date=key.slice(i+1,j);const map=bestSum[metric];if(!map)continue;const cur=map.get(date);if(!cur||val>cur.val)map.set(date,{val,source:key.slice(j+1)});}
 const sleepBest=new Map();
 for(const [key,ints] of sleepBySourceDate){const i=key.indexOf('|'),date=key.slice(0,i),source=key.slice(i+1);const h=Math.min(24,unionHours(ints));if(h>0.05){const cur=sleepBest.get(date);if(!cur||h>cur.h)sleepBest.set(date,{h,source});}}
 const hrBest=new Map();
 for(const [key,o] of hrSums){const i=key.indexOf('|'),date=key.slice(0,i);const avg=o.sum/o.n,cur=hrBest.get(date);if(!cur||o.n>cur.n||(o.n===cur.n&&avg>cur.avg))hrBest.set(date,{avg,n:o.n});}
 const days=new Map();
 for(const [metric,map] of Object.entries(bestSum))for(const [date,o] of map){const d=ensureDay(days,date);d.source=d.source||o.source;if(metric==='steps')d.steps=Math.round(o.val);else if(metric==='activeKcal')d.activeKcal=Math.round(o.val);else d.distanceKm=round(o.val,2);}
 for(const [date,o] of sleepBest){const d=ensureDay(days,date);d.source=d.source||o.source;d.sleepH=round(o.h,1);}
 for(const [date,o] of hrBest){const d=ensureDay(days,date);d.restingHr=Math.round(o.avg);}
 for(const [date,wd] of workoutByDate){const d=ensureDay(days,date);d.workoutCount=wd.count;d.workoutMin=Math.round(wd.min);if(wd.kcal>0)d.workoutKcal=Math.round(wd.kcal);if(wd.dist>0&&d.distanceKm==null)d.distanceKm=round(wd.dist,2);}
 for(const d of days.values())d.source='Apple 健康';
 return makeResult('apple-xml','Apple 健康','',weightByDate,days,['多设备步数/活动消耗/睡眠按同日单一主来源取较大值，睡眠重叠时段已合并']);
}

// ===== Health Auto Export JSON & 通用 JSON =====
function metricKind(name){
 const n=txt(name).toLowerCase();
 if(/^(step_count|steps?|stepcount)$/.test(n))return 'steps';
 if(/^(active_energy|active_calories?|activekcal|active_energy_burned)$/.test(n))return 'activeKcal';
 if(/^(walking_running_distance|walking_distance|distance_walking_running|distance)$/.test(n))return 'distanceKm';
 if(/^(weight_body_mass|body_mass|weight|bodymass|body_weight)$/.test(n))return 'weight';
 if(/^(sleep_analysis|sleep_total|sleep_duration|sleep)$/.test(n))return 'sleep';
 if(/^(sleep_deep|sleep_core|sleep_rem|sleep_unspecified|sleep_awake)$/.test(n))return 'sleepStage';
 if(/^(resting_heart_rate|resting_heartrate|resting_hr)$/.test(n))return 'restingHr';
 if(/^(apple_exercise_time|exercise_time|exercise_minutes)$/.test(n))return 'exerciseMin';
 return null;
}
function haeWorkoutDate(w){return dateFromValue(w.start||w.startDate||w.date||w.end||w.endDate);}
function addHaeWorkout(acc,date,w,distanceFallback=true){
 if(!validDate(date))return;let min=0;
 if(typeof w.duration==='number')min=w.duration/60;
 else if(w.duration&&typeof w.duration==='object'){const q=num(w.duration.qty??w.duration.value);if(q!=null){const u=unit(w.duration.units||w.duration.unit);min=/sec|秒|^s$/.test(u)?q/60:/hour|小时|^h$/.test(u)?q*60:q/60;}}
 else if(w.start&&w.end){const a=msFromTs(w.start),b=msFromTs(w.end);if(a!=null&&b!=null&&b>a)min=(b-a)/60000;}
 if(min<=0&&w.durationMinutes!=null)min=+w.durationMinutes||0;
 const en=w.activeEnergyBurned||w.activeEnergy||w.totalEnergy;
 let kcal=null;if(en&&typeof en==='object')kcal=convertEnergy(num(en.qty??en.value),en.units||en.unit);else kcal=convertEnergy(en,'kcal');
 const ds=w.distance&&typeof w.distance==='object'?convertDistance(num(w.distance.qty??w.distance.value),w.distance.units||w.distance.unit):null;
 addDaily(acc,date,{workoutCount:1,workoutMin:Math.max(0,min),workoutKcal:kcal!=null&&kcal>0?kcal:null,...(distanceFallback&&ds!=null?{distanceKm:ds}:{})});
}
function parseHaeMetrics(metrics,acc){
 const sums={steps:new Map(),activeKcal:new Map(),distanceKm:new Map(),sleep:new Map(),sleepStage:new Map(),exercise:new Map()};
 const weights=new Map(),hr=new Map();
 for(const met of metrics){
  if(!met||typeof met!=='object')continue;const kind=metricKind(met.name);if(!kind)continue;
  const list=Array.isArray(met.data)?met.data:Array.isArray(met.values)?met.values:[];
  const metUnit=met.units||met.unit||'';
  for(const it of list){
   if(!it||typeof it!=='object')continue;
   const date=dateFromValue(it.date||it.start||it.startDate||it.timestamp);if(!date)continue;
   const val=num(it.qty??it.value??it.avg??it.sum??it.totalSleep??it.asleep);if(val==null)continue;
   const src=txt(it.source||met.source||'Health Auto Export').replace(/\|/g,'/').slice(0,40)||'Health Auto Export';
   const u=it.units||it.unit||metUnit;
   const add=(map)=>{const key=date+'|'+src;map.set(key,(map.get(key)||0)+val);};
   if(kind==='steps')add(sums.steps);
   else if(kind==='activeKcal'){const k=convertEnergy(val,u);if(k!=null)add2(sums.activeKcal,date,src,k);}
   else if(kind==='distanceKm'){const k=convertDistance(val,u);if(k!=null)add2(sums.distanceKm,date,src,k);}
   else if(kind==='sleep'){const h=toHours(val,u);if(h!=null)add2(sums.sleep,date,src,h);}
   else if(kind==='sleepStage'){const h=toHours(val,u);if(h!=null)add2(sums.sleepStage,date,src,h);}
   else if(kind==='exerciseMin'){const m=toHours(val,u)*60;if(m!=null)add2(sums.exercise,date,src,m);}
   else if(kind==='weight'){const kg=convertWeight(val,u||'kg');if(kg!=null&&kg>=30&&kg<=250){const ts=msFromTs(it.date||it.start||'')||0;const prev=weights.get(date);if(!prev||ts>=prev.ts)weights.set(date,{date,kg:round(kg,1),ts});}}
   else if(kind==='restingHr'){if(val>=25&&val<=220){const key=date+'|'+src;const h=hr.get(key)||{sum:0,n:0};h.sum+=val;h.n++;hr.set(key,h);}}
  }
 }
 function add2(map,date,src,v){const key=date+'|'+src;map.set(key,(map.get(key)||0)+v);}
 const best=(map,fn)=>{const out=new Map();for(const [key,val] of map){const i=key.indexOf('|'),date=key.slice(0,i),src=key.slice(i+1);const cur=out.get(date);if(!cur||val>cur.v)out.set(date,{v:val,source:src});}return out;};
 const bs=best(sums.steps),ba=best(sums.activeKcal),bd=best(sums.distanceKm),bex=best(sums.exercise);
 // 睡眠：优先用 sleep_analysis 总量；没有总量的日期才汇总分期指标
 const slp=new Map();for(const [key,v] of sums.sleep){const i=key.indexOf('|'),date=key.slice(0,i),src=key.slice(i+1);const cur=slp.get(date);if(!cur||v>cur.h)slp.set(date,{h:Math.min(24,v),source:src});}
 const stage=new Map();for(const [key,v] of sums.sleepStage){const i=key.indexOf('|'),date=key.slice(0,i),src=key.slice(i+1);const cur=stage.get(date);if(!cur||v>cur.h)stage.set(date,{h:Math.min(24,v),source:src});}
 for(const [date,o] of bs)addDaily(acc,date,{steps:o.v});
 for(const [date,o] of ba)addDaily(acc,date,{activeKcal:o.v});
 for(const [date,o] of bd)addDaily(acc,date,{distanceKm:o.v});
 for(const [date,o] of slp)addDaily(acc,date,{sleepH:o.h});
 for(const [date,o] of stage)if(!slp.has(date))addDaily(acc,date,{sleepH:o.h});
 for(const [date,o] of bex)addDaily(acc,date,{workoutMin:o.v});
 const hrBest=new Map();for(const [key,o] of hr){const i=key.indexOf('|'),date=key.slice(0,i),avg=o.sum/o.n,cur=hrBest.get(date);if(!cur||o.n>cur.n||(o.n===cur.n&&avg>cur.avg))hrBest.set(date,{avg,n:o.n});}
 for(const [date,o] of hrBest)addDaily(acc,date,{restingHr:o.avg});
 for(const [date,w] of weights)setWeight(acc,date,w.kg);
}
function normKey(k){return String(k||'').toLowerCase().replace(/[\s_\-()（）\[\]【】:：/·.]/g,'');}
function recordFromGenericObject(o){
 if(!o||typeof o!=='object')return null;
 const flat={};for(const [k,v] of Object.entries(o)){if(v&&typeof v==='object'&&!Array.isArray(v)&&(v.qty!=null||v.value!=null)){flat[normKey(k)]={qty:num(v.qty??v.value),units:v.units||v.unit||''};}else if(v==null||typeof v!=='object'||Array.isArray(v))flat[normKey(k)]=v;}
 const pick=(re,exclude)=>{for(const [k,v] of Object.entries(flat)){if(exclude&&exclude.test(k))continue;if(re.test(k))return {k,v};}return null;};
 const rec={};
 const dk=pick(/^(date|startdate|start|day|日期|时间|time|timestamp|datetime|记录时间|记录日期|开始时间)$/);
 let date=dk?dateFromValue(dk.v&&typeof dk.v==='object'?dk.v.qty:dk.v):null;if(!date){const any=pick(/date|日期|时间|timestamp/);if(any)date=dateFromValue(any.v&&typeof any.v==='object'?any.v.qty:any.v);}
 if(!date)return null;rec.date=date;
 const pickVal=x=>x==null?null:(x.v&&typeof x.v==='object'?x.v.qty:x.v);
 const pu=x=>x&&x.v&&typeof x.v==='object'?x.v.units:x&&x.k;
 const pl=x=>x&&x.k?String(x.k).toLowerCase():'';
 let f=pick(/^(steps|stepcount|步数|总步数)$/);if(f){const n=num(pickVal(f));if(n!=null)rec.steps=n;}
 f=pick(/(体重|weight|bodymass|bodyweight)/);if(f){const raw=pickVal(f),v=num(raw);if(v!=null){const k=pl(f);let kg=v;if(k.includes('斤'))kg=v/2;else if(k.includes('lb')||k.includes('磅'))kg=v*0.45359237;else if(k.includes('g')&&!k.includes('kg'))kg=v/1000;if(kg>=30&&kg<=250)rec.weightKg=kg;}}
 f=pick(/(active.*(energy|cal|kcal)|activeenergy|activecalories|活动热量|活动消耗|活动卡路里|活动千卡|动态能量)/,/(resting|静息|basal|基础)/);if(f){const v=convertEnergy(num(pickVal(f)),pu(f)||pl(f));if(v!=null&&v>=0)rec.activeKcal=v;}
 f=pick(/(运动热量|运动消耗|运动卡路里|workout.*(cal|energy|kcal)|exercise.*calories)/,/(active|活动)/);if(f){const v=convertEnergy(num(pickVal(f)),pu(f)||pl(f));if(v!=null&&v>=0)rec.workoutKcal=v;}
 f=pick(/(睡眠|sleep)/,/(score|评分|阶段|stage|efficiency|效率|清醒|awake)/);if(f){const k=pl(f);const raw=pickVal(f);let h=toHours(raw,/(分钟|min)/.test(k)?'min':/(秒|sec)/.test(k)?'s':'h');if(h!=null&&h>0)rec.sleepH=Math.min(24,h);}
 f=pick(/(运动时长|运动分钟|运动时间|锻炼时长|训练时长|workout.*(duration|min|time)|exercise.*(time|min)|duration|时长)/,/(pace|配速|sleep|睡眠)/);if(f){let v=num(pickVal(f));if(v!=null){const k=pl(f)+(pu(f)||'');if(/秒|sec|\(s\)/.test(k))v=v/60;else if(/小时|hour|\(h\)/.test(k))v=v*60;if(v>0)rec.workoutMin=v;}}
 f=pick(/(静息心率|resting.*(heart|hr)|rhr)/);if(f){const v=num(pickVal(f));if(v!=null&&v>=25&&v<=220)rec.restingHr=v;}
 f=pick(/(距离|distance|里程|公里)/,/(配速|pace|海拔|elevation)/);if(f){let v=num(pickVal(f));if(v!=null&&v>=0){const k=pl(f)+(pu(f)||'');if(/英里|\(mi\)|\bmi\b/.test(k))v=v*1.609344;else if(/(^|[^k])m(\)|$)|米/.test(k)&&!/km|公里/.test(k))v=v/1000;else if(v>300)v=v/1000;if(v>=0)rec.distanceKm=v;}}
 f=pick(/(workouttype|activitytype|活动类型|运动类型|运动项目|运动名称|运动类别|训练类型|sport|^type$|^类型$)/);if(f){const v=txt(pickVal(f));if(v&&!/^(其他|unknown|none|other)$/i.test(v))rec.workoutType=v.slice(0,30);}
 return rec;
}
function accumulateRecord(acc,rec,today){
 if(!rec||!validDate(rec.date)||rec.date>today)return;
 if(rec.weightKg!=null)setWeight(acc,rec.date,rec.weightKg);
 const ctx=!!(rec.workoutType||rec.workoutMin!=null||rec.workoutKcal!=null);
 addDaily(acc,rec.date,{steps:rec.steps??null,activeKcal:rec.activeKcal??null,distanceKm:rec.distanceKm??null,sleepH:rec.sleepH??null,restingHr:rec.restingHr??null});
 if(ctx)addDaily(acc,rec.date,{workoutCount:1,workoutMin:rec.workoutMin||0,workoutKcal:rec.workoutKcal||null});
}
export function parseFitnessJSON(obj,fileName='',today=localDateOf()){
 const acc=newAcc();let source='通用 JSON',format='json';
 const root=obj&&typeof obj==='object'&&!Array.isArray(obj)?obj:{};
 const data=root.data&&typeof root.data==='object'&&!Array.isArray(root.data)?root.data:root;
 const metrics=Array.isArray(data.metrics)?data.metrics:(Array.isArray(root.metrics)?root.metrics:null);
 const workouts=Array.isArray(data.workouts)?data.workouts:(Array.isArray(root.workouts)?root.workouts:null);
 const samples=Array.isArray(data.samples)?data.samples:(Array.isArray(root.samples)?root.samples:null);
 if(metrics||workouts){
  source='Apple 健康 / Health Auto Export';format='health-json';
  if(metrics)parseHaeMetrics(metrics,acc);
  if(workouts)for(const w of workouts){if(!w||typeof w!=='object')continue;const date=haeWorkoutDate(w);if(date&&date<=today)addHaeWorkout(acc,date,w);}
 }
 if(samples){
  if(format==='json'){source='健康数据 JSON';}
  const met=[];for(const s of samples){if(!s||typeof s!=='object')continue;const nm=s.name||s.metric||s.type;if(!nm)continue;let arr=met.find(x=>x.name===nm);if(!arr){arr={name:nm,units:s.units||s.unit||'',data:[]};met.push(arr);}arr.data.push({date:s.date||s.start||s.timestamp,qty:s.value??s.qty,units:s.units||s.unit||arr.units,source:s.source});}
  parseHaeMetrics(met,acc);
 }
 const daily=Array.isArray(data.daily_totals)?data.daily_totals:Array.isArray(data.daily)?data.daily:Array.isArray(data.days)?data.days:Array.isArray(root.daily_totals)?root.daily_totals:Array.isArray(root.days)?root.days:null;
 if(daily){if(format==='json')source='健康数据 JSON';for(const o of daily)accumulateRecord(acc,recordFromGenericObject(o),today);}
 if(Array.isArray(obj)){
  source='健康数据 JSON';
  for(const o of obj){
   if(!o||typeof o!=='object')continue;
   const looksWorkout=(o.start||o.startDate||o.date)&&(o.duration!=null||o.activeEnergyBurned||o.activeEnergy||o.totalEnergy)&&(o.name||o.activityType);
   if(looksWorkout){const date=haeWorkoutDate(o);if(date&&date<=today)addHaeWorkout(acc,date,o);}
   else{const rec=recordFromGenericObject(o);if(rec){source='健康数据 JSON';accumulateRecord(acc,rec,today);}}
  }
 }else if(!metrics&&!workouts&&!samples&&!daily){
  // 可能是单个逐日对象（如 {date, steps, weightKg}）
  const rec=recordFromGenericObject(root);if(rec){source='健康数据 JSON';accumulateRecord(acc,rec,today);}
 }
 const res=accToResult(acc,format,source,fileName);
 if(!res.weights.length&&!res.days.length)throw new Error('JSON 里没有找到可导入的体重/步数/运动/睡眠数据（支持 Health Auto Export JSON 或逐日汇总 JSON）');
 return res;
}

// ===== CSV（Keep/华为/小米/Zepp/Garmin/Strava/通用） =====
function parseDelimited(text){
 const s=String(text||'').replace(/^\ufeff/,'');let delim=',';
 for(const ln of s.split(/\r?\n/)){const tr=ln.trim();if(!tr)continue;if(/^sep=.$/i.test(tr)){delim=tr[4];break;}
  const c={',':0,'\t':0,';':0};let q=false;for(const ch of tr){if(ch==='"')q=!q;else if(!q&&ch in c)c[ch]++;}delim=Object.keys(c).sort((a,b)=>c[b]-c[a])[0];break;}
 const rows=[];let row=[],field='',q=false;
 for(let i=0;i<s.length;i++){const ch=s[i];
  if(q){if(ch==='"'){if(s[i+1]==='"'){field+='"';i++;}else q=false;}else field+=ch;}
  else if(ch==='"')q=true;
  else if(ch===delim){row.push(field);field='';}
  else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&s[i+1]==='\n')i++;row.push(field);field='';if(row.some(x=>String(x).trim()!==''))rows.push(row);row=[];}
  else field+=ch;}
 if(field!==''||row.length){row.push(field);if(row.some(x=>String(x).trim()!==''))rows.push(row);}
 return rows;
}
function headerSpec(raw){
 const lo=String(raw||'').toLowerCase(),h=normKey(lo);
 const out={raw,lo,h};
 if(/^(date|day|日期|时间|timestamp|recordedat|记录时间|运动日期|运动时间|开始时间|startdate|starttime|datetime|date\/time|日期时间|时间戳)$/.test(h)||/日期|date/.test(h))out.date=true;
 if(/(体重|weight|bodymass|bodyweight)/.test(h)){out.field='weight';out.factor=h.includes('斤')?0.5:(h.includes('lb')||h.includes('磅'))?0.45359237:1;}
 else if(/(步数|steps?|stepcount)/.test(h)&&!/(步频|cadence|目标|goal|目标步数)/.test(h))out.field='steps';
 else if(/(active.*(energy|cal|kcal)|activeenergy|activecalories|活动热量|活动消耗|活动卡路里|活动千卡|动态能量)/.test(h)&&!/(resting|静息|basal|基础)/.test(h)){out.field='activeKcal';out.factor=/kj|千焦/.test(lo)?1/4.184:1;}
 else if(/(睡眠|sleep)/.test(h)&&!/(score|评分|阶段|stage|efficiency|效率|清醒|awake)/.test(h)){out.field='sleepH';out.unit=/(分钟|min)/.test(lo)&&!/(小时|hour|hr)/.test(lo)?'min':/(秒|sec)/.test(lo)?'s':'h';}
 else if(/(静息心率|resting.*(heart|hr)|rhr)/.test(h))out.field='restingHr';
 else if(/(运动时长|运动分钟|运动用时|运动耗时|锻炼时长|训练时长|workout.*(duration|min|time)|exercise.*(time|min)|^duration$|时长)/.test(h)&&!/(pace|配速|sleep|睡眠)/.test(h)){out.field='workoutMin';out.factor=/(秒|sec|\(s\))/.test(lo)?1/60:/(小时|hour|\(h\))/.test(lo)?60:1;}
 else if(/(距离|distance|里程|公里)/.test(h)&&!/(配速|pace|海拔|elevation)/.test(h)){out.field='distanceKm';out.rawLo=lo;out.factor=(/英里|\(mi\)|\bmi\b/.test(lo))?1.609344:((/(^|[^k])m(\)|$)|米/.test(lo)&&!/km|公里/.test(lo))?0.001:1);}
 else if(/(运动热量|运动消耗|运动卡路里|workout.*(cal|energy|kcal)|exercise.*calories|消耗热量|消耗卡路里)/.test(h)){out.field='workoutKcal';out.factor=/kj|千焦/.test(lo)?1/4.184:1;}
 else if(/(workouttype|activitytype|活动类型|运动类型|运动项目|运动名称|运动类别|训练类型|sport|^type$|^类型$)/.test(h))out.field='workoutType';
 else if(/^(热量|卡路里|calories|kcal|energy|能量)$/.test(h))out.field='energyGeneric';
 else if(/(蛋白质|protein|碳水|carb|脂肪|fat)/.test(h))out.field='diet';
 return out;
}
function looksLikeHeader(raw){const s=headerSpec(raw);return !!(s.date||s.field);}
function sourceFromName(fileName,fallback){
 const f=String(fileName||'').toLowerCase();
 if(/keep/.test(f))return 'Keep';
 if(/huawei|华为/.test(f))return '华为运动健康';
 if(/zepp|amazfit/.test(f))return 'Zepp';
 if(/xiaomi|小米|mi_?fit|mi_?band/.test(f))return '小米运动健康';
 if(/garmin/.test(f))return 'Garmin';
 if(/strava/.test(f))return 'Strava';
 if(/myfitnesspal|mfp/.test(f))return 'MyFitnessPal';
 if(/薄荷|bobo/.test(f))return '薄荷健康';
 if(/apple|健康|health/.test(f))return 'Apple 健康';
 return fallback;
}
export function parseFitnessCSV(text,fileName='',today=localDateOf()){
 const rows=parseDelimited(text);if(rows.length<2)throw new Error('CSV 内容太少，至少需要表头和一行数据');
 let hIdx=-1,bestScore=0;
 for(let i=0;i<Math.min(rows.length,12);i++){const score=rows[i].filter(looksLikeHeader).length;if(score>bestScore){bestScore=score;hIdx=i;}}
 if(hIdx<0||bestScore<1)throw new Error('CSV 没有找到可识别的表头（需要日期 + 体重/步数/活动消耗/运动时长/睡眠等列）');
 const headers=rows[hIdx].map(h=>headerSpec(h));const cols={};
 headers.forEach((h,i)=>{
  if(h.date){const pri=/日期|date|day/.test(h.h)?2:1;if(!cols.date||pri>cols.date.priority)cols.date={i,priority:pri};}
  if(!h.field)return;
  if(h.field==='energyGeneric'){cols._genericEnergy={i,factor:h.factor||1};return;}
  if(!cols[h.field])cols[h.field]={i,factor:h.factor??1,unit:h.unit,rawLo:h.rawLo||h.lo||''};
 });
 if(cols.weight&&cols.steps==null&&cols.sleepH==null&&cols.workoutMin==null&&cols.workoutKcal==null&&cols.activeKcal==null&&cols.distanceKm==null&&cols.restingHr==null&&cols._genericEnergy&&!cols.diet)throw new Error('只识别到体重列，缺少其他可用列');
 if(!cols.date)throw new Error('CSV 缺少日期列（如 日期 / date / 时间）');
 const hasWorkout=!!(cols.workoutType||cols.workoutMin);
 if(cols._genericEnergy&&hasWorkout&&!cols.workoutKcal)cols.workoutKcal=cols._genericEnergy;
 const acc=newAcc();const val=(row,c)=>{if(!c)return '';return row[c.i]??'';};
 for(let r=hIdx+1;r<rows.length;r++){
  const row=rows[r];if(!row.some(x=>String(x).trim()!==''))continue;
  const date=dateFromValue(val(row,cols.date));if(!date||date>today)continue;
  const rec={date};
  if(cols.weight){const v=num(val(row,cols.weight))*cols.weight.factor;if(v>=30&&v<=250)rec.weightKg=v;}
  if(cols.steps){const v=num(val(row,cols.steps));if(v!=null&&v>=0)rec.steps=v;}
  if(cols.activeKcal){const v=num(val(row,cols.activeKcal))*cols.activeKcal.factor;if(v!=null&&v>=0)rec.activeKcal=v;}
  if(cols.workoutMin){const v=num(val(row,cols.workoutMin))*cols.workoutMin.factor;if(v!=null&&v>0)rec.workoutMin=v;}
  if(cols.workoutKcal){const v=num(val(row,cols.workoutKcal))*cols.workoutKcal.factor;if(v!=null&&v>=0)rec.workoutKcal=v;}
  if(cols.sleepH){const h=toHours(val(row,cols.sleepH),cols.sleepH.unit);if(h!=null&&h>0)rec.sleepH=Math.min(24,h);}
  if(cols.restingHr){const v=num(val(row,cols.restingHr));if(v!=null&&v>=25&&v<=220)rec.restingHr=v;}
  if(cols.distanceKm){let v=num(val(row,cols.distanceKm))*cols.distanceKm.factor;if(v!=null&&v>=0){if(cols.distanceKm.factor===1&&v>300&&!/km|公里|mi|英里/.test(cols.distanceKm.rawLo||''))v/=1000;rec.distanceKm=v;}}
  if(cols.workoutType){const t=txt(val(row,cols.workoutType));if(t&&!/^(其他|unknown|none|other)$/i.test(t))rec.workoutType=t.slice(0,30);}
  accumulateRecord(acc,rec,today);
 }
 if(!acc.weights.size&&!acc.days.size){
  if(cols.diet)throw new Error('检测到饮食/营养记录 CSV：食衡暂不直接导入饮食记录，避免与已记录餐次重复；目前支持体重、步数、活动消耗、运动记录和睡眠。');
  throw new Error('没有识别到可导入的健康数据（需要至少包含日期 + 体重/步数/活动消耗/运动时长/睡眠之一）');
 }
 const source=sourceFromName(fileName,'健身应用 CSV');
 return accToResult(acc,'csv',source,fileName);
}

// ===== FIT 运动文件（Garmin / COROS / Zepp / Strava 等）=====
const FIT_SPORT={0:'通用',1:'跑步',2:'骑行',4:'健身',5:'游泳',10:'训练',11:'步行',13:'滑雪',15:'划船',16:'登山',17:'徒步',20:'有氧',21:'电助力骑行',25:'高尔夫',30:'轮滑',31:'攀岩',35:'雪鞋',37:'桨板',40:'滑水',41:'皮划艇',47:'拳击'};
function readFitValue(dv,pos,size,bt,little){
 try{
  if(size===1)return bt===1?dv.getInt8(pos):dv.getUint8(pos);
  if(size===2)return bt===3?dv.getInt16(pos,little):dv.getUint16(pos,little);
  if(size===4){if(bt===5)return dv.getInt32(pos,little);if(bt===8)return dv.getFloat32(pos,little);return dv.getUint32(pos,little);}
  if(size===8){if(bt===9)return dv.getFloat64(pos,little);return null;}
 }catch(e){}
 return null;
}
export function parseFIT(input,today=localDateOf()){
 const bytes=input instanceof Uint8Array?input:new Uint8Array(input||[]);
 if(bytes.length<12)throw new Error('FIT 文件过短或损坏');
 const headerSize=bytes[0];if(headerSize<12||bytes.length<headerSize)throw new Error('FIT 文件头无效');
 const dataSize=(bytes[4]|(bytes[5]<<8)|(bytes[6]<<16)|(bytes[7]<<24))>>>0;
 const end=Math.min(bytes.length,dataSize>0?headerSize+dataSize:bytes.length);
 const dv=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 const defs=new Map();let pos=headerSize,sessions=[],recFirst=null,recLast=null,recDist=0,guard=0;
 while(pos<end&&guard++<3000000){
  const hb=bytes[pos++];
  if(hb&0x80){const local=(hb>>5)&0x03,def=defs.get(local);if(!def)break;pos+=def.size;continue;}
  if(hb&0x40){const local=hb&0x0f;pos+=1;const arch=bytes[pos++];const le=arch===0;const g=dv.getUint16(pos,le);pos+=2;const nf=bytes[pos++];const fields=[];let size=0;
   for(let i=0;i<nf;i++){const fn=bytes[pos],sz=bytes[pos+1],bt=bytes[pos+2];fields.push({fn,sz,bt});size+=sz;pos+=3;}
   defs.set(local,{global:g,fields,size,le});continue;}
  const def=defs.get(hb&0x0f);if(!def)break;const vals={};
  for(const f of def.fields){vals[f.fn]=readFitValue(dv,pos,f.sz,f.bt&0x1f,def.le);pos+=f.sz;}
  if(def.global===18)sessions.push({start:vals[2],elapsed:vals[7],timer:vals[8],dist:vals[9],kcal:vals[11],sport:vals[5]});
  else if(def.global===20){if(typeof vals[253]==='number'&&vals[253]>0&&vals[253]<0xffffffff){if(recFirst==null)recFirst=vals[253];recLast=vals[253];}if(typeof vals[5]==='number'&&vals[5]>recDist)recDist=vals[5];}
 }
 const fitMs=s=>s>0&&s<0xffffffff?(s+631065600)*1000:null;
 const days=new Map();
 const addWorkout=(startSec,durMin,distM,kcal,sport)=>{
  const ms=fitMs(startSec);if(!ms)return;const date=localDateOf(new Date(ms));if(!validDate(date)||date>today)return;
  const d=ensureDay(days,date);d.workoutCount=(d.workoutCount||0)+1;d.workoutMin=(d.workoutMin||0)+(durMin||0);
  if(kcal!=null&&kcal>0)d.workoutKcal=(d.workoutKcal||0)+kcal;
  if(distM>0)d.distanceKm=(d.distanceKm||0)+distM/1000;
  const sp=FIT_SPORT[sport];if(sp&&!d._sports)d._sports=new Set();if(sp)d._sports.add(sp);
 };
 for(const s of sessions){const sec=(s.timer!=null&&s.timer>0?s.timer:s.elapsed)/1000;const start=s.start||recFirst;if(start)addWorkout(start,sec/60,(s.dist||0)/100,(s.kcal||0),s.sport);}
 if(!sessions.length&&recFirst){addWorkout(recFirst,(recLast-recFirst)/60,recDist/100,0,null);}
 if(!days.size)throw new Error('FIT 文件里没有找到可导入的运动记录（可能不是运动 FIT 或文件已加密）');
 for(const d of days.values()){delete d._sports;}
 const res=makeResult('fit','FIT 运动记录','',new Map(),days,['FIT 运动文件按每次 session 计为 1 次运动；距离与消耗以文件记录为准']);
 return res;
}

// ===== TCX / GPX =====
function xmlAttr(attrs,name){const m=String(attrs||'').match(new RegExp(name+'="([^"]*)"','i'));return m?m[1]:'';}
function xmlTag(s,tag){const m=String(s||'').match(new RegExp('<'+tag+'[^>]*>([\\s\\S]*?)<\\/'+tag+'>','i'));return m?m[1].trim():'';}
export function parseTCX(xml,today=localDateOf()){
 const text=String(xml||'');const acts=[...text.matchAll(/<Activity\b([^>]*)>([\s\S]*?)<\/Activity>/gi)];if(!acts.length)throw new Error('TCX 文件里没有运动记录');
 const days=new Map();
 for(const a of acts){
  const body=a[2];const id=xmlTag(body,'Id');const laps=[...body.matchAll(/<Lap\b([^>]*)>([\s\S]*?)<\/Lap>/gi)];
  let date=dateFromValue(id)||dateFromValue(xmlAttr(laps[0]?.[1]||'','StartTime'));
  if(!date||date>today)continue;
  let durS=0,distM=0,kcal=0;for(const l of laps){durS+=num(xmlTag(l[2],'TotalTimeSeconds'))||0;distM+=num(xmlTag(l[2],'DistanceMeters'))||0;kcal+=num(xmlTag(l[2],'Calories'))||0;}
  if(!laps.length){durS=num(xmlTag(body,'TotalTimeSeconds'))||0;distM=num(xmlTag(body,'DistanceMeters'))||0;kcal=num(xmlTag(body,'Calories'))||0;}
  if(!durS&&!distM&&!kcal)continue;
  const d=ensureDay(days,date);d.workoutCount=(d.workoutCount||0)+1;d.workoutMin=(d.workoutMin||0)+durS/60;if(kcal>0)d.workoutKcal=(d.workoutKcal||0)+kcal;if(distM>0)d.distanceKm=(d.distanceKm||0)+distM/1000;d.source='TCX 运动记录';
 }
 if(!days.size)throw new Error('TCX 文件里没有有效运动记录');
 return makeResult('tcx','TCX 运动记录','',new Map(),days,['TCX 运动记录按圈汇总时长、距离与热量']);
}
function haversine(a,b){const R=6371000,rad=x=>x*Math.PI/180;const dLat=rad(b[0]-a[0]),dLon=rad(b[1]-a[1]);const h=Math.sin(dLat/2)**2+Math.cos(rad(a[0]))*Math.cos(rad(b[0]))*Math.sin(dLon/2)**2;return 2*R*Math.asin(Math.min(1,Math.sqrt(h)));}
export function parseGPX(xml,today=localDateOf()){
 const text=String(xml||'');const tracks=[...text.matchAll(/<(?:\w+:)?trk\b[^>]*>([\s\S]*?)<\/(?:\w+:)?trk>/gi)];const days=new Map();
 for(const tr of tracks){
  const pts=[...tr[1].matchAll(/<(?:\w+:)?trkpt\b([^>]*)>([\s\S]*?)<\/(?:\w+:)?trkpt>/gi)];
  if(pts.length<2)continue;
  let distM=0,prev=null,firstMs=null,lastMs=null;
  for(const p of pts){const lat=num(xmlAttr(p[1],'lat')),lon=num(xmlAttr(p[1],'lon'));const tm=msFromTs(xmlTag(p[2],'time'));if(lat==null||lon==null)continue;if(prev)distM+=haversine(prev,[lat,lon]);prev=[lat,lon];if(tm!=null){if(firstMs==null)firstMs=tm;lastMs=tm;}}
  const date=firstMs!=null?localDateOf(new Date(firstMs)):null;if(!date||date>today)continue;
  const durMin=firstMs!=null&&lastMs!=null&&lastMs>firstMs?(lastMs-firstMs)/60000:0;
  const d=ensureDay(days,date);d.workoutCount=(d.workoutCount||0)+1;if(durMin>0)d.workoutMin=(d.workoutMin||0)+durMin;if(distM>0)d.distanceKm=(d.distanceKm||0)+distM/1000;d.source='GPX 运动记录';
 }
 if(!days.size)throw new Error('GPX 文件里没有找到有效轨迹（需要至少 2 个带时间/坐标的轨迹点）');
 return makeResult('gpx','GPX 运动记录','',new Map(),days,['GPX 只有轨迹：距离按坐标计算，时长按首末轨迹点时间，不含热量']);
}

// ===== ZIP（Apple 健康 export.zip）=====
export async function extractZipEntry(input,predicate){
 const bytes=input instanceof Uint8Array?input:new Uint8Array(input||[]);
 if(bytes.length<22||bytes[0]!==0x50||bytes[1]!==0x4b)throw new Error('不是有效的 ZIP 文件');
 const dv=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 let eocd=-1;for(let i=bytes.length-22;i>=Math.max(0,bytes.length-22-65535);i--){if(dv.getUint32(i,true)===0x06054b50){eocd=i;break;}}
 if(eocd<0)throw new Error('ZIP 文件结构无效（找不到目录区）');
 const total=dv.getUint16(eocd+10,true),cdOff=dv.getUint32(eocd+16,true);
 let p=cdOff;
 for(let n=0;n<total&&p+46<=bytes.length;n++){
  if(dv.getUint32(p,true)!==0x02014b50)break;
  const flag=dv.getUint16(p+8,true),method=dv.getUint16(p+10,true),compSize=dv.getUint32(p+20,true),nameLen=dv.getUint16(p+28,true),extraLen=dv.getUint16(p+30,true),cmtLen=dv.getUint16(p+32,true),loOff=dv.getUint32(p+42,true);
  const nameBytes=bytes.subarray(p+46,p+46+nameLen);const name=new TextDecoder('utf-8').decode(nameBytes);
  const next=p+46+nameLen+extraLen+cmtLen;
  if(predicate(name)){
   if(flag&1)throw new Error('ZIP 已加密，请先解压后再选择其中的文件');
   if(dv.getUint32(loOff,true)!==0x04034b50)throw new Error('ZIP 条目头无效');
   const ln=dv.getUint16(loOff+26,true),le=dv.getUint16(loOff+28,true),start=loOff+30+ln+le;
   const comp=bytes.subarray(start,start+compSize);let data;
   if(method===0)data=comp;
   else if(method===8){if(typeof DecompressionStream==='undefined')throw new Error('当前浏览器不支持 ZIP 解压，请解压后选择 export.xml');const ds=new DecompressionStream('deflate-raw');const stream=typeof Blob!=='undefined'&&Blob.prototype.stream?new Blob([comp]).stream().pipeThrough(ds):new Response(comp).body.pipeThrough(ds);data=new Uint8Array(await new Response(stream).arrayBuffer());}
   else throw new Error('ZIP 使用了不支持的压缩方式（method '+method+'），请解压后选择 export.xml');
   return {name,data};
  }
  p=next;
 }
 return null;
}

// ===== 文本解码 =====
export function decodeTextBytes(input){
 const bytes=input instanceof Uint8Array?input:new Uint8Array(input||[]);
 if(bytes.length>=2&&bytes[0]===0xff&&bytes[1]===0xfe)return new TextDecoder('utf-16le').decode(bytes.subarray(2));
 if(bytes.length>=2&&bytes[0]===0xfe&&bytes[1]===0xff)return new TextDecoder('utf-16be').decode(bytes.subarray(2));
 if(bytes.length>=3&&bytes[0]===0xef&&bytes[1]===0xbb&&bytes[2]===0xbf)return new TextDecoder('utf-8').decode(bytes.subarray(3));
 try{const t=new TextDecoder('utf-8',{fatal:true}).decode(bytes);if(!t.includes('\ufffd'))return t;}catch(e){}
 try{return new TextDecoder('gb18030').decode(bytes);}catch(e){return new TextDecoder('utf-8').decode(bytes);}
}

export async function parseFitnessFile(fileName,input,today=localDateOf()){
 const name=String(fileName||''),lower=name.toLowerCase();
 const bytes=input instanceof Uint8Array?input:new Uint8Array(input||[]);
 if(!bytes.length)throw new Error('文件为空');
 const zipMagic=bytes.length>=4&&bytes[0]===0x50&&bytes[1]===0x4b&&bytes[2]===3&&bytes[3]===4;
 if(zipMagic||lower.endsWith('.zip')){
  const entry=await extractZipEntry(bytes,n=>/(^|\/)export\.xml$/i.test(n));
  if(!entry)throw new Error('ZIP 里没有找到 export.xml：Apple 健康导出 ZIP 可直接上传；其他 App 的 ZIP 请先解压，再选择 CSV/JSON/FIT 文件');
  if(entry.data.length>300*1024*1024)throw new Error('export.xml 解压后超过 300MB，请先在电脑上精简或按年份拆分后再导入');
  const xml=decodeTextBytes(entry.data);const r=parseAppleHealthXML(xml,today);r.fileName=name;return r;
 }
 if(lower.endsWith('.fit')||(bytes.length>12&&bytes[8]===0x2e&&bytes[9]===0x46&&bytes[10]===0x49&&bytes[11]===0x54)){
  const r=parseFIT(bytes,today);r.fileName=name;return r;
 }
 const text=decodeTextBytes(bytes);const tr=text.trim();
 if(/<HealthData\b/i.test(text)){const r=parseAppleHealthXML(text,today);r.fileName=name;return r;}
 if(/<TrainingCenterDatabase\b/i.test(text)){const r=parseTCX(text,today);r.fileName=name;return r;}
 if(/<(?:\w+:)?gpx\b/i.test(text)){const r=parseGPX(text,today);r.fileName=name;return r;}
 if(lower.endsWith('.json')||/^[\[{]/.test(tr)){
  let obj,perr=null;try{obj=JSON.parse(tr.replace(/^\ufeff/,''));}catch(e){perr=e;}
  if(obj){const r=parseFitnessJSON(obj,name,today);r.fileName=name;return r;}
  if(perr)throw new Error('JSON 解析失败：文件格式不完整或不是合法 JSON');
 }
 if(lower.endsWith('.csv')||lower.endsWith('.tsv')||lower.endsWith('.txt')||tr.includes(',')||tr.includes('\t')||tr.includes(';')){const r=parseFitnessCSV(text,name,today);r.fileName=name;return r;}
 throw new Error('暂不支持这种文件格式。支持 Apple 健康 export.xml/.zip、CSV、JSON，以及 FIT/TCX/GPX 运动文件');
}

// ===== 导入合并与预览摘要 =====
export const FITNESS_FIELDS={activity:['steps','activeKcal','distanceKm'],workouts:['workoutMin','workoutCount','workoutKcal'],sleep:['sleepH','restingHr']};
export function mergeFitnessWeights(existing,imported){
 const map=new Map();(existing||[]).forEach(w=>{if(w&&validDate(w.date)&&+w.kg>=30&&+w.kg<=250)map.set(w.date,{date:w.date,kg:+w.kg});});
 (imported||[]).forEach(w=>{if(w&&validDate(w.date)&&+w.kg>=30&&+w.kg<=250)map.set(w.date,{date:w.date,kg:round(+w.kg,1)});});
 return [...map.values()].sort((a,b)=>a.date.localeCompare(b.date));
}
export function mergeHealthDays(existing,imported,selected={activity:true,workouts:true,sleep:true}){
 const map=new Map();(existing||[]).forEach(d=>{if(d&&validDate(d.date))map.set(d.date,{...d});});
 const fields=[...(selected.activity?FITNESS_FIELDS.activity:[]),...(selected.workouts?FITNESS_FIELDS.workouts:[]),...(selected.sleep?FITNESS_FIELDS.sleep:[])];
 for(const imp of imported||[]){
  if(!imp||!validDate(imp.date))continue;const cur=map.get(imp.date)||{date:imp.date};let changed=false;
  for(const k of fields){if(imp[k]!=null&&Number.isFinite(+imp[k])){cur[k]=+imp[k];changed=true;}}
  // 纯运动来源（FIT/TCX/GPX/Keep 运动 CSV）的距离属于运动距离：只选运动时也一并写入
  if(selected.workouts&&fields.indexOf('distanceKm')<0&&imp.distanceKm!=null&&imp.steps==null&&imp.activeKcal==null){cur.distanceKm=+imp.distanceKm;changed=true;}
  if(!changed)continue;
  if(imp.source){const olds=String(cur.source||'').split(' + ').filter(Boolean);if(!olds.includes(imp.source))cur.source=[...olds,imp.source].slice(-3).join(' + ');}
  map.set(imp.date,cur);
 }
 return [...map.values()].filter(d=>Object.keys(d).some(k=>k!=='date'&&k!=='source')).map(d=>cleanDay(d)).filter(Boolean).sort((a,b)=>a.date.localeCompare(b.date));
}
export function summarizeFitness(parsed){
 const p=parsed||{weights:[],days:[]};const ws=p.weights||[],ds=p.days||[];
 const dates=[...ws.map(w=>w.date),...ds.map(d=>d.date)].filter(Boolean).sort();
 const activity=ds.filter(d=>d.steps!=null||d.activeKcal!=null);
 const workouts=ds.filter(d=>d.workoutCount!=null||d.workoutMin!=null);
 const sleep=ds.filter(d=>d.sleepH!=null);
 const heart=ds.filter(d=>d.restingHr!=null);
 const wk=workouts.reduce((s,d)=>s+(d.workoutCount||0),0),wmin=workouts.reduce((s,d)=>s+(d.workoutMin||0),0);
 const sl=sleep.reduce((s,d)=>s+d.sleepH,0);
 return {weights:ws.length,weightDates:ws.map(w=>w.date).sort(),activityDays:activity.length,workoutDays:workouts.length,workoutCount:wk,workoutMin:Math.round(wmin),sleepDays:sleep.length,sleepAvg:sleep.length?round(sl/sleep.length,1):null,heartDays:heart.length,days:ds.length,start:dates[0]||null,end:dates[dates.length-1]||null,
 totalSteps:activity.reduce((s,d)=>s+(d.steps||0),0),totalActiveKcal:activity.reduce((s,d)=>s+(d.activeKcal||0),0)};
}
export function fitnessKindsAvailable(parsed){
 const s=summarizeFitness(parsed);return {weights:s.weights>0,activity:s.activityDays>0,workouts:s.workoutCount>0||s.workoutDays>0,sleep:s.sleepDays>0||s.heartDays>0};
}
