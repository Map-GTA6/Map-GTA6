/* Mapa oficial sem internet. O service worker baixa a imagem do site da Rockstar Games para este aparelho e a
   guarda num cache próprio. Só vale como salvo depois que a imagem abre de verdade: a resposta é opaca. */
(function () {
  'use strict';
  if (!/^https?:$/.test(location.protocol) || !isSecureContext || !('serviceWorker' in navigator) || !window.caches) return;
  const PREF = 'garagem.mapa.v1', TEXTO = { sem: 'O mapa ainda não está salvo neste aparelho.', baixando: 'Baixando o mapa (cerca de 2 MB)…', salvo: 'Mapa salvo para usar offline.' };
  let estado = 'sem', msg = '', tentou = false;
  const naoQuer = v => { try { if (v === undefined) return localStorage.getItem(PREF) === 'removido'; if (v) localStorage.setItem(PREF, 'removido'); else localStorage.removeItem(PREF); } catch { /* sem acesso */ } return false; };
  const pede = (tipo, ms, dados) => new Promise((ok, no) => {
    const sw = navigator.serviceWorker.controller; if (!sw) return no(new Error('sem service worker'));
    const c = new MessageChannel(), t = setTimeout(() => no(new Error('demorou')), ms);
    c.port1.onmessage = e => { clearTimeout(t); c.port1.close(); e.data && e.data.ok ? ok(e.data) : no(new Error('falhou')); };
    sw.postMessage({ ...dados, tipo }, [c.port2]);
  });

  function desenha() {
    const d = document.getElementById('mapa-off'); if (!d) return;
    const foco = d.contains(document.activeElement);
    d.innerHTML = `<p role="status">${TEXTO[estado]}${msg ? ' ' + msg : ''}</p>` + (estado === 'baixando' ? '' : `<button type="button" class="bt" data-off="baixa">${estado === 'salvo' ? 'Baixar de novo' : 'Baixar mapa'}</button>`)
      + (estado === 'salvo' ? '<button type="button" class="bt" data-off="tira">Remover mapa salvo</button>' : '');
    if (foco) { const b = d.querySelector('button') || document.getElementById('z-legenda'); b.focus(); }
  }
  async function baixa(auto) {
    if (estado === 'baixando') return;
    const antes = estado; estado = 'baixando'; msg = ''; desenha();
    try {
      await pede('MAPA_BAIXAR', 185000);
      const i = new Image(); i.referrerPolicy = 'no-referrer'; i.src = OFICIAL.inteiro + '?garagem=conferir&t=' + Date.now();
      await i.decode();
      if (!OFICIAL.proporcao(i) || i.naturalWidth < 2000) throw new Error('outra imagem');
      await pede('MAPA_CONFERIDO', 20000);
      estado = 'salvo'; naoQuer(false);
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { /* opcional */ });
      document.dispatchEvent(new Event('garagem:mapasalvo'));
    } catch {
      pede('MAPA_DESCARTAR', 5000).catch(() => { /* fica para a próxima */ });
      estado = antes; msg = antes === 'salvo' ? 'Não deu para baixar de novo; o anterior continua salvo.' : auto ? '' : 'Não deu para baixar. Confira a internet e tente de novo.';
    }
    desenha();
  }
  async function tira() {
    try { await pede('MAPA_REMOVER', 10000); estado = 'sem'; msg = ''; naoQuer(true); } catch { msg = 'Não deu para remover. Tente de novo.'; }
    desenha();
  }
  // depois da primeira abertura com internet; quem removeu ou economiza dados decide pelo botão
  function sozinho() {
    const poupa = navigator.connection && navigator.connection.saveData;
    if (tentou || estado !== 'sem' || poupa || naoQuer() || navigator.onLine === false || !navigator.serviceWorker.controller || !document.querySelector('#oficial img[src^="http"]')) return;
    tentou = true; baixa(true);
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-off]'); if (b) b.dataset.off === 'baixa' ? baixa() : tira(); });
    const pronto = navigator.serviceWorker.ready.then(() => navigator.serviceWorker.controller || new Promise(ok => navigator.serviceWorker.addEventListener('controllerchange', ok, { once: true })));
  window.MAPA_OFF = { desenha, estado: () => estado, pede, pronto };
  pronto.then(() => pede('MAPA_ESTADO', 10000)).then(r => { if (r.salvo && estado === 'sem') estado = 'salvo'; desenha(); sozinho(); }).catch(() => { /* versão antiga ainda no comando */ });
  document.addEventListener('garagem:mapa', () => pronto.then(() => setTimeout(sozinho, 1500)));
  GARAGEM.camadas();
})();
