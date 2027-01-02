// 食衡 NutriScope 云端拍照识别代理（Vercel Serverless，纯 Node fetch，无依赖）。
// 密钥只从环境变量 ZHIPU_API_KEY 读取，绝不进前端/仓库；
// 未配置时返回 503，前端自动回退本地识别。
// 请求：POST JSON {image:"data:image/jpeg;base64,...", type?:"recipe"}（jpeg/png，约 3MB 内）
// 响应：默认 {items:[{name,grams,confidence,note?}]}（最多 3 个食物候选）；
//       type:"recipe" 时 {recipe:{name,time,tags,ingredients:[{name,grams,amount}],steps}}（食谱图片识别）。

const UPSTREAM = 'https://open.bigmodel.cn/api/paas/v4/chat/completions';
const MAX_IMAGE_CHARS = 3 * 1024 * 1024; // data URL 字符数上限（约 3MB）
const TIMEOUT_MS = 25000;

const PROMPT = [
  '你是中国食物识别助手。请识别照片中的食物（以整盘/整份为单位估算可食部克数）。',
  '只返回一个 JSON 数组，不要任何解释文字、不要代码块。最多 3 个候选，按可能性从高到低。',
  '每项格式：{"name":"常见中文菜名或食物名","grams":估算克数数字,"confidence":0到1的小数,"note":"简短说明"}。',
  'name 优先用通用菜名（如 米饭、红烧肉、西红柿炒鸡蛋），不要加品牌和修饰词。',
  '如果照片里没有食物，返回 []。',
].join('\n');

// build383 食谱图片识别（type:"recipe"）：从食谱截图/手写卡片/菜谱书中提取结构化食谱。
const RECIPE_PROMPT = [
  '你是食谱文字识别助手。请把图片中的食谱整理成结构化 JSON，只返回一个 JSON 对象，不要解释文字、不要代码块。',
  '格式：{"name":"食谱名","time":预计分钟数或null,"tags":["高蛋白","减脂"],"ingredients":[{"name":"食材名","grams":克数或null,"amount":"原文用量如1个/少许"}],"steps":"做法文字"}',
  '规则：尽量按图片原文提取食材和做法，不要补充图片里没有的食材；grams 仅在图片明确写了克数或毫升数时填数字（毫升按数值记），写“1个/2勺/适量/少许/一把”等无法确定克数时 grams 填空值 null 并把原文放 amount；没有写 grams 也填 null。',
  'name 没有标题时根据主料起一个不超过 20 字的菜名；time 看不清填 null；tags 从图中或菜名提炼最多 3 个（高蛋白/减脂/增肌/低卡/早餐/加餐等）。',
  'steps 合并为一段文字，保留火候、时长等要点；看不清就写“步骤未识别”。如果图片完全不是食谱，返回 {"error":"not_recipe"}。',
].join('\n');

function send(res, status, body) {
  res.status(status).json(body);
}

// 从模型文本里健壮提取第一个可解析的 JSON 数组：
// 剥离 ```json 代码块，扫描平衡括号（尊重字符串与转义），逐个尝试。
export function extractJsonArray(text) {
  if (typeof text !== 'string') throw new Error('模型未返回文本');
  const cleaned = text.replace(/```(?:json)?/gi, '');
  for (let start = cleaned.indexOf('['); start !== -1; start = cleaned.indexOf('[', start + 1)) {
    let depth = 0, inStr = false, esc = false;
    for (let i = start; i < cleaned.length; i++) {
      const ch = cleaned[i];
      if (inStr) {
        if (esc) esc = false;
        else if (ch === '\\') esc = true;
        else if (ch === '"') inStr = false;
        continue;
      }
      if (ch === '"') inStr = true;
      else if (ch === '[') depth++;
      else if (ch === ']') {
        depth--;
        if (depth === 0) {
          try {
            const parsed = JSON.parse(cleaned.slice(start, i + 1));
            if (Array.isArray(parsed)) return parsed;
          } catch { /* 继续找下一个数组 */ }
          break;
        }
      }
    }
  }
  throw new Error('模型返回中没有可解析的 JSON 数组');
}

// 校验并规整候选：name 必填，grams 钳制 1–2000，confidence 钳制 0–1，最多 3 项。
export function parseCandidates(text) {
  const arr = extractJsonArray(text);
  const items = [];
  for (const raw of arr) {
    if (!raw || typeof raw !== 'object') continue;
    const name = typeof raw.name === 'string' ? raw.name.trim().slice(0, 60) : '';
    const grams = Number(raw.grams);
    if (!name || !Number.isFinite(grams)) continue;
    let confidence = Number(raw.confidence);
    if (!Number.isFinite(confidence)) confidence = 0;
    const item = {
      name,
      grams: Math.min(2000, Math.max(1, Math.round(grams))),
      confidence: Math.min(1, Math.max(0, confidence)),
    };
    if (typeof raw.note === 'string' && raw.note.trim()) item.note = raw.note.trim().slice(0, 120);
    items.push(item);
    if (items.length >= 3) break;
  }
  if (!items.length) throw new Error('模型未返回有效候选');
  return items;
}

// 从模型文本里健壮提取第一个可解析的 JSON 对象（用于 type:"recipe"）。
export function extractJsonObject(text) {
  if (typeof text !== 'string') throw new Error('模型未返回文本');
  const cleaned = text.replace(/```(?:json)?/gi, '');
  for (let start = cleaned.indexOf('{'); start !== -1; start = cleaned.indexOf('{', start + 1)) {
    let depth = 0, inStr = false, esc = false;
    for (let i = start; i < cleaned.length; i++) {
      const ch = cleaned[i];
      if (inStr) {
        if (esc) esc = false;
        else if (ch === '\\') esc = true;
        else if (ch === '"') inStr = false;
        continue;
      }
      if (ch === '"') inStr = true;
      else if (ch === '{') depth++;
      else if (ch === '}') {
        depth--;
        if (depth === 0) {
          try {
            const parsed = JSON.parse(cleaned.slice(start, i + 1));
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed;
          } catch { /* 继续找下一个对象 */ }
          break;
        }
      }
    }
  }
  throw new Error('模型返回中没有可解析的 JSON 对象');
}

// 校验并规整食谱识别结果：name 兜底，time 钳制 5–180，ingredients 最多 30 项，
// grams 只在模型给出正数时保留，否则 null；steps 字符串或数组合并。
export function parseRecipe(text) {
  const raw = extractJsonObject(text);
  if (raw.error) throw new Error('图片中未识别到食谱内容');
  const name = (typeof raw.name === 'string' ? raw.name.trim() : '').slice(0, 80) || '我的食谱';
  let time = Number(raw.time);
  time = Number.isFinite(time) && time > 0 ? Math.min(180, Math.max(5, Math.round(time))) : null;
  const tags = (Array.isArray(raw.tags) ? raw.tags : [])
    .map(t => (typeof t === 'string' ? t.trim().slice(0, 12) : ''))
    .filter(Boolean).slice(0, 4);
  const ingredients = (Array.isArray(raw.ingredients) ? raw.ingredients : []).slice(0, 30).map(it => {
    if (typeof it === 'string') {
      const nm = it.trim().slice(0, 40);
      return nm ? { name: nm, grams: null, amount: '' } : null;
    }
    if (!it || typeof it !== 'object') return null;
    const nm = String(it.name || '').trim().slice(0, 40);
    if (!nm) return null;
    const gm = typeof it.grams === 'number' ? it.grams : (typeof it.grams === 'string' ? it.grams.match(/^\s*(\d+(?:\.\d+)?)\s*(?:g|克|ml|毫升)?\s*$/i)?.[1] : null);
    const g = Number(gm);
    const grams = gm != null && Number.isFinite(g) && g > 0 ? Math.min(2000, Math.max(1, Math.round(g))) : null;
    const amount = typeof it.amount === 'string' ? it.amount.trim().slice(0, 24) : '';
    return { name: nm, grams, amount };
  }).filter(Boolean);
  let steps = '';
  if (typeof raw.steps === 'string') steps = raw.steps.trim();
  else if (Array.isArray(raw.steps)) steps = raw.steps.map(s => String(s || '').trim()).filter(Boolean).join('；');
  steps = steps.slice(0, 2000);
  if (!ingredients.length && !steps) throw new Error('模型未返回有效食谱内容');
  return { name, time, tags, ingredients, steps };
}

export function validateImage(image) {
  if (typeof image !== 'string' || !image) return '缺少 image 字段';
  if (image.length > MAX_IMAGE_CHARS) return '图片过大（上限约 3MB），请压缩后重试';
  if (!/^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(image)) {
    return 'image 必须是 jpeg/png 的 data URL';
  }
  return null;
}

async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') {
    try { return JSON.parse(req.body); } catch { return null; }
  }
  // Vercel 通常已解析 JSON；兜底手动读流（本地直跑/非常规 content-type）。
  try {
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > MAX_IMAGE_CHARS + 65536) return null;
      chunks.push(chunk);
    }
    if (!chunks.length) return null;
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch { return null; }
}

function contentText(data) {
  const content = data?.choices?.[0]?.message?.content;
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content.map(p => (typeof p?.text === 'string' ? p.text : '')).join('');
  }
  return '';
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader?.('Allow', 'POST');
    return send(res, 405, { error: 'method_not_allowed', message: '只支持 POST' });
  }
  const body = await readBody(req);
  const imageError = validateImage(body?.image);
  if (imageError) return send(res, 400, { error: 'invalid_image', message: imageError });

  const apiKey = process.env.ZHIPU_API_KEY;
  if (!apiKey) {
    return send(res, 503, { error: 'not_configured', message: '云端识别未配置' });
  }
  const model = process.env.ZHIPU_MODEL || 'glm-4v-flash';
  const isRecipe = body?.type === 'recipe'; // build383 食谱图片识别模式；默认仍为食物照片识别

  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  let upstream;
  try {
    upstream = await fetch(UPSTREAM, {
      method: 'POST',
      signal: ctl.signal,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages: [{
          role: 'user',
          content: [
            { type: 'image_url', image_url: { url: body.image } },
            { type: 'text', text: isRecipe ? RECIPE_PROMPT : PROMPT },
          ],
        }],
      }),
    });
  } catch (err) {
    clearTimeout(timer);
    if (err?.name === 'AbortError') {
      return send(res, 504, { error: 'timeout', message: '云端识别超时，请重试' });
    }
    return send(res, 502, { error: 'upstream_error', message: '云端识别服务暂时不可用' });
  }
  clearTimeout(timer);

  if (!upstream.ok) {
    // 不回传上游原始响应，避免泄漏密钥相关/敏感信息。
    return send(res, 502, { error: 'upstream_error', message: '云端识别服务暂时不可用' });
  }
  let data;
  try { data = await upstream.json(); } catch {
    return send(res, 502, { error: 'bad_response', message: '云端识别返回无法解析' });
  }
  try {
    if (isRecipe) return send(res, 200, { recipe: parseRecipe(contentText(data)) });
    return send(res, 200, { items: parseCandidates(contentText(data)) });
  } catch {
    return send(res, 502, { error: 'bad_response', message: isRecipe ? '云端识别未返回有效食谱' : '云端识别未返回有效候选' });
  }
}
