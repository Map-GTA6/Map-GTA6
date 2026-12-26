/* Fotos dos veículos e imagens das cartas sem internet, guardadas pelo service worker só neste aparelho.
   As que a pessoa vê ficam guardadas; o botão baixa as que faltam, uma por vez e com pausa entre elas. */
(function () {
  'use strict';
  if (!window.MAPA_OFF) return;
  const { pede, pronto } = MAPA_OFF, PAUSA = 1500, PAUSA_CARTAS = 300, LIMITE = 30000, FALHAS = 10, ESPERAS = [3000, 8000, 15000, 30000];
  const salvas = new Set(), quantas = l => l.filter(u => salvas.has(u)).length;
  const espera = ms => new Promise(ok => setTimeout(ok, ms));
  const poupa = () => { const c = navigator.connection; return c && (c.saveData || c.type === 'cellular'); };
  async function guarda(u) { // só depois de a imagem abrir
    const r = await pede('FOTO_ABRIU', 40000, { url: u, cors: FOTOS.cors(u) });
    if (r.cota) return false;
    salvas.add(u); return true;
  }
  async function uma(u) {
    const i = new Image(); let t; i.referrerPolicy = 'no-referrer'; if (FOTOS.cors(u)) i.crossOrigin = 'anonymous';
    try {
      i.src = u;
      await Promise.race([i.decode(), new Promise((_, no) => { t = setTimeout(() => no(new Error('demorou')), LIMITE); })]);
      if (!i.naturalWidth) throw new Error('vazia');
    } catch (x) { i.removeAttribute('src'); throw x; } finally { clearTimeout(t); }
    return guarda(u);
  }

  // um controle de download; atr = atributo dos botões, tx = textos
  function controle({ CHAVE, atr, total, tudo = total, pausa, tx }) {
    const pulou = new Set();
    let estado = 'parado', msg = '', vez = 0; // parado, confirma, baixando, pausado
    const lembra = v => { try { if (v) localStorage.setItem(CHAVE, 'andamento'); else localStorage.removeItem(CHAVE); } catch { /* sem acesso */ } };
    function desenha() {
      const l = total(), n = quantas(l), m = l.length;
      for (const d of document.querySelectorAll(`[data-${atr}-off]`)) {
        if (!m) { d.innerHTML = ''; continue; }
        const chave = [estado, msg, n === m, n > 0, m].join('|');
        if (d.dataset.chave !== chave || !d.firstChild) { // só refaz os botões quando mudam, para não perder o foco
          const foco = d.contains(document.activeElement), b = (a, t) => `<button type="button" class="bt" data-${atr}="${a}">${t}</button>`;
          d.dataset.chave = chave;
          d.innerHTML = `<p class="conta"></p>${estado === 'baixando' || estado === 'pausado' ? `<progress max="${m}" aria-label="${tx.barra}"></progress>` : ''}<p class="nota" role="status"></p>`
            + (estado === 'baixando' ? b('pausa', 'Pausar') + b('cancela', 'Cancelar') : estado === 'pausado' ? b('baixa', 'Continuar') + b('cancela', 'Cancelar')
              : estado === 'confirma' ? b('sim', 'Baixar mesmo assim') + b('cancela', 'Cancelar') : (n < m ? b('baixa', tx.baixar) : '') + (n ? b('tira', tx.remover) : ''));
          d.querySelector('.nota').textContent = msg;
          if (foco) { const x = d.querySelector('button'); if (x) x.focus({ preventScroll: true }); }
        }
        d.querySelector('.conta').textContent = tx.conta(estado, n, m);
        const p = d.querySelector('progress'); if (p) p.value = n;
      }
    }
    const muda = (e, m = '') => { estado = e; msg = m; lembra(e === 'baixando' || e === 'pausado'); desenha(); };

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
        if (!coube) { muda('parado', tx.cheio(quantas(total()))); return; }
        // com um terço falhando ao acaso, dez seguidas quase nunca acontecem
        if (falhas >= FALHAS) { muda('pausado', tx.mudo); return; }
        desenha(); await espera(pausa);
        if (eu !== vez) return;
      }
      muda('parado', pulou.size ? tx.pulou(pulou.size) : '');
    }
    const ACAO = {
      baixa: () => estado === 'parado' && poupa() ? muda('confirma', tx.movel) : baixa(),
      sim: baixa,
      pausa: () => { vez++; muda('pausado'); },
      cancela: () => { vez++; muda('parado', estado === 'confirma' ? '' : tx.cancelado); },
      tira: async () => { try { const l = tudo(); await pede('FOTOS_REMOVER', 20000, { quais: l }); l.forEach(u => salvas.delete(u)); muda('parado', tx.removidas); } catch { muda('parado', 'Não deu para remover. Tente de novo.'); } }
    };
    document.addEventListener('click', e => { const b = e.target.closest(`[data-${atr}]`); if (b) ACAO[b.dataset[atr]](); });
    try { if (localStorage.getItem(CHAVE)) { estado = 'pausado'; msg = 'O download foi interrompido.'; } } catch { /* sem acesso */ }
    return { desenha, confere() { if (estado === 'pausado' && quantas(total()) === total().length) { estado = 'parado'; msg = ''; lembra(false); } } };
  }

  const todos = [controle({
    CHAVE: 'garagem.fotos.v1', atr: 'fotos', total: () => GARAGEM.fotos(), pausa: PAUSA, tx: {
      barra: 'Fotos baixadas', baixar: 'Baixar fotos para usar offline', remover: 'Remover fotos baixadas', removidas: 'Fotos baixadas removidas.', cancelado: 'Cancelado. As fotos já salvas continuam aqui.',
      movel: 'Você está em dados móveis ou com economia de dados. São muitas fotos; prefira o Wi-Fi.', mudo: 'O site das fotos parou de responder. Tente continuar mais tarde.',
      cheio: n => `Acabou o espaço que o navegador dá ao app: ${n} fotos ficaram salvas. O mapa, o progresso e as suas fotos não foram afetados.`,
      pulou: n => `${n} ${n === 1 ? 'foto não abriu' : 'fotos não abriram'} e não ${n === 1 ? 'foi salva' : 'foram salvas'}.`,
      conta: (e, n, m) => e === 'baixando' ? `Baixando fotos: ${n} de ${m}` : e === 'pausado' ? `Em pausa: ${n} de ${m} fotos salvas` : n === m ? `Todas as ${m} fotos estão salvas para usar offline.` : n ? `${n} de ${m} fotos salvas para usar offline.` : 'As fotos que você vê ficam salvas para usar offline.'
    }
  }), controle({
    CHAVE: 'garagem.artes.v1', atr: 'cartas', total: () => GARAGEM.artes(), tudo: () => GARAGEM.fotosCartas(), pausa: PAUSA_CARTAS, tx: {
      barra: 'Imagens baixadas', baixar: 'Baixar imagens do álbum para usar offline', remover: 'Remover imagens do álbum', removidas: 'Imagens do álbum removidas.', cancelado: 'Cancelado. As imagens já salvas continuam aqui.',
      movel: 'Você está em dados móveis ou com economia de dados. São muitas imagens; prefira o Wi-Fi.', mudo: 'O site das imagens parou de responder. Tente continuar mais tarde.',
      cheio: n => `Acabou o espaço que o navegador dá ao app: ${n} imagens ficaram salvas. O mapa, o progresso e as suas fotos não foram afetados.`,
      pulou: n => n === 1 ? '1 imagem não abriu e não foi salva.' : `${n} imagens não abriram e não foram salvas.`,
      conta: (e, n, m) => e === 'baixando' ? `Baixando imagens: ${n} de ${m}` : e === 'pausado' ? `Em pausa: ${n} de ${m} imagens salvas` : n === m ? `Todas as ${m} imagens do álbum estão salvas para usar offline.` : n ? `${n} de ${m} imagens salvas para usar offline.` : 'As imagens que você vê ficam salvas para usar offline.'
    }
  })];
  const desenha = () => todos.forEach(x => x.desenha());
  window.FOTOS_OFF = {
    desenha, tem: u => salvas.has(u),
    vista: u => { if (!salvas.has(u)) pronto.then(() => guarda(u)).then(desenha).catch(() => { /* só não fica salva */ }); }
  };
  // o que está salvo só muda a lista e o álbum sem internet; com ela, basta o quadro do download
  const atualiza = () => navigator.onLine === false ? GARAGEM.redesenha() : desenha();
  pronto.then(() => pede('FOTOS_ESTADO', 20000, { atuais: [...GARAGEM.fotos(), ...GARAGEM.fotosCartas(), ...GARAGEM.fotosSegredos()] })).then(r => { r.urls.forEach(u => salvas.add(u)); todos.forEach(x => x.confere()); atualiza(); }).catch(() => { /* versão antiga no comando */ });
  atualiza();
})();
