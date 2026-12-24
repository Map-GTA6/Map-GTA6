/* Fotos dos veículos sem internet, guardadas pelo service worker só neste aparelho.
   As que a pessoa vê ficam guardadas; o botão baixa as que faltam, uma por vez e com pausa entre elas. */
(function () {
  'use strict';
  if (!window.MAPA_OFF) return;
  const { pede, pronto } = MAPA_OFF, CHAVE = 'garagem.fotos.v1', PAUSA = 1500, LIMITE = 30000, FALHAS = 10, ESPERAS = [3000, 8000, 15000, 30000];
  const salvas = new Set(), pulou = new Set();
  let estado = 'parado', msg = '', vez = 0; // parado, confirma, baixando, pausado
  const total = () => GARAGEM.fotos(), quantas = l => l.filter(u => salvas.has(u)).length;
  const lembra = v => { try { if (v) localStorage.setItem(CHAVE, 'andamento'); else localStorage.removeItem(CHAVE); } catch { /* sem acesso */ } };
  const espera = ms => new Promise(ok => setTimeout(ok, ms));
  const poupa = () => { const c = navigator.connection; return c && (c.saveData || c.type === 'cellular'); };

  function desenha() {
    const l = total(), n = quantas(l), m = l.length;
    for (const d of document.querySelectorAll('[data-fotos-off]')) {
      if (!m) { d.innerHTML = ''; continue; }
      const chave = [estado, msg, n === m, n > 0, m].join('|');
      if (d.dataset.chave !== chave || !d.firstChild) { // só refaz os botões quando mudam, para não perder o foco
        const foco = d.contains(document.activeElement), b = (a, t) => `<button type="button" class="bt" data-fotos="${a}">${t}</button>`;
        d.dataset.chave = chave;
        d.innerHTML = `<p class="conta"></p>${estado === 'baixando' || estado === 'pausado' ? `<progress max="${m}" aria-label="Fotos baixadas"></progress>` : ''}<p class="nota" role="status"></p>`
          + (estado === 'baixando' ? b('pausa', 'Pausar') + b('cancela', 'Cancelar') : estado === 'pausado' ? b('baixa', 'Continuar') + b('cancela', 'Cancelar')
            : estado === 'confirma' ? b('sim', 'Baixar mesmo assim') + b('cancela', 'Cancelar') : (n < m ? b('baixa', 'Baixar fotos para usar offline') : '') + (n ? b('tira', 'Remover fotos baixadas') : ''));
        d.querySelector('.nota').textContent = msg;
        if (foco) { const x = d.querySelector('button'); if (x) x.focus({ preventScroll: true }); }
      }
      d.querySelector('.conta').textContent = estado === 'baixando' ? `Baixando fotos: ${n} de ${m}` : estado === 'pausado' ? `Em pausa: ${n} de ${m} fotos salvas` : n === m ? `Todas as ${m} fotos estão salvas para usar offline.` : n ? `${n} de ${m} fotos salvas para usar offline.` : 'As fotos que você vê ficam salvas para usar offline.';
      const p = d.querySelector('progress'); if (p) p.value = n;
    }
  }
  const muda = (e, m = '') => { estado = e; msg = m; lembra(e === 'baixando' || e === 'pausado'); desenha(); };

  async function guarda(u) { // só depois de a imagem abrir
    const r = await pede('FOTO_ABRIU', 40000, { url: u });
    if (r.cota) return false;
    salvas.add(u); return true;
  }
  async function uma(u) {
    const i = new Image(); let t; i.referrerPolicy = 'no-referrer';
    try {
      i.src = u;
      await Promise.race([i.decode(), new Promise((_, no) => { t = setTimeout(() => no(new Error('demorou')), LIMITE); })]);
      if (!i.naturalWidth) throw new Error('vazia');
    } catch (x) { i.removeAttribute('src'); throw x; } finally { clearTimeout(t); }
    return guarda(u);
  }
  async function baixa() {
    const eu = ++vez; let falhas = 0;
    pulou.clear(); muda('baixando');
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { /* opcional */ });
    const tenta = total().filter(u => !salvas.has(u)).map(u => [u, 0]); // falhas passageiras voltam para o fim da fila
    for (let i = 0; i < tenta.length; i++) {
      const [u, volta] = tenta[i];
      if (salvas.has(u)) continue;
      if (volta && volta !== tenta[i - 1][1]) { muda('baixando', 'Tentando de novo as que falharam…'); falhas = 0; await espera(ESPERAS[volta - 1]); if (eu !== vez) return; }
      if (navigator.onLine === false) { muda('pausado', 'Sem internet. Continue quando ela voltar.'); return; }
      let coube = true;
      try { coube = await uma(u); falhas = 0; } catch { falhas++; if (volta < ESPERAS.length) tenta.push([u, volta + 1]); else pulou.add(u); }
      if (eu !== vez) { desenha(); return; }
      if (!coube) { muda('parado', `Acabou o espaço que o navegador dá ao app: ${quantas(total())} fotos ficaram salvas. O mapa, o progresso e as suas fotos não foram afetados.`); return; }
      // com um terço falhando ao acaso, dez seguidas quase nunca acontecem
      if (falhas >= FALHAS) { muda('pausado', 'O site das fotos parou de responder. Tente continuar mais tarde.'); return; }
      desenha(); await espera(PAUSA);
      if (eu !== vez) return;
    }
    muda('parado', pulou.size ? `${pulou.size} ${pulou.size === 1 ? 'foto não abriu' : 'fotos não abriram'} e não ${pulou.size === 1 ? 'foi salva' : 'foram salvas'}.` : '');
  }
  const ACAO = {
    baixa: () => estado === 'parado' && poupa() ? muda('confirma', 'Você está em dados móveis ou com economia de dados. São muitas fotos; prefira o Wi-Fi.') : baixa(),
    sim: baixa,
    pausa: () => { vez++; muda('pausado'); },
    cancela: () => { vez++; muda('parado', estado === 'confirma' ? '' : 'Cancelado. As fotos já salvas continuam aqui.'); },
    tira: async () => { try { await pede('FOTOS_REMOVER', 20000); salvas.clear(); muda('parado', 'Fotos baixadas removidas.'); } catch { muda('parado', 'Não deu para remover. Tente de novo.'); } }
  };
  document.addEventListener('click', e => { const b = e.target.closest('[data-fotos]'); if (b) ACAO[b.dataset.fotos](); });
  window.FOTOS_OFF = {
    desenha, tem: u => salvas.has(u),
    vista: u => { if (!salvas.has(u)) pronto.then(() => guarda(u)).then(desenha).catch(() => { /* só não fica salva */ }); }
  };
  try { if (localStorage.getItem(CHAVE)) { estado = 'pausado'; msg = 'O download foi interrompido.'; } } catch { /* sem acesso */ }
  pronto.then(() => pede('FOTOS_ESTADO', 20000, { atuais: total() })).then(r => { r.urls.forEach(u => salvas.add(u)); if (estado === 'pausado' && quantas(total()) === total().length) { estado = 'parado'; msg = ''; lembra(false); } GARAGEM.redesenha(); }).catch(() => { /* versão antiga no comando */ });
  GARAGEM.redesenha();
})();
