// 首屏主题防闪烁：同步加载（CSP 不允许内联脚本），在 CSS 之前给 <html> 定主题。
// nutriscope-theme: 'system' = 跟随系统，'light'/'dark' = 手动选择。
// 一次性迁移（v109）：v107 旧主题按钮点一次就写 'light'/'dark'，v108 把它当手动
// 选择，导致系统深色时页面停在旧值浅色。无迁移标记 nutriscope-theme-v2 时，
// 无论旧值是什么，一律重置为 'system' 并打标记，只迁移一次；之后在「我的→外观」
// 的新手动选择才保留。迁移规则与 js/app.js 的 readThemePref 严格同步，改一处改两处。
(function(){
  var pref='system';
  try{
    if(!localStorage.getItem('nutriscope-theme-v2')){
      try{
        localStorage.setItem('nutriscope-theme','system');
        localStorage.setItem('nutriscope-theme-v2','1');
      }catch(e){}
      pref='system';
    }else{
      var saved=localStorage.getItem('nutriscope-theme');
      pref=(saved==='light'||saved==='dark'||saved==='system')?saved:'system';
    }
  }catch(e){pref='system'}
  var dark=false;
  try{
    dark=pref==='dark'||(pref==='system'&&matchMedia('(prefers-color-scheme: dark)').matches);
  }catch(e){dark=pref==='dark'}
  var el=document.documentElement;
  el.classList.toggle('dark',dark);
  el.dataset.themePref=pref;
  el.style.colorScheme=dark?'dark':'light';
  el.style.backgroundColor=dark?'#171a16':'#f4efe4';
  try{el.dataset.contrast=localStorage.getItem('nutriscope-contrast-v1')==='high'?'high':'normal'}catch(e){el.dataset.contrast='normal'}
  try{var fs=localStorage.getItem('nutriscope-font-size-v1');el.dataset.fontSize=(fs==='large'||fs==='xlarge')?fs:'standard'}catch(e){el.dataset.fontSize='standard'}
})();
