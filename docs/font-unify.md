# 字体统一（v114）

问题：大号标题/大数字衬线与无衬线混用（canvas 图表 sans-serif、圆环中心 Georgia、
印章 serif、表单控件走 UA 默认），字重 600/700/800 不一，数字字形不一致。

## 选型
系统中文衬线栈，不引入外部字体文件（国内加载与离线可靠，零新增请求）：
`Georgia,"Songti SC","STSong","Noto Serif SC","Source Han Serif SC",serif`
- iOS/macOS 落 Songti SC，Windows/安卓落 Noto Serif SC 或系统 serif。
- 大数字用同一衬线体系 + `tabular-nums lining-nums` 等宽对齐，
  不另用无衬线数字，避免标题与数字两套字形。

## 令牌（css/style.css 末尾 v114 层，单一来源）
- `--font-display` / `--font-body` / `--font-num`：同一衬线栈（分工明确、日后可单点调整）
- `--font-mono`：仅同步码等代码文本
- `--fw-display:700` 大标题/大数字统一字重；`--fw-body:400`；`--fw-emph:600`

## 清理
- CSS 散落 font-family 硬编码 3 处（body、品牌印章、同步码）改为令牌；
  残留仅 3 处 `font-family:inherit`（继承统一体系）。
- js/app.js canvas 8 处 ctx.font（7 处 sans-serif + 1 处 Georgia）
  改为共享 `FONT_STACK` 常量，与 CSS 令牌同栈（能量图/圆环/体重图）。
- 按钮/输入/select/textarea/placeholder/标签统一 `--font-body`。

## 实测（390×844 无头 Chromium，深/浅 × 今日/记录/食谱/我的/设置）
- 大标题与大数字 computed font-family 全站仅 1 种，font-weight 均为 700，
  font-variant-numeric 均为 `lining-nums tabular-nums`。
- 五页 scrollW=390 无横向溢出，Dock 距底 10px。
- 截图：~/workspace/nutriscope-shots/font114-{dark,light}-{today,log,recipes,mine,settings}-390.png
