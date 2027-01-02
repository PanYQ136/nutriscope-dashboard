// 数字滚动补间（count-up / tween）：只做展示过渡，不参与任何数据计算。
// 规格：数字 450ms easeOutCubic；环/柱进度 600ms easeOutQuart（调用方传参）；
// 从当前显示值补间到新值，中途再触发从当前显示值续接、不跳回起点；
// 值没变不触发；prefers-reduced-motion 直接显示最终值。
// 按 key 记账：DOM 被 innerHTML 重建后新元素仍能接上旧显示值。
// v119 全站化：所有补间共用单一 rAF 调度器（大量数字同时动画只排一帧回调），
// 通用 data-cu / data-cu-bar 标记由 bindCountups 统一扫描绑定，
// 折叠区展开时 resetCountups 把区内数字/进度条/指标卡重置回 0 再重滚。
export const easeOutCubic=t=>1-Math.pow(1-t,3);
export const easeOutQuart=t=>1-Math.pow(1-t,4);
export const interpolate=(from,to,k)=>from+(to-from)*k;
export function formatNum(v,decimals=0,group=false){
 const n=Number.isFinite(+v)?+v:0;
 const d=Math.max(0,Math.min(6,decimals|0));
 if(!group)return n.toFixed(d);
 const parts=n.toFixed(d).split('.');
 return parts[0].replace(/\B(?=(\d{3})+(?!\d))/g,',')+(parts[1]?'.'+parts[1]:'');
}
export const reducedMotion=()=>
 typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;

// ===== 单一 rAF 调度器 =====
// _active 里每个 entry 是一个进行中的补间；无论多少个数字同时动画，
// 同一时刻只向浏览器排一个 rAF 回调，回调里逐个 tick。
const _active=new Set();
let _schedId=null,_schedCancel=null;
export const activeTweenCount=()=>_active.size;
// iter200-189 动效节流：页面隐藏时冻结补间时钟并取消已排 rAF（长列表再多数字也不空转），
// 回到前台从冻结帧续播，不因 performance.now 继续走而跳到终值。now 可注入供假时钟单测。
let _motionHiddenSince=null,_motionPausedMs=0;
export const motionPaused=()=>_motionHiddenSince!=null;
export function setMotionPaused(paused,now=(typeof performance!=='undefined'?performance.now():0)){
 if(paused&&_motionHiddenSince==null){
  _motionHiddenSince=now;
  if(_schedId!=null&&_schedCancel)_schedCancel(_schedId);
  _schedId=null;_schedCancel=null;
 }else if(!paused&&_motionHiddenSince!=null){
  _motionPausedMs+=Math.max(0,now-_motionHiddenSince);
  _motionHiddenSince=null;
  const first=[..._active][0];
  if(first)_schedule(first.env);}}
const _effNow=env=>env._now()-_motionPausedMs
 -(_motionHiddenSince!=null?Math.max(0,env._now()-_motionHiddenSince):0);
if(typeof document!=='undefined'&&document.addEventListener){
 document.addEventListener('visibilitychange',()=>setMotionPaused(!!document.hidden));
 if(document.hidden)setMotionPaused(true);}
function _schedule(env){
 if(_motionHiddenSince!=null||_schedId!=null||!_active.size)return;
 _schedCancel=env._cancel;
 _schedId=env._raf(()=>{
  _schedId=null;
  const entries=[..._active];
  entries.forEach(e=>{if(_active.has(e))e.tick();});
  if(_active.size)_schedule(entries.find(e=>_active.has(e))?.env||env);
 });
}
function _addEntry(st,tick,env){
 const entry={tick,env,st};
 st._entry=entry;st.raf=entry;_active.add(entry);_schedule(env);
 return entry;
}
function _removeEntry(st,fallbackCancel){
 const entry=st?._entry;
 if(entry){_active.delete(entry);st._entry=null;}
 if(st)st.raf=null;
 if(!_active.size&&_schedId!=null){
  const cancel=_schedCancel||fallbackCancel;
  if(cancel)cancel(_schedId);
  _schedId=null;_schedCancel=null;
 }
}
const _defaultEnv=()=>({
 _now:()=>performance.now(),
 _raf:cb=>requestAnimationFrame(cb),
 _cancel:id=>cancelAnimationFrame(id)});

const _reg=new Map(); // key -> {value(当前显示), target, raf, onUpdate}
export const peekValue=key=>_reg.has(key)?_reg.get(key).value:undefined;
export const isAnimating=key=>!!_reg.get(key)&&_reg.get(key).raf!=null;
// resetValue：把记账起点重置（折叠展开从 0 重滚 / 进度类从 0 重播用）；
// 普通数字变化不要用它（要从当前显示值续接）。
export function resetValue(key,value=0,_cancel){const st=_reg.get(key);
 if(st)_removeEntry(st,_cancel);
 _reg.set(key,{value,target:null,raf:null,onUpdate:()=>{}});}

// tweenValue(key,to,{duration,ease,delay,onUpdate})：
// - 首次（无记录）从 0 开始；之后从当前显示值续接。
// - 同目标且动画进行中：只换 onUpdate（DOM 重建场景）并立即回写当前值，不重启动画。
// - 同目标且已结束 / reduced-motion：直接写最终值，不播动画。
// _now/_raf/_cancel/_reduced 可注入，供单测用假时钟驱动。
export function tweenValue(key,to,opts={}){
 const {duration=450,ease=easeOutCubic,delay=0,onUpdate=()=>{},
  _reduced=reducedMotion,...envIn}=opts;
 const env={..._defaultEnv(),...envIn};
 to=+to||0;
 let st=_reg.get(key);
 if(!st){st={value:0,target:null,raf:null,onUpdate};_reg.set(key,st);}
 if(st.raf!=null&&st.target===to){ // 同目标进行中：续接新回调，不重启
  st.onUpdate=onUpdate;onUpdate(st.value);return st;}
 _removeEntry(st,env._cancel);
 st.onUpdate=onUpdate;st.target=to;
 if(_reduced()||duration<=0||st.value===to){
  st.value=to;onUpdate(to);return st;}
 const from=st.value,t0=_effNow(env)+Math.max(0,delay);
 const tick=()=>{
  const t=_effNow(env);
  if(t<t0)return; // 错峰等待期保持起始显示值
  const k=Math.min(1,(t-t0)/duration);
  st.value=interpolate(from,to,ease(k));
  if(k<1)st.onUpdate(st.value);
  else{_removeEntry(st,env._cancel);st.value=to;st.onUpdate(to);}
 };
 _addEntry(st,tick,env);
 return st;
}

// animateNumber(el,key,to,{decimals,duration,delay})：把补间值按原小数位写进元素。
export function animateNumber(el,key,to,opts={}){
 if(!el)return null;
 const {decimals=0,group=false,...rest}=opts;
 el.classList?.add('cu-num');
 return tweenValue(key,to,{...rest,
  onUpdate:v=>{el.textContent=formatNum(v,decimals,group);}});
}

// ===== 指标卡同步补间（v117）：主数值 + 进度条填充 + 百分比文字同源 =====
// 三者由同一回调里同一个 eased progress 驱动：
// frame={value,ratio,pct,fillPct,progress}，其中 ratio 为未钳制比值（百分比文字用，
// 可超 100），fillPct 钳制 0–100（进度条满格规则不变），pct=round(ratio*100)。
// 按 key 记账 {value,ratio}：DOM 重建后接上当前显示，中途改目标从当前帧续接不跳回；
// 值与比值都没变不播；reduced-motion 直达终值。首次从 {0,0} 开始。
const _mreg=new Map(); // key -> {value,ratio,target,progress,raf,onUpdate}
export const peekMetric=key=>_mreg.has(key)
 ?{value:_mreg.get(key).value,ratio:_mreg.get(key).ratio}:undefined;
export const isMetricAnimating=key=>!!_mreg.get(key)&&_mreg.get(key).raf!=null;
// resetMetric：折叠区收起→展开时把记账起点重置为 {0,0}（v118），
// 随后 tweenMetric 从 0 滚到当前真实值；取消进行中的旧动画防打架。
// 普通补间（周期切换/增删/+250）不要用它——那些从当前显示值续接。
export function resetMetric(key,_cancel){const st=_mreg.get(key);
 if(st)_removeEntry(st,_cancel);
 _mreg.set(key,{value:0,ratio:0,target:null,progress:0,raf:null,onUpdate:()=>{}});}
const _frame=(value,ratio,progress)=>({value,ratio,
 pct:Math.round(ratio*100),
 fillPct:Math.max(0,Math.min(100,ratio*100)),progress});
export function tweenMetric(key,to,opts={}){
 const {duration=450,ease=easeOutCubic,delay=0,onUpdate=()=>{},
  _reduced=reducedMotion,...envIn}=opts;
 const env={..._defaultEnv(),...envIn};
 const target={value:+to?.value||0,ratio:+to?.ratio||0};
 let st=_mreg.get(key);
 if(!st){st={value:0,ratio:0,target:null,progress:0,raf:null,onUpdate};_mreg.set(key,st);}
 const sameTarget=st.target&&st.target.value===target.value&&st.target.ratio===target.ratio;
 if(st.raf!=null&&sameTarget){ // 同目标进行中：换新回调并回写当前帧，不重启
  st.onUpdate=onUpdate;onUpdate(_frame(st.value,st.ratio,st.progress));return st;}
 _removeEntry(st,env._cancel);
 st.onUpdate=onUpdate;st.target=target;
 if(_reduced()||duration<=0||(st.value===target.value&&st.ratio===target.ratio)){
  st.value=target.value;st.ratio=target.ratio;st.progress=1;
  onUpdate(_frame(st.value,st.ratio,1));return st;}
 const from={value:st.value,ratio:st.ratio},t0=_effNow(env)+Math.max(0,delay);
 st.progress=0;
 const tick=()=>{
  const t=_effNow(env);
  if(t<t0)return;
  const k=Math.min(1,(t-t0)/duration),e=ease(k);
  st.progress=e;
  st.value=interpolate(from.value,target.value,e);
  st.ratio=interpolate(from.ratio,target.ratio,e);
  if(k<1)st.onUpdate(_frame(st.value,st.ratio,e));
  else{_removeEntry(st,env._cancel);st.value=target.value;st.ratio=target.ratio;st.progress=1;
   st.onUpdate(_frame(st.value,st.ratio,1));}
 };
 _addEntry(st,tick,env);
 return st;
}
// animateMetricCard(card,key,{value,ratio},{decimals})：同一回调里同时写
// 主数值文本、卡片 --p 填充宽、百分比文字——同帧同 progress，严格联动。
export function animateMetricCard(card,key,to,opts={}){
 if(!card)return null;
 const {decimals=0,group=false,...rest}=opts;
 const numEl=card.querySelector?.('[data-metric-num]');
 const pctEl=card.querySelector?.('.pct');
 numEl?.classList?.add('cu-num');
 return tweenMetric(key,to,{...rest,onUpdate:f=>{
  if(numEl)numEl.textContent=formatNum(f.value,decimals,group);
  card.style?.setProperty('--p',f.fillPct+'%');
  if(pctEl)pctEl.textContent=f.pct+'%';
 }});
}

// ===== v119 通用绑定：data-cu 数字 / data-cu-bar 进度条 =====
// 标记约定（app.js 的 cu() 助手生成）：
//   <span data-cu="唯一key" data-cu-to="目标值" data-cu-dec="小数位" data-cu-delay="错峰ms">
//   <i data-cu-bar="唯一key" data-cu-bar-to="目标百分比0-100">
// 排除规则：输入框/下拉/文本域/canvas 坐标轴、sr-only 数据表、
// 带 data-cu-static 的子树（日期/时间/版本号/标识符）一律不动画。
const _EXCLUDE_TAGS=new Set(['INPUT','TEXTAREA','SELECT','OPTION','CANVAS']);
export function isCuExcluded(el){
 if(!el)return true;
 if(_EXCLUDE_TAGS.has((el.tagName||'').toUpperCase()))return true;
 if(el.dataset&&el.dataset.cuStatic!=null)return true;
 return !!el.closest?.('[data-cu-static],input,textarea,select,canvas,.sr-only');
}
export function parseCuSpec(el){
 if(isCuExcluded(el)||!el.dataset?.cu)return null;
 const to=Number(el.dataset.cuTo);
 if(!Number.isFinite(to))return null;
 return{key:el.dataset.cu,to,
  decimals:Math.max(0,Math.min(6,+el.dataset.cuDec||0)),
  delay:Math.max(0,+el.dataset.cuDelay||0),
  ...(el.dataset.cuGroup==='1'?{group:true}:{})};
}
export function parseCuBarSpec(el){
 if(isCuExcluded(el)||!el.dataset?.cuBar)return null;
 const to=Number(el.dataset.cuBarTo);
 if(!Number.isFinite(to))return null;
 return{key:el.dataset.cuBar,to:Math.max(0,Math.min(100,to)),
  delay:Math.max(0,+el.dataset.cuDelay||0)};
}
const _scan=(root,sel)=>{
 const out=[];
 if(root?.dataset&&(sel==='[data-cu]'?root.dataset.cu:root.dataset.cuBar))out.push(root);
 root?.querySelectorAll?.(sel).forEach(el=>out.push(el));
 return out;
};
// bindCountups(root)：扫描绑定区内全部 data-cu 数字与 data-cu-bar 进度条。
// 同 key 同目标进行中只换回调（DOM 重建续接）；值没变不播；reduced 直达终值。
// 返回实际绑定的 {numbers,bars} 计数，供实测核对覆盖面。
// v147 隐藏页/折叠区不参与补间：桌面端同时保留四个 tab 的 DOM，隐藏页数字与进度条
// 若每帧照常写 textContent / --w 只会白耗样式计算和绘制；切到该页或展开折叠区时会重新绑定。
function _visible(el){return typeof el.getClientRects!=='function'||el.getClientRects().length>0;}
export function bindCountups(root,opts={}){
 let numbers=0,bars=0;
 _scan(root,'[data-cu]').forEach(el=>{
  const spec=parseCuSpec(el);if(!spec||!_visible(el))return;
  animateNumber(el,spec.key,spec.to,
   {decimals:spec.decimals,delay:spec.delay,group:spec.group,...opts});
  numbers++;});
 _scan(root,'[data-cu-bar]').forEach(el=>{
  const spec=parseCuBarSpec(el);if(!spec||!_visible(el))return;
  tweenValue(spec.key,spec.to,{duration:450,delay:spec.delay,...opts,
   onUpdate:v=>el.style?.setProperty('--w',v+'%')});
  bars++;});
 return{numbers,bars};
}
// resetCountups(root)：折叠区展开前把区内全部数据数字/进度条/指标卡
// 记账重置回 0 并同步写 0 帧（防先闪终值），随后 bindCountups+指标卡补间重滚。
// 收起时不调用（不倒滚）；普通数据变化不调用（从当前显示值续接）。
export function resetCountups(root){
 let numbers=0,bars=0,metrics=0;
 _scan(root,'[data-cu]').forEach(el=>{
  const spec=parseCuSpec(el);if(!spec)return;
  resetValue(spec.key,0);
  el.textContent=formatNum(0,spec.decimals);numbers++;});
 _scan(root,'[data-cu-bar]').forEach(el=>{
  const spec=parseCuBarSpec(el);if(!spec)return;
  resetValue(spec.key,0);
  el.style?.setProperty('--w','0%');bars++;});
 root?.querySelectorAll?.('[data-metric]').forEach(card=>{
  resetMetric(card.dataset.metric);
  const n=card.querySelector?.('[data-metric-num]'),p=card.querySelector?.('.pct');
  if(n)n.textContent=formatNum(0,+card.dataset.metricDec||0);
  card.style?.setProperty('--p','0%');
  if(p)p.textContent='0%';
  metrics++;});
 return{numbers,bars,metrics};
}
