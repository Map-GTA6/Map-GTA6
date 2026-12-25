/* Mapa oficial em alta resolução. O aparelho baixa o arquivo de impressão do site da Rockstar Games, abre o ZIP,
   corta a imagem em quadros e guarda só os quadros, neste aparelho. O app não traz cópia da imagem.
   A imagem tem 45 milhões de pixels: nunca é desenhada inteira, só em faixas e quadros. */
(function () {
  'use strict';
  const URL_ZIP = 'https://media-rockstargames-com.akamaized.net/VI/downloads/artwork_wallpapers/Leonida_Map_Poster_Printable.zip';
  const T = 1024, FAIXA = 2, SOBRA = 2, ESPACO = 150e6, MAXIMO = 200e6; // quadro em px; quadros por faixa; borda repetida contra emendas
  /* A versão de impressão tem margem e escala um pouco diferentes. Medido em 219 pontos comparando as duas
     imagens (sobra 0,2 px): posição dela no mundo do mapa, que tem 1000 de largura. */
  const E = 1000 / 2805, X = 1 - .00206, Y = 1 - .00178;
  const LUGAR = { x: -2.966 / X * E, y: -2.441 / Y * E, w: 2805 / X * E, h: 3840 / Y * E };

  const db = () => new Promise((ok, no) => {
    const r = indexedDB.open('garagem-mapa-hd', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('quadros');
    r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => no(r.error);
  });
  let aberto = null;
  const faz = async (modo, f) => {
    const d = await (aberto || (aberto = db().catch(e => { aberto = null; throw e; })));
    return new Promise((ok, no) => { const t = d.transaction('quadros', modo), r = f(t.objectStore('quadros')); t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => no(t.error); });
  };
  const chave = (n, c, l) => n + '/' + c + '/' + l;

  /* ---- ZIP: lê o índice do fim do arquivo, pois os tamanhos não estão no começo ---- */
  async function abreZip(z) {
    const ini = Math.max(0, z.size - 66000), d = new DataView(await z.slice(ini).arrayBuffer());
    let p = d.byteLength - 22;
    while (p >= 0 && d.getUint32(p, true) !== 0x06054b50) p--;
    if (p < 0) throw new Error('O arquivo ZIP está incompleto.');
    const n = d.getUint16(p + 10, true), tam = d.getUint32(p + 12, true), onde = d.getUint32(p + 16, true);
    const c = new DataView(await z.slice(onde, onde + tam).arrayBuffer());
    for (let i = 0, q = 0; i < n && q + 46 <= c.byteLength && c.getUint32(q, true) === 0x02014b50; i++) {
      const metodo = c.getUint16(q + 10, true), menor = c.getUint32(q + 20, true), maior = c.getUint32(q + 24, true);
      const a = c.getUint16(q + 28, true), b = c.getUint16(q + 30, true), m = c.getUint16(q + 32, true), pos = c.getUint32(q + 42, true);
      const nome = new TextDecoder().decode(new Uint8Array(c.buffer, q + 46, a));
      q += 46 + a + b + m;
      if (!/\.jpe?g$/i.test(nome) || /(^|\/)(\._|__MACOSX)/.test(nome)) continue;
      if (maior > MAXIMO) throw new Error('A imagem do ZIP é grande demais.');
      const cab = new DataView(await z.slice(pos, pos + 30).arrayBuffer());
      const de = pos + 30 + cab.getUint16(26, true) + cab.getUint16(28, true), corpo = z.slice(de, de + menor);
      if (metodo === 0) return corpo.slice(0, corpo.size, 'image/jpeg');
      if (metodo !== 8) throw new Error('Este ZIP usa um formato que o app não abre.');
      let abre; try { abre = new DecompressionStream('deflate-raw'); } catch { throw new Error('Este navegador não consegue abrir o ZIP. Atualize o navegador.'); }
      const j = await new Response(corpo.stream().pipeThrough(abre)).blob();
      if (j.size !== maior) throw new Error('O arquivo ZIP está incompleto.');
      return j.slice(0, j.size, 'image/jpeg');
    }
    throw new Error('Não há imagem JPG nesse ZIP.');
  }
  // tamanho da imagem pelo cabeçalho do JPEG, sem abrir a imagem
  async function medida(j) {
    let p = 2;
    const v = async (de, n) => { const b = await j.slice(de, de + n).arrayBuffer(); return b.byteLength === n ? new DataView(b) : null; };
    const i = await v(0, 2); if (!i || i.getUint16(0) !== 0xffd8) return null;
    for (let n = 0; n < 2000; n++) {
      const d = await v(p, 9); if (!d || d.getUint8(0) !== 0xff) return null;
      const m = d.getUint8(1);
      if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return { h: d.getUint16(5), w: d.getUint16(7) };
      p += 2 + d.getUint16(2);
    }
    return null;
  }
  const ehZip = async f => { const b = new Uint8Array(await f.slice(0, 4).arrayBuffer()); return b[0] === 80 && b[1] === 75 && b[2] === 3 && b[3] === 4; };

  /* ---- corte em quadros ---- */
  const jpg = c => new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('memória')), 'image/jpeg', .9));
  const respira = () => new Promise(ok => setTimeout(ok));
  async function corta(j, vivo, passo) {
    const t = await medida(j);
    if (!t || t.w < 3000 || t.w > 9000 || Math.abs(t.w / t.h / (2805 / 3840) - 1) > .01) throw new Error('Essa imagem não é o mapa oficial em alta resolução.');
    const niveis = []; for (let w = t.w, h = t.h; ; w = Math.ceil(w / 2), h = Math.ceil(h / 2)) { niveis.push({ w, h, c: Math.ceil(w / T), l: Math.ceil(h / T) }); if (w <= T && h <= T) break; }
    const total = niveis.reduce((s, n) => s + n.c * n.l, 0); let feitos = 0;
    const cv = document.createElement('canvas'), x = cv.getContext('2d'); x.imageSmoothingQuality = 'high';
    const guarda = async (n, c, l) => { const b = await jpg(cv); vivo(); await faz('readwrite', s => s.put(b, chave(n, c, l))); passo(++feitos / total); await respira(); };
    try {
      await faz('readwrite', s => s.clear());
      const a = niveis[0];
      for (let l0 = 0; l0 < a.l; l0 += FAIXA) { // uma faixa da imagem por vez
        const y0 = l0 * T, alt = Math.min(FAIXA * T + SOBRA, a.h - y0);
        vivo();
        const f = await createImageBitmap(j, 0, y0, a.w, alt);
        try {
          if (f.width !== a.w || f.height !== alt) throw new Error('tamanho');
          for (let l = l0; l < Math.min(l0 + FAIXA, a.l); l++) for (let c = 0; c < a.c; c++) {
            cv.width = Math.min(T + SOBRA, a.w - c * T); cv.height = Math.min(T + SOBRA, a.h - l * T);
            x.drawImage(f, c * T, (l - l0) * T, cv.width, cv.height, 0, 0, cv.width, cv.height);
            if (!feitos || feitos === a.c + 2) { // quadro liso = o navegador não abriu a imagem de verdade
              const d = x.getImageData(0, 0, cv.width, cv.height).data; let igual = true;
              for (let i = 4000; igual && i < d.length; i += 4000) igual = d[i] === d[0] && d[i + 1] === d[1] && d[i + 2] === d[2];
              if (igual) throw new Error('vazia');
            }
            await guarda(0, c, l);
          }
        } finally { f.close(); }
      }
      for (let n = 1; n < niveis.length; n++) { // cada nível sai do anterior, quatro quadros por vez
        const b = niveis[n], q = niveis[n - 1];
        for (let l = 0; l < b.l; l++) for (let c = 0; c < b.c; c++) {
          cv.width = Math.min(T + SOBRA, b.w - c * T); cv.height = Math.min(T + SOBRA, b.h - l * T); x.imageSmoothingQuality = 'high';
          x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height);
          for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) { // o terceiro só cobre a borda repetida
            const cc = c * 2 + k, ll = l * 2 + i; if (cc >= q.c || ll >= q.l) continue;
            const o = await createImageBitmap(await faz('readonly', s => s.get(chave(n - 1, cc, ll))));
            x.drawImage(o, k * T / 2, i * T / 2, o.width / 2, o.height / 2); o.close();
          }
          await guarda(n, c, l);
        }
      }
      const info = { lado: T, sobra: SOBRA, niveis };
      vivo(); await faz('readwrite', s => s.put(info, 'info')); // por último: sem isto os quadros não valem
      return info;
    } catch (e) { await limpa(); throw e; } finally { cv.width = cv.height = 0; }
  }
  const limpa = () => faz('readwrite', s => s.clear()).catch(() => { /* sem acesso */ });

  /* ---- estado e botões ---- */
  let info = null, estado = 'sem', frac = 0, msg = '', corte = null; // sem, baixando, preparando, salvo
  const avisa = () => document.dispatchEvent(new Event('garagem:hd'));
  const pct = () => Math.round(frac * 100) + (IDIOMA.id === 'fr' ? '\u00a0%' : '%');
  function desenha() {
    const d = document.getElementById('mapa-hd'); if (!d) return;
    const ch = estado + '|' + msg, andando = estado === 'baixando' || estado === 'preparando';
    if (d.dataset.chave !== ch || !d.firstChild) {
      const foco = d.contains(document.activeElement); d.dataset.chave = ch;
      d.innerHTML = '<p class="conta"></p>' + (andando ? '<progress max="1" aria-label="Mapa em alta resolução"></progress><button type="button" class="bt" data-hd="cancela">Cancelar</button>'
        : estado === 'salvo' ? '<button type="button" class="bt" data-hd="tira">Remover alta resolução</button>' : '<button type="button" class="bt" data-hd="baixa">Baixar mapa em alta resolução (45 MB)</button>') + '<p class="msg" role="status"></p>';
      d.querySelector('.msg').textContent = msg;
      if (foco) d.querySelector('button').focus({ preventScroll: true });
    }
    d.querySelector('.conta').textContent = estado === 'baixando' ? `Baixando: ${pct()}` : estado === 'preparando' ? `Preparando o mapa neste aparelho: ${pct()}. Deixe o app aberto.` : estado === 'salvo' ? 'Mapa em alta resolução salvo neste aparelho; funciona offline.' : 'Mais nítido de perto e funciona offline. Prefira o Wi-Fi.';
    const p = d.querySelector('progress'); if (p) p.value = frac;
  }
  async function roda(pega) {
    if (corte) return false;
    const c = corte = new AbortController(), vivo = () => { if (c.signal.aborted) throw new DOMException('cancelado', 'AbortError'); }, anda = f => { frac = f; desenha(); };
    const muda = (e, m = '') => { estado = e; msg = m; frac = 0; desenha(); };
    try {
      muda('baixando');
      const e = navigator.storage && navigator.storage.estimate ? await navigator.storage.estimate().catch(() => ({})) : {};
      if (e.quota && e.quota - (e.usage || 0) < ESPACO) throw new Error('Não há espaço livre suficiente para o mapa em alta resolução.');
      let z = await pega(c.signal, anda);
      muda('preparando'); if (await ehZip(z)) z = await abreZip(z);
      vivo(); info = await corta(z, vivo, anda);
      muda('salvo'); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { /* opcional */ });
      avisa(); return true;
    } catch (e) {
      const nossa = e instanceof Error && e.constructor === Error && / /.test(e.message);
      muda('sem', c.signal.aborted ? 'Cancelado. O mapa normal continua em uso.' : (nossa ? e.message : e.name === 'QuotaExceededError' ? 'Acabou o espaço para guardar o mapa.' : estado === 'baixando' ? 'Não deu para baixar.' : 'Este aparelho não conseguiu preparar a imagem.') + ' O mapa normal continua em uso.');
      return false;
    } finally { corte = null; }
  }
  const baixa = () => roda(async (signal, anda) => {
    const r = await fetch(URL_ZIP, { signal, credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store' });
    if (!r.ok) throw new TypeError('rede');
    const total = +r.headers.get('content-length') || 45419826, le = r.body.getReader(); let partes = [], n = 0, pronto = [], t = 0;
    for (;;) {
      const { done, value } = await le.read(); if (done) break;
      partes.push(value); n += value.length; if (n > MAXIMO) throw new TypeError('grande');
      if (partes.length > 200) { pronto.push(new Blob(partes)); partes = []; } // blobs podem ir para o disco
      if (Date.now() - t > 200) { t = Date.now(); anda(Math.min(1, n / total)); }
    }
    return new Blob([...pronto, ...partes]);
  });
  async function tira(ruim) {
    if (corte) return;
    try { await faz('readwrite', s => s.clear()); info = null; estado = 'sem'; msg = ruim === true ? 'O mapa em alta resolução não abriu e foi removido. O mapa normal continua em uso.' : 'Alta resolução removida.'; } catch { msg = 'Não deu para remover. Tente de novo.'; }
    desenha(); avisa();
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-hd]'); if (b) ({ baixa, tira: () => tira(), cancela: () => corte && corte.abort() })[b.dataset.hd](); });
  async function le() {
    const i = await faz('readonly', s => s.get('info'));
    if (corte) return;
    if (i && i.lado === T && Array.isArray(i.niveis)) { info = i; estado = 'salvo'; avisa(); } else limpa(); // sobra de um preparo interrompido
  }

  /* ---- quadros na tela ---- */
  function camada(pai, aoAbrir, aoFalhar) {
    const el = document.createElement('div'), postos = new Map(); let fim = false, nivel = -1, vista = null, relogio = 0;
    el.className = 'hd'; el.style.cssText = `left:${LUGAR.x}px;top:${LUGAR.y}px;width:${LUGAR.w}px;height:${LUGAR.h}px`; pai.append(el);
    const ni = info.niveis, base = ni.length - 1;
    const tirao = (c, q) => { postos.delete(c); if (q.i) { q.i.remove(); URL.revokeObjectURL(q.i.src); } };
    async function poe(n, c, l) {
      const ch = chave(n, c, l); if (postos.has(ch)) return;
      const q = { n, c, l, i: null, ok: false }; postos.set(ch, q);
      try {
        const b = await faz('readonly', s => s.get(ch));
        if (fim || postos.get(ch) !== q) return;
        const i = q.i = new Image(), e = LUGAR.w / ni[n].w, f = LUGAR.h / ni[n].h, w = Math.min(T + SOBRA, ni[n].w - c * T), h = Math.min(T + SOBRA, ni[n].h - l * T);
        i.alt = ''; i.draggable = false; i.decoding = 'async'; i.src = URL.createObjectURL(b);
        i.style.cssText = `left:${c * T * e}px;top:${l * T * f}px;width:${w * e}px;height:${h * f}px;z-index:${base - n}`;
        await i.decode();
        if (fim || postos.get(ch) !== q) return URL.revokeObjectURL(i.src);
        el.append(i); q.ok = true;
        if (n === base) aoAbrir();
        arruma();
      } catch { if (!fim && postos.get(ch) === q) { tirao(ch, q); if (n === base) aoFalhar(); } }
    }
    function faixa(n) {
      const v = vista, e = LUGAR.w / ni[n].w * T, f = LUGAR.h / ni[n].h * T, p = (a, m) => Math.min(m - 1, Math.max(0, Math.floor(a)));
      return [p((v[0] - LUGAR.x) / e - .15, ni[n].c), p((v[1] - LUGAR.y) / f - .15, ni[n].l), p((v[2] - LUGAR.x) / e + .15, ni[n].c), p((v[3] - LUGAR.y) / f + .15, ni[n].l)];
    }
    function arruma() { // tira o que saiu da tela; os outros níveis só saem quando o atual cobre tudo
      if (!vista || nivel < 0) return;
      const r = faixa(nivel); let cheio = true;
      for (let l = r[1]; l <= r[3]; l++) for (let c = r[0]; c <= r[2]; c++) { const q = postos.get(chave(nivel, c, l)); if (!q || !q.ok) cheio = false; }
      for (const [ch, q] of postos) {
        if (q.n === base) continue;
        const z = faixa(q.n), dentro = q.c >= z[0] && q.c <= z[2] && q.l >= z[1] && q.l <= z[3];
        if (!dentro || (q.n !== nivel && (cheio || !q.ok))) tirao(ch, q);
      }
    }
    function ve() {
      relogio = 0; if (fim || !vista) return;
      nivel = base; while (nivel > 0 && ni[nivel].w < vista[4] * .9) nivel--;
      const r = faixa(nivel);
      for (let l = r[1]; l <= r[3]; l++) for (let c = r[0]; c <= r[2]; c++) poe(nivel, c, l);
      arruma();
    }
    poe(base, 0, 0);
    return { // v = [x0, y0, x1, y1, largura do mapa em px do aparelho]
      mostra(v) { vista = v; if (!relogio) relogio = setTimeout(ve, 90); },
      nivel: () => nivel < 0 ? 0 : ni[nivel].w, quantos: () => postos.size,
      fecha() { fim = true; clearTimeout(relogio); for (const [c, q] of postos) tirao(c, q); el.remove(); }
    };
  }
  window.HD = {
    le, desenha, camada, baixa, tem: () => !!info, estado: () => estado, descarta: () => tira(true),
    // arquivo escolhido pela pessoa: ZIP ou JPG grande demais para abrir inteiro
    serve: async f => { if (await ehZip(f)) return true; const t = await medida(f); return !!t && t.w * t.h > 16e6; },
    usa: f => roda(async () => f)
  };
})();
