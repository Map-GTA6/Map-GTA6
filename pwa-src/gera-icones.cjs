// Só para refazer os ícones: NODE_PATH=... node pwa-src/gera-icones.cjs (precisa do Playwright)
const { chromium } = require('playwright'), path = require('path');
const carro = '<path fill-rule="evenodd" d="M3 28c0-6 2-8 10-9l8-8c2-2 4-3 7-3h10c4 0 6 1 9 4l6 6c6 1 8 3 8 8v4h-6a7.5 7.5 0 0 0-15 0H25a7.5 7.5 0 0 0-15 0H3zM22 18h9v-6h-3c-2 0-3 .4-4 1.5zM35 18h13l-4-4c-1.5-1.5-3-2-5-2h-4z"/><circle cx="17.5" cy="31" r="5"/><circle cx="47.5" cy="31" r="5"/>';
// esc = tamanho do desenho; raio = canto do fundo (0 = quadrado cheio)
const svg = (t, esc, raio) => `<svg xmlns="http://www.w3.org/2000/svg" width="${t}" height="${t}" viewBox="0 0 512 512" style="display:block"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f2e52"/><stop offset=".45" stop-color="#8d4053"/><stop offset=".7" stop-color="#ffab84"/></linearGradient><clipPath id="c"><rect width="512" height="512" rx="${raio}"/></clipPath></defs><g clip-path="url(#c)">
<rect width="512" height="512" fill="url(#s)"/><path d="M-20 330C90 270 130 380 250 350S420 250 540 300V540H-20z" fill="#1e1728" stroke="#ffdf80" stroke-width="10"/><path d="M-10 470C130 400 300 500 530 390" fill="none" stroke="#9b89f5" stroke-width="14"/>
<g transform="translate(256 256) scale(${esc}) translate(-256 -256)"><ellipse cx="256" cy="438" rx="64" ry="15" fill="#07131a" opacity=".55"/><path d="M256 436C196 360 112 300 112 212a144 144 0 0 1 288 0c0 88-84 148-144 224z" fill="#f976b0"/><g transform="translate(143 138) scale(3.55)" fill="#210a18">${carro}</g></g></g></svg>`;
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  for (const [n, t, e, r] of [['icone-192', 192, 1.1, 112], ['icone-512', 512, 1.1, 112], ['icone-512-maskable', 512, .92, 0], ['apple-touch-icon', 180, 1.04, 0]]) {
    await p.setViewportSize({ width: t, height: t }); await p.setContent('<body style="margin:0;background:transparent">' + svg(t, e, r));
    await p.screenshot({ path: path.join(__dirname, 'icones', n + '.png'), omitBackground: r > 0 });
  }
  await b.close();
})();
