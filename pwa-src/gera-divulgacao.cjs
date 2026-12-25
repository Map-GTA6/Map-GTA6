// Só para refazer a imagem de compartilhar e as capturas do manifesto (precisa do Playwright):
//   node build.mjs && node pwa-src/gera-divulgacao.cjs && node build.mjs
// Só arte nossa: ícone, ilustrações e esquema do app. A rede fica cortada, então nenhuma foto nem o mapa oficial entram.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const FORA = path.join(__dirname, 'divulgacao'), PWA = path.join(__dirname, '../app/pwa');
const icone = 'data:image/png;base64,' + fs.readFileSync(path.join(__dirname, 'icones/icone-512.png')).toString('base64');
const partage = `<style>*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;overflow:hidden;background:radial-gradient(circle at 20% 105%,#ff8a5c55,transparent 52%),radial-gradient(circle at 12% 40%,#b52a8c66,transparent 50%),linear-gradient(110deg,#2a1450,#0d0c1a 68%);color:#f8f4fc;font-family:Inter,system-ui,sans-serif;display:flex;align-items:center;gap:60px;padding:0 64px}
img{width:380px;height:380px;flex:none;filter:drop-shadow(0 24px 40px #0008)}h1{font-size:112px;line-height:1;font-weight:800;letter-spacing:-.045em;white-space:nowrap}p{font-size:46px;line-height:1.2;font-weight:600;margin-top:24px;letter-spacing:-.02em}i{display:block;width:120px;height:10px;border-radius:9px;margin-top:32px;background:linear-gradient(100deg,#f976b0,#ffab84)}small{display:block;font-size:30px;color:#c9c5de;margin-top:28px}</style>
<img src="${icone}"><div><h1>Map GTA6</h1><p>Carte et checklist<br>des véhicules</p><i></i><small>Projet de fan non officiel</small></div>`;
(async () => {
  fs.mkdirSync(FORA, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 630 } }); await p.setContent(partage); await p.waitForTimeout(300);
  await p.screenshot({ path: path.join(FORA, 'partage.jpg'), type: 'jpeg', quality: 86 }); await p.close();
  const s = http.createServer((q, r) => { const f = path.join(PWA, q.url.split('?')[0].replace(/\/$/, '/index.html')); fs.readFile(f, (e, c) => { r.writeHead(e ? 404 : 200, { 'content-type': f.endsWith('.html') ? 'text/html' : 'application/octet-stream' }); r.end(c); }); }).listen(0);
  await new Promise(o => s.on('listening', o));
  for (const [n, aba, w, h, k] of [['liste', 'lista', 390, 844, 2], ['cartes', 'cartas', 390, 844, 2], ['large', 'mapa', 1440, 900, 1]]) {
    const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: k, isMobile: k > 1, hasTouch: k > 1, locale: 'fr-FR', serviceWorkers: 'block' });
    await c.route(/^https:/, r => r.abort());
    await c.addInitScript(a => { localStorage['garagem.idioma'] = 'fr'; localStorage['garagem.v1'] = JSON.stringify({ avisoVisto: true, base: 'esquema', aba: a, peguei: [] }); localStorage['garagem.pwa.v1'] = 'dispensou'; }, aba);
    const g = await c.newPage(); await g.goto(`http://localhost:${s.address().port}/`);
    await g.addStyleTag({ content: '.semfoto,.verfoto,.refoto,#pwa-falha{display:none!important}*{animation:none!important;transition:none!important}' });
    await g.waitForTimeout(1500); await g.screenshot({ path: path.join(FORA, n + '.jpg'), type: 'jpeg', quality: 82 }); await c.close();
  }
  await b.close(); s.close();
})();
