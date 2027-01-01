# 拍照识别方案

## 先说清难点

识别“是什么菜”已较成熟，估算“有多少克、放了多少油”才是误差主源。Nutrition5k 基准中，单张 RGB 照片直接预测热量平均绝对百分比误差约 26%；加入深度信息后明显下降。因此本项目**永远显示区间（如 600 kcal → 450–750）并要求用户校正克数**，不把模型输出当称重结果。

## 三条可选路线

| 路线 | 隐私 | 成本 | 准确性 | 适合 |
|---|---|---|---|---|
| A. 本地模型（ONNX/WebGPU 或本地服务） | 最好，照片不出设备 | 免费，耗电/体积大 | 中餐类别需自备数据集微调 | 默认推荐 |
| B. 自带密钥的视觉大模型（BYOK） | 照片发往服务商 | 按量付费 | 菜名/配料理解强，克数仍需校正 | 可选插件 |
| C. 手动校正（MVP 现状） | 最好 | 免费 | 取决于用户克数 | 兜底，永远保留 |

密钥不要写进前端代码或仓库。路线 B 应经本地代理转发（Docker 服务读环境变量），浏览器只连 localhost。

## 识别服务接口（MVP 已预留）

页面可填服务地址，`POST multipart/form-data`，字段 `image`。服务返回：

```json
{"items":[{"name":"鸡胸肉","foodId":"chicken","grams":130,"confidence":0.86},
          {"name":"米饭","foodId":"rice","grams":200,"confidence":0.93}]}
```

前端展示候选与置信度，用户改克数后才入账。`server/photo_adapter.example.py` 给出最小适配器骨架，可接本地模型或 BYOK 视觉模型。

## 提升份量估算的产品设计

1. 拍摄引导：俯拍 45°、整盘入镜、放参照物（筷子/硬币/标准碗径）。
2. 份量快捷档：小/中/大碗、掌心肉、拳头主食、拇指油，映射克数区间。
3. 中餐专项：单独追问烹调油勺数、是否勾芡/油炸、汤是否喝完、酱料量。
4. 个人校准：用户修正记录回流为个人份量先验（只存本机），同店同菜下次更准。
5. 包装食品走条码/营养标签 OCR，精度高于拍照猜测。

## 数据集参考

Food-101（101 类西餐为主）、Nutrition5k（称重营养标注）、Food-2K / VireoFood172（中餐类别）。使用前逐项核对许可证；模型权重与数据集不直接提交进本仓库。

## v131 云端 AI 识别（智谱 GLM-4V-Flash，免费）

- 前端「AI 识别（云端）」：照片先在浏览器压缩到最长边约 1024px、JPEG 0.8
  （createImageBitmap 处理 EXIF 方向），POST `/api/recognize`。
- 服务端 `api/recognize.js`（Vercel Serverless，纯 Node fetch）以
  `Authorization: Bearer $ZHIPU_API_KEY` 调用智谱
  `https://open.bigmodel.cn/api/paas/v4/chat/completions`，
  model 为环境变量 `ZHIPU_MODEL` 或默认 `glm-4v-flash`。
  密钥只在 Vercel 环境变量里，绝不进前端/仓库；错误响应不回传上游原文。
- 模型只返回 JSON 数组（最多 3 个候选 `{name,grams,confidence,note?}`，
  整盘估算）；服务端剥代码块、提取首个数组并校验（grams 钳制 1–2000，
  confidence 钳制 0–1），非法返回 502。
- 前端把候选名与本地食物库（中式菜/品牌/内置/USDA/台湾）做精确/包含/
  去括号模糊匹配，复用候选选择 UI（「AI 识别」徽标、估算克数可改、±25% 区间）；
  匹配不到的候选过滤并提示手动搜索，不生成不存在 foodId 的记录。
- 未配置 `ZHIPU_API_KEY` 时接口返回 503 `not_configured`；前端在失败/503/
  超时/无结果时自动回退本地 Food-101 候选并提示。
- 配置方法：Vercel 项目 → Settings → Environment Variables 新增
  `ZHIPU_API_KEY`（Production），保存后 Redeploy 一次生效。

- 2027-01-01：Production 环境变量 `ZHIPU_API_KEY` 已在 Vercel 项目配置完成，此后的任意新部署即启用云端识别（无需改代码）。
