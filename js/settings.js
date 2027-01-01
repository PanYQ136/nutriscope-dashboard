// 设置二级页：入口/返回/版本显示。设置内各功能（外观、同步、备份、演示、工具）
// 的业务逻辑仍在 app.js 按 id 绑定，DOM 搬入设置页后行为不变；本模块只管导航。
// 版本号取本模块 URL 的 ?v=<build>（bump.mjs 统一同步），不在代码里再写一份。
const build = new URL(import.meta.url).searchParams.get('v');

export function initSettings(setTab) {
  const open = document.querySelector('#openSettings');
  const back = document.querySelector('#settingsBack');
  if (!open || !back) return;
  const label = build ? `v${build}` : '';
  const ver = document.querySelector('#settingsVersion');
  if (ver) ver.textContent = label;
  const about = document.querySelector('#aboutVersion');
  if (about) about.textContent = label || '—';
  open.addEventListener('click', () => setTab('settings'));
  back.addEventListener('click', () => setTab('mine'));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && document.body.dataset.tab === 'settings') setTab('mine');
  });
}
