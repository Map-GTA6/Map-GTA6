/* Motor do mapa: arrastar, pinça, roda, inércia, agrupamento. Sem dependências. */
(function () {
  'use strict';
  const RAIO = 48;                 // distância mínima entre pinos, em px
  // lim = área útil em unidades do mundo; zoom = aproximação máxima em relação à visão geral
  const MUNDOS = {
    esquema: { alt: 1000, lim: [105, 40, 980, 990], zoom: 18 },
    oficial: { alt: OFICIAL.ALTURA, lim: OFICIAL.LIM, visao: [112, 98, 912, 1262], zoom: 40, zoomHd: 60 }
  };
  const calmo = matchMedia('(prefers-reduced-motion: reduce)');
  const $ = i => document.getElementById(i);
  const lim = (n, a, b) => Math.min(b, Math.max(a, n));

  window.Mapa = function (op) {
    const tela = $('tela'), svg = $('svg'), cam = $('pinos'), rot = $('rotulos'), focoOf = $('foco-of').firstElementChild, quad = $('quadros'), img = $('oficial');
    let modo = 'esquema', ALT = 1000, LIM = MUNDOS.esquema.lim, ZOOM = MUNDOS.esquema.zoom, VIS = LIM;
    svg.innerHTML = ARTE.mapa();
    const mundo = $('mundo'), area = $('area');
    let W = 0, H = 0, x = 510, y = 515, k = 0, kMin = .5, geral = true;
    let pontos = [], sel = null, marca = null, modoMarca = false, anim = 0, assin = '', ultima = '', regs = false, pend = null;
    const nos = new Map();

    /* ---- vista ---- */
    const margens = pino => ({ t: 0, r: 0, b: 0, l: 0, ...op.margens(pino) });
    function centra(px, py, nk) {
      const m = margens(true);
      nk = lim(nk, kMin, kMin * ZOOM);
      return { x: px - (m.l - m.r) / 2 / nk, y: py - (m.t - m.b) / 2 / nk, k: nk };
    }
    function enquadre(c) {
      const m = margens(), lw = Math.max(80, W - m.l - m.r), lh = Math.max(80, H - m.t - m.b);
      return centra((c[0] + c[2]) / 2, (c[1] + c[3]) / 2, Math.min(lw / Math.max(1, c[2] - c[0]), lh / Math.max(1, c[3] - c[1])));
    }
    const visao = () => enquadre(VIS);
    function medir(suave) { // true: desliza até a visão geral em vez de pular
      const r = caixa = tela.getBoundingClientRect();
      if (!r.width || !r.height) return false;
      const mudou = r.width !== W || r.height !== H;
      W = r.width; H = r.height;
      const m = margens('zoom'), ant = kMin; // o limite do zoom não encolhe com a segunda fileira de filtros aberta
      kMin = Math.max(.12, Math.min((W - m.l - m.r) / (VIS[2] - VIS[0]), Math.max(120, H - m.t - m.b) / (VIS[3] - VIS[1])));
      if (suave === true && k && geral) { voa(visao(), 450); geral = true; return true; }
      if (!k || geral) { const v = visao(); x = v.x; y = v.y; k = v.k; }
      else if (mudou) k = lim(k * (kMin / ant || 1), kMin, kMin * ZOOM);
      if (pend) { const v = pend; pend = null; geral = false; x = v.x; y = v.y; k = kMin * v.z; }
      desenha();
      return true;
    }
    function limita() {
      k = lim(k, kMin, kMin * ZOOM);
      const m = margens(), ox = (m.l - m.r) / 2 / k, oy = (m.t - m.b) / 2 / k;
      x = lim(x, LIM[0] - ox, LIM[2] - ox); y = lim(y, LIM[1] - oy, LIM[3] - oy);
    }
    let abrindo = false;
    function para() { cancelAnimationFrame(anim); if (anim) ultima = ''; anim = 0; if (abrindo) { abrindo = false; nitidez(); } }
    function voa(v, ms = 650) {
      para(); geral = false;
      const a = { x, y, k }, t0 = performance.now();
      const fim = () => { para(); ultima = ''; x = v.x; y = v.y; k = v.k; desenha(); op.mudouVista(); };
      if (calmo.matches || !ms) return fim();
      const passo = t => {
        const u = lim((t - t0) / ms, 0, 1), e = u < .5 ? 4 * u ** 3 : 1 - (2 - 2 * u) ** 3 / 2;
        if (u >= 1) { anim = 0; return fim(); }
        k = a.k * (v.k / a.k) ** e;
        const q = Math.abs(v.k / a.k - 1) > .02 ? (1 / a.k - 1 / k) / (1 / a.k - 1 / v.k) : e;
        x = a.x + (v.x - a.x) * q; y = a.y + (v.y - a.y) * q;
        desenha(); anim = requestAnimationFrame(passo);
      };
      anim = requestAnimationFrame(passo);
    }
    function zoomEm(sx, sy, nk, ms) {
      nk = lim(nk, kMin, kMin * ZOOM);
      const wx = x + (sx - W / 2) / k, wy = y + (sy - H / 2) / k;
      const v = { x: wx - (sx - W / 2) / nk, y: wy - (sy - H / 2) / nk, k: nk };
      if (ms) return voa(v, ms);
      para(); geral = false; ({ x, y, k } = v); desenha(); op.mudouVista();
    }
    const meio = () => { const m = margens(); return [(m.l + W - m.r) / 2, (m.t + H - m.b) / 2]; };
    const zoomBt = q => zoomEm(...meio(), k * q, 260);
    const volta = () => { voa(visao()); geral = true; };

    /* ---- grupos ---- */
    let base = null, baseDe = null;
    function juntaIguais() {
      const m = new Map(); baseDe = pontos;
      for (const p of pontos) { const c = p.x + ',' + p.y + (p.q ? p.q.g : ''); if (!m.has(c)) m.set(c, { x: p.x, y: p.y, v: [] }); m.get(c).v.push(p); }
      base = [...m];
    }
    function agrupa() {
      if (baseDe !== pontos) juntaIguais();
      const m = new Map(base.map(([c, a]) => [c, { ...a }])), soltos = []; soltos.q = [];
      // só o quadrado é conhecido: perto o bastante, os pinos viram uma grade arrumada dentro dele
      for (const [c, a] of m) {
        const q = a.v[0].q; if (!q) continue;
        const n = a.v.length, w = (q.x1 - q.x0) * k, h = (q.y1 - q.y0) * k, nc = Math.min(n, Math.max(1, Math.ceil(Math.sqrt(n * w / h)))), nl = Math.ceil(n / nc), t = Math.min(w * .94 / nc, h * .94 / nl, 62);
        if (t < 45 || Math.min(w, h) < 130) continue;
        m.delete(c); soltos.q.push(q);
        a.v.forEach((p, i) => { const l = Math.floor(i / nc), nesta = l === nl - 1 ? n - l * nc : nc; soltos.push({ x: a.x + (i % nc - (nesta - 1) / 2) * t / k, y: a.y + (l - (nl - 1) / 2) * t / k, v: [p], solto: true }); });
      }
      let g = [...m.values()].sort((a, b) => b.v.length - a.v.length), mexeu = true;
      while (mexeu) {
        mexeu = false;
        const r = [];
        for (const a of g) {
          const b = r.find(o => Math.hypot(o.x - a.x, o.y - a.y) * k < RAIO);
          if (!b) { r.push(a); continue; }
          const na = a.v.length, nb = b.v.length;
          b.x = (b.x * nb + a.x * na) / (na + nb); b.y = (b.y * nb + a.y * na) / (na + nb);
          b.v = b.v.concat(a.v); mexeu = true;
        }
        g = r;
      }
      g.push(...soltos); g.q = soltos.q;
      return g;
    }
    function tocaGrupo(v) {
      const xs = v.map(p => p.x), ys = v.map(p => p.y);
      const c = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
      if ((c[0] === c[2] && c[1] === c[3]) || k > kMin * ZOOM * .97) return op.abreGrupo(v.map(p => p.id));
      let f = enquadre([c[0] - 25, c[1] - 25, c[2] + 25, c[3] + 25]);
      if (f.k < k * 1.5) f = centra((c[0] + c[2]) / 2, (c[1] + c[3]) / 2, k * 1.8);
      voa(f);
    }
    function no(chave, d, wx, wy, usados, dy = 0) {
      let e = nos.get(chave);
      if (!e) { e = document.createElement('button'); e.type = 'button'; nos.set(chave, e); cam.append(e); }
      const a = d.cls + d.html + d.rot;
      if (e._a !== a) { e.className = 'pino ' + d.cls; e.innerHTML = d.html; e.setAttribute('aria-label', d.rot); e._a = a; }
      if (d.anel) e.style.setProperty('--anel', d.anel);
      e._x = wx; e._y = wy; e._dy = dy; e._acao = d.acao;
      e.style.transform = `translate(${(wx * k).toFixed(1)}px,${(wy * k + dy).toFixed(1)}px)`;
      usados.add(chave);
    }
    let kG = 0, assinG = '', soltosG = [];
    // gestos: vários movimentos no mesmo quadro viram um desenho só
    let quadro = 0;
    const agenda = () => { if (!quadro) quadro = requestAnimationFrame(() => { quadro = 0; desenha(); }); };
    function desenha() {
      if (quadro) { cancelAnimationFrame(quadro); quadro = 0; }
      if (!W) return;
      limita();
      const tx = W / 2 - x * k, ty = H / 2 - y * k, z = k / kMin;
      if (modo === 'oficial') img.style.transform = `translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px) scale(${k.toFixed(5)})`;
      if (modo === 'oficial' && regs) focoOf.setAttribute('transform', `translate(${tx.toFixed(1)} ${ty.toFixed(1)}) scale(${k.toFixed(5)})`);
      else mundo.setAttribute('transform', `translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${k.toFixed(4)})`);
      const nv = 'z1' + (z > 1.7 ? ' z2' : '') + (z > 2.6 ? ' z3' : '');
      if (svg.getAttribute('class') !== nv) { svg.setAttribute('class', nv); rot.className = 'camada ' + nv; }
      cam.style.transform = rot.style.transform = quad.style.transform = `translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px)`;
      quadros();
      const as = k.toFixed(5) + '|' + assin;
      if (as === ultima) return;
      const nova = ultima !== ''; ultima = as;
      nitidez();
      if (modo !== 'oficial') for (const e of rot.children) e.style.transform = `translate(${(e._x * k).toFixed(1)}px,${(e._y * k).toFixed(1)}px)`;
      if ((anim || dedos.size === 2) && nova && assin === assinG && Math.abs(k / kG - 1) < .06) {
        for (const e of nos.values()) e.style.transform = `translate(${(e._x * k).toFixed(1)}px,${(e._y * k + e._dy).toFixed(1)}px)`;
        return desenhaQuadros(soltosG);
      }
      const usados = new Set(), gs = agrupa(), ehSel = g => sel && g.v.length === 1 && g.v[0].id === sel.id;
      for (const g of gs) {
        if (ehSel(g)) continue;
        if (g.v.length === 1) no('p' + g.v[0].id, op.pino(g.v[0]), g.x, g.y, usados);
        else { const ids = g.v.map(p => p.id); const d = op.grupo(ids); d.cls += ids.length < 6 ? ' g1' : ids.length < 20 ? ' g2' : ' g3'; no('c' + ids.join(), { ...d, acao: () => tocaGrupo(g.v) }, g.x, g.y, usados); }
      }
      desenhaQuadros(gs.q); kG = k; assinG = assin; soltosG = gs.q;
      if (marca) no('marca', op.marca(), marca.x, marca.y, usados);
      if (sel) {
        const s = gs.find(ehSel) || sel, perto = gs.some(g => !ehSel(g) && !g.solto && Math.hypot(g.x - s.x, g.y - s.y) * k < 34);
        no('sel', op.pinoSel(sel), s.x, s.y, usados, perto ? -20 : s.solto ? 14 : 0);
      }
      for (const [c, e] of nos) if (!usados.has(c)) {
        const foco = e === document.activeElement;
        e.remove(); nos.delete(c);
        if (foco) tela.focus({ preventScroll: true });
      }
    }

    /* ---- quadrados da grade ---- */
    const caixas = new Map();
    function desenhaQuadros(soltos) {
      const quer = new Map();
      if (regs) for (const p of pontos) if (p.q) quer.set(p.q.g, [p.q, 'reg']);
      for (const q of soltos) quer.set(q.g, [q, 'solto']);
      if (sel && sel.q) quer.set(sel.q.g, [sel.q, 'sel']);
      for (const [g, [q, c]] of quer) {
        let e = caixas.get(g);
        if (!e) { e = document.createElement('div'); e.append(document.createElement('span')); caixas.set(g, e); quad.append(e); }
        const w = (q.x1 - q.x0) * k;
        e.className = 'quadrado ' + c; e.firstChild.textContent = w > 190 ? `Quadrado ${g}: ponto exato desconhecido` : g;
        e.style.width = w.toFixed(1) + 'px'; e.style.height = ((q.y1 - q.y0) * k).toFixed(1) + 'px';
        e.style.transform = `translate(${(q.x0 * k).toFixed(1)}px,${(q.y0 * k).toFixed(1)}px)`;
      }
      for (const [g, e] of caixas) if (!quer.has(g)) { e.remove(); caixas.delete(g); }
    }

    /* ---- imagem oficial: primeiro a menor, depois a que o zoom pedir ---- */
    let hd = null; // quadros em alta resolução, quando salvos
    let local = null, nivel = 0, pedido = 0, vez = 0, tNitidez = 0;
    function limpaImagem() { vez++; nivel = pedido = 0; clearTimeout(tNitidez); tNitidez = 0; if (hd) hd.fecha(); hd = null; img.textContent = ''; }
    function quadros() { if (hd) hd.mostra([x - W / 2 / k, y - H / 2 / k, x + W / 2 / k, y + H / 2 / k, 1000 * k * Math.min(3, devicePixelRatio || 1)]); }
    async function carrega(w) {
      const eu = vez, i = new Image(); i.referrerPolicy = 'no-referrer'; pedido = w;
      i.alt = ''; i.draggable = false; i.decoding = 'async';
      let relogio = 0;
      try {
        if (!nivel) op.imagem('carregando');
        i.src = w === Infinity ? local : OFICIAL.endereco(w);
        await Promise.race([i.decode(), new Promise((_, no) => { relogio = setTimeout(() => no(new Error('demorou')), 25000); })]);
        if (eu !== vez) return;
        const velhas = [...img.children]; img.append(i); requestAnimationFrame(() => requestAnimationFrame(() => velhas.forEach(v => v.remove())));
        const primeira = !nivel;
        // a cópia salva para uso offline já vem inteira em qualquer tamanho pedido
        nivel = w !== Infinity && i.naturalWidth >= OFICIAL.largura ? OFICIAL.niveis[OFICIAL.niveis.length - 1] : w;
        if (primeira) { op.imagem('ok'); nitidez(); }
      } catch {
        i.removeAttribute('src');
        if (eu === vez && !nivel) op.imagem('falhou'); // falha só na versão maior: fica a que já apareceu
      } finally { clearTimeout(relogio); }
    }
    function nitidez() {
      if (modo !== 'oficial' || hd || !nivel || nivel === Infinity || tNitidez || abrindo) return;
      tNitidez = setTimeout(() => {
        tNitidez = 0;
        const px = 1000 * k * Math.min(3, devicePixelRatio || 1), w = OFICIAL.niveis.find(n => n >= px * .9) || OFICIAL.niveis[OFICIAL.niveis.length - 1];
        if (w > nivel && w > pedido) carrega(w);
      }, 220);
    }

    /* ---- gestos ---- */
    const dedos = new Map();
    let caixa = null, arrastou = false, ini = null, traco = [], pinca = null, ultimo = null;
    const pos = e => { const r = dedos.size && caixa || (caixa = tela.getBoundingClientRect()); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const par = () => { const [a, b] = [...dedos.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) || 1 }; };
    const prende = i => { try { tela.setPointerCapture(i); } catch { /* ponteiro já saiu */ } };
    tela.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' && e.button) return;
      para(); if (quadro) desenha();
      const p = pos(e);
      if (!dedos.size) { arrastou = false; ini = p; traco = [{ ...p, t: e.timeStamp }]; }
      dedos.set(e.pointerId, p);
      if (dedos.size === 2) { arrastou = true; pinca = par(); for (const i of dedos.keys()) prende(i); }
    });
    tela.addEventListener('pointermove', e => {
      const a = dedos.get(e.pointerId);
      if (!a) return;
      const p = pos(e);
      if (dedos.size === 1) {
        if (!arrastou) {
          if (Math.hypot(p.x - ini.x, p.y - ini.y) < 8) return;
          arrastou = true; tela.classList.add('arrasta'); prende(e.pointerId);
        }
        x -= (p.x - a.x) / k; y -= (p.y - a.y) / k; geral = false;
        traco.push({ ...p, t: e.timeStamp }); if (traco.length > 12) traco.shift();
        dedos.set(e.pointerId, p); agenda();
      } else if (dedos.size === 2) {
        dedos.set(e.pointerId, p);
        const n = par(), nk = lim(k * n.d / pinca.d, kMin, kMin * ZOOM);
        const wx = x + (pinca.x - W / 2) / k, wy = y + (pinca.y - H / 2) / k;
        k = nk; x = wx - (n.x - W / 2) / k; y = wy - (n.y - H / 2) / k;
        pinca = n; geral = false; agenda();
      }
    });
    const solta = e => {
      if (!dedos.delete(e.pointerId)) return;
      if (pinca) ultima = ''; // na pinça os grupos só acompanham; ao soltar, são refeitos
      if (pinca || quadro) desenha();
      if (dedos.size) { traco = []; pinca = dedos.size === 2 ? par() : null; return; }
      tela.classList.remove('arrasta');
      if (e.type === 'pointercancel') return;
      const p = pos(e);
      if (arrastou) {
        ultimo = null;
        let r = traco.filter(q => e.timeStamp - q.t < 90);
        // aparelho lento manda poucos movimentos: valem os dois últimos, se a pessoa não parou antes de soltar
        if (r.length < 2 && traco.length > 1 && e.timeStamp - traco[traco.length - 1].t < 130) r = traco.slice(-2);
        if (r.length > 1 && !calmo.matches) {
          const a = r[0], b = r[r.length - 1], dt = Math.max(8, b.t - a.t);
          let vx = (b.x - a.x) / dt, vy = (b.y - a.y) / dt, t0 = performance.now();
          const desliza = t => {
            const d = lim(t - t0, 0, 40); t0 = t;
            x -= vx * d / k; y -= vy * d / k;
            const q = Math.exp(-d / 280); vx *= q; vy *= q; desenha();
            if (Math.hypot(vx, vy) > .02) anim = requestAnimationFrame(desliza); else { anim = 0; op.mudouVista(); }
          };
          if (Math.hypot(vx, vy) > .08) anim = requestAnimationFrame(desliza);
        }
        op.mudouVista();
      } else if (!e.target.closest('.pino')) {
        if (modoMarca) return; // tratado no click
        if (ultimo && e.timeStamp - ultimo.t < 320 && Math.hypot(p.x - ultimo.x, p.y - ultimo.y) < 32) { ultimo = null; zoomEm(p.x, p.y, k * 2, 260); }
        else ultimo = { ...p, t: e.timeStamp };
      }
    };
    tela.addEventListener('pointerup', solta);
    tela.addEventListener('pointercancel', solta);
    tela.addEventListener('wheel', e => {
      e.preventDefault();
      const p = pos(e), d = e.deltaY * (e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? 300 : 1);
      zoomEm(p.x, p.y, k * Math.exp(-lim(d, -240, 240) * (e.ctrlKey ? .01 : .0022)));
    }, { passive: false });
    tela.addEventListener('scroll', () => { tela.scrollLeft = tela.scrollTop = 0; });
    // O marcador é posto no click, o último evento do toque: assim o próprio toque não cai nele.
    // Na fase de captura, para valer também sobre os pinos.
    tela.addEventListener('click', e => {
      if (!modoMarca) return;
      e.stopPropagation();
      if (arrastou && e.detail) return;
      const b = e.target.closest('.pino'), p = pos(e);
      if (b && !e.detail) poeMarca(b._x, b._y); else poeMarca(x + (p.x - W / 2) / k, y + (p.y - H / 2) / k);
    }, true);
    cam.addEventListener('click', e => {
      const b = e.target.closest('.pino');
      if (b && !(arrastou && e.detail)) b._acao();
    });
    cam.addEventListener('focusin', e => {
      const b = e.target.closest('.pino');
      if (!b || !b.matches(':focus-visible')) return;
      const m = margens(), sx = W / 2 + (b._x - x) * k, sy = H / 2 + (b._y - y) * k;
      if (sx < m.l + 24 || sx > W - m.r - 24 || sy < m.t + 24 || sy > H - m.b - 24) voa(centra(b._x, b._y, k), 250);
    });
    tela.addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const s = 90 / k, t = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[e.key];
      if (t) { para(); geral = false; x += t[0]; y += t[1]; desenha(); op.mudouVista(); }
      else if (e.key === '+' || e.key === '=') zoomBt(1.6);
      else if (e.key === '-') zoomBt(1 / 1.6);
      else if (e.key === '0') volta();
      else if (e.key === 'Enter' && modoMarca && e.target === tela) { const c = meio(); poeMarca(x + (c[0] - W / 2) / k, y + (c[1] - H / 2) / k); }
      else return;
      e.preventDefault();
    });
    function poeMarca(mx, my) { modoMarca = false; tela.classList.remove('mira'); op.poeMarca({ x: lim(mx, 0, 1000), y: lim(my, 0, ALT) }); }
    new ResizeObserver(medir).observe(tela);

    return {
      medir, volta, zoomBt,
      // m = 'esquema' ou 'oficial'; arquivo = endereço blob: da imagem da pessoa, se houver
      modo(m, arquivo) {
        para(); modo = m; ALT = MUNDOS[m].alt; LIM = MUNDOS[m].lim; VIS = MUNDOS[m].visao || LIM;
        const alta = m === 'oficial' && HD.tem(); ZOOM = alta ? MUNDOS[m].zoomHd : MUNDOS[m].zoom;
        local = arquivo || null; limpaImagem(); tela.classList.toggle('modo-oficial', m === 'oficial'); tela.classList.toggle('meu-arquivo', m === 'oficial' && !!local && !alta);
        geral = true; ultima = ''; pend = null; medir();
        if (alta) { const eu = vez; op.imagem('carregando'); hd = HD.camada(img, () => eu === vez && op.imagem('ok'), () => eu === vez && op.imagem('hdfalhou')); quadros(); }
        else if (m === 'oficial') carrega(local ? Infinity : OFICIAL.niveis[0]);
      },
      // primeira visita: começa mais perto e recua até a ilha inteira
      abertura() { if (calmo.matches || !geral || hd) return; const v = visao(); x = v.x; y = v.y; k = v.k * 1.7; voa(v, 1100); clearTimeout(tNitidez); tNitidez = 0; geral = abrindo = true; },
      dados(ps, versao) { pontos = ps; assin = versao; desenha(); },
      seleciona(p) {
        sel = p; area.style.display = p && !p.q ? '' : 'none';
        if (p && !p.q) { area.setAttribute('cx', p.x); area.setAttribute('cy', p.y); area.setAttribute('r', p.r); }
      },
      marca(p) { marca = p; },
      modoMarca(b) { modoMarca = b; tela.classList.toggle('mira', b); },
      // o pino recém-escolhido recebe o foco, por último na ordem do teclado (depois dele vem o cartão), e só anda se algo o cobre
      focaPino(p) {
        const e = nos.get('sel'); if (e) { cam.append(e); e.focus({ preventScroll: true }); }
        const m = margens(true), s = e || { _x: p.x, _y: p.y }, sx = W / 2 + (s._x - x) * k, sy = H / 2 + (s._y - y) * k, nx = lim(sx, m.l + 30, Math.max(m.l + 30, W - m.r - 30)), ny = lim(sy, m.t, Math.max(m.t, H - m.b - 32));
        if (nx !== sx || ny !== sy) voa({ x: x + (sx - nx) / k, y: y + (sy - ny) / k, k }, 260);
      },
      vaiPara(p, perto) {
        medir();
        if (perto) voa(centra(p.x, p.y, p.q ? Math.max(kMin * 4, Math.min(W, H) * .6 / (p.q.x1 - p.q.x0)) : kMin * (p.exato ? 16 : 7)));
        else voa(centra(p.x, p.y, p.q ? Math.max(kMin * 3, Math.min(k, 125 / (p.q.x1 - p.q.x0))) : Math.max(k, kMin * 3.6)));
      },
      regioes(ns, vai) {
        regs = ns.length > 0; ultima = '';
        // no mapa oficial: escurece tudo menos os quadrados da região
        const qs = modo === 'oficial' && regs ? op.quadrosDe(ns) : [], cx = q => `M${q.x0} ${q.y0}H${q.x1}V${q.y1}H${q.x0}z`;
        focoOf.innerHTML = qs.length ? `<path class="fora" fill-rule="evenodd" d="M-4000 -4000H5000V5400H-4000z${qs.map(cx).join('')}"/><path class="borda" d="${qs.map(cx).join('')}"/>` : '';
        mundo.classList.toggle('foco', ns.length > 0);
        mundo.querySelectorAll('.reg').forEach(e => e.classList.toggle('on', ns.includes(e.dataset.r)));
        for (const e of rot.children) e.classList.toggle('apagado', ns.length > 0 && !!e.dataset.r && !ns.includes(e.dataset.r));
        if (!vai) return;
        medir();
        const cs = modo === 'oficial' ? [] : ns.map(n => ARTE.REGIOES[n] && ARTE.REGIOES[n].caixa).filter(Boolean);
        for (const p of pontos) cs.push(p.q ? [p.q.x0, p.q.y0, p.q.x1, p.q.y1] : [p.x - 20, p.y - 20, p.x + 20, p.y + 20]);
        if (!ns.length || !cs.length) return volta();
        voa(enquadre([Math.min(...cs.map(c => c[0])), Math.min(...cs.map(c => c[1])), Math.max(...cs.map(c => c[2])), Math.max(...cs.map(c => c[3]))]));
      },
      rotulos(ls) {
        rot.textContent = '';
        for (const l of ls) {
          const e = document.createElement('span'), i = document.createElement('span');
          e.className = 'rot ' + l.cls; e._x = l.x; e._y = l.y; if (l.r) e.dataset.r = l.r;
          i.textContent = l.t; e.append(i); rot.append(e);
        }
        ultima = '';
      },
      vista: () => pend || (geral ? null : { x, y, z: k / kMin }),
      // enquadra estes pontos, sem aproximar demais quando são poucos ou vizinhos
      mostra(ps) {
        medir(); if (!ps.length) return volta();
        const xs = ps.map(p => p.x), ys = ps.map(p => p.y), f = enquadre([Math.min(...xs) - 12, Math.min(...ys) - 12, Math.max(...xs) + 12, Math.max(...ys) + 12]);
        voa(f.k > kMin * 10 ? centra((Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2, kMin * 10) : f);
      },
      // volta sem animação a uma vista guardada; sem ela, à visão geral
      repoe(v) { para(); pend = null; if (v) this.poeVista(v); else { geral = true; medir(); } },
      poeVista(v) { if (v && [v.x, v.y, v.z].every(Number.isFinite)) { pend = { x: v.x, y: v.y, z: v.z }; medir(); } },
      estado: () => ({ x, y, k, z: k / kMin, geral, W, H, zMax: ZOOM, modo, nivel: hd ? hd.nivel() : nivel, hd: !!hd, kMin })
    };
  };
})();
