/* Editor de fotos do álbum. Tudo é calculado no aparelho: a foto nunca é enviada.
   A receita (st) guarda cada ajuste; a foto original não é alterada. */
(function () {
  'use strict';
  const PREVIA = 1100, FINAL = 2560, lim = (v, a, b) => Math.min(b, Math.max(a, v));
  // l luz, c contraste, h altas-luzes, s sombras, t saturação, q calor, f desbotado, v vinheta, g granulação, ss/sh cor nas sombras e nas luzes
  const FILTROS = {
    nenhum: ['Original', {}],
    vice: ['Vice', { c: .12, t: .22, ss: [.06, -.03, .13], sh: [.09, -.02, .03] }],
    por: ['Pôr do sol', { l: .03, q: .42, t: .15, ss: [.07, 0, .04], sh: [.07, .02, -.07] }],
    neon: ['Neon', { c: .3, t: .5, s: -.12, ss: [-.03, -.02, .13], sh: [.03, 0, .06], v: .3 }],
    praia: ['Praia', { l: .08, s: .25, t: .16, ss: [-.03, .05, .07], sh: [.05, .03, -.02] }],
    cinema: ['Cinema', { c: .2, t: -.12, ss: [-.05, .03, .06], sh: [.07, .02, -.06], v: .35 }],
    noite: ['Noite', { l: -.1, c: .14, t: -.05, q: -.35, ss: [-.03, 0, .09], v: .4 }],
    antiga: ['Antiga', { c: -.08, t: -.28, q: .3, f: .6, g: .35, ss: [.05, .01, .02], sh: [.03, .01, -.08], v: .25 }],
    pastel: ['Pastel', { l: .1, c: -.16, t: -.1, f: .45, ss: [.04, 0, .06] }],
    pb: ['Preto e branco', { c: .16, t: -1 }],
    noir: ['Noir', { c: .46, t: -1, s: -.2, v: .55, g: .3 }]
  };
  const AJUSTES = [['l', 'Luz'], ['c', 'Contraste'], ['h', 'Altas-luzes'], ['s', 'Sombras'], ['t', 'Saturação'], ['q', 'Calor'], ['n', 'Nitidez', 1], ['f', 'Desbotado', 1], ['v', 'Vinheta', 1], ['g', 'Granulação', 1]]; // 1 = só de zero para cima
  const VARINHA = 'M10.5 4l1.900 5.600L18 11.5l-5.600 1.900L10.5 19l-1.900-5.600L3 11.5l5.600-1.900zM18.5 3.5v4M16.5 5.5h4',
    ICO = { l: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400', c: 'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM12 3.5v17M12 8h7M12 12h8.5M12 16h7', h: 'M3.5 17.5h17M7.5 17.5a4.5 4.5 0 0 1 9 0M12 6v3M4.5 9.5l2.200 1.800M19.5 9.5l-2.200 1.800', s: 'M19.800 14.5A8.300 8.300 0 0 1 9.5 4.200a8.300 8.300 0 1 0 10.300 10.300z', t: 'M3.5 18a8.5 8.5 0 0 1 17 0M7 18a5 5 0 0 1 10 0M10.5 18a1.5 1.5 0 0 1 3 0', q: 'M14 14.300V5.5a2 2 0 0 0-4 0v8.800a4 4 0 1 0 4 0zM12 9.5v7', n: 'M12 4l8.5 15.5h-17zM12 4v15.5', f: 'M4 7h16M4 12h11M4 17h6', v: 'M3.5 5h17v14h-17zM12 8.5a5 3.5 0 1 0 0 7 5 3.5 0 0 0 0-7z', g: 'M6 6h.01M12 6h.01M18 6h.01M9 10h.01M15 10h.01M6 14h.01M12 14h.01M18 14h.01M9 18h.01M15 18h.01' };
  const PROPS = [['orig', 'Original', 0], ['1:1', '1:1', 1], ['4:5', '4:5', .8], ['9:16', '9:16', 9 / 16], ['16:9', '16:9', 16 / 9], ['3:2', '3:2', 1.5]];
  const CORES = [['#ffffff', 'Branco'], ['#0d0c1a', 'Preto'], ['#f976b0', 'Rosa'], ['#ffab84', 'Laranja'], ['#ffd23f', 'Amarelo'], ['#89f5e3', 'Turquesa'], ['#8f6bff', 'Roxo'], ['#ff4d5e', 'Vermelho']];
  const ESTILOS = [['forte', 'Forte'], ['contorno', 'Contorno'], ['faixa', 'Faixa'], ['neon', 'Neon'], ['serifa', 'Clássico']];
  const MOLD = { nenhuma: ['Nenhuma', [0, 0, 0, 0]], branca: ['Branca', [.045, .045, .045, .045]], preta: ['Preta', [.045, .045, .045, .045]], polaroid: ['Polaroid', [.05, .05, .19, .05]], sol: ['Pôr do sol', [.035, .035, .035, .035]], cinema: ['Cinema', [0, 0, 0, 0]] };
  const novo = () => ({ rot: 0, esp: false, prop: 'orig', zoom: 1, cx: .5, cy: .5, ang: 0, filtro: 'nenhum', forca: 1, aj: {}, textos: [], tracos: [], borra: [], mold: 'nenhuma' });
  const tela = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const dims = i => [i.naturalWidth || i.width, i.naturalHeight || i.height];

  /* ---- 1. corte ---- */
  function corte(img, st, max) {
    const [w, h] = dims(img), rw = st.rot % 2 ? h : w, rh = st.rot % 2 ? w : h, R = (PROPS.find(p => p[0] === st.prop) || PROPS[0])[2] || rw / rh;
    const w0 = Math.min(rw, rh * R), h0 = w0 / R, a = st.ang * Math.PI / 180, co = Math.abs(Math.cos(a)), se = Math.abs(Math.sin(a));
    const k = Math.max((w0 * co + h0 * se) / rw, (w0 * se + h0 * co) / rh, 1) * st.zoom, cw = w0 / k, ch = h0 / k; // endireitar aproxima só o bastante para não sobrar canto vazio
    const ex = (cw * co + ch * se) / 2 / rw, ey = (cw * se + ch * co) / 2 / rh;
    return { w, h, rw, rh, cw, ch, a, cx: lim(st.cx, Math.min(.5, ex), Math.max(.5, 1 - ex)), cy: lim(st.cy, Math.min(.5, ey), Math.max(.5, 1 - ey)), s: Math.min(1, max / Math.max(cw, ch)) };
  }
  function recorta(img, st, max) {
    const g = corte(img, st, max), c = tela(g.cw * g.s, g.ch * g.s), x = c.getContext('2d', { willReadFrequently: true });
    x.imageSmoothingQuality = 'high'; x.translate(c.width / 2, c.height / 2); x.scale(g.s, g.s); x.rotate(g.a); x.translate(-(g.cx - .5) * g.rw, -(g.cy - .5) * g.rh);
    if (st.esp) x.scale(-1, 1); x.rotate(st.rot * Math.PI / 2); x.drawImage(img, -g.w / 2, -g.h / 2, g.w, g.h);
    if (st.borra.length) esconde(img, st, g, c, x);
    return c;
  }
  /* borrar: preso à foto, e não ao enquadramento. Recortar, girar ou aproximar depois não descobre o que foi escondido.
     A imagem é reduzida a poucos blocos, e só eles são desenhados: o detalhe não vai na foto salva */
  const NIVEIS = [90, 64, 45, 32, 22, 15, 10], blocos = new WeakMap();
  function reduzida(img, n) { // a foto com n blocos no lado maior, pela média (metade de cada vez, para o Safari não pular pontos)
    let m = blocos.get(img); if (!m) blocos.set(img, m = {}); if (m[n]) return m[n];
    const [w, h] = dims(img), L = Math.max(w, h), em = (o, k) => { const c = tela(w * k / L, h * k / L), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(o, 0, 0, c.width, c.height); return c; };
    let k = Math.min(L, n * 16), c = em(img, k); while (k > n) { k = Math.max(n, k / 2); c = em(c, k); }
    return m[n] = c;
  }
  const nivel = (t, w, h) => { const q = 3 * Math.max(w, h) / (t.esp * Math.min(w, h)); return NIVEIS.find(n => n <= q) || NIVEIS[NIVEIS.length - 1]; }; // pincel mais largo, blocos maiores
  function esconde(img, st, g, c, x) {
    const grupos = new Map(); for (const t of st.borra) { const k = t.m + nivel(t, g.w, g.h); if (!grupos.has(k)) grupos.set(k, []); grupos.get(k).push(t); }
    const m = x.getTransform(), cam = tela(c.width, c.height), y = cam.getContext('2d');
    for (const [k, l] of grupos) {
      y.setTransform(1, 0, 0, 1, 0, 0); y.globalCompositeOperation = 'source-over'; y.clearRect(0, 0, cam.width, cam.height); y.setTransform(m); y.translate(-g.w / 2, -g.h / 2);
      risca(y, l.map(t => ({ cor: '#000', esp: t.esp, p: t.p })), g.w, g.h); y.globalCompositeOperation = 'source-in';
      let r = reduzida(img, +k.slice(1)); y.imageSmoothingEnabled = k[0] !== 'q'; y.imageSmoothingQuality = 'high';
      if (k[0] !== 'q') { const s = tela(r.width * 4, r.height * 4), z = s.getContext('2d'); z.imageSmoothingQuality = 'high'; z.drawImage(r, 0, 0, s.width, s.height); r = s; }
      y.drawImage(r, 0, 0, g.w, g.h);
      x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(cam, 0, 0); x.restore();
    }
  }
  // ponto do enquadramento (0 a 1) -> ponto da foto original (0 a 1)
  function naFoto(img, st, X, Y) {
    const g = corte(img, st, PREVIA), a = (X - .5) * g.cw, b = (Y - .5) * g.ch, c = Math.cos(g.a), s = Math.sin(g.a);
    let u = a * c + b * s + (g.cx - .5) * g.rw, v = b * c - a * s + (g.cy - .5) * g.rh; if (st.esp) u = -u;
    for (let i = 0; i < st.rot; i++) [u, v] = [v, -u];
    return [+(u / g.w + .5).toFixed(4), +(v / g.h + .5).toFixed(4)];
  }
  /* ---- 2. cor ---- */
  /* medidas da foto: o app não sabe o que aparece nela, só o quanto é clara, colorida, contrastada e amarelada */
  const medidas = new WeakMap(), so = v => lim(v, 0, 1);
  function mede(img) {
    let M = medidas.get(img); if (M) return M;
    const [w, h] = dims(img); let k = Math.max(w, h), c = img, W = w, H = h; while (k > 96) { k = Math.max(96, k / 2); const n = tela(w * k / Math.max(w, h), h * k / Math.max(w, h)), x = n.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, W, H, 0, 0, n.width, n.height); if (c !== img) c.width = 1; c = n; W = n.width; H = n.height; }
    if (c === img) { c = tela(w, h); c.getContext('2d', { willReadFrequently: true }).drawImage(img, 0, 0, w, h); }
    const d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height).data, L = [], n = d.length / 4; c.width = 1; let cor = 0, peso = 0, tom = 0, neutros = 0, estouro = 0;
    for (let i = 0; i < d.length; i += 4) {
      const R = d[i] / 255, G = d[i + 1] / 255, B = d[i + 2] / 255, l = .3 * R + .59 * G + .11 * B, a = Math.max(R, G, B), z = a ? (a - Math.min(R, G, B)) / a : 0; L.push(l);
      cor += z * l; peso += l; if (l > .97) estouro++; if (z < .3 && l > .15 && l < .9) { tom += (R - B) / l; neutros++; }
    }
    L.sort((a, b) => a - b); const q = p => L[Math.min(n - 1, Math.floor(p * n))];
    M = { meio: q(.5), esc: q(.1), vao: q(.98) - q(.02), sat: peso ? cor / peso : 0, tom: neutros > n * .15 ? tom / neutros : 0, estouro: estouro / n }; medidas.set(img, M); return M;
  }
  // botão Automático: corrige só o que falta nesta foto, e só até certo ponto (cena noturna continua noturna)
  function sugere(img) {
    const M = mede(img), a = {}, m = lim(M.meio, .03, .97), alvo = m + (.42 - m) * (m < .42 ? .55 : .5), poe = (k, v) => { v = Math.round(v * 100) / 100; if (Math.abs(v) >= .04) a[k] = v; };
    poe('l', lim(-Math.log2(Math.log(alvo) / Math.log(m)) / 1.1, -.5, .5)); poe('c', lim((.82 - M.vao) * .65, 0, .32) * (1 - .65 * Math.max(so((.32 - m) / .24), so((m - .58) / .27)))); // contraste forte desfaria o clareamento
    poe('h', M.estouro > .02 ? -lim(M.estouro * 3, .12, .35) : 0); poe('s', lim((.07 - M.esc) * 3, 0, .2));
    poe('t', M.sat < .04 ? 0 : M.sat < .32 ? (.32 - M.sat) * .9 : M.sat > .72 ? (.72 - M.sat) * .6 : 0); if (Math.abs(M.tom) > .06) poe('q', lim(-M.tom * 1.6, -.35, .35)); return a; // sem cor nenhuma = preto e branco de propósito
  }
  const AUTO = ['l', 'c', 'h', 's', 't', 'q'];
  // filtro na medida da foto: noite não vira breu, cor forte não estoura, foto apagada ganha mais
  function dose(f, M) {
    if (!M) return f; const esc = so((.32 - M.meio) / .24), cla = so((M.meio - .58) / .27), viva = so((M.sat - .42) / .35), sem = so((.3 - M.sat) / .25), duro = so((M.vao - .85) / .15), chapa = so((.6 - M.vao) / .35), g = { ...f };
    if (f.c > 0) g.c = f.c * (1 - .7 * esc) * (1 - .25 * duro) * (1 + .5 * chapa);
    if (f.s < 0) g.s = f.s * (1 - .8 * esc); if (f.l < 0) g.l = f.l * (1 - .8 * esc); if (f.l > 0) g.l = f.l * (1 - .7 * cla);
    if (f.c > 0 || f.l < 0) g.l = (g.l || 0) + (.12 + .3 * Math.max(0, f.c || 0)) * esc;
    if (f.v) g.v = f.v * (1 - .6 * esc); if (f.t > 0) g.t = f.t * (1 - .7 * viva) * (1 + .5 * sem);
    if (f.q) g.q = f.q * (1 - .6 * so(M.tom * Math.sign(f.q) / .3));
    if (f.ss) g.ss = f.ss.map(v => v * (1 - .35 * esc)); if (f.sh) g.sh = f.sh.map(v => v * (1 - .4 * cla));
    return g;
  }
  function receita(st, M) {
    const f = dose((FILTROS[st.filtro] || FILTROS.nenhum)[1], M), z = st.forca, p = {};
    for (const [k] of AJUSTES) p[k] = (st.aj[k] || 0) + (f[k] || 0) * z;
    p.t = Math.max(-1, p.t); p.ss = (f.ss || [0, 0, 0]).map(v => v * z); p.sh = (f.sh || [0, 0, 0]).map(v => v * z);
    return p;
  }
  const curva = (p, canal) => { // valor de entrada -> saída, um canal
    const l = new Float32Array(256), calor = [.13, .02, -.15][canal] * p.q;
    for (let i = 0; i < 256; i++) {
      let v = i / 255;
      v = Math.pow(v, Math.pow(2, -p.l * 1.1));
      v += p.s * 1.1 * v * (1 - v) * (1 - v) + p.h * 1.1 * v * v * (1 - v);
      v = p.c >= 0 ? v + p.c * 1.3 * (v - .5) * (1 - Math.abs(2 * v - 1) * .55) : .5 + (v - .5) * (1 + p.c * .75);
      v += calor * v * (1.6 - v) + p.ss[canal] * (1 - v) * (1 - v) + p.sh[canal] * v;
      if (p.f) v = v * (1 - .2 * p.f) + .11 * p.f;
      l[i] = lim(v, 0, 1) * 255;
    }
    return l;
  };
  function colore(c, p) {
    const W = c.width, H = c.height, x = c.getContext('2d', { willReadFrequently: true });
    if (!AJUSTES.some(([k]) => p[k]) && ![...p.ss, ...p.sh].some(Boolean)) return c;
    const im = x.getImageData(0, 0, W, H), d = im.data, R = curva(p, 0), G = curva(p, 1), B = curva(p, 2), sat = 1 + p.t, passo = Math.max(1, Math.round(Math.max(W, H) / 1000));
    if (p.n > 0) { // nitidez: realça o que difere dos vizinhos
      const o = new Uint8ClampedArray(d), k = p.n * .55, dl = passo * W * 4, dx = passo * 4;
      for (let y = passo; y < H - passo; y++) for (let i = (y * W + passo) * 4, f = (y * W + W - passo) * 4; i < f; i += 4) for (let j = i; j < i + 3; j++) d[j] = o[j] + k * (4 * o[j] - o[j - dx] - o[j + dx] - o[j - dl] - o[j + dl]);
    }
    const vin = p.v > 0, gr = p.g * 42, liso = !vin && !gr;
    for (let y = 0, i = 0; y < H; y++) {
      const ny = (y / H - .5) * 2, gy = (y / passo) | 0;
      for (let z = 0; z < W; z++, i += 4) {
        let r = R[d[i]], g = G[d[i + 1]], b = B[d[i + 2]];
        if (sat !== 1) { const m = .3 * r + .59 * g + .11 * b; r = m + (r - m) * sat; g = m + (g - m) * sat; b = m + (b - m) * sat; }
        if (!liso) {
          if (vin) { const nx = (z / W - .5) * 2, q = nx * nx + ny * ny, e = q > .35 ? 1 - p.v * Math.min(1, (q - .35) / 1.65) * .95 : 1; r *= e; g *= e; b *= e; }
          if (gr) { let n = Math.imul(((z / passo) | 0) + Math.imul(gy, 7919), 1103515245) ^ 0x5bd1e995; n = Math.imul(n ^ (n >>> 13), 1274126177); const e = (((n ^ (n >>> 16)) & 255) / 255 - .5) * gr; r += e; g += e; b += e; }
        }
        d[i] = r; d[i + 1] = g; d[i + 2] = b;
      }
    }
    x.putImageData(im, 0, 0);
    return c;
  }
  /* ---- 3. desenho, texto e moldura ---- */
  function fonte(e, t) { return e === 'serifa' ? `italic 700 ${t}px Georgia,"Times New Roman",serif` : `${e === 'neon' ? 700 : 900} ${t}px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif`; }
  function caixa(x, t, W, H) {
    let tam = t.tam * Math.min(W, H); x.font = fonte(t.est, tam);
    const l = t.t.split('\n'), mede = () => Math.max(...l.map(s => x.measureText(s).width), tam * .5); let w = mede();
    if (w > W * .92) { tam *= W * .92 / w; x.font = fonte(t.est, tam); w = mede(); } // texto comprido encolhe para caber na foto
    const a = tam * 1.16;
    return { l, tam, a, w, h: a * l.length, x: t.x * W, y: t.y * H };
  }
  function escreve(x, t, W, H) {
    if (!t.t.trim()) return;
    const b = caixa(x, t, W, H), escura = t.cor === '#0d0c1a'; x.save(); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    b.l.forEach((s, i) => {
      const y = b.y - b.h / 2 + b.a * (i + .5);
      if (t.est === 'faixa' && s.trim()) { const w = x.measureText(s).width + b.tam * .5; x.fillStyle = t.cor; x.fillRect(b.x - w / 2, y - b.a / 2, w, b.a + 1); x.fillStyle = ['#0d0c1a', '#8f6bff', '#ff4d5e'].includes(t.cor) ? '#fff' : '#0d0c1a'; x.fillText(s, b.x, y + b.tam * .03); return; }
      if (t.est === 'contorno') { x.strokeStyle = escura ? '#fff' : '#0d0c1a'; x.lineWidth = b.tam * .16; x.strokeText(s, b.x, y); }
      if (t.est === 'neon') { x.shadowColor = t.cor; for (const q of [.55, .28]) { x.shadowBlur = b.tam * q; x.fillStyle = t.cor; x.fillText(s, b.x, y); } x.shadowBlur = b.tam * .06; x.fillStyle = escura ? t.cor : '#fff'; x.fillText(s, b.x, y); return; }
      if (t.est !== 'contorno') { x.shadowColor = escura ? '#fff8' : '#000a'; x.shadowBlur = b.tam * .14; x.shadowOffsetY = b.tam * .03; }
      x.fillStyle = t.cor; x.fillText(s, b.x, y);
    });
    x.restore();
  }
  function risca(x, l, W, H) {
    const m = Math.min(W, H); x.save(); x.lineCap = x.lineJoin = 'round';
    for (const t of l) {
      const p = t.p; x.strokeStyle = x.fillStyle = t.cor; x.lineWidth = t.esp * m; x.beginPath();
      if (p.length < 4) { x.arc(p[0] * W, p[1] * H, x.lineWidth / 2, 0, 7); x.fill(); continue; }
      x.moveTo(p[0] * W, p[1] * H);
      for (let i = 2; i < p.length - 2; i += 2) x.quadraticCurveTo(p[i] * W, p[i + 1] * H, (p[i] + p[i + 2]) / 2 * W, (p[i + 1] + p[i + 3]) / 2 * H);
      x.lineTo(p[p.length - 2] * W, p[p.length - 1] * H); x.stroke();
    }
    x.restore();
  }
  function monta(foto, st, sel) { // devolve a tela final e onde a foto ficou nela
    const W = foto.width, H = foto.height, m = Math.min(W, H), [a, d, b, e] = (MOLD[st.mold] || MOLD.nenhuma)[1].map(v => Math.round(v * m)), c = tela(W + e + d, H + a + b), x = c.getContext('2d');
    if (a) {
      if (st.mold === 'sol') { const g = x.createLinearGradient(0, 0, c.width, c.height); g.addColorStop(0, '#f976b0'); g.addColorStop(.55, '#ffab84'); g.addColorStop(1, '#8f6bff'); x.fillStyle = g; } else x.fillStyle = st.mold === 'preta' ? '#0b0b10' : st.mold === 'polaroid' ? '#f7f3ea' : '#fff';
      x.fillRect(0, 0, c.width, c.height);
    }
    x.save(); x.translate(e, a); x.beginPath(); x.rect(0, 0, W, H); x.clip(); x.drawImage(foto, 0, 0);
    if (st.mold === 'cinema') { x.fillStyle = '#000'; const f = Math.round(H * .11); x.fillRect(0, 0, W, f); x.fillRect(0, H - f, W, f); }
    risca(x, st.tracos, W, H); x.restore();
    x.save(); x.translate(e, a); st.textos.forEach(t => escreve(x, t, W, H)); // o texto pode ocupar a borda da polaroid
    if (sel && sel.t.trim()) { const q = caixa(x, sel, W, H), z = q.tam * .3; x.strokeStyle = '#89f5e3'; x.lineWidth = Math.max(2, m / 300); x.setLineDash([m / 60, m / 80]); x.strokeRect(q.x - q.w / 2 - z, q.y - q.h / 2 - z / 2, q.w + 2 * z, q.h + z); }
    x.restore();
    return { c, e, a, W, H };
  }
  const gera = (img, st, max = FINAL) => monta(colore(recorta(img, st, max), receita(st, mede(img))), st).c;
  const jpeg = (c, q = .92) => new Promise((ok, no) => c.toBlob(b => { c.width = c.height = 1; b ? ok(b) : no(new Error('sem memória')); }, 'image/jpeg', q));

  /* ---- janela ---- */
  const FERR = [['filtros', 'Filtros', 'M12 4a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM8.500 10.500a5 5 0 1 0 4 8M15.500 10.500a5 5 0 1 1-4 8'], ['ajustes', 'Ajustes', 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4'], ['cortar', 'Cortar', 'M7 2.500V17h14.500M2.500 7H17v14.500'], ['texto', 'Texto', 'M5 7V5h14v2M12 5v14M9 19h6'], ['borrar', 'Borrar', 'M12 3.500s6 6.500 6 11a6 6 0 0 1-12 0c0-4.500 6-11 6-11zM9.500 14.500a2.500 2.500 0 0 0 2.500 2.500'], ['desenho', 'Desenho', 'M4 20l1-4.500L16.500 4 20 7.500 8.500 19zM14 6.500l3.500 3.500'], ['moldura', 'Moldura', 'M3.500 3.500h17v17h-17zM7.500 7.500h9v9h-9z']];
  const S = (d, c = '') => `<svg class="${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  let dlg = null;
  function Editor({ img, st: inicial, confirma, salva }) {
    if (dlg) dlg.remove();
    dlg = document.createElement('dialog'); dlg.id = 'editor'; dlg.className = 'editor'; dlg.setAttribute('aria-label', 'Editar foto');
    dlg.innerHTML = `<div class="ed-topo"><button type="button" class="bt" data-e="sai">Cancelar</button><div class="ed-hist"><button type="button" data-e="desfaz" aria-label="Desfazer">${S('M9 6L4 11l5 5M4.500 11H15a5 5 0 0 1 0 10h-3')}</button><button type="button" data-e="refaz" aria-label="Refazer">${S('M15 6l5 5-5 5M19.500 11H9a5 5 0 0 0 0 10h3')}</button><button type="button" data-e="compara" aria-label="Segure para ver a original">${S('M3.500 4.500h17v15h-17zM12 3v18M7 9v6')}</button></div><button type="button" class="bt forte" data-e="salva">Salvar</button></div>
<div class="ed-palco"><canvas role="img" aria-label="Prévia da foto"></canvas><i class="ed-ponta" aria-hidden="true"></i><p class="ed-dica" role="status"></p></div><div class="ed-painel"></div>
<div class="ed-ferr" role="group" aria-label="Ferramentas">${FERR.map(([k, n, d]) => `<button type="button" data-ferr="${k}" aria-label="${n}">${S(d)}<span>${n}</span></button>`).join('')}</div>`;
    document.body.appendChild(dlg);
    const $ = s => dlg.querySelector(s), cv = $('canvas'), cx = cv.getContext('2d'), palco = $('.ed-palco');
    let st = { ...novo(), ...JSON.parse(JSON.stringify(inicial || {})) }, ferr = 'filtros', aj = 'l', sel = -1, compara = false, ocupado = false, area = null;
    const pincel = { cor: '#f976b0', esp: .02, borr: .1, m: 'd' };
    const hist = [JSON.stringify(st)]; let pos = 0;
    const base = tela(...(([w, h]) => { const k = Math.min(1, 1600 / Math.max(w, h)); return [w * k, h * k]; })(dims(img))); base.getContext('2d').drawImage(img, 0, 0, base.width, base.height); // prévia leve
    let kc = '', kf = '', cort = null, foto = null, quadro = 0;
    function pinta() {
      quadro = 0; const v = compara ? { ...novo(), rot: st.rot, esp: st.esp, prop: st.prop, zoom: st.zoom, cx: st.cx, cy: st.cy, ang: st.ang } : st;
      const a = JSON.stringify([v.rot, v.esp, v.prop, v.zoom, v.cx, v.cy, v.ang, v.borra]), b = a + JSON.stringify([v.filtro, v.forca, v.aj]);
      const larga = c => { if (c) c.width = c.height = 1; }; // devolve já a memória: no iPhone ela é pouca
      if (a !== kc) { const z = cort; cort = recorta(base, v, PREVIA); kc = a; larga(z); }
      if (b !== kf) { larga(foto); foto = tela(cort.width, cort.height); foto.getContext('2d', { willReadFrequently: true }).drawImage(cort, 0, 0); colore(foto, receita(v, mede(img))); kf = b; }
      const velha = area && area.c; area = monta(foto, v, !compara && ferr === 'texto' ? st.textos[sel] : null);
      cv.width = area.c.width; cv.height = area.c.height; cx.drawImage(area.c, 0, 0); larga(velha);
      const fg = palco.clientWidth < 700 ? 0 : 48, k = Math.min((palco.clientWidth - fg) / cv.width, (palco.clientHeight - (fg || 16)) / cv.height); cv.style.width = cv.width * k + 'px'; cv.style.height = cv.height * k + 'px';
      if (ferr === 'cortar' && !compara) { cx.strokeStyle = '#ffffff80'; cx.lineWidth = Math.max(1, cv.width / 700); cx.beginPath(); for (const i of [1, 2]) { cx.moveTo(area.e + area.W * i / 3, area.a); cx.lineTo(area.e + area.W * i / 3, area.a + area.H); cx.moveTo(area.e, area.a + area.H * i / 3); cx.lineTo(area.e + area.W, area.a + area.H * i / 3); } cx.stroke(); }
    }
    const pede = () => { if (!quadro) quadro = requestAnimationFrame(pinta); };
    const mudado = () => hist[pos] !== hist[0];
    function botoes() { $('[data-e=desfaz]').disabled = !pos; $('[data-e=refaz]').disabled = pos >= hist.length - 1; }
    function guarda() { const j = JSON.stringify({ ...st, textos: st.textos.filter(t => t.t.trim()) }); if (j === hist[pos]) return; hist.length = pos + 1; hist.push(j); if (hist.length > 60) hist.splice(1, 1); pos = hist.length - 1; botoes(); }
    // texto digitado e ainda não confirmado entra no histórico; caixa vazia sai
    function fixa() { const t = st.textos[sel], vazia = t && !t.t.trim(); if (vazia) { st.textos.splice(sel, 1); sel = -1; } guarda(); if (vazia) painel(); return vazia; }
    function vai(d) { if (fixa() && d < 0) return; const n = pos + d; if (n < 0 || n >= hist.length) return; pos = n; st = JSON.parse(hist[pos]); if (sel >= st.textos.length) sel = -1; botoes(); painel(); pede(); }
    // --a e --b: trecho aceso da régua, do zero até o valor
    const faixa = (v, min, max) => { const q = x => (x - min) / (max - min), z = min < 0 ? q(0) : 0, n = q(v); return `--a:${Math.min(z, n).toFixed(3)};--b:${Math.max(z, n).toFixed(3)}`; };
    const regua = (id, nome, v, min, max, passo, txt) => `<label class="ed-reg${id === 'aj' || id === 'forca' ? ' ed-gr' : ''}" style="${faixa(v, min, max)}"><span>${nome}</span><input type="range" data-r="${id}" min="${min}" max="${max}" step="${passo}" value="${v}" aria-valuetext="${txt}"><output aria-hidden="true">${txt}</output></label>`;
    const cores = (v, id) => `<div class="ed-cores" role="group" aria-label="Cor">${CORES.map(([c, n]) => `<button type="button" data-cor="${id}" data-v="${c}" style="--c:${c}" aria-label="${n}" aria-pressed="${v === c}"></button>`).join('')}</div>`;
    const op = (k, v, n, ok) => `<button type="button" class="chip" data-op="${k}" data-v="${v}" aria-pressed="${ok}">${n}</button>`;
    const figuras = (o, l) => Object.entries(l).map(([k, [n]]) => `<button type="button" data-op="${o}" data-v="${k}" aria-pressed="${st[o] === k}"><span>${n}</span></button>`).join('');
    const autoOk = () => { const s = sugere(img); return Object.keys(s).length > 0 && AUTO.every(k => (st.aj[k] || 0) === (s[k] || 0)); };
    const botAuto = () => `<button type="button" class="${ferr === 'ajustes' ? 'ed-dial' : 'chip'}" data-e="auto" aria-pressed="${autoOk()}"><i>${S(VARINHA)}</i><span>Automático</span></button>`;
    const pct = v => String(Math.round(v * 100));
    let somePonta = 0;
    const ponta = v => { // tamanho real do pincel
      if (!area) return; const e = $('.ed-ponta'), d = v * Math.min(area.W, area.H) * cv.clientWidth / cv.width;
      e.style.cssText = `width:${d}px;height:${d}px;opacity:1;--c:${ferr === 'desenho' ? pincel.cor : '#ffffff40'}`; clearTimeout(somePonta); somePonta = setTimeout(() => { e.style.opacity = 0; }, 700);
    };
    // miniaturas: feitas uma vez, reaproveitadas, devolvidas ao fechar
    const minis = new Map(), miniatura = (b, chave, f) => {
      const k = b.dataset.op + b.dataset.v; let m = minis.get(k); if (!m) minis.set(k, m = { c: tela(132, 164) }); b.prepend(m.c);
      if (m.chave !== chave) { m.chave = chave; const x = m.c.getContext('2d', { willReadFrequently: true }); x.clearRect(0, 0, 132, 164); f(m.c, x, b.dataset.v); }
    };
    const cobre = (x, o, W, H) => { const k = Math.max(W / o.width, H / o.height); x.imageSmoothingQuality = 'high'; x.drawImage(o, (W - o.width * k) / 2, (H - o.height * k) / 2, o.width * k, o.height * k); };
    const usou = new Set(); // a dica some depois do primeiro toque na foto
    const DICA = { borrar: 'Passe o dedo no que quer esconder. A foto original continua no álbum sem o borrão.', cortar: 'Arraste a foto para enquadrar. Use dois dedos para aproximar.', desenho: 'Desenhe com o dedo na foto.', texto: 'Arraste o texto. Use dois dedos para mudar o tamanho.' };
    function painel() {
      const p = $('.ed-painel'), rol = p.querySelector('.ed-tira') ? p.querySelector('.ed-tira').scrollLeft : 0, mesmo = p.dataset.f === ferr, at = p.contains(document.activeElement) ? document.activeElement : null, fk = at && (at.dataset.r ? `[data-r="${at.dataset.r}"]` : at.dataset.v != null ? `[data-v="${CSS.escape(at.dataset.v)}"]` : at.dataset.aj ? `[data-aj="${at.dataset.aj}"]` : at.dataset.e ? `[data-e="${at.dataset.e}"]` : '');
      dlg.querySelectorAll('[data-ferr]').forEach(b => b.setAttribute('aria-pressed', b.dataset.ferr === ferr)); p.dataset.f = ferr;
      const t = st.textos[sel], A = AJUSTES.find(a => a[0] === aj);
      p.innerHTML = {
        filtros: () => `${st.filtro === 'nenhum' ? `<div class="ed-reg ed-nada">${botAuto()}</div>` : regua('forca', 'Intensidade', st.forca, 0, 1.3, .01, pct(st.forca))}<div class="ed-tira ed-filtros">${figuras('filtro', FILTROS)}</div>`,
        ajustes: () => `${regua('aj', A[1], st.aj[aj] || 0, A[2] ? 0 : -1, 1, .01, pct(st.aj[aj] || 0))}<div class="ed-tira">${botAuto()}${AJUSTES.map(([k, n]) => `<button type="button" class="ed-dial${st.aj[k] ? ' mexido' : ''}" data-aj="${k}" aria-pressed="${aj === k}"><i>${S(ICO[k])}<b>${pct(st.aj[k] || 0)}</b></i><span>${n}</span></button>`).join('')}</div>`,
        cortar: () => `${regua('ang', 'Endireitar', st.ang, -25, 25, .5, st.ang + '°')}${regua('zoom', 'Aproximar', st.zoom, 1, 4, .01, st.zoom.toFixed(1) + '×')}<div class="ed-tira"><button type="button" class="chip" data-e="gira">Girar</button><button type="button" class="chip" data-e="espelha">Espelhar</button>${PROPS.map(([k, n]) => op('prop', k, n, st.prop === k)).join('')}</div>`,
        texto: () => t ? `<div class="ed-txt"><textarea rows="1" maxlength="120" data-t aria-label="Texto" placeholder="Escreva aqui"></textarea><button type="button" class="bt" data-e="maistxt" aria-label="Adicionar outro texto">+</button><button type="button" class="bt" data-e="tiratxt">Apagar</button></div>${regua('tam', 'Tamanho', t.tam, .03, .4, .005, pct(t.tam))}${cores(t.cor, 'texto')}<div class="ed-tira">${ESTILOS.map(([k, n]) => op('est', k, n, t.est === k)).join('')}</div>` : `<button type="button" class="bt grande forte" data-e="maistxt">Adicionar texto</button>${st.textos.length ? '<p class="nota">Toque em um texto da foto para mudar.</p>' : ''}`,
        desenho: () => `${regua('esp', 'Espessura', pincel.esp, .004, .08, .002, pct(pincel.esp * 10))}${cores(pincel.cor, 'pincel')}<div class="ed-tira"><button type="button" class="chip" data-e="tirarisco"${st.tracos.length ? '' : ' disabled'}>Apagar último traço</button><button type="button" class="chip" data-e="tirariscos"${st.tracos.length ? '' : ' disabled'}>Apagar desenho</button></div>`,
        borrar: () => `${regua('borr', 'Tamanho', pincel.borr, .03, .3, .01, pct(pincel.borr))}<div class="ed-tira">${op('borm', 'd', 'Desfocar', pincel.m === 'd')}${op('borm', 'q', 'Quadradinhos', pincel.m === 'q')}<button type="button" class="chip" data-e="tiraborra"${st.borra.length ? '' : ' disabled'}>Apagar último</button><button type="button" class="chip" data-e="tiraborras"${st.borra.length ? '' : ' disabled'}>Apagar todos</button></div>`,
        moldura: () => `<div class="ed-tira ed-filtros">${figuras('mold', MOLD)}</div>`
      }[ferr]();
      if (ferr === 'texto' && t) p.querySelector('[data-t]').value = t.t; // por valor: o texto da pessoa não passa pela tradução
      const tira = p.querySelector('.ed-tira'); if (tira) { if (mesmo) tira.scrollLeft = rol; else { const a = tira.querySelector('[aria-pressed=true]:not([data-e=auto])'); if (a) { const x = a.getBoundingClientRect().left - tira.getBoundingClientRect().left + tira.scrollLeft; tira.scrollLeft = x + a.offsetWidth > tira.clientWidth ? x - 80 : 0; } } }
      const figs = p.querySelectorAll('.ed-filtros button');
      if (ferr === 'filtros') figs.forEach(b => miniatura(b, 'f', (c, x, v) => { cobre(x, base, 132, 164); colore(c, receita({ ...novo(), filtro: v }, mede(img))); }));
      if (ferr === 'moldura') { // com o corte, as cores e os borrões de agora
        cancelAnimationFrame(quadro); pinta(); const q = tela(104, 104); cobre(q.getContext('2d'), foto, 104, 104);
        figs.forEach(b => miniatura(b, kf, (c, x, v) => { const m = monta(q, { ...novo(), mold: v }).c, k = Math.min(116 / m.width, 140 / m.height); x.drawImage(m, (132 - m.width * k) / 2, (164 - m.height * k) / 2, m.width * k, m.height * k); m.width = m.height = 1; }));
        q.width = q.height = 1;
      }
      if (fk) { const e = p.querySelector(fk); if (e) e.focus({ preventScroll: true }); }
      $('.ed-dica').textContent = !usou.has(ferr) && (ferr !== 'texto' || st.textos.some(t => t.t.trim())) && DICA[ferr] || ''; pede();
    }
    const fecha = () => { cancelAnimationFrame(quadro); removeEventListener('resize', pede); dlg.close(); dlg.remove(); dlg = null; window.Editor.volta = null; clearTimeout(somePonta); for (const c of [base, cort, foto, area && area.c, ...[...minis.values()].map(m => m.c)]) if (c) c.width = c.height = 1; if (img.close) img.close(); dispatchEvent(new Event('camada')); };
    const sai = () => { if (ocupado) return; fixa(); mudado() ? confirma('As mudanças desta foto serão perdidas.', fecha, 'Sair sem salvar?', 'Sair') : fecha(); };
    const vira = f => st.tracos.forEach(t => { for (let i = 0; i < t.p.length; i += 2) [t.p[i], t.p[i + 1]] = f(t.p[i], t.p[i + 1]).map(v => +v.toFixed(4)); }); // o desenho acompanha a foto
    const ACAO = {
      sai, desfaz: () => vai(-1), refaz: () => vai(1), compara() { },
      auto() { // liga e desliga; o que a pessoa mexeu em nitidez, vinheta etc. fica
        const s = sugere(img), on = autoOk(); for (const k of AUTO) delete st.aj[k]; if (!on) Object.assign(st.aj, s); guarda(); painel(); if (!Object.keys(s).length) $('.ed-dica').textContent = 'Esta foto já está equilibrada.';
      },
      gira() { st.rot = (st.rot + (st.esp ? 3 : 1)) % 4; [st.cx, st.cy] = [1 - st.cy, st.cx]; vira((x, y) => [1 - y, x]); guarda(); painel(); }, espelha() { st.esp = !st.esp; st.cx = 1 - st.cx; st.ang = -st.ang || 0; vira((x, y) => [1 - x, y]); guarda(); painel(); },
      maistxt() { st.textos.push({ t: '', x: .5, y: st.textos.length % 2 ? .2 : .8, tam: .11, cor: '#ffffff', est: 'forte' }); sel = st.textos.length - 1; painel(); $('[data-t]').focus(); },
      tiratxt() { st.textos.splice(sel, 1); sel = -1; guarda(); painel(); },
      tiraborra() { st.borra.pop(); guarda(); painel(); }, tiraborras() { st.borra = []; guarda(); painel(); },
      tirarisco() { st.tracos.pop(); guarda(); painel(); }, tirariscos() { st.tracos = []; guarda(); painel(); },
      async salva() {
        if (ocupado) return; ocupado = true; const b = $('[data-e=salva]'); b.textContent = 'Salvando…'; b.disabled = true; $('.ed-dica').textContent = '';
        await new Promise(r => setTimeout(r, 40));
        try { st.textos = st.textos.filter(t => t.t.trim()); await salva(await jpeg(gera(img, st)), JSON.parse(JSON.stringify(st))); fecha(); } catch { ocupado = false; b.textContent = 'Salvar'; b.disabled = false; sel = -1; painel(); $('.ed-dica').textContent = 'Não deu para salvar. Pode faltar espaço no aparelho.'; }
      }
    };
    dlg.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || ocupado) return; const d = b.dataset;
      if (d.e) ACAO[d.e]();
      else if (d.ferr) { ferr = d.ferr; if (ferr !== 'texto') sel = -1; else if (st.textos.length) sel = st.textos.length - 1; painel(); }
      else if (d.aj) { aj = d.aj; painel(); }
      else if (d.cor) { if (d.cor === 'texto') { st.textos[sel].cor = d.v; guarda(); } else pincel.cor = d.v; painel(); }
      else if (d.op) { if (d.op === 'borm') pincel.m = d.v; else if (d.op === 'est') st.textos[sel].est = d.v; else { st[d.op] = d.v; if (d.op === 'filtro') st.forca = 1; if (d.op === 'prop') st.cx = st.cy = .5; } guarda(); painel(); }
    });
    dlg.addEventListener('input', e => {
      const t = e.target, k = t.dataset.r;
      if ('t' in t.dataset) { st.textos[sel].t = t.value; $('[data-e=desfaz]').disabled = false; pede(); return; } if (!k) return;
      let v = +t.value, s = pct(v); if (k === 'aj') { if (Math.abs(v) < .03) v = 0; st.aj[aj] = v; s = pct(v); const c = $(`[data-aj="${aj}"]`); c.classList.toggle('mexido', !!v); c.querySelector('b').textContent = s; } else if (k === 'tam') st.textos[sel].tam = v; else if (k === 'borr') pincel.borr = v; else if (k === 'esp') { pincel.esp = v; s = pct(v * 10); } else { if (k === 'ang' && Math.abs(v) < 1) v = 0; st[k] = v; if (k === 'ang') s = v + '°'; if (k === 'zoom') s = v.toFixed(1) + '×'; }
      t.nextElementSibling.textContent = s; t.setAttribute('aria-valuetext', s); t.parentNode.style.cssText = faixa(v, +t.min, +t.max); if (k === 'esp' || k === 'borr') ponta(v); pede();
    });
    dlg.addEventListener('change', e => { if (!['esp', 'borr'].includes(e.target.dataset.r)) { guarda(); if (e.target.dataset.r === 'aj') { const u = $('[data-e=auto]'); if (u) u.setAttribute('aria-pressed', autoOk()); } } });
    dlg.addEventListener('cancel', e => { e.preventDefault(); if (!ocupado) sai(); });
    { const b = $('[data-e=compara]'), poe = v => () => { if (compara !== v) { compara = v; pede(); } }; b.addEventListener('pointerdown', poe(true)); for (const n of ['pointerup', 'pointercancel', 'pointerleave', 'blur']) b.addEventListener(n, poe(false)); b.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') poe(true)(); }); b.addEventListener('keyup', poe(false)); b.addEventListener('contextmenu', e => e.preventDefault()); }
    /* gestos na foto */
    const dedos = new Map(); let traco = null, pega = null, fora = null, dist = 0, mexeu = false;
    const onde = e => { const r = cv.getBoundingClientRect(), k = cv.width / r.width; return [((e.clientX - r.left) * k - area.e) / area.W, ((e.clientY - r.top) * k - area.a) / area.H]; };
    const longe = () => { const [a, b] = [...dedos.values()]; return Math.hypot(a.x - b.x, a.y - b.y) || 1; };
    cv.addEventListener('touchstart', e => { if (e.cancelable) e.preventDefault(); }, { passive: false }); // um traço rápido não vira rolagem, que engoliria o toque seguinte
    cv.addEventListener('pointerdown', e => {
      if (ocupado || !area) return; e.preventDefault(); if (document.activeElement && document.activeElement.matches('textarea')) document.activeElement.blur();
      try { cv.setPointerCapture(e.pointerId); } catch { /* ponteiro já solto */ } dedos.set(e.pointerId, { x: e.clientX, y: e.clientY }); usou.add(ferr); $('.ed-dica').textContent = ''; const [x, y] = onde(e); mexeu = false;
      fora = null;
      if (dedos.size === 2) { dist = longe(); if (traco) { (traco.m ? st.borra : st.tracos).pop(); traco = null; pede(); } return; }
      if (ferr === 'desenho') { traco = { cor: pincel.cor, esp: pincel.esp, p: [+x.toFixed(4), +y.toFixed(4)] }; st.tracos.push(traco); pede(); }
      if (ferr === 'borrar') { const g = corte(base, st, PREVIA); traco = { m: pincel.m, esp: +(pincel.borr * Math.min(g.cw, g.ch) / Math.min(g.w, g.h)).toFixed(4), p: naFoto(base, st, x, y) }; st.borra.push(traco); pede(); }
      if (ferr === 'texto') {
        const c = area.c.getContext('2d'); let i = -1;
        st.textos.forEach((t, j) => { if (!t.t.trim()) return; const q = caixa(c, t, area.W, area.H), f = q.tam * .5; if (Math.abs(x * area.W - q.x) < q.w / 2 + f && Math.abs(y * area.H - q.y) < q.h / 2 + f) i = j; });
        if (i < 0) fora = [e.clientX, e.clientY]; // fora do texto: só desmarca se for um toque simples, porque pode vir o segundo dedo
        else { if (i !== sel) { sel = i; painel(); } pega = [x - st.textos[i].x, y - st.textos[i].y]; }
      }
    });
    cv.addEventListener('pointermove', e => {
      const a = dedos.get(e.pointerId); if (!a) return; const dx = e.clientX - a.x, dy = e.clientY - a.y; a.x = e.clientX; a.y = e.clientY; mexeu = true;
      if (dedos.size === 2) { const n = longe(), k = n / dist; dist = n; if (ferr === 'cortar') st.zoom = lim(st.zoom * k, 1, 4); else if (ferr === 'texto' && st.textos[sel]) st.textos[sel].tam = lim(st.textos[sel].tam * k, .03, .4); if (ferr !== 'cortar') { pede(); return; } }
      if (dedos.size > 2) return;
      if (ferr === 'cortar') {
        const g = corte(base, st, PREVIA), r = cv.getBoundingClientRect(), k = cv.width / r.width / g.s / dedos.size, X = dx * k, Y = dy * k, c = Math.cos(g.a), s = Math.sin(g.a);
        st.cx = g.cx - (X * c + Y * s) / g.rw; st.cy = g.cy - (Y * c - X * s) / g.rh; const z = corte(base, st, PREVIA); st.cx = z.cx; st.cy = z.cy; pede();
      } else if (traco) { for (const q of e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e]) { const [x, y] = traco.m ? naFoto(base, st, ...onde(q)) : onde(q), p = traco.p, n = p.length; if (Math.hypot(x - p[n - 2], y - p[n - 1]) > .004) p.push(+x.toFixed(4), +y.toFixed(4)); } pede(); }
      else if (pega && st.textos[sel]) { const [x, y] = onde(e), t = st.textos[sel]; t.x = lim(x - pega[0], 0, 1); t.y = lim(y - pega[1], 0, 1.15); if (Math.abs(t.x - .5) < .02) t.x = .5; pede(); }
    });
    const solta = e => { if (!dedos.delete(e.pointerId)) return; if (dedos.size) return; const redes = traco || mexeu; traco = pega = null; if (fora && sel >= 0 && Math.hypot(e.clientX - fora[0], e.clientY - fora[1]) < 10) { sel = -1; painel(); } fora = null; if (redes) { guarda(); painel(); } };
    cv.addEventListener('pointerup', solta); cv.addEventListener('pointercancel', solta);
    addEventListener('resize', pede);
    dlg.showModal(); botoes(); painel(); $('[data-ferr=filtros]').focus({ preventScroll: true });
    window.Editor.volta = sai; dispatchEvent(new Event('camada'));
  }
  window.Editor = Editor; window.Editor.gera = gera; window.Editor.novo = novo; window.Editor.jpeg = jpeg; window.Editor.sugere = sugere; window.Editor.mede = mede;
})();
