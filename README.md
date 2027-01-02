# 食衡 NutriScope

本地优先、开源的营养管理仪表盘。手机和电脑都能用，数据默认只存本机浏览器，不注册、不上云。

**在线体验**：https://nutri.panyq.cc.cd （国内可访问）· https://nutriscope-dashboard.vercel.app （手机直接打开；数据仍只存本机浏览器）

![status](https://img.shields.io/badge/status-MVP-green) ![license](https://img.shields.io/badge/license-MIT-blue)

## 功能（MVP）

- **指标计算**：BMI（中国界值）、腰高比、BMR（Mifflin–St Jeor）、TDEE、目标热量、蛋白质目标、宏量供能比（中国 AMDR 对照）。
- **今日仪表盘**：膳食评分（透明公式）、能量/蛋白/纤维/钙/铁/维C/钾/钠/糖达成率、膳食宝塔类别对照、GL 血糖负荷、能量密度。
- **趋势图**：近 7 天能量柱状图（目标虚线）、宏量供能环形图。
- **记录饮食**：本地约 1 万种食物——USDA SR Legacy 7,842 种（CC0，含 FDC 编号）+ 台湾食品营养成分资料库 2,213 种 + 品牌菜单 116 项（官方值与估算分开标注）+ 中式常见食物 72 种；中英文/别名/拼音首字母搜索（中文优先，如 mf=米饭）+ 类别筛选 + 克数入账（份量记忆、常吃置顶/收藏、食物详情）；单条编辑、批量编辑（删除/改餐次/复制/倍率改克数，均可撤销）、复制到日期、常用餐组合、历史日期只读查看与复制整天；联网多源搜索（USDA 品牌库/Open Food Facts/wger/Fruityvice）；扫条形码；整份食谱一键加入；数据导出/导入 JSON、CSV 报表、同步码、GitHub Gist 云同步（本机键与令牌不进备份），久未备份页面内提醒。
- **食谱推荐**：按今日缺口排序；也可自填目标营养量自动拼配菜单；一周菜单 + 购物清单（按类别分组、勾选进度、只看未勾、复制分享文本）；食谱收藏与最近使用；蛋白质性价比、放纵餐计划、增肌加餐。
- **拍照估算**：云端 AI 识别（智谱 GLM-4V-Flash 免费视觉模型，经 Vercel Serverless 代理 `/api/recognize`，密钥只存服务端环境变量 `ZHIPU_API_KEY`，未配置自动回退本地）+ 浏览器本地模型识别（Transformers.js + Food-101 Swin ONNX q8，Apache-2.0；首次下载约 93MB 并缓存，照片不出设备；另有 CLIP 中文菜零样本识别）。候选 + 置信度，结果以 ±25% 区间呈现并要求校正克数；也可接入自己的识别服务。
- **体重与坚持**：体重记录/补录/修改/删除（可撤销）、目标进度、连续记录里程碑、饮水快捷量与撤销。
- **无障碍与外观**：深浅/跟随系统、高对比开关、大字号三档、键盘快捷键（设置里有帮助面板）、reduced-motion 与页面隐藏动效节流；空态/错误态/离线态统一提示，离线时联网功能置灰说明。
- **PWA**：可安装到手机主屏幕，离线可用（Service Worker 缓存）；打印样式强制浅色、隐藏 Dock 与设置页。当前版本 0.374（build 374，200 轮 UI 迭代+第21批数据可信度+第22批科学算法/缺值语义改造：去占位、评分覆盖率、GL null，记录见 docs/iterations-ui-200.md，方法见 docs/nutrition-methods.md，中式食物审计见 docs/cn-food-audit.md）。

## 本地运行

任选一种：

```bash
# 方式一：Python 静态服务（电脑）
python3 -m http.server 8080
# 打开 http://localhost:8080

# 方式二：Docker（电脑/家用服务器）
docker compose up -d
# 打开 http://localhost:8080
```

手机访问：同一局域网打开 `http://<电脑局域网IP>:8080`。注意浏览器对相机/PWA 安装要求 HTTPS 或 localhost；局域网 http 下可用相册选图，或用 Tailscale Serve / mkcert 自签证书开启 HTTPS。

## 文档

- [指标体系与公式](docs/indicators.md) — 一级/二级/三级指标、公式、图表设计、参考来源
- [拍照识别方案](docs/photo-recognition.md) — 本地模型 / BYOK / 手动校正三条路线与接口
- [数据来源与许可证](docs/data-sources.md) — USDA、Open Food Facts、中国食物成分表的使用边界
- [路线图](docs/roadmap.md)

## 测试

```bash
npm test   # node --test 69 项，覆盖 BMI/BMR/TDEE/食物缩放/GL/拍照区间/批量组合复制/体重/备份往返/拼音搜索/动效节流
```

## 免责声明

成人一般健康人群的规划工具，内置食物营养为取整估算值。不是医疗器械，不提供诊断或治疗建议；孕期、儿童、慢性病或用药人群请咨询医生/注册营养师。

## License

MIT

> 第23批数据核对（build376）：中式常见食物 54 条已按《中国食物成分表》标准版第6版核对并补全钠/钙/铁/维C/钾/部分GI（原书截图 OCR 转录+人工校正，来源与逐条 foodCode 见 [审计](docs/cn-food-audit.md)）；霸王茶姬 21 款、麦当劳中国 9 款已按品牌官方接口/官网更新能量与宏量（麦当劳另含钠/钙）。糖在官方数据中未公布，保留估算并明确标注。

