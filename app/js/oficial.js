/* Mapa oficial: a imagem fica no site da Rockstar Games (ou no arquivo que a pessoa escolheu).
   O projeto não traz cópia dela. No aparelho da pessoa ela pode ficar guardada: pelo service worker (versão instalável),
   em quadros de alta resolução (hd.js) ou como arquivo escolhido (abaixo). Medidas da grade feitas na versão de 2805 x 3840. */
(function () {
  'use strict';
  const L = 2805, A = 3840;
  const COL = [92, 380, 672, 964, 1256, 1548, 1840, 2132, 2424, 2713];                                  // 1 a 9
  const LIN = [92, 312, 604, 896, 1188, 1481, 1773, 2065, 2357, 2649, 2941, 3233, 3526, 3749];           // A a M
  const E = 1000 / L, ALTURA = A * E; // no mundo do mapa a imagem tem 1000 de largura
  const BASE = 'https://www.rockstargames.com/VI/_next/static/media/Leonida_Map_Poster.08ir77j-.26ny.jpg';
  function quadrado(g) {
    const m = /^([A-M])([1-9])$/.exec(String(g || '').trim().toUpperCase());
    if (!m) return null;
    const l = m[1].charCodeAt(0) - 65, c = m[2] - 1;
    return { g: m[0], x0: COL[c] * E, x1: COL[c + 1] * E, y0: LIN[l] * E, y1: LIN[l + 1] * E };
  }

  /* arquivo da pessoa: só neste aparelho */
  const db = () => new Promise((ok, no) => {
    const r = indexedDB.open('garagem-mapa', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('arquivo');
    r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => no(r.error);
  });
  const faz = async (modo, f) => {
    const d = await db();
    try {
      return await new Promise((ok, no) => { const t = d.transaction('arquivo', modo), r = f(t.objectStore('arquivo')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); });
    } finally { d.close(); }
  };
  const proporcao = i => Math.abs(i.naturalWidth / i.naturalHeight / (L / A) - 1) <= .01;
  async function confere(arq) {
    if (!/^image\/(jpeg|png)$/.test(arq.type)) throw new Error('Escolha um arquivo JPG, PNG ou ZIP.');
    const u = URL.createObjectURL(arq), i = new Image();
    try { i.src = u; await i.decode(); } catch { URL.revokeObjectURL(u); throw new Error('Não foi possível abrir essa imagem.'); }
    if (!proporcao(i)) { URL.revokeObjectURL(u); throw new Error('Essa imagem não tem o formato do mapa oficial inteiro.'); }
    return u;
  }
  window.OFICIAL = {
    ALTURA, LIM: [COL[0] * E, LIN[0] * E, COL[9] * E, LIN[13] * E], quadrado, confere, proporcao, inteiro: BASE, largura: L,
    niveis: [640, 1280, 1920, 2560, 3840], // o último é o arquivo original, 2805 de largura, mais limpo que o recomprimido
    endereco: w => w >= 3840 ? BASE : `${BASE}?akim=1&imdensity=1&imwidth=${w}`,
    le: () => faz('readonly', s => s.get('mapa')), guarda: a => faz('readwrite', s => s.put(a, 'mapa')), apaga: () => faz('readwrite', s => s.delete('mapa'))
  };
})();
