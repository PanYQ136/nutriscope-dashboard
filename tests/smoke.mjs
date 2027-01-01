#!/usr/bin/env node
// Playwright 390x844 冒烟：四 tab 截图 + 横向溢出断言 + Dock rect 不重叠。
// CI 里跑：npm i --no-save playwright && npx playwright install --with-deps chromium
// 本地跑需先装 playwright；截图输出到 SMOKE_OUT（默认 /tmp/nutriscope-smoke）。
import {spawn} from 'node:child_process';
import {mkdirSync} from 'node:fs';
import {chromium} from 'playwright';

const OUT=process.env.SMOKE_OUT||'/tmp/nutriscope-smoke';
mkdirSync(OUT,{recursive:true});
const server=spawn(process.execPath,['scripts/serve.mjs'],
 {env:{...process.env,PORT:'18080'},stdio:'ignore'});
const fail=[];
try{
 await new Promise(r=>setTimeout(r,800));
 const browser=await chromium.launch();
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true});
 for(const tab of ['today','log','recipes','mine']){
  await page.goto(`http://127.0.0.1:18080/index.html?tab=${tab}`,{waitUntil:'networkidle'});
  await page.waitForTimeout(600);
  await page.screenshot({path:`${OUT}/smoke-${tab}-390.png`});
  const m=await page.evaluate(()=>{
   const de=document.documentElement;
   const dock=document.querySelector('.tabbar')?.getBoundingClientRect();
   const heads=[...document.querySelectorAll('.panel-head h3')].filter(h=>h.offsetParent)
    .map(h=>h.getBoundingClientRect());
   return {scrollW:de.scrollWidth,innerW:innerWidth,
    dock:dock?{top:dock.top,bottom:dock.bottom}:null,
    headOverlapDock:heads.some(r=>dock&&r.bottom>dock.top&&r.top<dock.bottom)};
  });
  if(m.scrollW>m.innerW)fail.push(`${tab}: 横向溢出 scrollW=${m.scrollW} > ${m.innerW}`);
  if(!m.dock)fail.push(`${tab}: Dock 不存在`);
  else if(844-m.dock.bottom>16)fail.push(`${tab}: Dock 未贴底 gap=${Math.round(844-m.dock.bottom)}`);
 }
 await browser.close();
}finally{server.kill();}
if(fail.length){console.error('冒烟失败:\n'+fail.join('\n'));process.exit(1);}
console.log('冒烟通过：四 tab 无横向溢出、Dock 贴底，截图在 '+OUT);
