/* Fotos: as da pessoa ficam no aparelho (IndexedDB); as dos sites são pedidas poucas por vez. */
(function () {
  'use strict';
  const MAX = 1280, MINI = 280, JUNTAS = 3, ESPERA = 20000;

  /* ---- fotos da pessoa ---- */
  const minhas = new Map(); // id -> { g, m } endereços blob:
  const db = () => new Promise((ok, no) => {
    const r = indexedDB.open('garagem-fotos', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('fotos');
    r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => no(r.error);
  });
  const faz = async (modo, f) => {
    const d = await db();
    try {
      return await new Promise((ok, no) => { const t = d.transaction('fotos', modo), r = f(t.objectStore('fotos')); t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => no(t.error); });
    } finally { d.close(); }
  };
  function solta(id) { const f = minhas.get(id); if (f) { URL.revokeObjectURL(f.g); URL.revokeObjectURL(f.m); minhas.delete(id); } }
  const poe = (id, r) => { solta(id); minhas.set(id, { g: URL.createObjectURL(r.g), m: URL.createObjectURL(r.m) }); };
  async function le() {
    const novas = [];
    await faz('readonly', s => { const c = s.openCursor(); c.onsuccess = () => { const x = c.result; if (x) { novas.push([String(x.key), x.value]); x.continue(); } }; return null; });
    for (const [id, r] of novas) if (r && r.g instanceof Blob && r.m instanceof Blob) poe(id, r);
    return novas.length;
  }
  async function abre(arq) {
    if (window.createImageBitmap) try { return await createImageBitmap(arq, { imageOrientation: 'from-image' }); } catch { /* tenta pelo <img> */ }
    const i = new Image(), u = URL.createObjectURL(arq);
    try { i.src = u; await i.decode(); return i; } finally { URL.revokeObjectURL(u); }
  }
  function reduz(i, lado) {
    const w = i.naturalWidth || i.width, h = i.naturalHeight || i.height, e = Math.min(1, lado / Math.max(w, h)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * e)); c.height = Math.max(1, Math.round(h * e));
    const x = c.getContext('2d'); x.fillStyle = '#1a2129'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height);
    return new Promise((ok, no) => c.toBlob(b => { c.width = c.height = 0; b ? ok(b) : no(new Error('sem memória')); }, 'image/jpeg', .84));
  }
  // devolve true se ficou guardada, false se só vale até fechar
  async function adiciona(id, arq) {
    let r;
    try {
      const i = await abre(arq);
      r = { g: await reduz(i, MAX), m: await reduz(i, MINI) };
      if (i.close) i.close();
    } catch { throw new Error('Não foi possível abrir essa imagem. Tente uma foto JPG ou PNG.'); }
    poe(id, r);
    try { await faz('readwrite', s => s.put(r, id)); } catch { return false; }
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { /* opcional */ });
    return true;
  }
  async function remove(id) { await faz('readwrite', s => s.delete(id)); solta(id); }

  /* ---- fila das fotos de sites ---- */
  // este site aceita pedidos de outras páginas (CORS): a cópia salva ocupa só o tamanho real
  const cors = u => /^https:\/\/gta\.wiki\//.test(typeof u === 'string' ? u : u.href);
  const prontas = new Set(), ruins = new Set(), fila = new Set(), ativas = new Map();
  let relogio = 0;
  const vem = (i, on) => { if (i.parentNode) i.parentNode.classList.toggle('vem', on); }; // o desenho pulsa enquanto a foto demora
  function anda() {
    clearTimeout(relogio);
    const agora = Date.now();
    for (const [i, t] of ativas) if (!i.isConnected || agora - t > ESPERA) { ativas.delete(i); if (i.isConnected) i.dispatchEvent(new Event('error')); else i.removeAttribute('src'); } else if (agora - t > 500) vem(i, true);
    let espera = Infinity;
    for (const i of fila) {
      if (!i.isConnected) { fila.delete(i); continue; }
      if (ativas.size >= JUNTAS) break;
      const f = falhas.get(i.dataset.src);
      if (f && f.ate > agora) { espera = Math.min(espera, f.ate - agora); continue; }
      fila.delete(i);
      ativas.set(i, agora); i.src = i.dataset.src;
    }
    if (ativas.size) espera = Math.min(espera, 1000);
    if (espera < Infinity) relogio = setTimeout(anda, espera + 5);
  }
  /* Falha de rede costuma ser passageira (um dos sites falha às vezes): tenta de novo, cada vez mais espaçado.
     Tirar e repor o src faz o navegador pedir outra vez com o mesmo endereço, que é a chave das fotos salvas. */
  const ESPERAS = [1000, 3000, 8000, 15000], falhas = new Map(); // endereço -> { n, ate }
  document.addEventListener('error', e => {
    const i = e.target; if (!i.matches || !i.matches('img[data-foto]')) return;
    const u = i.dataset.src, f = falhas.get(u) || { n: 0, ate: 0 };
    if (navigator.onLine === false || f.n >= ESPERAS.length) return; // segue para quem mostra "foto indisponível"
    e.stopImmediatePropagation();
    if (Date.now() >= f.ate) { f.ate = Date.now() + ESPERAS[f.n++]; falhas.set(u, f); } // a mesma foto na lista e na ficha conta uma vez
    vem(i, false); ativas.delete(i); i.removeAttribute('src'); i.removeAttribute('crossorigin'); fila.add(i); anda();
  }, true);
  function fim(i, bem) {
    const u = i.dataset.src; if (!u) return;
    if (bem) { prontas.add(u); falhas.delete(u); i.classList.add('ok'); if (window.FOTOS_OFF && i.naturalWidth && !/-render-1200\./.test(u)) FOTOS_OFF.vista(u); /* a grande da ficha não é guardada: sem internet vale a da lista */ } else if (navigator.onLine !== false) ruins.add(u);
    vem(i, false); ativas.delete(i); fila.delete(i); anda();
  }
  document.addEventListener('load', e => { if (e.target.matches && e.target.matches('img[data-foto]')) fim(e.target, true); }, true);
  const vigias = new WeakMap();
  // chama depois de desenhar: só entram na fila as fotos que estão na tela ou perto dela
  function observa(raiz) {
    if (vigias.has(raiz)) vigias.get(raiz).disconnect();
    const v = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { v.unobserve(e.target); fila.add(e.target); } anda(); }, { root: raiz, rootMargin: '250px 0px' });
    vigias.set(raiz, v);
    for (const i of raiz.querySelectorAll('img[data-src]:not([src])')) prontas.has(i.dataset.src) ? (i.classList.add('ja'), i.src = i.dataset.src) : v.observe(i); // ja: vista antes, aparece sem transição
    anda();
  }
  // sites que impedem que outros exibam suas imagens: o app nem pede
  const bloqueia = u => /(^|\.)gtabase\.com$/i.test(u.hostname);
  window.FOTOS = { bloqueia, cors, minhas, le, adiciona, remove, observa, fim, ruim: u => ruins.has(u), esquece: u => { if (u) { ruins.delete(u); falhas.delete(u); } else { ruins.clear(); falhas.clear(); } } };
})();
