import test from 'node:test';
import assert from 'node:assert/strict';
import handler, { parseCandidates, validateImage } from '../api/recognize.js';
import * as C from '../js/calc.js';

const IMG = 'data:image/jpeg;base64,/9j/4AAQSkZJRg==';

function mockRes() {
  return {
    statusCode: null, body: null, headers: {},
    status(c) { this.statusCode = c; return this; },
    json(b) { this.body = b; return this; },
    setHeader(k, v) { this.headers[k] = v; },
  };
}
const post = image => ({ method: 'POST', body: { image } });

test('parseCandidates: code block, clamps, max 3', () => {
  const items = parseCandidates('```json\n[{"name":"红烧肉","grams":350,"confidence":0.9,"note":"整盘"},' +
    '{"name":"米饭","grams":99999,"confidence":2},{"name":"青菜","grams":0,"confidence":-1},' +
    '{"name":"汤","grams":200,"confidence":0.5}]\n```');
  assert.equal(items.length, 3);
  assert.deepEqual(items[0], { name: '红烧肉', grams: 350, confidence: 0.9, note: '整盘' });
  assert.equal(items[1].grams, 2000);
  assert.equal(items[1].confidence, 1);
  assert.equal(items[2].grams, 1);
  assert.equal(items[2].confidence, 0);
});

test('parseCandidates: dirty text around array, invalid items filtered', () => {
  const items = parseCandidates('识别结果如下：[{"name":"","grams":100},{"grams":100},' +
    '{"name":"饺子（猪肉白菜）","grams":"240","confidence":"0.8"},42,null] 以上。');
  assert.deepEqual(items, [{ name: '饺子（猪肉白菜）', grams: 240, confidence: 0.8 }]);
});

test('parseCandidates: no array / empty / all invalid throws', () => {
  assert.throws(() => parseCandidates('没有食物'));
  assert.throws(() => parseCandidates('[]'));
  assert.throws(() => parseCandidates('[{"name":"x"}]'));
  assert.throws(() => parseCandidates(null));
});

test('validateImage: type and size', () => {
  assert.equal(validateImage(IMG), null);
  assert.equal(validateImage('data:image/png;base64,iVBORw0KGgo='), null);
  assert.ok(validateImage(''));
  assert.ok(validateImage(undefined));
  assert.ok(validateImage('data:image/gif;base64,R0lGODlh'));
  assert.ok(validateImage('https://example.com/a.jpg'));
  assert.ok(validateImage('data:image/jpeg;base64,' + 'A'.repeat(3 * 1024 * 1024)));
});

test('handler: non-POST 405, invalid image 400', async () => {
  let res = mockRes();
  await handler({ method: 'GET' }, res);
  assert.equal(res.statusCode, 405);
  res = mockRes();
  await handler(post('not-a-data-url'), res);
  assert.equal(res.statusCode, 400);
  res = mockRes();
  await handler({ method: 'POST', body: {} }, res);
  assert.equal(res.statusCode, 400);
});

test('handler: unconfigured 503 not_configured', async () => {
  const saved = process.env.ZHIPU_API_KEY;
  delete process.env.ZHIPU_API_KEY;
  try {
    const res = mockRes();
    await handler(post(IMG), res);
    assert.equal(res.statusCode, 503);
    assert.deepEqual(res.body, { error: 'not_configured', message: '云端识别未配置' });
  } finally {
    if (saved !== undefined) process.env.ZHIPU_API_KEY = saved;
  }
});

test('handler: success proxies with bearer key, model, image_url; key not in response', async () => {
  const savedKey = process.env.ZHIPU_API_KEY, savedFetch = globalThis.fetch;
  process.env.ZHIPU_API_KEY = 'test-key-not-real';
  delete process.env.ZHIPU_MODEL;
  let seen;
  globalThis.fetch = async (url, opts) => {
    seen = { url, opts };
    return {
      ok: true,
      json: async () => ({ choices: [{ message: { content:
        '[{"name":"西红柿炒鸡蛋","grams":280,"confidence":0.86,"note":"一盘"}]' } }] }),
    };
  };
  try {
    const res = mockRes();
    await handler(post(IMG), res);
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body.items, [{ name: '西红柿炒鸡蛋', grams: 280, confidence: 0.86, note: '一盘' }]);
    assert.equal(seen.url, 'https://open.bigmodel.cn/api/paas/v4/chat/completions');
    assert.equal(seen.opts.headers.Authorization, 'Bearer test-key-not-real');
    const sent = JSON.parse(seen.opts.body);
    assert.equal(sent.model, 'glm-4v-flash');
    assert.equal(sent.messages[0].content[0].type, 'image_url');
    assert.equal(sent.messages[0].content[0].image_url.url, IMG);
    assert.ok(!JSON.stringify(res.body).includes('test-key-not-real'));
  } finally {
    globalThis.fetch = savedFetch;
    if (savedKey === undefined) delete process.env.ZHIPU_API_KEY;
    else process.env.ZHIPU_API_KEY = savedKey;
  }
});

test('handler: upstream error 502 without leaking upstream body', async () => {
  const savedKey = process.env.ZHIPU_API_KEY, savedFetch = globalThis.fetch;
  process.env.ZHIPU_API_KEY = 'test-key-not-real';
  globalThis.fetch = async () => ({
    ok: false, status: 401,
    json: async () => ({ error: { message: 'secret upstream detail test-key-not-real' } }),
  });
  try {
    const res = mockRes();
    await handler(post(IMG), res);
    assert.equal(res.statusCode, 502);
    assert.ok(!JSON.stringify(res.body).includes('secret'));
    assert.ok(!JSON.stringify(res.body).includes('test-key-not-real'));
  } finally {
    globalThis.fetch = savedFetch;
    if (savedKey === undefined) delete process.env.ZHIPU_API_KEY;
    else process.env.ZHIPU_API_KEY = savedKey;
  }
});

test('matchFoodByName: exact, bracket-strip, contains, alias, no-match', () => {
  const foods = [
    { id: 'rice', name: '米饭', zh: '白米饭' },
    { id: 'cn-红烧肉', name: '红烧肉' },
    { id: 'cn-饺子（猪肉白菜）', name: '饺子（猪肉白菜）' },
    { id: 'brand-1', name: '某品牌 红烧肉饭', zh: '红烧肉饭' },
    { id: 'usda-1', name: 'Pork, braised', zh: '红烧猪肉' },
  ];
  assert.equal(C.matchFoodByName('米饭', foods).id, 'rice');
  assert.equal(C.matchFoodByName('红烧肉', foods).id, 'cn-红烧肉');
  assert.equal(C.matchFoodByName('饺子', foods).id, 'cn-饺子（猪肉白菜）');
  assert.equal(C.matchFoodByName('红烧猪肉', foods).id, 'usda-1');
  assert.equal(C.matchFoodByName('白米饭', foods).id, 'rice');
  assert.equal(C.matchFoodByName('不存在的菜xyz', foods), null);
  assert.equal(C.matchFoodByName('饭', foods), null);
  assert.equal(C.normalizeFoodName('饺子（猪肉白菜）'), '饺子');
});
