/* Conquistas do app (não são os troféus do jogo). Nada é gravado: tudo sai do que já está marcado,
   então quem já tinha progresso recebe as medalhas, e desmarcar um veículo tira a dele. */
(function () {
  'use strict';
  const D = {
    chave: '<path fill-rule="evenodd" d="M15 9a11 11 0 0 1 10.4 7.500H46V25h-5v6h-8v-6h-7.600A11 11 0 1 1 15 9zm-1 7.500a4 4 0 1 0 0 8 4 4 0 0 0 0-8z"/>',
    garagem: '<path fill-rule="evenodd" d="M24 4l21 12v28h-7V22H10v22H3V16zM14 26h20v4H14zM14 33h20v4H14zM14 40h20v4H14z"/>',
    trofeu: '<path fill-rule="evenodd" d="M13 4h22v4h9v7c0 6-4 10-10 11-1.6 3-4 5-7 5.700V38h7v6H14v-6h7v-6.300c-3-.700-5.4-2.7-7-5.700C8 25 4 21 4 15V8h9zM9 12.500V15c0 2.5 1.2 4.5 3.6 5.5-.300-2.5-.400-5-.400-8zM39 12.500h-3.200c0 3-.100 5.5-.400 8C37.8 19.5 39 17.5 39 15z"/>',
    coroa: '<path d="M4 13l10.5 8L24 6l9.5 15L44 13l-4 22H8zM8 38h32v5H8z"/>',
    moeda: '<path fill-rule="evenodd" d="M24 3a21 21 0 1 1 0 42 21 21 0 0 1 0-42zm-2.3 7v3.200c-4.2.700-7 3.2-7 6.9 0 4.5 3.6 6 7.8 7 3.8.900 5.2 1.5 5.2 3 0 1.4-1.5 2.2-3.7 2.2-2.6 0-4.4-1-5-3.100H14c.500 3.9 3.2 6.6 7.7 7.300V38h4.600v-2.500c4.5-.700 7.3-3.2 7.3-7 0-4.7-3.7-6.2-8.2-7.3-3.5-.800-4.8-1.3-4.8-2.7 0-1.3 1.3-2 3.3-2 2.2 0 3.6.900 4.1 2.700h5c-.500-3.5-2.9-5.5-6.7-6.100V10z"/>',
    mistura: '<path d="M4 4h18v18H4zM35 3l10 19H25zM13.5 26a9.5 9.5 0 1 1 0 19 9.5 9.5 0 0 1 0-19zM26 27h18v17H26z"/>',
    pino: '<path fill-rule="evenodd" d="M24 2c9 0 16 7 16 16 0 8-6 16-16 28C14 34 8 26 8 18 8 9 15 2 24 2zm0 9.500a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13z"/>',
    carta: '<path fill-rule="evenodd" d="M12 3h24a4 4 0 0 1 4 4v34a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zm12 10l3.3 7 7.7 1-5.6 5.3 1.4 7.600L24 30.200l-6.8 3.7 1.4-7.600L13 21l7.7-1z"/>',
    album: '<path d="M4 8h12v32H4zM18 5h12v35H18zM32.5 9.500l10-2.5 6 31-10 2.500zM2 42h44v3H2z"/>'
  };
  const desenho = i => `<svg class="ic" viewBox="0 0 48 48" fill="currentColor" aria-hidden="true">${D[i]}</svg>`;

  window.Conquistas = function (o) {
    const { V, CATS, REGS, SEM, esc, tenho, cartas } = o, total = V.length;
    const soma = l => l.reduce((a, v) => a + (v.venda || 0), 0);
    // com os mais caros primeiro, quantos veículos bastam para $ 500.000
    const menos500 = V.map(v => v.venda || 0).sort((a, b) => b - a).reduce((a, x) => a.s < 500000 ? { s: a.s + x, n: a.n + 1 } : a, { s: 0, n: 0 }).n;
    function lista() {
      const p = V.filter(v => tenho(v.id)), n = p.length, r = [];
      // forma do selo: quantos veículos ou cartas a conquista pede, no mínimo (até 10, 11 a 99, 100 ou mais)
      const poe = (g, id, nome, desc, feito, meta, ic, itens = meta) => { if (meta > 0) r.push({ g, id, selo: itens <= 10 ? 1 : itens < 100 ? 2 : 3, nome, desc, n: Math.min(feito, meta), t: meta, ok: feito >= meta, ic }); };
      const G = 'Garagem', plural = q => q === 1 ? 'Pegue 1 veículo' : `Pegue ${q} veículos`;
      [[1, 'Primeira chave', 'chave'], [10, 'Novo na cidade', 'garagem'], [50, 'Garagem cheia', 'garagem'], [100, 'Três dígitos', 'trofeu'], [200, 'Febre de garagem', 'trofeu']]
        .forEach(([q, nome, ic]) => { if (q < total) poe(G, 'v' + q, nome, plural(q), n, q, desenho(ic)); });
      const cs = Object.keys(CATS).filter(c => V.some(v => v.categoria === c));
      poe(G, 'mistura', 'De tudo um pouco', 'Pegue um veículo de cada tipo', cs.filter(c => p.some(v => v.categoria === c)).length, cs.length, desenho('mistura'));
      if (soma(V) > 500000) { poe(G, 'dinheiro', 'Meio milhão', 'Junte $ 500.000 em veículos, pelo preço de venda', soma(p), 500000, desenho('moeda'), menos500); r[r.length - 1].pct = true; }
      poe(G, 'tudo', 'Lenda de Leonida', 'Pegue todos os veículos', n, total, desenho('coroa'));
      const NOME = { carro: 'Rei do asfalto', moto: 'Duas rodas', barco: 'Capitão', aviao: 'Nas nuvens', helicoptero: 'Hélice a mil', outro: 'Faz de tudo' };
      const DESC = { carro: 'Pegue todos os carros', moto: 'Pegue todas as motos', barco: 'Pegue todos os barcos', aviao: 'Pegue todos os aviões', helicoptero: 'Pegue todos os helicópteros', outro: 'Pegue todos os outros veículos' };
      cs.forEach(c => { const l = V.filter(v => v.categoria === c); poe('Tipos', 'c-' + c, NOME[c], DESC[c], l.filter(v => tenho(v.id)).length, l.length, ARTE.icone(c)); });
      REGS.filter(x => x !== SEM).forEach(x => { const l = V.filter(v => v.reg === x); poe('Regiões', 'r-' + x, x, 'Pegue todos os veículos da região', l.filter(v => tenho(v.id)).length, l.length, desenho('pino')); });
      const k = cartas();
      if (k) {
        const C = 'Cartas', menores = q => k.tam.slice(0, q).reduce((a, n) => a + n, 0); // cartas dos q menores álbuns
        poe(C, 'k1', 'Primeira figurinha', 'Cole 1 carta', k.n, 1, desenho('carta'));
        poe(C, 'a1', 'Álbum fechado', 'Complete 1 coleção', k.cheios, 1, desenho('album'), menores(1));
        if (k.albuns > 5) poe(C, 'a5', 'Estante cheia', 'Complete 5 coleções', k.cheios, 5, desenho('album'), menores(5));
        poe(C, 'metade', 'Meio caminho', 'Cole metade das cartas', k.n, Math.ceil(k.t / 2), desenho('carta'));
        if (k.albuns > 15) poe(C, 'a15', 'Rumo aos 100%', 'Complete 15 coleções', k.cheios, 15, desenho('trofeu'), menores(15));
        poe(C, 'ktudo', 'Colecionador lendário', 'Cole todas as cartas', k.n, k.t, desenho('coroa'));
      }
      return r;
    }
    const conta = c => c.pct ? `${Math.floor(c.n / c.t * 100)}${IDIOMA.id === 'fr' ? '\u00a0%' : '%'}` : `${c.n} de ${c.t}`;
    const anel = c => c.ok ? ' role="img" aria-label="Conquistada"' : ` style="--p:${c.n ? Math.max(3, c.n / c.t * 100).toFixed(1) : 0}"`;
    const item = c => `<li class="cq cq-s${c.selo}${c.ok ? ' ok' : ''}"><span class="cq-m"${anel(c)}>${c.ic}</span><strong>${esc(c.nome)}</strong><small>${esc(c.desc)}</small>${c.ok ? '' : `<em>${conta(c)}</em>`}</li>`;
    const proxima = l => l.filter(c => !c.ok).sort((a, b) => b.n / b.t - a.n / a.t || a.t - b.t)[0];
    return {
      lista, trofeu: () => desenho('trofeu'),
      botao() {
        const l = lista(), f = l.filter(c => c.ok).length, prox = proxima(l);
        return `<span class="cq-m">${desenho('trofeu')}</span><span class="cq-tx"><b>Conquistas</b><small>${prox ? `<span>Próxima:</span> <span>${esc(prox.nome)}</span>` : 'Você ganhou todas!'}</small></span><span class="cq-n">${f}/${l.length}</span>`;
      },
      folha() {
        const l = lista(), f = l.filter(c => c.ok).length, p = proxima(l);
        return `<h2 id="folha-t" tabindex="-1">Conquistas</h2><div class="cq-topo${p ? '' : ' tudo'}"><strong>${f} de ${l.length}</strong><progress max="${l.length}" value="${f}" aria-label="Progresso das conquistas"></progress></div><p class="nota">São conquistas deste app, não os troféus do jogo.</p>
${p ? `<div class="cq-px"><span class="cq-m"${anel(p)}>${p.ic}</span><div><span>Próxima:</span><strong>${esc(p.nome)}</strong><small>${esc(p.desc)}</small><em>${conta(p)}</em></div></div>` : '<p class="nota">Você ganhou todas!</p>'}
<div class="cq-leg"><p>A forma do selo mostra quantos veículos ou cartas a conquista pede:</p><span><i class="cq-s1"></i>até 10</span><span><i class="cq-s2"></i>11 a 99</span><span><i class="cq-s3"></i>100 ou mais</span></div>
${[...new Set(l.map(c => c.g))].map(g => `<h3 class="cq-g"><span>${g}</span><b>${l.filter(c => c.g === g && c.ok).length}/${l.filter(c => c.g === g).length}</b></h3><ul class="cqs">${l.filter(c => c.g === g).map(item).join('')}</ul>`).join('')}`;
      }
    };
  };
})();
