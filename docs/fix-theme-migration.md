# 深色模式不生效修复（v109，旧 localStorage 迁移 + CSS 兜底）

## 问题
v108 上线后 Pan 手机系统深色、页面仍浅色。干净环境模拟系统深色代码正常，
最可能原因：v107 旧主题按钮点过一次写下 `nutriscope-theme='light'`，
v108 把它当手动选择，系统深色也被旧值压住。

## 1 一次性迁移
- 规则：无迁移标记 `nutriscope-theme-v2` 时，无论旧值是 `light`/`dark`/`system`/无值，
  一律重置 `nutriscope-theme='system'` 并写标记 `nutriscope-theme-v2='1'`，只迁移一次。
  之后在「我的→外观」的新手动选择（同时写标记）刷新保留，不再被重置。
- 无法区分旧值是真手动还是旧按钮误写，按指示统一重置为跟随系统；
  v108 后真手动选过的人会被重置一次，重新选即可，之后保留。
- `js/theme-init.js` 与 `js/app.js` 的 `readThemePref()` 同一套规则，两处注释互指；
  theme-init 先跑（首屏），app 再跑一遍兜底（theme-init 加载失败时仍正确）。

## 2 CSS 兜底
- 深色令牌值单一来源 `--d-*`（css/style.css 末尾），`html.dark`/`body.dark` 与
  media 三处共用，避免多份令牌漂移。
- `@media (prefers-color-scheme:dark)`：`data-theme-pref` 为空或 `system` 时，
  html 上深色令牌 + `background-color:#171a16!important` + `color-scheme:dark`，
  body 深色底/字色，组件级覆盖（输入框/select 箭头/条/卡片/复选框等）镜像
  `body.dark` 规则。JS 延迟或失败也能跟随系统。
- 手动 `light`/`dark` 时 media 选择器不命中，手动覆盖系统；
  `@media (prefers-color-scheme:light)` 下 `data-theme-pref=system` 盖掉
  theme-init 可能残留的深色内联底色。

## 3 iOS WebKit 兼容
- `matchMedia` change 监听：`addEventListener` 不存在时回退 `addListener`。
- `js/app.js` 全部 localStorage 读写改走 `lsGet`/`lsSet`（try/catch），
  `js/theme-init.js` 读写同样 try/catch；隐私模式/配额满抛错不中断主题应用。

## 实测（390×844，截图 ~/workspace/nutriscope-shots/theme-mig-*.png）
本机只有 Chromium 无头（无 WebKit 引擎），用 CDP `Emulation.setEmulatedMedia`
模拟 `prefers-color-scheme`；四页（今日/记录/食谱/我的）逐页量 body 背景与 dark 类。
- ① 无 localStorage + 系统深色：pref=system，html/body 均 dark，底色 rgb(23,26,22)，标记已写；四页全深。
- ② 旧值 `light` 无标记 + 系统深色：迁移后 stored=system、marker=1、页面深色；四页全深。
  附带旧值 `dark` + 系统浅色同样重置为 system/浅色，再切系统深色实时变深。
- ③ 运行中系统深→浅：实时变浅 rgb(244,239,228)，四页全浅；浅→深实时变深。
- CSS 兜底单测：剥掉 JS 加的 dark 类/dataset/内联样式后，系统深色仅靠 media
  html/body 底色仍 rgb(23,26,22)、`--paper=#171a16`、输入框底 rgb(36,40,31)；
  dataset=light 时 media 不命中，底色浅色，手动覆盖成立。
- ④ 手动三档：系统深色下选浅色→浅，刷新保留（不被二次迁移）四页全浅；
  选深色后系统切浅仍深，刷新保留；选回跟随系统随浅、再随深，刷新保留，四页全深。
- `node --check`（app.js/theme-init.js）通过，`npm test` 11 个全过。
