/* Favoritos: veículos e cartas com estrela. Ficam só neste aparelho, numa lista única de ids. */
window.Favoritos = function (o) {
  'use strict';
  const CHAVE = 'garagem.favoritos.v1', E = new Set();
  const le = () => { try { const d = JSON.parse(localStorage.getItem(CHAVE)); return d && Array.isArray(d.ids) ? d.ids.filter(i => typeof i === 'string') : []; } catch { return []; } };
  le().forEach(i => E.add(i));
  // relê antes de gravar: outra janela pode ter mudado a lista
  let semDisco = false;
  function salva(muda) {
    if (!semDisco) { E.clear(); le().forEach(i => E.add(i)); }
    muda(E);
    try { localStorage.setItem(CHAVE, JSON.stringify({ ids: [...E] })); semDisco = false; } catch { if (!semDisco) { semDisco = true; o.semDisco(); } }
  }
  addEventListener('storage', e => {
    if (e.key !== CHAVE && e.key !== null) return;
    const d = le(); if (d.length === E.size && d.every(i => E.has(i))) return;
    E.clear(); d.forEach(i => E.add(i)); o.mudou();
  });
  const ESTRELA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.600l2.600 5.300 5.800.800-4.200 4.100 1 5.800-5.200-2.700-5.200 2.700 1-5.800-4.200-4.100 5.800-.800z"/></svg>';
  return {
    // no mapa: estrelinha no canto do pino do favorito, ou do grupo que tem algum
    pino: (d, ...ids) => ids.some(i => E.has(i)) ? { ...d, html: d.html + `<b class="pf">${ESTRELA}</b>`, rot: IDIOMA.pronto(`${IDIOMA.t(d.rot)}, ${IDIOMA.t(ids.length > 1 ? 'com favoritos' : 'favorito')}`) } : d,
    ESTRELA, tem: i => E.has(i), lista: () => [...E],
    poe: (i, on) => salva(s => on ? s.add(i) : s.delete(i)),
    junta(l) { let novos = []; salva(s => { novos = [...new Set(l)].filter(i => !s.has(i)); novos.forEach(i => s.add(i)); }); return novos; },
    tira: l => salva(s => l.forEach(i => s.delete(i)))
  };
};
