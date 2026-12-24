/* Arte própria do app: ícones, ilustrações de categoria e o mapa esquemático.
   O contorno é inventado; só serve de fundo para as posições aproximadas. */
(function () {
  'use strict';
  const ICONES = {
    carro: '<path fill-rule="evenodd" d="M3 28c0-6 2-8 10-9l8-8c2-2 4-3 7-3h10c4 0 6 1 9 4l6 6c6 1 8 3 8 8v4h-6a7.5 7.5 0 0 0-15 0H25a7.5 7.5 0 0 0-15 0H3zM22 18h9v-6h-3c-2 0-3 .4-4 1.5zM35 18h13l-4-4c-1.5-1.5-3-2-5-2h-4z"/><circle cx="17.5" cy="31" r="5"/><circle cx="47.5" cy="31" r="5"/>',
    moto: '<path d="M22 19l14-1 4-5h-5V9h10l2 5-3 3 3 6-3.5 1.5-3-5-6 9H24l-6-6-7-1-2-4h9z"/><g fill="none" stroke="currentColor" stroke-width="4"><circle cx="14" cy="29" r="7"/><circle cx="50" cy="29" r="7"/></g>',
    barco: '<path d="M4 23h33l5-9h4l-3 9h18c-2 6-6 10-12 10H13C8 33 5 29 4 23zM18 21l4-8h13l-4 8z"/><path d="M4 38c4 0 4-2 8-2s4 2 8 2 4-2 8-2 4 2 8 2 4-2 8-2 4 2 8 2 4-2 8-2" fill="none" stroke="currentColor" stroke-width="2.5"/>',
    aviao: '<path d="M32 1c2.5 0 3.5 3 3.5 7v6L59 26v5l-23.5-6v7l6.5 4v3.5L32 37l-10 2.5V36l6.5-4v-7L5 31v-5l23.5-12V8c0-4 1-7 3.5-7z"/>',
    helicoptero: '<path d="M8 4h42v3.5H31V11c10 0 17 6 17 13 0 4-3 6-8 6H28c-5 0-8-3-10-8L6 18V9h4l2 5 10 1c1-2 3-3.5 5.5-4V7.5H8zM34 15v7h9c-1-4-4-7-9-7z" fill-rule="evenodd"/><path d="M20 36h28M28 30v6M40 30v6" fill="none" stroke="currentColor" stroke-width="3"/>',
    outro: '<path d="M14 4h34v4h-4l4 12h8c3 0 4 2 4 5v6h-6a6.5 6.5 0 0 0-13 0H25a6.5 6.5 0 0 0-13 0H5V20h11V8h-2zM20 8v10h12v5h11L39 8z" fill-rule="evenodd"/><circle cx="18.5" cy="32" r="4.5"/><circle cx="47.5" cy="32" r="4.5"/>'
  };
  const icone = c => `<svg class="ic" viewBox="0 0 64 42" fill="currentColor" aria-hidden="true">${ICONES[c] || ICONES.outro}</svg>`;
  const ilustra = c => {
    const agua = c === 'barco', ceu = c === 'aviao' || c === 'helicoptero';
    return `<svg class="ilustra cor-${c}" viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
<rect width="160" height="100" fill="#232c36"/><circle cx="116" cy="40" r="24" fill="currentColor" opacity=".16"/>
${ceu ? '<path d="M8 74c6-8 16-6 20 0 8-4 14 0 16 5H4zM112 22c5-6 13-5 16 0 6-3 11 0 13 4h-33z" fill="#3a4654"/>'
  : '<path d="M0 66l18-10 14 6 20-16 22 16 16-8 20 12 24-14 26 14v34H0z" fill="#2b3641"/>'}
<path d="M0 ${agua ? 60 : 68}h160v40H0z" fill="${agua ? '#17394a' : ceu ? 'none' : '#1a2129'}"/>
<svg x="36" y="${ceu ? 18 : 24}" width="88" height="58" viewBox="0 0 64 42" fill="currentColor">${ICONES[c] || ICONES.outro}</svg></svg>`;
  };

  /* ---------- mapa ---------- */
  let s = 7;
  const rnd = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const f = n => n.toFixed(1);
  const rugoso = (p, r, n) => {
    for (; n--;) {
      const q = [];
      p.forEach((a, i) => {
        const b = p[(i + 1) % p.length], dx = b[0] - a[0], dy = b[1] - a[1], d = (rnd() - .5) * r;
        q.push(a, [(a[0] + b[0]) / 2 - dy * d, (a[1] + b[1]) / 2 + dx * d]);
      });
      p = q;
    }
    return p;
  };
  const suave = p => {
    const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const i = m(p[p.length - 1], p[0]);
    return `M${f(i[0])} ${f(i[1])}` + p.map((a, k) => { const c = m(a, p[(k + 1) % p.length]); return `Q${f(a[0])} ${f(a[1])} ${f(c[0])} ${f(c[1])}`; }).join('') + 'Z';
  };
  const linha = p => {
    let d = `M${p[0][0]} ${p[0][1]}`;
    for (let i = 1; i < p.length - 1; i++) d += `Q${p[i][0]} ${p[i][1]} ${f((p[i][0] + p[i + 1][0]) / 2)} ${f((p[i][1] + p[i + 1][1]) / 2)}`;
    return d + `L${p[p.length - 1][0]} ${p[p.length - 1][1]}`;
  };
  const oval = (x, y, rx, ry, g = 0, n = 10) => Array.from({ length: n }, (_, i) => {
    const a = i / n * 2 * Math.PI, c = Math.cos(a) * rx, e = Math.sin(a) * ry;
    return [x + c * Math.cos(g) - e * Math.sin(g), y + c * Math.sin(g) + e * Math.cos(g)];
  });
  const dentro = (x, y, p) => {
    let r = false;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++)
      if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r;
    return r;
  };

  const terras = [
    rugoso([[285, 175], [350, 135], [430, 85], [540, 55], [650, 80], [745, 125], [810, 190], [815, 270], [788, 340], [808, 420], [800, 500], [782, 580], [778, 640], [792, 700], [782, 790], [700, 838], [610, 832], [520, 815], [455, 850], [400, 893], [325, 892], [278, 845], [290, 780], [265, 728], [190, 725], [160, 662], [185, 595], [262, 560], [302, 500], [285, 430], [225, 412], [165, 385], [158, 335], [205, 312], [268, 306], [290, 250]], .3, 3),
    ...[[222, 270, 34, 20, .2], [230, 785, 34, 22, -.4], [840, 645, 21, 74, .06], [838, 728, 26, 16, .2], [806, 632, 8, 12, 0], [597, 912, 64, 23, -.16], [690, 868, 26, 11, -.7], [500, 938, 26, 9, -.2], [440, 950, 20, 8, -.1], [385, 960, 22, 8, -.1], [325, 968, 28, 10, 0], [540, 960, 9, 5, 0]]
      .map(a => rugoso(oval(...a), .4, 2))
  ];
  const emTerra = (x, y) => terras.some(t => dentro(x, y, t));
  const terra = terras.map(suave).join('');

  const REGIOES = {
    'Mount Kalaga': { r: [oval(545, 140, 150, 82, 0, 12)], cor: '#5b6b52', rot: [545, 92] },
    'Port Gellhorn': { r: [[[150, 315], [300, 300], [318, 380], [290, 430], [220, 430], [140, 400]]], cor: '#6d5a48', rot: [245, 424] },
    'Ambrosia': { r: [[[430, 300], [600, 318], [662, 330], [690, 420], [830, 430], [820, 565], [690, 580], [590, 470], [440, 440]]], cor: '#6b6a3f', rot: [600, 430] },
    'Grassrivers': { r: [[[320, 610], [430, 560], [545, 600], [552, 740], [500, 840], [420, 910], [270, 905], [270, 790], [330, 720]]], cor: '#33665a', rot: [440, 745] },
    'Vice City': { r: [[[565, 615], [680, 598], [800, 575], [900, 550], [900, 760], [800, 812], [690, 820], [660, 725], [565, 705]]], cor: '#66507c', rot: [650, 726] },
    'Leonida Keys': { r: [[[290, 935], [560, 880], [680, 848], [730, 850], [720, 890], [560, 990], [280, 995]], oval(230, 785, 46, 34, 0, 8)], cor: '#3f7180', rot: [462, 908] }
  };
  Object.values(REGIOES).forEach(r => {
    const p = r.r.flat(), xs = p.map(a => a[0]), ys = p.map(a => a[1]);
    r.caixa = [Math.max(150, Math.min(...xs)), Math.min(...ys), Math.min(865, Math.max(...xs)), Math.min(985, Math.max(...ys))];
  });

  const lago = suave(rugoso(oval(632, 268, 56, 40, .3), .4, 2)) + suave(rugoso(oval(640, 148, 24, 13, .2), .4, 2));
  const rodovias = [
    [[730, 203], [726, 277], [734, 350], [742, 430], [728, 505], [722, 590], [732, 660], [728, 785], [692, 866], [640, 898], [597, 912], [500, 938], [440, 950], [385, 960], [325, 968]],
    [[350, 203], [318, 262], [280, 330], [230, 350], [296, 412], [326, 520], [272, 600], [230, 660]],
    [[230, 350], [350, 352], [440, 338], [529, 350], [640, 384], [734, 350]],
    [[230, 660], [350, 682], [470, 655], [596, 660], [732, 660], [838, 652]],
    [[529, 350], [502, 270], [470, 203], [470, 130]],
    [[350, 203], [410, 190], [470, 203], [600, 200], [730, 203]],
    [[350, 848], [430, 790], [596, 785], [728, 785]]
  ].map(linha).join('');
  const vicinais = [
    [[350, 848], [372, 770], [350, 682]], [[596, 785], [610, 720], [596, 660]], [[529, 350], [570, 430], [728, 505]],
    [[470, 130], [540, 115], [600, 120], [690, 150], [730, 203]], [[350, 352], [390, 450], [326, 520]], [[529, 350], [520, 480], [470, 560], [470, 655]],
    [[350, 203], [380, 260], [350, 352]], [[732, 660], [790, 712], [838, 728]], [[726, 277], [770, 300], [734, 350]], [[838, 590], [842, 652], [838, 728]],
    [[230, 660], [215, 700], [230, 785]], [[620, 566], [650, 620], [732, 660]], [[230, 270], [236, 310], [230, 350]]
  ].map(linha).join('');

  // cidades e vilas: quadras geradas por código
  let quadras = '', ruas = '';
  [[732, 662, 62, 78, .08], [838, 650, 17, 66, .06], [230, 658, 46, 42, .3], [232, 352, 48, 34, -.15], [529, 350, 40, 28, .1], [730, 505, 28, 22, 0], [596, 785, 28, 18, .2], [350, 848, 26, 17, -.2], [597, 912, 42, 13, -.16], [730, 203, 22, 15, .1], [470, 203, 20, 14, 0], [350, 203, 18, 13, -.3], [470, 130, 12, 10, 0], [734, 350, 26, 17, .1], [728, 785, 26, 18, 0], [838, 728, 17, 9, .2]].forEach(([x, y, rx, ry, g]) => {
    const p = 7.2;
    for (let a = -rx; a < rx; a += p) for (let b = -ry; b < ry; b += p) {
      if ((a / rx) ** 2 + (b / ry) ** 2 > 1 - rnd() * .35) continue;
      const px = x + a * Math.cos(g) - b * Math.sin(g), py = y + a * Math.sin(g) + b * Math.cos(g);
      if (!emTerra(px, py) || !emTerra(px + 6, py + 6)) continue;
      const w = 3 + rnd() * 2.6, h = 3 + rnd() * 2.6, c = Math.cos(g), e = Math.sin(g);
      quadras += `M${f(px)} ${f(py)}l${f(w * c)} ${f(w * e)}l${f(-h * e)} ${f(h * c)}l${f(-w * c)} ${f(-w * e)}z`;
    }
    ruas += suave(oval(x, y, rx, ry, g, 12));
  });
  const espalha = (n, x0, y0, x1, y1, fn) => { let d = ''; while (n--) { const x = x0 + rnd() * (x1 - x0), y = y0 + rnd() * (y1 - y0); if (emTerra(x, y) && emTerra(x + 8, y + 5)) d += fn(x, y); } return d; };
  const montes = espalha(46, 420, 75, 680, 215, (x, y) => { const h = 8 + rnd() * 13; return `M${f(x - h)} ${f(y)}L${f(x)} ${f(y - h * 1.25)}L${f(x + h)} ${f(y)}Z`; });
  const arv = (x, y) => { const r = 1.4 + rnd() * 1.6; return `M${f(x - r)} ${f(y)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0`; };
  const arvores = espalha(260, 290, 70, 800, 300, arv) + espalha(120, 300, 420, 700, 620, arv) + espalha(120, 300, 600, 560, 880, arv);
  const juncos = espalha(170, 290, 580, 555, 890, (x, y) => `M${f(x)} ${f(y)}h9M${f(x + 2)} ${f(y - 2.5)}h5`);
  const pocas = espalha(20, 330, 600, 545, 860, (x, y) => suave(oval(x, y, 5 + rnd() * 10, 3 + rnd() * 4, rnd(), 7)));
  let lavoura = '';
  for (let x = 445; x < 690; x += 21) for (let y = 385; y < 560; y += 16) if (rnd() < .5 && emTerra(x, y)) lavoura += `M${x} ${y}h18v13h-18zM${x + 4} ${y}v13M${x + 9} ${y}v13M${x + 14} ${y}v13`;
  let ondas = '';
  for (let i = 0; i < 90; i++) { const x = rnd() * 1000, y = rnd() * 1000; if (!emTerra(x, y) && !emTerra(x + 16, y) && !emTerra(x + 8, y - 12) && !emTerra(x + 8, y + 12)) ondas += `M${f(x)} ${f(y)}q4-4 8 0t8 0`; }
  let grade = '';
  for (let i = -10; i <= 20; i++) grade += `M${i * 100} -1000V2000M-1000 ${i * 100}H2000`;

  const mapa = () => `<defs><clipPath id="cl-terra"><path d="${terra}"/></clipPath></defs>
<g id="mundo">
<path d="${grade}" stroke="#7fc4d8" stroke-opacity=".08" fill="none" vector-effect="non-scaling-stroke"/>
<g fill="none" stroke="#2c7d92" stroke-linejoin="round"><path d="${terra}" stroke-width="54" opacity=".16"/><path d="${terra}" stroke-width="30" opacity=".2"/><path d="${terra}" stroke-width="12" opacity=".34"/></g>
<path class="n2" d="${ondas}" fill="none" stroke="#5fa9bd" stroke-opacity=".4" stroke-width="1.2"/>
<path d="${rodovias}" fill="none" stroke="#0b1b23" stroke-width="7" opacity=".5"/>
<path class="reg mar" data-r="Leonida Keys" d="${REGIOES['Leonida Keys'].r.map(suave).join('')}"/>
<path d="${terra}" fill="#34453f" stroke="#d9c999" stroke-width="2.5" stroke-linejoin="round"/>
<g clip-path="url(#cl-terra)">
${Object.entries(REGIOES).map(([n, r]) => `<path class="reg" data-r="${n}" d="${r.r.map(suave).join('')}" style="--c:${r.cor}"/>`).join('')}
<path d="${lavoura}" class="n2" fill="#8d8a4c" fill-opacity=".28" stroke="#c3bd72" stroke-opacity=".3" stroke-width=".7"/>
<path d="${pocas}" fill="#164050" opacity=".8"/><path d="${juncos}" stroke="#8fd0ae" stroke-opacity=".4" stroke-width="1.1"/>
<path d="${arvores}" class="n2" fill="#7fa678" fill-opacity=".45"/>
<path d="${montes}" fill="#77856a" stroke="#a9b596" stroke-opacity=".5" stroke-width=".8"/>
<path d="${lago}" fill="#12394a" stroke="#d9c999" stroke-opacity=".6" stroke-width="1.5"/>
<path d="${ruas}" fill="#c7ccd6" fill-opacity=".13"/>
</g>
<path class="n2" d="${vicinais}" fill="none" stroke="#c2ccc6" stroke-opacity=".55" stroke-width="1.8" stroke-dasharray="6 3"/>
<path d="${rodovias}" fill="none" stroke="#1d2624" stroke-width="5.5" stroke-linejoin="round"/><path d="${rodovias}" fill="none" stroke="#e3c477" stroke-width="2.8" stroke-linejoin="round"/>
<path class="n3" d="${quadras}" fill="#dfe5ee" fill-opacity=".42"/>
<circle id="area" r="60" fill="#d7f542" fill-opacity=".12" stroke="#d7f542" stroke-width="2" stroke-dasharray="7 6" vector-effect="non-scaling-stroke" style="display:none"/>
</g>`;
  window.ARTE = { icone, ilustra, mapa, REGIOES };
})();
