import { chromium } from 'playwright';
const b = await chromium.launch();
const out = [];
for (const name of ['site-old', 'site-new']) {
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  await p.goto('file://' + process.cwd() + '/' + name + '.html', { waitUntil: 'load' });
  await p.waitForTimeout(1500);
  const info = await p.evaluate(() => {
    const els = [...document.querySelectorAll('button,a,[role=button]')];
    const cart = els.filter(e => /أضف|اضف|السلة|سلة|cart|اشتر|طلب/i.test(e.textContent || ''));
    return { title: document.title, buttons: els.length, cart: cart.length, cartText: (cart[0]?.textContent||'').trim().slice(0,30),
      cdn: [...document.querySelectorAll('script[src],link[href]')].map(e=>e.src||e.href).filter(u=>/^https?:/.test(u)).length,
      imgs: document.querySelectorAll('img').length, h: document.body.scrollHeight };
  });
  if (info.cart) { await p.click('text=' + info.cartText, { timeout: 5000 }).catch(()=>{}); await p.waitForTimeout(1200); }
  await p.screenshot({ path: 'shot-' + name + '.png', fullPage: false });
  out.push({ name, ...info });
  await p.close();
}
console.log(JSON.stringify(out));
await b.close();
