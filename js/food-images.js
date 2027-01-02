// build390: 全站食物/饮品/食谱图片映射与兜底插画
// 本地 WebP 资产由 assets/foods、assets/recipes、assets/brands 提供；
// 缺失时用统一配色的 SVG 首字/菜品占位，保证不出现破图与纯文字空窗。
export const FOOD_IDS = new Set(["alien-lime-500","alien-lime-600","alien-lychee-500","alien-lychee-600","alien-peach-500","alien-peach-600","alien-vc-lemon-500","almonds","apple","banana","c100-grapefruit-445","c100-lemon-445","cestbon-magic-coconut-500","cestbon-magic-lemon-500","cestbon-pure-555","chunyue-water-550","cn-staple-1","cn-staple-10","cn-staple-12","cn-staple-14","cn-staple-15","cn-staple-18","cn-staple-19","cn-staple-20","cn-staple-29","cn-staple-3","cn-staple-30","cn-staple-31","cn-staple-33","cn-staple-34","cn-staple-36","cn-staple-37","cn-staple-38","cn-staple-4","cn-staple-40","cn-staple-46","cn-staple-47","cn-staple-48","cn-staple-49","cn-staple-5","cn-staple-52","cn-staple-57","cn-staple-61","cn-staple-70","cn-staple-9","cucumber","dongpeng-bushuila-grapefruit-555","dongpeng-bushuila-lemon-555","dongpeng-bushuila-peach-555","egg","evian-500","fiji-330","fish","ganten-570","gatorade-blueberry-600","gatorade-grapefruit-600","gatorade-lemon-600","gatorade-orange-600","iceage-water-550","jianlibao-orange-330","lentils","masterkong-water-550","mizone-classic-citrus-600","mizone-classic-lime-600","mizone-classic-mango-600","mizone-classic-peach-600","mizone-classic-pineapple-600","mizone-spark-480","mizone-zero-lemon-600","monster-original-330","nfsq-water-1500","nfsq-water-380","nfsq-water-550","noodles","pocari-350","pocari-500","pocari-900","redbull-vitamin-250","shrimp","sweetpotato","wahaha-pure-596","watsons-distilled-400"]);
export const RECIPE_IDS = new Set(["r13","r17","r34","r61","r68","r72","r75","r76","r82","r84","r85","r86","r92"]);
export const BRAND_IDS = new Set([]);
export const BRAND_LOGOS = {
  '霸王茶姬': 'assets/logos/chagee.svg',
  '喜茶': 'assets/logos/heytea.svg',
  '肯德基': 'assets/logos/kfc.svg',
  '瑞幸': 'assets/logos/luckin.svg',
  '麦当劳': 'assets/logos/mcdonalds.svg',
  '星巴克': 'assets/logos/starbucks.svg'
};
const CAT_COLOR = {
  grain: ['#b98a2f', '#8a5f1f'], protein: ['#c46a45', '#8c3f23'], vegetable: ['#5f8a63', '#35563b'],
  fruit: ['#c66276', '#8a3b50'], dairy: ['#7890a8', '#4d637b'], fat: ['#b38a4f', '#7a5a2c'],
  drink: ['#4f8794', '#2f5f6d'], other: ['#87816f', '#5c5748'], staple: ['#b98a2f', '#8a5f1f']
};
const CAT_LABEL = { grain: '谷薯', protein: '蛋白', vegetable: '蔬菜', fruit: '水果', dairy: '奶类', fat: '油脂', drink: '饮品', other: '食物' };
function hashColor(str) {
  let h = 0; for (let i = 0; i < String(str || '').length; i++) h = (h * 31 + String(str || '').charCodeAt(i)) % 360;
  return [`hsl(${h} 34% 42%)`, `hsl(${h} 38% 28%)`];
}
function svgData(svg) { return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg); }
export function foodFallback(f) {
  const cat = f?.drinkType ? 'drink' : (CAT_COLOR[f?.category] ? f.category : 'other');
  const [c1, c2] = CAT_COLOR[cat] || CAT_COLOR.other;
  const raw = String(f?.shortName || f?.zh || f?.name || '食').replace(/（.*?）|\(.*?\)/g, '').trim();
  const ch = (raw.match(/[\u4e00-\u9fff]/) || [raw[0] || '食'])[0];
  const label = CAT_LABEL[cat] || '食物';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect width="320" height="320" rx="28" fill="url(#g)"/><circle cx="258" cy="62" r="78" fill="rgba(255,255,255,.10)"/><circle cx="42" cy="282" r="96" fill="rgba(0,0,0,.12)"/><text x="160" y="178" text-anchor="middle" font-family="Songti SC, STSong, Noto Serif SC, serif" font-size="140" font-weight="700" fill="rgba(255,250,240,.94)">${ch}</text><text x="160" y="252" text-anchor="middle" font-family="PingFang SC, Microsoft YaHei, sans-serif" font-size="26" letter-spacing="6" fill="rgba(255,250,240,.72)">${label}</text></svg>`;
  return svgData(svg);
}
export function recipeFallback(r) {
  const seed = String(r?.name || r?.id || '食谱');
  let h = 0; for (let i = 0; i < seed.length; i++) h = (h * 37 + seed.charCodeAt(i)) % 360;
  const c1 = `hsl(${h} 38% 46%)`, c2 = `hsl(${(h + 28) % 360} 42% 27%)`;
  const label = String(r?.name || '今日食谱').replace(/（.*?）|\(.*?\)/g, '').slice(0, 7);
  const kind = /杯|奶昔|酸奶|豆浆|奶|昔/.test(seed) ? 'cup' : /汤|锅|炖|煲|粥/.test(seed) ? 'pot' : /包|吐司|三明治|卷|饼|汉堡|披萨/.test(seed) ? 'stack' : 'plate';
  let art = '';
  if (kind === 'cup') {
    art = `<ellipse cx="320" cy="288" rx="96" ry="24" fill="rgba(0,0,0,.18)"/><path d="M252 154h136l-16 128a24 24 0 0 1-24 22h-56a24 24 0 0 1-24-22Z" fill="rgba(255,250,240,.94)"/><path d="M260 200h120l-10 82a24 24 0 0 1-24 22h-52a24 24 0 0 1-24-22Z" fill="hsl(${(h+18)%360} 45% 58%)" opacity=".9"/><ellipse cx="320" cy="154" rx="68" ry="20" fill="rgba(255,250,240,.98)"/><ellipse cx="320" cy="154" rx="54" ry="14" fill="hsl(${(h+18)%360} 45% 62%)"/><path d="M356 110l26-34" stroke="rgba(255,250,240,.92)" stroke-width="12" stroke-linecap="round"/><circle cx="296" cy="176" r="14" fill="rgba(185,138,47,.7)"/><circle cx="334" cy="184" r="10" fill="rgba(181,80,42,.65)"/>`;
  } else if (kind === 'pot') {
    art = `<ellipse cx="320" cy="292" rx="130" ry="24" fill="rgba(0,0,0,.18)"/><path d="M214 190h212l-20 88a34 34 0 0 1-34 26h-104a34 34 0 0 1-34-26Z" fill="rgba(255,250,240,.94)"/><ellipse cx="320" cy="190" rx="106" ry="26" fill="rgba(255,250,240,.98)"/><ellipse cx="320" cy="192" rx="86" ry="18" fill="hsl(${(h+18)%360} 42% 52%)"/><circle cx="286" cy="190" r="16" fill="rgba(255,250,240,.75)"/><circle cx="338" cy="196" r="20" fill="rgba(185,138,47,.72)"/><circle cx="362" cy="184" r="11" fill="rgba(77,107,79,.78)"/><path d="M276 140c-8-18 8-22 0-40M320 136c-8-18 8-22 0-40M364 140c-8-18 8-22 0-40" fill="none" stroke="rgba(255,250,240,.62)" stroke-width="7" stroke-linecap="round"/><rect x="190" y="204" width="26" height="16" rx="8" fill="rgba(255,250,240,.9)"/><rect x="424" y="204" width="26" height="16" rx="8" fill="rgba(255,250,240,.9)"/>`;
  } else if (kind === 'stack') {
    art = `<ellipse cx="320" cy="290" rx="126" ry="24" fill="rgba(0,0,0,.18)"/><rect x="214" y="216" width="212" height="46" rx="22" fill="rgba(244,222,170,.96)"/><rect x="228" y="178" width="184" height="36" rx="18" fill="rgba(255,250,240,.96)"/><path d="M238 178c22-26 44-12 58-24 18-14 36-4 52-18 16 14 32 10 52 30Z" fill="rgba(95,138,99,.9)"/><rect x="232" y="222" width="176" height="16" rx="8" fill="rgba(181,80,42,.78)"/><rect x="248" y="146" width="144" height="34" rx="16" fill="rgba(246,224,178,.96)"/><circle cx="286" cy="154" r="9" fill="rgba(185,138,47,.72)"/><circle cx="334" cy="158" r="8" fill="rgba(77,107,79,.7)"/>`;
  } else {
    art = `<ellipse cx="320" cy="292" rx="132" ry="26" fill="rgba(0,0,0,.18)"/><circle cx="320" cy="212" r="106" fill="rgba(255,250,240,.95)"/><circle cx="320" cy="212" r="84" fill="rgba(255,250,240,.62)" stroke="rgba(120,84,42,.22)" stroke-width="3"/><circle cx="286" cy="198" r="28" fill="rgba(181,80,42,.58)"/><circle cx="350" cy="222" r="32" fill="rgba(77,107,79,.58)"/><circle cx="334" cy="172" r="19" fill="rgba(185,138,47,.68)"/><path d="M260 236c20-12 34 14 54 2s36 12 58 0" fill="none" stroke="rgba(120,84,42,.28)" stroke-width="5" stroke-linecap="round"/>`;
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect width="640" height="360" fill="url(#g)"/><circle cx="530" cy="56" r="132" fill="rgba(255,255,255,.08)"/><circle cx="78" cy="330" r="106" fill="rgba(0,0,0,.08)"/>${art}<text x="40" y="66" font-family="Songti SC, STSong, Noto Serif SC, serif" font-size="34" font-weight="700" fill="rgba(255,250,240,.97)">${label}</text><text x="42" y="98" font-family="PingFang SC, Microsoft YaHei, sans-serif" font-size="18" letter-spacing="3" fill="rgba(255,250,240,.72)">食衡 · 菜品示意</text></svg>`;
  return svgData(svg);
}
export function brandFallback(brand, name) {
  const [c1, c2] = hashColor(brand);
  const ch = String(brand || name || '食').replace(/（.*?）|\(.*?\)/g, '').slice(0, 1);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect width="320" height="320" rx="30" fill="url(#g)"/><circle cx="260" cy="70" r="76" fill="rgba(255,255,255,.09)"/><text x="160" y="192" text-anchor="middle" font-family="Songti SC, STSong, Noto Serif SC, serif" font-size="150" font-weight="700" fill="rgba(255,250,240,.95)">${ch}</text><text x="160" y="268" text-anchor="middle" font-family="PingFang SC, Microsoft YaHei, sans-serif" font-size="22" fill="rgba(255,250,240,.7)">品牌餐品示意</text></svg>`;
  return svgData(svg);
}
export function foodImage(f) {
  if (!f) return foodFallback({});
  const id = String(f.id || '');
  if (id.startsWith('brand-')) {
    if (BRAND_IDS.has(id)) return `assets/brands/${id}.webp`;
    const brand = f.brandName || String(f.name || '').split(' ')[0];
    if (BRAND_LOGOS[brand]) return BRAND_LOGOS[brand];
    return brandFallback(brand, f.name);
  }
  if (FOOD_IDS.has(id)) return `assets/foods/${id}.webp`;
  return foodFallback(f);
}
export function recipeImage(r) {
  const id = String(r?.id || '');
  if (id && RECIPE_IDS.has(id)) return `assets/recipes/${id}.webp`;
  return recipeFallback(r);
}
export function thumbImg(src, alt, cls = '') {
  return `<img class="ns-img ${cls}" src="${src}" alt="${String(alt || '').replace(/"/g, '&quot;')}" width="320" height="320" loading="lazy" decoding="async">`;
}
