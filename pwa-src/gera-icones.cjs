// Só para refazer os ícones: NODE_PATH=... node pwa-src/gera-icones.cjs (precisa do Playwright)
// Desenho próprio, em SVG: pôr do sol, palmeiras e o pino com o carro.
const { chromium } = require('playwright'), path = require('path');
const desenho = `<defs><linearGradient id="ceu" x2="0" y2="1"><stop stop-color="#3a1a78"/><stop offset=".38" stop-color="#b52a8c"/><stop offset=".68" stop-color="#ff5f7e"/><stop offset="1" stop-color="#ffb25e"/></linearGradient>
<linearGradient id="sol" x2="0" y2="1"><stop stop-color="#fff0a6"/><stop offset="1" stop-color="#ff8a5c"/></linearGradient>
<linearGradient id="mar" x2="0" y2="1"><stop stop-color="#5a1f86"/><stop offset="1" stop-color="#1b0c36"/></linearGradient>
<linearGradient id="rosa" x1=".15" x2=".85" y2="1"><stop stop-color="#ff9cc9"/><stop offset=".5" stop-color="#f7559f"/><stop offset="1" stop-color="#ff8d5e"/></linearGradient>
<linearGradient id="noite" x2="0" y2="1"><stop stop-color="#2a1c56"/><stop offset="1" stop-color="#0d0a1e"/></linearGradient>
<radialGradient id="halo"><stop stop-color="#ff6fb0" stop-opacity=".75"/><stop offset="1" stop-color="#ff6fb0" stop-opacity="0"/></radialGradient>
<filter id="som" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="12" stdDeviation="13" flood-color="#17052b" flood-opacity=".55"/></filter></defs><rect width="512" height="512" fill="url(#ceu)"/><circle cx="256" cy="262" r="196" fill="url(#sol)" opacity=".9"/><rect y="372" width="512" height="140" fill="url(#mar)"/>
<g fill="#ffb27a" opacity=".55"><rect x="120" y="392" width="272" height="7" rx="3.5"/><rect x="160" y="456" width="192" height="7" rx="3.5"/><rect x="60" y="424" width="90" height="6" rx="3"/><rect x="372" y="424" width="80" height="6" rx="3"/></g>
<g fill="#1a0b2e"><path d="M58.16 512Q57.78 347.0 56.08 212L63.92 212Q73.46000000000001 362.0 76.08 512Z"/><path d="M60.0 212.0Q6.3 174.0 -37.6 236.4Q6.3 198.7 60.0 212.0Z"/><path d="M60.0 212.0Q19.1 162.6 -14.3 175.3Q19.1 187.2 60.0 212.0Z"/><path d="M60.0 212.0Q44.8 157.2 32.3 143.5Q44.8 181.8 60.0 212.0Z"/><path d="M60.0 212.0Q76.5 157.8 90.1 144.5Q76.5 182.5 60.0 212.0Z"/><path d="M60.0 212.0Q100.9 162.6 134.3 175.3Q100.9 187.2 60.0 212.0Z"/><path d="M60.0 212.0Q113.7 174.0 157.6 236.4Q113.7 198.7 60.0 212.0Z"/><path d="M60.0 212.0Q20.9 190.1 -11.1 281.7Q20.9 214.8 60.0 212.0Z"/><path d="M60.0 212.0Q99.1 190.1 131.1 281.7Q99.1 214.8 60.0 212.0Z"/></g><g fill="#1a0b2e"><path d="M445.0 512Q448.5 374.5 458.5 262L465.5 262Q462.5 387.0 461.0 512Z"/><path d="M462.0 262.0Q414.1 228.1 374.9 283.8Q414.1 250.1 462.0 262.0Z"/><path d="M462.0 262.0Q425.5 217.9 395.7 229.3Q425.5 239.9 462.0 262.0Z"/><path d="M462.0 262.0Q448.4 213.1 437.3 200.8Q448.4 235.1 462.0 262.0Z"/><path d="M462.0 262.0Q476.8 213.6 488.8 201.7Q476.8 235.6 462.0 262.0Z"/><path d="M462.0 262.0Q498.5 217.9 528.3 229.3Q498.5 239.9 462.0 262.0Z"/><path d="M462.0 262.0Q509.9 228.1 549.1 283.8Q509.9 250.1 462.0 262.0Z"/><path d="M462.0 262.0Q427.1 242.5 398.6 324.2Q427.1 264.5 462.0 262.0Z"/><path d="M462.0 262.0Q496.9 242.5 525.4 324.2Q496.9 264.5 462.0 262.0Z"/></g>
<ellipse cx="256" cy="432" rx="52" ry="11" fill="#120624" opacity=".6"/><g filter="url(#som)"><path d="M256 424C209.8 348.76 124 291.03999999999996 124 196A132 132 0 1 1 388 196C388 291.03999999999996 302.2 348.76 256 424Z" fill="#fff"/></g><circle cx="256" cy="196" r="108" fill="url(#rosa)"/><g transform="translate(256 196) scale(1.2)"><path fill="#1c0a24" d="M-58 34h22v16a7 7 0 0 1-7 7h-9a7 7 0 0 1-7-7zM36 34h22v16a7 7 0 0 1-7 7h-9a7 7 0 0 1-7-7z"/>
<path fill="#1c0a24" d="M-39-38Q-36-47-26-47H26Q36-47 39-38L49-9Q64-4 64 12V32Q64 40 56 40H-56Q-64 40-64 32V12Q-64-4-49-9z"/><path fill="#ffd0e2" d="M-31-32Q-29-37-24-37H24Q29-37 31-32L37-11H-37z"/>
<path fill="#ffe9a8" d="M-54 5Q-40 4-28 14Q-30 19-37 19H-49Q-55 19-55 13zM54 5Q40 4 28 14Q30 19 37 19H49Q55 19 55 13z"/><rect x="-21" y="24" width="42" height="7" rx="3.5" fill="#ffd0e2" opacity=".55"/></g>`;
// raio = canto do fundo (0 = quadrado cheio, para o sistema recortar)
const svg = (t, raio) => `<svg xmlns="http://www.w3.org/2000/svg" width="${t}" height="${t}" viewBox="0 0 512 512" style="display:block"><clipPath id="borda"><rect width="512" height="512" rx="${raio}"/></clipPath><g clip-path="url(#borda)">${desenho}</g></svg>`;
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  for (const [n, t, r] of [['icone-192', 192, 112], ['icone-512', 512, 112], ['icone-512-maskable', 512, 0], ['apple-touch-icon', 180, 0]]) {
    await p.setViewportSize({ width: t, height: t }); await p.setContent('<body style="margin:0;background:transparent">' + svg(t, r));
    await p.screenshot({ path: path.join(__dirname, 'icones', n + '.png'), omitBackground: r > 0 });
  }
  if (process.argv[2]) { await p.setViewportSize({ width: 1024, height: 1024 }); await p.setContent('<body style="margin:0">' + svg(1024, 0)); await p.screenshot({ path: process.argv[2] }); }
  await b.close();
})();
