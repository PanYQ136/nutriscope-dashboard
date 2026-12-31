# 100 次迭代清单（2027-01-01 夜，Pan 授权自主迭代）

每条 = 找到的真实问题 → 修复。分批 push，sw 版本逐批递增。

## 第 1 批（1–10）核心 bug
1. 重复 id `photoCandidates` 且 `#photoResult` 不存在，加入食物/识别后写提示会抛错 → 改为唯一 photoResult 并加 aria-live。
2. 搜索框占位文案写「7842 种」已过时（现约 1 万种含台湾库）→ 更新文案。
3. `today` 用 UTC 日期，中国时区凌晨会记到前一天 → 改本地日期 localDate()，全站日期生成统一。
4. localStorage 数据损坏时 JSON.parse 抛错白屏 → try/catch + 结构校验回退默认状态。
5. save() 无配额保护，存储满时抛错中断操作 → try/catch 降级。
6. CLIP 识别调用未定义的 toast() 必崩 → 实现全局 toast。
7. 经期/熬夜模式只改文案不改目标热量 → computed() 真正 +150/+200 kcal。
8. 「按生重记」复选框无任何效果 → 入账时克数 ÷0.75 换算熟重。
9. 导入备份无校验，坏文件直接覆盖状态 → 校验结构、失败提示、成功刷新。
10. resize 每像素全量 render 卡顿 → 180ms 防抖。

## 第 2 批（11–20）无障碍 / SEO / PWA
11. 无 favicon、分享无预览卡 → 加 SVG 图标、OG meta、iOS 主屏幕 meta。
12. 三张 canvas 对读屏不可见 → role=img + aria-label。
13. 底部页签无选中状态语义 → role=tablist + aria-selected 同步。
14. 周期按钮无按下状态 → aria-pressed 同步。
15. 折叠按钮无展开状态 → aria-expanded 初始化与切换同步。
16. 多个 select/input 无标签 → 补 aria-label（餐次/奶茶三选/USDA Key/忌口/同步码）。
17. 键盘用户要 Tab 穿过全部导航 → 加「跳到主要内容」skip link。
18. main 无 id 锚点 → 加 id=main。
19. manifest icons 为空无法正常安装 → 补 512 图标、lang、description、categories。
20. 焦点不可见、muted 对比度不足（#6b6f66 on #f4efe4 ≈4.3:1）、iOS 输入框字号<16 自动缩放、触控目标偏小 → focus-visible 描边、muted 加深、控件 16px、移动端最小触控高度。
