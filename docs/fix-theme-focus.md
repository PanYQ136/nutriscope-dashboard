# 今日页主题/焦点修复（2027-01-01 iPhone 实测）

## 1 橙色边框残留
根因：四个页面面板带 `tabindex="-1"`，全局 `:focus-visible{outline:2px solid var(--accent)}`（赭色）；
键盘切页时 JS 把焦点移入面板，iOS 点 tab 后焦点状态残留，整块主内容区被赭框围住。
修复：`[role="tabpanel"]:focus/:focus-visible{outline:none}`，面板永不画框；
`setTab(opts.focus)` 改为聚焦 tab 按钮本身，`.tabbar button:focus-visible` 才显示赭色焦点环（触屏点击不触发 :focus-visible）。

## 2 深色底部露浅色
根因：深色只挂 `body.dark`，`html` 无背景色，底部安全区/overscroll 区域露浏览器默认浅色（纸色 #f4efe4）。
修复：`html{background-color:#f4efe4}`、`html.dark{background-color:#171a16}` 并在 html.dark 上定义全套深色令牌；
`body{background-color:var(--paper);min-height:100dvh}`，`html.dark body` 深色底。浅色同样铺满。

## 3 跟随系统 + 手动三档
- 「我的 → 外观」改为分段控件：跟随系统（默认）/ 浅色 / 深色，`aria-pressed` 同步。
- `nutriscope-theme` 存 `system|light|dark`；旧值 `dark/light` 视为手动选择，无值/`system` 跟随系统（迁移兼容）。
- 监听 `matchMedia('(prefers-color-scheme: dark)')` change：跟随系统时实时切换并重渲染图表；手动时忽略系统变化。
- meta theme-color 双 media：跟随系统时恢复各自颜色（浅 #f4efe4 / 深 #171a16），手动时两条同步为实际主题。
- 首屏防闪烁：CSP 不允许内联脚本，新增同步外置 `js/theme-init.js` 在 CSS 前给 `<html>` 定 `dark` 类/底色/color-scheme，进 SW 预缓存。

## 实测（390×844 无头 Chromium，截图 ~/workspace/nutriscope-shots/theme-*.png）
- 系统深色无存储：html/body 均 dark，htmlBg=bodyBg=rgb(23,26,22)，pref=system，双 meta 各自颜色。
- 滚到底：Dock bottom=834、距视口底 10px，底部背景 rgb(23,26,22)，无浅色条。
- 触屏点 记录→今日：面板 outlineStyle=none，无橙框。
- 键盘 → 切页：焦点落在 tab 按钮，:focus-visible=true，outline solid 2px rgb(217,122,82)；面板 outline none。
- 系统深→浅实时切换：bodyDark=false，htmlBg=rgb(244,239,228)；浅色滚到底 Dock gap=10px，底色一致。
- 手动深色（系统浅色）：stored=dark，双 meta 均 #171a16；刷新后保留，分段控件 dark aria-pressed=true；系统来回切换不影响。
- 选回跟随系统：stored=system，先随浅色，再切系统深色自动变深。
- npm test 11 个全过。
