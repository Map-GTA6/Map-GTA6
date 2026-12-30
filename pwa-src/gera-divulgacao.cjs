// Só para refazer a imagem de compartilhar e as capturas do manifesto (precisa do Playwright):
//   node build.mjs && node pwa-src/gera-divulgacao.cjs && node build.mjs
// Só arte nossa: ícone, ilustrações e esquema do app. A rede fica cortada, então nenhuma foto nem o mapa oficial entram.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const FORA = path.join(__dirname, 'divulgacao'), PWA = path.join(__dirname, '../app/pwa');
const icone = 'data:image/png;base64,' + fs.readFileSync(path.join(__dirname, 'icones/icone-512.png')).toString('base64');
// O mesmo link vai para as três línguas: a imagem quase não tem texto, e o aviso de fã sai nas três
const partage = tela => `<style>*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;overflow:hidden;position:relative;background:#0b0b0f;color:#f6f4fa;font-family:Inter,system-ui,sans-serif}
.t{position:absolute;left:80px;top:0;height:630px;display:flex;flex-direction:column;justify-content:center}.t img{width:148px;height:148px;margin-left:-6px}h1{font-size:122px;line-height:1;font-weight:800;letter-spacing:-.05em;margin-top:30px;white-space:nowrap}i{display:block;width:84px;height:8px;border-radius:9px;margin:34px 0 30px;background:#ff86b5}p{font-size:27px;line-height:1.45;color:#b9b5c4}
.f{position:absolute;right:92px;top:62px;width:350px;height:760px;padding:11px;border-radius:58px;background:#1d1d24;box-shadow:0 0 0 1.5px #ffffff26,0 40px 90px #000c}.f img{width:100%;border-radius:47px;display:block}</style>
<div class="t"><img src="${icone}"><h1>Map GTA6</h1><i></i><p>Projet de fan non officiel<br>Unofficial fan project<br>Projeto de fã não oficial</p></div><div class="f"><img src="${tela}"></div>`;
(async () => {
  fs.mkdirSync(FORA, { recursive: true });
  const b = await chromium.launch();
  const s = http.createServer((q, r) => { const f = path.join(PWA, q.url.split('?')[0].replace(/\/$/, '/index.html')); fs.readFile(f, (e, c) => { r.writeHead(e ? 404 : 200, { 'content-type': f.endsWith('.html') ? 'text/html' : 'application/octet-stream' }); r.end(c); }); }).listen(0);
  await new Promise(o => s.on('listening', o));
  for (const [n, aba, w, h, k] of [['fone', 'mapa', 390, 844, 2], ['liste', 'lista', 390, 844, 2], ['cartes', 'cartas', 390, 844, 2], ['large', 'mapa', 1440, 900, 1]]) {
    const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: k, isMobile: k > 1, hasTouch: k > 1, locale: 'fr-FR', serviceWorkers: 'block' });
    await c.route(/^https:/, r => r.abort());
    await c.addInitScript(a => { localStorage['garagem.idioma'] = 'fr'; localStorage['garagem.v1'] = JSON.stringify({ avisoVisto: true, base: 'esquema', aba: a, peguei: [] }); localStorage['garagem.pwa.v1'] = 'dispensou'; }, aba);
    const g = await c.newPage(); await g.goto(`http://localhost:${s.address().port}/?aba=${aba}`);
    await g.addStyleTag({ content: '.semfoto,.verfoto,.refoto,#pwa-falha{display:none!important}*{animation:none!important;transition:none!important}' });
    await g.waitForTimeout(1500); const foto = await g.screenshot({ ...(n === 'fone' ? {} : { path: path.join(FORA, n + '.jpg') }), type: 'jpeg', quality: 82 }); await c.close();
    if (n === 'fone') { const p = await b.newPage({ viewport: { width: 1200, height: 630 } }); await p.setContent(partage('data:image/jpeg;base64,' + foto.toString('base64'))); await p.waitForTimeout(400); await p.screenshot({ path: path.join(FORA, 'partage.jpg'), type: 'jpeg', quality: 88 }); await p.close(); }
  }
  await b.close(); s.close();
})();
