import { chromium } from 'playwright';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const url = 'file://' + process.cwd() + '/site.html';
await p.goto(url, { waitUntil: 'load' });
await p.waitForTimeout(800);
const info = await p.evaluate(() => {
  const els = [...document.querySelectorAll('button,a,[role=button]')];
  const cart = els.filter(e => /أضف|اضف|السلة|سلة|cart|اشتر|طلب/i.test(e.textContent || ''));
  return { title: document.title, buttons: els.length, cartCandidates: cart.slice(0,5).map(e => (e.textContent||'').trim().slice(0,40)), hasCart: cart.length > 0 };
});
if (info.hasCart) { await p.click('text=' + info.cartCandidates[0], { timeout: 5000 }).catch(() => {}); await p.waitForTimeout(1000); }
await p.screenshot({ path: 'shot-cart.png', fullPage: false });
console.log(JSON.stringify({ ...info, shot: 'shot-cart.png', ua: await p.evaluate(() => navigator.userAgent) }));
await b.close();
