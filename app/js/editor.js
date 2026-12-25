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
  const PROPS = [['orig', 'Original', 0], ['1:1', '1:1', 1], ['4:5', '4:5', .8], ['9:16', '9:16', 9 / 16], ['16:9', '16:9', 16 / 9], ['3:2', '3:2', 1.5]];
  const CORES = [['#ffffff', 'Branco'], ['#0d0c1a', 'Preto'], ['#f976b0', 'Rosa'], ['#ffab84', 'Laranja'], ['#ffd23f', 'Amarelo'], ['#89f5e3', 'Turquesa'], ['#8f6bff', 'Roxo'], ['#ff4d5e', 'Vermelho']];
  const CORLUZ = [...CORES.filter(c => c[1] !== 'Preto'), ['#3d7bff', 'Azul']], TIPOLUZ = [['b', 'Brilho'], ['e', 'Estrela'], ['s', 'Suave']], MODOFOCO = [['', 'Nenhum'], ['c', 'Círculo'], ['f', 'Faixa'], ['p', 'Pintar']];
  const ESTILOS = [['forte', 'Forte'], ['contorno', 'Contorno'], ['faixa', 'Faixa'], ['neon', 'Neon'], ['serifa', 'Clássico']];
  const MOLD = { nenhuma: ['Nenhuma', [0, 0, 0, 0]], branca: ['Branca', [.045, .045, .045, .045]], preta: ['Preta', [.045, .045, .045, .045]], polaroid: ['Polaroid', [.05, .05, .19, .05]], sol: ['Pôr do sol', [.035, .035, .035, .035]], cinema: ['Cinema', [0, 0, 0, 0]] };
  const novo = () => ({ rot: 0, esp: false, prop: 'orig', zoom: 1, cx: .5, cy: .5, ang: 0, filtro: 'nenhum', forca: 1, aj: {}, textos: [], tracos: [], borra: [], luzes: [], foco: null, mold: 'nenhuma' });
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
  // ponto da foto original (0 a 1) -> ponto do enquadramento (0 a 1)
  function noQuadro(img, st, x, y) {
    const g = corte(img, st, PREVIA); let u = (x - .5) * g.w, v = (y - .5) * g.h;
    for (let i = 0; i < st.rot; i++) [u, v] = [-v, u];
    if (st.esp) u = -u; u -= (g.cx - .5) * g.rw; v -= (g.cy - .5) * g.rh; const c = Math.cos(g.a), s = Math.sin(g.a);
    return [(u * c - v * s) / g.cw + .5, (u * s + v * c) / g.ch + .5];
  }
  // desenha em pontos da foto original numa tela que mostra só o enquadramento
  function encaixa(x, g, st) {
    const W = x.canvas.width, H = x.canvas.height, k = W / g.cw; x.setTransform(1, 0, 0, 1, 0, 0);
    x.translate(W / 2, H / 2); x.scale(k, H / g.ch); x.rotate(g.a); x.translate(-(g.cx - .5) * g.rw, -(g.cy - .5) * g.rh); if (st.esp) x.scale(-1, 1); x.rotate(st.rot * Math.PI / 2); x.translate(-g.w / 2, -g.h / 2);
  }
  /* ---- foco: o fundo sai desfocado, como numa câmera de verdade. O app não sabe o que está longe: quem escolhe o que fica nítido é a pessoa ---- */
  const LADO = 560, sopros = new WeakMap();
  function media(f, w, h, r) { // três médias móveis seguidas, quase uma gaussiana; 4 canais, o último é o peso
    const t = new Float32Array(f.length);
    const passa = (a, b, n, m, dn, dm) => { const q = 1 / (2 * r + 1); for (let j = 0; j < m; j++) for (let c = 0; c < 4; c++) { const o = j * dm + c; let s = a[o] * (r + 1); for (let i = 1; i <= r; i++) s += a[o + Math.min(i, n - 1) * dn]; for (let i = 0; i < n; i++) { b[o + i * dn] = s * q; s += a[o + Math.min(i + r + 1, n - 1) * dn] - a[o + Math.max(i - r, 0) * dn]; } } };
    for (let i = 0; i < 3; i++) { passa(f, t, w, h, 4, w * 4); passa(t, f, h, w, w * 4, 4); }
  }
  function sopro(c, r, fora) { // cópia desfocada. "fora" = quanto cada ponto é da pessoa pintada: ela não mancha o fundo
    let g = sopros.get(c); if (!g) sopros.set(c, g = {}); if (!fora && g[r]) return g[r];
    let k = Math.max(c.width, c.height), m = c; const alvo = Math.min(k, LADO), W = c.width * alvo / k, H = c.height * alvo / k;
    while (k > alvo) { k = Math.max(alvo, k / 2); const n = tela(k === alvo ? W : m.width / 2, k === alvo ? H : m.height / 2), x = n.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(m, 0, 0, n.width, n.height); m = n; }
    const w = m.width, h = m.height, d = m.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h), a = d.data, f = new Float32Array(a.length);
    for (let i = 0; i < a.length; i += 4) { const l = (.3 * a[i] + .59 * a[i + 1] + .11 * a[i + 2]) / 255, p = (1 + 3 * l * l * l) * (fora ? Math.max(.0005, 1 - fora[i + 3] / 255) : 1); f[i] = a[i] * p; f[i + 1] = a[i + 1] * p; f[i + 2] = a[i + 2] * p; f[i + 3] = p; } // luz forte pesa mais, e abre como numa lente
    media(f, w, h, r); for (let i = 0; i < a.length; i += 4) { const p = f[i + 3]; a[i] = f[i] / p; a[i + 1] = f[i + 1] / p; a[i + 2] = f[i + 2] / p; }
    const n = tela(w, h); n.getContext('2d').putImageData(d, 0, 0); if (!fora) g[r] = n; return n;
  }
  const temFoco = F => F && (F.m !== 'p' || F.p.length);
  function foca(c, st, g) {
    const F = st.foco; if (!temFoco(F)) return c;
    const s = tela(c.width, c.height), x = s.getContext('2d', { willReadFrequently: true }), cam = tela(c.width, c.height), y = cam.getContext('2d'), R = Math.round(1 + Math.pow(F.q, 1.5) * 16), m = Math.min(g.w, g.h); x.imageSmoothingQuality = y.imageSmoothingQuality = 'high';
    if (F.m === 'p') {
      const k = Math.min(1, LADO / Math.max(c.width, c.height)), q = tela(c.width * k, c.height * k), z = q.getContext('2d', { willReadFrequently: true }); encaixa(z, g, st); risca(z, F.p.map(t => ({ cor: '#000', esp: t.esp, p: t.p })), g.w, g.h);
      const d = z.getImageData(0, 0, q.width, q.height), f = Float32Array.from(d.data); media(f, q.width, q.height, 1); for (let i = 3; i < f.length; i += 4) d.data[i] = f[i]; // beirada macia
      z.putImageData(d, 0, 0); x.drawImage(sopro(c, R, d.data), 0, 0, s.width, s.height);
      y.drawImage(q, 0, 0, s.width, s.height); y.globalCompositeOperation = 'source-in'; y.drawImage(c, 0, 0); x.drawImage(cam, 0, 0);
    } else {
      x.drawImage(c, 0, 0); const X = F.x * g.w, Y = F.y * g.h, r = F.r * m;
      for (const [b, a, z] of [[Math.max(1, Math.round(R * .35)), .8, 1.3], [R, 1.1, 2]]) { // primeiro um desfoque leve, depois o forte: a passagem é gradual
        y.globalCompositeOperation = 'source-over'; y.setTransform(1, 0, 0, 1, 0, 0); y.clearRect(0, 0, s.width, s.height); encaixa(y, g, st);
        const n = [Math.sin(F.a || 0), -Math.cos(F.a || 0)], G = F.m === 'c' ? y.createRadialGradient(X, Y, 0, X, Y, r * z) : y.createLinearGradient(X - n[0] * r * z, Y - n[1] * r * z, X + n[0] * r * z, Y + n[1] * r * z);
        for (let i = 0; i <= 6; i++) { const t = i / 6, v = `rgba(0,0,0,${(t * t * (3 - 2 * t)).toFixed(3)})`, o = (a + (z - a) * t) / z; if (F.m === 'c') G.addColorStop(o, v); else { G.addColorStop(.5 + o / 2, v); G.addColorStop(.5 - o / 2, v); } }
        y.fillStyle = G; const L = 4 * Math.max(g.w, g.h); y.fillRect(-L, -L, 2 * L + g.w, 2 * L + g.h);
        y.setTransform(1, 0, 0, 1, 0, 0); y.globalCompositeOperation = 'source-in'; y.drawImage(sopro(c, b), 0, 0, s.width, s.height); x.drawImage(cam, 0, 0);
      }
    }
    cam.width = 1; return s;
  }
  /* ---- luzes: presas à foto. Primeiro clareiam o que existe em volta (o preto continua preto), depois vem o brilho ---- */
  function ilumina(c, st, g) {
    if (!st.luzes.length) return c;
    const x = c.getContext('2d', { willReadFrequently: true }), m = Math.min(g.w, g.h); x.save(); encaixa(x, g, st);
    for (const l of st.luzes) {
      const X = l.x * g.w, Y = l.y * g.h, R = l.r * m, hx = v => Math.round(lim(v, 0, 1) * 255).toString(16).padStart(2, '0');
      const mancha = (op, raio, cor, forca, e = 2, gira, fino = 1) => { // e = quanto a luz cai com a distância
        x.save(); x.translate(X, Y); if (gira) x.rotate(gira); x.scale(1, fino); x.globalCompositeOperation = op; const G = x.createRadialGradient(0, 0, 0, 0, 0, raio);
        for (let i = 0; i <= 10; i++) G.addColorStop(i / 10, cor + hx(forca * Math.pow(1 - i / 10, e))); x.fillStyle = G; x.fillRect(-raio, -raio, 2 * raio, 2 * raio); x.restore();
      };
      mancha('color-dodge', R * 2.2, l.cor, .55 * l.q, 1.6);
      if (l.t === 's') { mancha('screen', R * 1.8, l.cor, .55 * l.q, 1.7); continue; }
      mancha('screen', R, l.cor, .85 * l.q, 2.4); mancha('screen', R * .3, l.cor, l.q, 1.6);
      if (l.t === 'e') for (const [a, t, f] of [[0, 1.5, .022], [Math.PI / 2, 1.5, .022], [Math.PI / 4, .6, .035], [-Math.PI / 4, .6, .035]]) { mancha('screen', R * t, l.cor, l.q, 1.3, a || 1e-6, f); mancha('screen', R * t * .6, '#ffffff', l.q, 1.5, a || 1e-6, f * .7); }
      mancha('screen', R * .13, '#ffffff', l.q * 1.3, 1);
    }
    x.restore(); return c;
  }
  /* ---- 2. cor ---- */
  function receita(st) {
    const f = (FILTROS[st.filtro] || FILTROS.nenhum)[1], z = st.forca, p = {};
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
  const gera = (img, st, max = FINAL) => { const g = corte(img, st, max); return monta(ilumina(colore(foca(recorta(img, st, max), st, g), receita(st)), st, g), st).c; }; // o foco vem antes da cor, e a luz depois: ela continua colorida no preto e branco
  const jpeg = (c, q = .92) => new Promise((ok, no) => c.toBlob(b => { c.width = c.height = 1; b ? ok(b) : no(new Error('sem memória')); }, 'image/jpeg', q));

  /* ---- janela ---- */
  const FERR = [['filtros', 'Filtros', 'M12 4a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM8.500 10.500a5 5 0 1 0 4 8M15.500 10.500a5 5 0 1 1-4 8'], ['ajustes', 'Ajustes', 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4'], ['cortar', 'Cortar', 'M7 2.500V17h14.500M2.500 7H17v14.500'], ['luzes', 'Luzes', 'M12 8.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7zM12 2.500v2.500M12 19v2.500M2.500 12H5M19 12h2.500M5.300 5.300L7 7M17 17l1.700 1.700M18.700 5.300L17 7M7 17l-1.700 1.700'], ['foco', 'Foco', 'M3.500 8V3.500H8M16 3.500h4.500V8M20.500 16v4.500H16M8 20.500H3.500V16M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z'], ['texto', 'Texto', 'M5 7V5h14v2M12 5v14M9 19h6'], ['borrar', 'Borrar', 'M12 3.500s6 6.500 6 11a6 6 0 0 1-12 0c0-4.500 6-11 6-11zM9.500 14.500a2.500 2.500 0 0 0 2.500 2.500'], ['desenho', 'Desenho', 'M4 20l1-4.500L16.500 4 20 7.500 8.500 19zM14 6.500l3.500 3.500'], ['moldura', 'Moldura', 'M3.500 3.500h17v17h-17zM7.500 7.500h9v9h-9z']];
  const S = (d, c = '') => `<svg class="${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  let dlg = null;
  function Editor({ img, st: inicial, confirma, salva }) {
    if (dlg) dlg.remove();
    dlg = document.createElement('dialog'); dlg.id = 'editor'; dlg.className = 'editor'; dlg.setAttribute('aria-label', 'Editar foto');
    dlg.innerHTML = `<div class="ed-topo"><button type="button" class="bt" data-e="sai">Cancelar</button><div class="ed-hist"><button type="button" data-e="desfaz" aria-label="Desfazer">${S('M9 6L4 11l5 5M4.500 11H15a5 5 0 0 1 0 10h-3')}</button><button type="button" data-e="refaz" aria-label="Refazer">${S('M15 6l5 5-5 5M19.500 11H9a5 5 0 0 0 0 10h3')}</button><button type="button" data-e="compara" aria-label="Segure para ver a original">${S('M3.500 4.500h17v15h-17zM12 3v18M7 9v6')}</button></div><button type="button" class="bt forte" data-e="salva">Salvar</button></div>
<div class="ed-palco"><canvas role="img" aria-label="Prévia da foto"></canvas><p class="ed-dica" role="status"></p></div><div class="ed-painel"></div>
<div class="ed-ferr" role="group" aria-label="Ferramentas">${FERR.map(([k, n, d]) => `<button type="button" data-ferr="${k}">${S(d)}<span>${n}</span></button>`).join('')}</div>`;
    document.body.appendChild(dlg);
    const $ = s => dlg.querySelector(s), cv = $('canvas'), cx = cv.getContext('2d'), palco = $('.ed-palco');
    let st = { ...novo(), ...JSON.parse(JSON.stringify(inicial || {})) }, ferr = 'filtros', aj = 'l', sel = -1, compara = false, ocupado = false, area = null;
    const pincel = { cor: '#f976b0', esp: .02, borr: .1, m: 'd', luz: '#ffab84', lt: 'b', foc: .12 };
    const hist = [JSON.stringify(st)]; let pos = 0;
    const base = tela(...(([w, h]) => { const k = Math.min(1, 1600 / Math.max(w, h)); return [w * k, h * k]; })(dims(img))); base.getContext('2d').drawImage(img, 0, 0, base.width, base.height); // prévia leve
    let kc = '', kd = '', kf = '', kl = '', cort = null, nitida = null, foto = null, acesa = null, quadro = 0;
    function pinta() {
      quadro = 0; const v = compara ? { ...novo(), rot: st.rot, esp: st.esp, prop: st.prop, zoom: st.zoom, cx: st.cx, cy: st.cy, ang: st.ang } : st;
      const a = JSON.stringify([v.rot, v.esp, v.prop, v.zoom, v.cx, v.cy, v.ang, v.borra]), o = a + JSON.stringify(v.foco), b = o + JSON.stringify([v.filtro, v.forca, v.aj]), u = b + JSON.stringify(v.luzes), g = corte(base, v, PREVIA);
      if (a !== kc) { cort = recorta(base, v, PREVIA); kc = a; }
      if (o !== kd) { nitida = foca(cort, v, g); kd = o; }
      if (b !== kf) { foto = tela(cort.width, cort.height); foto.getContext('2d', { willReadFrequently: true }).drawImage(nitida, 0, 0); colore(foto, receita(v)); kf = b; }
      if (u !== kl) { if (v.luzes.length) { acesa = tela(foto.width, foto.height); acesa.getContext('2d', { willReadFrequently: true }).drawImage(foto, 0, 0); ilumina(acesa, v, g); } else acesa = foto; kl = u; }
      area = monta(acesa, v, !compara && ferr === 'texto' ? st.textos[sel] : null);
      cv.width = area.c.width; cv.height = area.c.height; cx.drawImage(area.c, 0, 0);
      const k = Math.min((palco.clientWidth - 16) / cv.width, (palco.clientHeight - 16) / cv.height); cv.style.width = cv.width * k + 'px'; cv.style.height = cv.height * k + 'px';
      if (ferr === 'cortar' && !compara) { cx.strokeStyle = '#ffffff80'; cx.lineWidth = Math.max(1, cv.width / 700); cx.beginPath(); for (const i of [1, 2]) { cx.moveTo(area.e + area.W * i / 3, area.a); cx.lineTo(area.e + area.W * i / 3, area.a + area.H); cx.moveTo(area.e, area.a + area.H * i / 3); cx.lineTo(area.e + area.W, area.a + area.H * i / 3); } cx.stroke(); }
      if (!compara && (ferr === 'luzes' || ferr === 'foco')) { // guias: só na tela, nunca na foto salva
        const risco = (f, forte) => { cx.beginPath(); f(); cx.strokeStyle = '#0009'; cx.lineWidth = 4 / k; cx.stroke(); cx.strokeStyle = forte ? '#fff' : '#ffffffb0'; cx.lineWidth = 2 / k; cx.stroke(); }, F = v.foco; cx.save(); cx.beginPath(); cx.rect(area.e, area.a, area.W, area.H); cx.clip();
        if (ferr === 'luzes') v.luzes.forEach((l, i) => { const [X, Y] = noQuadro(base, v, l.x, l.y); risco(() => cx.arc(area.e + X * area.W, area.a + Y * area.H, (i === sel ? 17 : 11) / k, 0, 7), i === sel); });
        else if (F && F.m !== 'p' && !traco) {
          const [X, Y] = noQuadro(base, v, F.x, F.y), x = area.e + X * area.W, y = area.a + Y * area.H, r = F.r * Math.min(g.w, g.h) * area.W / g.cw; cx.setLineDash([7 / k, 6 / k]);
          if (F.m === 'c') risco(() => cx.arc(x, y, r, 0, 7)); else { const [X2, Y2] = noQuadro(base, v, F.x + Math.cos(F.a) * .1 / g.w * g.h, F.y + Math.sin(F.a) * .1), a = Math.atan2((Y2 - Y) * area.H, (X2 - X) * area.W); cx.translate(x, y); cx.rotate(a); const L = area.W + area.H; for (const s of [-r, r]) risco(() => { cx.moveTo(-L, s); cx.lineTo(L, s); }); }
        }
        cx.restore();
      }
    }
    const escala = () => { const g = corte(base, st, PREVIA); return Math.min(g.cw, g.ch) / Math.min(g.w, g.h); }; // tamanho na tela -> tamanho na foto
    function poeFoco(m, x = .5, y = .5) { // a faixa nasce deitada na tela, mesmo com a foto girada
      const g = corte(base, st, PREVIA), a = naFoto(base, st, x, y), b = naFoto(base, st, x + .2, y), F = st.foco || {};
      st.foco = { m, x: a[0], y: a[1], r: F.r || +((m === 'f' ? .16 : .3) * escala()).toFixed(4), q: F.q == null ? .35 : F.q, a: +Math.atan2((b[1] - a[1]) * g.h, (b[0] - a[0]) * g.w).toFixed(4), p: F.p || [] };
    }
    const poeLuz = (x, y) => { if (st.luzes.length > 11) return; const [X, Y] = naFoto(base, st, x, y); st.luzes.push({ x: X, y: Y, r: +(.35 * escala()).toFixed(4), q: .55, cor: pincel.luz, t: pincel.lt }); sel = st.luzes.length - 1; };
    const pede = () => { if (!quadro) quadro = requestAnimationFrame(pinta); };
    const mudado = () => hist[pos] !== hist[0];
    function botoes() { $('[data-e=desfaz]').disabled = !pos; $('[data-e=refaz]').disabled = pos >= hist.length - 1; }
    function guarda() { const j = JSON.stringify(st); if (j === hist[pos]) return; hist.length = pos + 1; hist.push(j); if (hist.length > 60) hist.splice(1, 1); pos = hist.length - 1; botoes(); }
    function vai(d) { const n = pos + d; if (n < 0 || n >= hist.length) return; pos = n; st = JSON.parse(hist[pos]); if (sel >= (ferr === 'luzes' ? st.luzes : st.textos).length) sel = -1; botoes(); painel(); pede(); }
    const regua = (id, nome, v, min, max, passo, txt) => `<label class="ed-reg"><span>${nome}</span><input type="range" data-r="${id}" min="${min}" max="${max}" step="${passo}" value="${v}"><output>${txt}</output></label>`;
    const cores = (v, id, lista = CORES) => `<div class="ed-cores" role="group" aria-label="Cor">${lista.map(([c, n]) => `<button type="button" data-cor="${id}" data-v="${c}" style="--c:${c}" aria-label="${n}" aria-pressed="${v === c}"></button>`).join('')}</div>`;
    const op = (k, v, n, ok) => `<button type="button" class="chip" data-op="${k}" data-v="${v}" aria-pressed="${ok}">${n}</button>`;
    const pct = v => String(Math.round(v * 100));
    const DICA = { luzes: 'Toque na foto para pôr uma luz. Arraste para mover.', foco: 'Toque no que deve ficar nítido. O resto fica desfocado.', focop: 'Pinte a pessoa ou o carro com o dedo. O resto fica desfocado.', borrar: 'Passe o dedo no que quer esconder. A foto original continua no álbum sem o borrão.', cortar: 'Arraste a foto para enquadrar. Use dois dedos para aproximar.', desenho: 'Desenhe com o dedo na foto.', texto: 'Arraste o texto. Use dois dedos para mudar o tamanho.' };
    function painel() {
      const p = $('.ed-painel'), rol = p.querySelector('.ed-tira') ? p.querySelector('.ed-tira').scrollLeft : 0, mesmo = p.dataset.f === ferr, at = p.contains(document.activeElement) ? document.activeElement : null, fk = at && (at.dataset.r ? `[data-r="${at.dataset.r}"]` : at.dataset.v != null ? `[data-v="${CSS.escape(at.dataset.v)}"]` : at.dataset.aj ? `[data-aj="${at.dataset.aj}"]` : at.dataset.e ? `[data-e="${at.dataset.e}"]` : '');
      dlg.querySelectorAll('[data-ferr]').forEach(b => b.setAttribute('aria-pressed', b.dataset.ferr === ferr)); p.dataset.f = ferr;
      const t = st.textos[sel], L = st.luzes[sel], F = st.foco, A = AJUSTES.find(a => a[0] === aj);
      p.innerHTML = {
        filtros: () => `${st.filtro === 'nenhum' ? '<p class="ed-reg ed-nada">Escolha um filtro</p>' : regua('forca', 'Intensidade', st.forca, 0, 1.3, .01, pct(st.forca))}<div class="ed-tira ed-filtros">${Object.entries(FILTROS).map(([k, [n]]) => `<button type="button" data-op="filtro" data-v="${k}" aria-pressed="${st.filtro === k}"><canvas width="132" height="132"></canvas><span>${n}</span></button>`).join('')}</div>`,
        ajustes: () => `${regua('aj', A[1], st.aj[aj] || 0, A[2] ? 0 : -1, 1, .01, pct(st.aj[aj] || 0))}<div class="ed-tira">${AJUSTES.map(([k, n]) => `<button type="button" class="chip${st.aj[k] ? ' mexido' : ''}" data-aj="${k}" aria-pressed="${aj === k}">${n}</button>`).join('')}</div>`,
        cortar: () => `${regua('ang', 'Endireitar', st.ang, -25, 25, .5, st.ang + '°')}${regua('zoom', 'Aproximar', st.zoom, 1, 4, .01, st.zoom.toFixed(1) + '×')}<div class="ed-tira"><button type="button" class="chip" data-e="gira">Girar</button><button type="button" class="chip" data-e="espelha">Espelhar</button>${PROPS.map(([k, n]) => op('prop', k, n, st.prop === k)).join('')}</div>`,
        texto: () => t ? `<div class="ed-txt"><textarea rows="1" maxlength="120" data-t aria-label="Texto" placeholder="Escreva aqui"></textarea><button type="button" class="bt" data-e="maistxt" aria-label="Adicionar outro texto">+</button><button type="button" class="bt" data-e="tiratxt">Apagar</button></div>${regua('tam', 'Tamanho', t.tam, .03, .4, .005, pct(t.tam))}${cores(t.cor, 'texto')}<div class="ed-tira">${ESTILOS.map(([k, n]) => op('est', k, n, t.est === k)).join('')}</div>` : `<button type="button" class="bt grande forte" data-e="maistxt">Adicionar texto</button>${st.textos.length ? '<p class="nota">Toque em um texto da foto para mudar.</p>' : ''}`,
        desenho: () => `${regua('esp', 'Espessura', pincel.esp, .004, .08, .002, pct(pincel.esp * 10))}${cores(pincel.cor, 'pincel')}<div class="ed-tira"><button type="button" class="chip" data-e="tirarisco"${st.tracos.length ? '' : ' disabled'}>Apagar último traço</button><button type="button" class="chip" data-e="tirariscos"${st.tracos.length ? '' : ' disabled'}>Apagar desenho</button></div>`,
        borrar: () => `${regua('borr', 'Tamanho', pincel.borr, .03, .3, .01, pct(pincel.borr))}<div class="ed-tira">${op('borm', 'd', 'Desfocar', pincel.m === 'd')}${op('borm', 'q', 'Quadradinhos', pincel.m === 'q')}<button type="button" class="chip" data-e="tiraborra"${st.borra.length ? '' : ' disabled'}>Apagar último</button><button type="button" class="chip" data-e="tiraborras"${st.borra.length ? '' : ' disabled'}>Apagar todos</button></div>`,
        luzes: () => L ? `${regua('lr', 'Tamanho', lim(L.r / escala(), .05, 1.2), .05, 1.2, .01, pct(L.r / escala()))}${regua('lq', 'Força', L.q, .05, 1, .01, pct(L.q))}${cores(L.cor, 'luz', CORLUZ)}<div class="ed-tira">${TIPOLUZ.map(([k, n]) => op('lt', k, n, L.t === k)).join('')}<button type="button" class="chip" data-e="maisluz"${st.luzes.length > 11 ? ' disabled' : ''}>Outra luz</button><button type="button" class="chip" data-e="tiraluz">Apagar luz</button></div>` : '<button type="button" class="bt grande forte" data-e="maisluz">Adicionar luz</button>',
        foco: () => `${F ? (F.m === 'p' ? regua('foc', 'Pincel', pincel.foc, .02, .4, .01, pct(pincel.foc)) : regua('fr', 'Tamanho', lim(F.r / escala(), .05, .8), .05, .8, .01, pct(F.r / escala()))) + regua('fq', 'Desfoque', F.q, 0, 1, .01, pct(F.q)) : '<p class="ed-reg ed-nada">Escolha um tipo de foco</p>'}<div class="ed-tira">${MODOFOCO.map(([k, n]) => op('fm', k, n, (F ? F.m : '') === k)).join('')}${F && F.m === 'p' ? `<button type="button" class="chip" data-e="tirafoco"${F.p.length ? '' : ' disabled'}>Apagar pintura</button>` : ''}</div>`,
        moldura: () => `<div class="ed-tira">${Object.entries(MOLD).map(([k, [n]]) => op('mold', k, n, st.mold === k)).join('')}</div>`
      }[ferr]();
      if (ferr === 'texto' && t) p.querySelector('[data-t]').value = t.t; // por valor: o texto da pessoa não passa pela tradução
      const tira = p.querySelector('.ed-tira'); if (tira) { if (mesmo) tira.scrollLeft = rol; else { const a = tira.querySelector('[aria-pressed=true]'); if (a) tira.scrollLeft = a.offsetLeft - 80; } }
      if (ferr === 'filtros') { const k = 132 / Math.min(base.width, base.height); p.querySelectorAll('[data-op=filtro]').forEach(b => { const c = b.querySelector('canvas'); c.getContext('2d', { willReadFrequently: true }).drawImage(base, (132 - base.width * k) / 2, (132 - base.height * k) / 2, base.width * k, base.height * k); colore(c, receita({ ...novo(), filtro: b.dataset.v })); }); }
      if (fk) { const e = p.querySelector(fk); if (e) e.focus({ preventScroll: true }); }
      $('.ed-dica').textContent = DICA[ferr === 'foco' && F && F.m === 'p' ? 'focop' : ferr] || ''; pede();
    }
    const fecha = () => { cancelAnimationFrame(quadro); removeEventListener('resize', pede); dlg.close(); dlg.remove(); dlg = null; base.width = 1; };
    const sai = () => mudado() ? confirma('As mudanças desta foto serão perdidas.', fecha, 'Sair sem salvar?', 'Sair') : fecha();
    const ACAO = {
      sai, desfaz: () => vai(-1), refaz: () => vai(1), compara() { },
      gira() { st.rot = (st.rot + 1) % 4; st.cx = st.cy = .5; guarda(); painel(); }, espelha() { st.esp = !st.esp; st.cx = 1 - st.cx; guarda(); pede(); },
      maistxt() { st.textos.push({ t: '', x: .5, y: st.textos.length % 2 ? .2 : .8, tam: .11, cor: '#ffffff', est: 'forte' }); sel = st.textos.length - 1; painel(); $('[data-t]').focus(); },
      tiratxt() { st.textos.splice(sel, 1); sel = -1; guarda(); painel(); },
      tiraborra() { st.borra.pop(); guarda(); painel(); }, tiraborras() { st.borra = []; guarda(); painel(); },
      maisluz() { const n = st.luzes.length; poeLuz(.5 + [0, -.25, .25][n % 3], .3 + .2 * (n / 3 | 0) % .6); guarda(); painel(); }, tiraluz() { st.luzes.splice(sel, 1); sel = st.luzes.length - 1; guarda(); painel(); }, tirafoco() { st.foco.p = []; guarda(); painel(); },
      tirarisco() { st.tracos.pop(); guarda(); painel(); }, tirariscos() { st.tracos = []; guarda(); painel(); },
      async salva() {
        if (ocupado) return; ocupado = true; const b = $('[data-e=salva]'); b.textContent = 'Salvando…'; b.disabled = true; $('.ed-dica').textContent = '';
        await new Promise(r => setTimeout(r, 40));
        try { st.textos = st.textos.filter(t => t.t.trim()); await salva(await jpeg(gera(img, st)), JSON.parse(JSON.stringify(st))); fecha(); } catch { ocupado = false; b.textContent = 'Salvar'; b.disabled = false; $('.ed-dica').textContent = 'Não deu para salvar. Pode faltar espaço no aparelho.'; }
      }
    };
    dlg.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || ocupado) return; const d = b.dataset;
      if (d.e) ACAO[d.e]();
      else if (d.ferr) { ferr = d.ferr; sel = ferr === 'texto' ? st.textos.length - 1 : ferr === 'luzes' ? st.luzes.length - 1 : -1; painel(); b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
      else if (d.aj) { aj = d.aj; painel(); }
      else if (d.cor) { if (d.cor === 'texto') { st.textos[sel].cor = d.v; guarda(); } else if (d.cor === 'luz') { st.luzes[sel].cor = pincel.luz = d.v; guarda(); } else pincel.cor = d.v; painel(); }
      else if (d.op) { if (d.op === 'borm') pincel.m = d.v; else if (d.op === 'lt') st.luzes[sel].t = pincel.lt = d.v; else if (d.op === 'fm') { if (!d.v) st.foco = null; else if (st.foco && st.foco.m !== 'p' && d.v !== 'p') st.foco.m = d.v; else if (st.foco && d.v === 'p') st.foco.m = 'p'; else poeFoco(d.v); } else if (d.op === 'est') st.textos[sel].est = d.v; else { st[d.op] = d.v; if (d.op === 'filtro') st.forca = 1; if (d.op === 'prop') st.cx = st.cy = .5; } guarda(); painel(); }
    });
    dlg.addEventListener('input', e => {
      const t = e.target, k = t.dataset.r;
      if ('t' in t.dataset) { st.textos[sel].t = t.value; pede(); return; } if (!k) return;
      let v = +t.value, s = pct(v); if (k === 'aj') { if (Math.abs(v) < .03) v = 0; st.aj[aj] = v; s = pct(v); } else if (k === 'tam') st.textos[sel].tam = v; else if (k === 'borr') pincel.borr = v; else if (k === 'foc') pincel.foc = v; else if (k === 'lr') st.luzes[sel].r = +(v * escala()).toFixed(4); else if (k === 'lq') st.luzes[sel].q = v; else if (k === 'fr') st.foco.r = +(v * escala()).toFixed(4); else if (k === 'fq') st.foco.q = v; else if (k === 'esp') { pincel.esp = v; s = pct(v * 10); } else { if (k === 'ang' && Math.abs(v) < 1) v = 0; st[k] = v; if (k === 'ang') s = v + '°'; if (k === 'zoom') s = v.toFixed(1) + '×'; }
      t.nextElementSibling.textContent = s; pede();
    });
    dlg.addEventListener('change', e => { if (!['esp', 'borr', 'foc'].includes(e.target.dataset.r)) { guarda(); if (e.target.dataset.r === 'aj') { const c = $(`[data-aj="${aj}"]`); if (c) c.classList.toggle('mexido', !!st.aj[aj]); } } });
    dlg.addEventListener('cancel', e => { e.preventDefault(); if (!ocupado) sai(); });
    { const b = $('[data-e=compara]'), poe = v => () => { if (compara !== v) { compara = v; pede(); } }; b.addEventListener('pointerdown', poe(true)); for (const n of ['pointerup', 'pointercancel', 'pointerleave', 'blur']) b.addEventListener(n, poe(false)); b.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') poe(true)(); }); b.addEventListener('keyup', poe(false)); b.addEventListener('contextmenu', e => e.preventDefault()); }
    /* gestos na foto */
    const dedos = new Map(); let traco = null, pega = null, dist = 0, mexeu = false;
    const onde = e => { const r = cv.getBoundingClientRect(), k = cv.width / r.width; return [((e.clientX - r.left) * k - area.e) / area.W, ((e.clientY - r.top) * k - area.a) / area.H]; };
    const longe = () => { const [a, b] = [...dedos.values()]; return Math.hypot(a.x - b.x, a.y - b.y) || 1; };
    cv.addEventListener('touchstart', e => { if (e.cancelable) e.preventDefault(); }, { passive: false }); // um traço rápido não vira rolagem, que engoliria o toque seguinte
    cv.addEventListener('pointerdown', e => {
      if (ocupado || !area) return; e.preventDefault(); if (document.activeElement && document.activeElement.matches('textarea')) document.activeElement.blur();
      try { cv.setPointerCapture(e.pointerId); } catch { /* ponteiro já solto */ } dedos.set(e.pointerId, { x: e.clientX, y: e.clientY }); const [x, y] = onde(e); mexeu = false;
      if (dedos.size === 2) { dist = longe(); if (traco) { (traco.f ? st.foco.p : traco.m ? st.borra : st.tracos).pop(); traco = null; pede(); } return; }
      if (ferr === 'desenho') { traco = { cor: pincel.cor, esp: pincel.esp, p: [+x.toFixed(4), +y.toFixed(4)] }; st.tracos.push(traco); pede(); }
      if (ferr === 'borrar') { const g = corte(base, st, PREVIA); traco = { m: pincel.m, esp: +(pincel.borr * Math.min(g.cw, g.ch) / Math.min(g.w, g.h)).toFixed(4), p: naFoto(base, st, x, y) }; st.borra.push(traco); pede(); }
      if (ferr === 'luzes') {
        const w = cv.getBoundingClientRect().width / cv.width; let i = -1, m = 30; // 30 px de tela em volta de cada luz já contam como toque nela
        st.luzes.forEach((l, j) => { const [X, Y] = noQuadro(base, st, l.x, l.y), D = Math.hypot((X - x) * area.W, (Y - y) * area.H) * w; if (D < m) { m = D; i = j; } });
        if (i < 0 && x >= 0 && x <= 1 && y >= 0 && y <= 1) { poeLuz(x, y); mexeu = true; pede(); } else if (i >= 0 && i !== sel) { sel = i; painel(); }
        if (st.luzes[sel]) { const [X, Y] = noQuadro(base, st, st.luzes[sel].x, st.luzes[sel].y); pega = Math.hypot(X - x, Y - y) < .2 ? [x - X, y - Y] : null; }
      }
      if (ferr === 'foco') {
        if (st.foco && st.foco.m === 'p') { traco = { f: 1, esp: +(pincel.foc * escala()).toFixed(4), p: naFoto(base, st, x, y) }; st.foco.p.push(traco); pede(); }
        else { if (!st.foco) poeFoco('c', x, y); else [st.foco.x, st.foco.y] = naFoto(base, st, lim(x, 0, 1), lim(y, 0, 1)); mexeu = true; pega = [0, 0]; pede(); } // o painel só muda ao soltar: se crescer antes, a foto anda debaixo do dedo
      }
      if (ferr === 'texto') {
        const c = area.c.getContext('2d'); let i = -1;
        st.textos.forEach((t, j) => { if (!t.t.trim()) return; const q = caixa(c, t, area.W, area.H), f = q.tam * .5; if (Math.abs(x * area.W - q.x) < q.w / 2 + f && Math.abs(y * area.H - q.y) < q.h / 2 + f) i = j; });
        if (i !== sel) { sel = i; painel(); } if (i >= 0) pega = [x - st.textos[i].x, y - st.textos[i].y];
      }
    });
    cv.addEventListener('pointermove', e => {
      const a = dedos.get(e.pointerId); if (!a) return; const dx = e.clientX - a.x, dy = e.clientY - a.y; a.x = e.clientX; a.y = e.clientY; mexeu = true;
      if (dedos.size === 2) { const n = longe(), k = n / dist; dist = n; if (ferr === 'cortar') st.zoom = lim(st.zoom * k, 1, 4); else if (ferr === 'texto' && st.textos[sel]) st.textos[sel].tam = lim(st.textos[sel].tam * k, .03, .4); else if (ferr === 'luzes' && st.luzes[sel]) st.luzes[sel].r = +lim(st.luzes[sel].r * k, .05 * escala(), 1.2 * escala()).toFixed(4); else if (ferr === 'foco' && st.foco && st.foco.m !== 'p') st.foco.r = +lim(st.foco.r * k, .05 * escala(), .8 * escala()).toFixed(4); if (ferr !== 'cortar') { pede(); return; } }
      if (dedos.size > 2) return;
      if (ferr === 'cortar') {
        const g = corte(base, st, PREVIA), r = cv.getBoundingClientRect(), k = cv.width / r.width / g.s / dedos.size, X = dx * k, Y = dy * k, c = Math.cos(g.a), s = Math.sin(g.a);
        st.cx = g.cx - (X * c + Y * s) / g.rw; st.cy = g.cy - (Y * c - X * s) / g.rh; const z = corte(base, st, PREVIA); st.cx = z.cx; st.cy = z.cy; pede();
      } else if (traco) { for (const q of e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e]) { const [x, y] = traco.m || traco.f ? naFoto(base, st, ...onde(q)) : onde(q), p = traco.p, n = p.length; if (Math.hypot(x - p[n - 2], y - p[n - 1]) > .004) p.push(+x.toFixed(4), +y.toFixed(4)); } pede(); }
      else if (pega && ferr === 'luzes' && st.luzes[sel]) { const [x, y] = onde(e); [st.luzes[sel].x, st.luzes[sel].y] = naFoto(base, st, lim(x - pega[0], 0, 1), lim(y - pega[1], 0, 1)); pede(); }
      else if (pega && ferr === 'foco' && st.foco) { const [x, y] = onde(e); [st.foco.x, st.foco.y] = naFoto(base, st, lim(x, 0, 1), lim(y, 0, 1)); pede(); }
      else if (pega && ferr === 'texto' && st.textos[sel]) { const [x, y] = onde(e), t = st.textos[sel]; t.x = lim(x - pega[0], 0, 1); t.y = lim(y - pega[1], 0, 1.15); if (Math.abs(t.x - .5) < .02) t.x = .5; pede(); }
    });
    const solta = e => { if (!dedos.delete(e.pointerId)) return; if (dedos.size) return; const redes = traco || mexeu; traco = pega = null; if (redes) { guarda(); painel(); } };
    cv.addEventListener('pointerup', solta); cv.addEventListener('pointercancel', solta);
    addEventListener('resize', pede);
    { const f = $('.ed-ferr'), v = () => f.classList.toggle('mais', f.scrollLeft + f.clientWidth < f.scrollWidth - 6); f.addEventListener('scroll', v, { passive: true }); addEventListener('resize', v); dlg.addEventListener('close', () => removeEventListener('resize', v)); requestAnimationFrame(v); }
    dlg.showModal(); botoes(); painel(); $('[data-ferr=filtros]').focus({ preventScroll: true });
  }
  window.Editor = Editor; window.Editor.gera = gera; window.Editor.novo = novo; window.Editor.jpeg = jpeg;
})();
