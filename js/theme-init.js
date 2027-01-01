// 首屏主题防闪烁：同步加载（CSP 不允许内联脚本），在 CSS 之前给 <html> 定主题。
// nutriscope-theme: 'dark'/'light' = 手动选择（旧值兼容），'system'/无值 = 跟随系统。
(function(){
  var pref=null;
  try{pref=localStorage.getItem('nutriscope-theme')}catch(e){}
  var dark=pref==='dark'||(pref!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches);
  var el=document.documentElement;
  el.classList.toggle('dark',dark);
  el.dataset.themePref=(pref==='dark'||pref==='light')?pref:'system';
  el.style.colorScheme=dark?'dark':'light';
  el.style.backgroundColor=dark?'#171a16':'#f4efe4';
})();
