// 数字滚动补间（count-up / tween）：只做展示过渡，不参与任何数据计算。
// 规格：数字 450ms easeOutCubic；环/柱进度 600ms easeOutQuart（调用方传参）；
// 从当前显示值补间到新值，中途再触发从当前显示值续接、不跳回起点；
// 值没变不触发；prefers-reduced-motion 直接显示最终值。
// 按 key 记账：DOM 被 innerHTML 重建后新元素仍能接上旧显示值。
export const easeOutCubic=t=>1-Math.pow(1-t,3);
export const easeOutQuart=t=>1-Math.pow(1-t,4);
export const interpolate=(from,to,k)=>from+(to-from)*k;
export function formatNum(v,decimals=0){
 const n=Number.isFinite(+v)?+v:0;
 return n.toFixed(Math.max(0,Math.min(6,decimals|0)));
}
export const reducedMotion=()=>
 typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;

const _reg=new Map(); // key -> {value(当前显示), target, raf, onUpdate}
export const peekValue=key=>_reg.has(key)?_reg.get(key).value:undefined;
export const isAnimating=key=>!!_reg.get(key)&&_reg.get(key).raf!=null;
// resetValue：进度类补间（环/柱扫过）每次从 0 重播用；数字补间不要用它（要续接）。
export function resetValue(key,value=0){const st=_reg.get(key);
 if(st&&st.raf!=null&&typeof cancelAnimationFrame==='function')cancelAnimationFrame(st.raf);
 _reg.set(key,{value,target:null,raf:null,onUpdate:()=>{}});}

// tweenValue(key,to,{duration,ease,delay,onUpdate})：
// - 首次（无记录）从 0 开始；之后从当前显示值续接。
// - 同目标且动画进行中：只换 onUpdate（DOM 重建场景）并立即回写当前值，不重启动画。
// - 同目标且已结束 / reduced-motion：直接写最终值，不播动画。
// _now/_raf/_cancel 可注入，供单测用假时钟驱动。
export function tweenValue(key,to,opts={}){
 const {duration=450,ease=easeOutCubic,delay=0,onUpdate=()=>{},
  _now=()=>performance.now(),
  _raf=cb=>requestAnimationFrame(cb),
  _cancel=id=>cancelAnimationFrame(id)}=opts;
 to=+to||0;
 let st=_reg.get(key);
 if(!st){st={value:0,target:null,raf:null,onUpdate};_reg.set(key,st);}
 if(st.raf!=null&&st.target===to){ // 同目标进行中：续接新回调，不重启
  st.onUpdate=onUpdate;onUpdate(st.value);return st;}
 if(st.raf!=null){_cancel(st.raf);st.raf=null;}
 st.onUpdate=onUpdate;st.target=to;
 if(reducedMotion()||duration<=0||st.value===to){
  st.value=to;onUpdate(to);return st;}
 const from=st.value,t0=_now()+Math.max(0,delay);
 const tick=()=>{
  const t=_now();
  if(t<t0){st.raf=_raf(tick);return;} // 错峰等待期保持起始显示值
  const k=Math.min(1,(t-t0)/duration);
  st.value=interpolate(from,to,ease(k));
  st.onUpdate(st.value);
  if(k<1)st.raf=_raf(tick);
  else{st.raf=null;st.value=to;st.onUpdate(to);}
 };
 st.raf=_raf(tick);
 return st;
}

// animateNumber(el,key,to,{decimals,duration,delay})：把补间值按原小数位写进元素。
export function animateNumber(el,key,to,opts={}){
 if(!el)return null;
 const {decimals=0,...rest}=opts;
 el.classList?.add('cu-num');
 return tweenValue(key,to,{...rest,
  onUpdate:v=>{el.textContent=formatNum(v,decimals);}});
}
