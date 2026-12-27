/* Aba Guia: o que fazer em cada capítulo da história. Mostra um capítulo por vez, para não dar spoiler.
   Os textos vêm prontos nos três idiomas em dados/guia.json, cada tarefa com as páginas que a confirmam. */
(function () {
  'use strict';
  const CHAVE = 'garagem.guia.v1', L = { pt: 0, en: 1, fr: 2 }[IDIOMA.id] || 0;
  const DES = {
    missao: 'M5 21V4M5 4h12l-2.500 4.500L17 13H5', item: 'M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8', arma: 'M12 3v4M12 17v4M3 12h4M17 12h4M12 6.500a5.500 5.500 0 1 0 0 11 5.500 5.500 0 0 0 0-11z',
    carro: 'M4 16v-3l2-5.500h12L20 13v3zM4 13h16M7 16v2.500M17 16v2.500', dinheiro: 'M3 7h18v10H3zM12 9.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5z', casal: 'M12 20C6 15.500 3.500 12.500 3.500 9A4.300 4.300 0 0 1 12 7.500 4.300 4.300 0 0 1 20.500 9c0 3.500-2.500 6.500-8.500 11z',
    segredo: 'M12 3l2.400 6.100 6.600.400-5.100 4.200 1.700 6.300L12 16.400 6.400 20l1.700-6.300L3 9.500l6.600-.400z', salvar: 'M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6'
  };
  window.Guia = function (o) {
    const { esc, plural } = o, G = o.dados, C = G.capitulos, T = G.tarefas, IDS = new Set(T.map(t => t.id)), raiz = o.raiz;
    const le = () => { try { const d = JSON.parse(localStorage.getItem(CHAVE)); return d && typeof d === 'object' ? d : {}; } catch { return {}; } };
    const lista = d => Array.isArray(d.feitas) ? d.feitas.filter(i => i && typeof i === 'string') : null; // null = texto inválido
    const ini = le(), E = { cap: C.some(c => c.n === ini.cap) ? ini.cap : 0, falta: !!ini.falta, visto: ini.visto === true };
    let feitas = new Set(lista(ini)), semDisco = false;
    function salva(muda) {
      if (muda) { if (!semDisco) { const d = le(), l = lista(d); if (l) feitas = new Set(l); if (d.visto === true) E.visto = true; } muda(feitas); } // outra janela pode ter marcado
      try { localStorage.setItem(CHAVE, JSON.stringify({ feitas: [...feitas], cap: E.cap, falta: E.falta, visto: E.visto })); semDisco = false; } catch { if (!semDisco) { semDisco = true; o.toast('O progresso não será salvo neste navegador.'); } }
    }
    const x = l => { const s = IDIOMA.fino(l[L].replace(/([$\d]) (?=[\d$%])/g, '$1\u00a0').replace(/ (?=[:;?!%])/g, '\u00a0')); IDIOMA.pronto(s); return esc(s); }, do_ = n => T.filter(t => t.c === n), quantas = l => l.filter(t => feitas.has(t.id)).length;
    const capAtual = () => C.find(c => c.n === E.cap);
    const NOME = { 'gtaplaybook.com': 'GTA Playbook', 'www.gtabase.com': 'GTABase' };
    function fontes(t) { // uma ligação por site: a página mais específica vem primeiro
      const v = new Map(); for (const u of t.f) { const h = new URL(u).hostname; if (!v.has(h)) v.set(h, u); }
      return `<span>${v.size > 1 ? 'Fontes:' : 'Fonte:'}</span> ` + [...v].map(([h, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(IDIOMA.pronto(NOME[h] || h))}<span class="so-leitor"> (abre em outra aba)</span></a>`).join(', ');
    }
    const abertos = new Set(), larga = matchMedia('(min-width: 900px)'); // gavetas abertas continuam abertas ao redesenhar
    raiz.addEventListener('toggle', e => { const li = e.target.closest('[data-g]'), k = li ? li.dataset.g : 'perde'; if (e.target.isConnected) abertos[e.target.open ? 'add' : 'delete'](k); }, true);
    let levou = false, vez = ''; // a primeira que falta, na ordem da tela: a única com fundo
    const cartao = t => { const ok = feitas.has(t.id);
      return `<li class="gi${ok ? ' feita' : t.id === vez ? ' vez' : ''}" data-g="${t.id}"><label>${t.id === vez ? '<span class="so-leitor">Próxima etapa:</span>' : ''}<input type="checkbox" data-guia="${t.id}" ${ok ? 'checked' : ''}><svg class="gi-ic t-${t.tipo}" viewBox="0 0 24 24" aria-hidden="true"><path d="${DES[t.tipo]}"/></svg><strong id="gt-${t.id}">${x(t.t)}</strong></label>
${t.ate ? `<p class="gi-ate${t.ate[1] === 'Before ' + C.find(c => c.n === t.c).fim ? ' no-fim' : ''}">${x(t.ate)}</p>` : ''}<p>${x(t.d)}</p>${t.dv ? `<details class="gi-dv"${abertos.has(t.id) ? ' open' : ''}><summary>Fontes divergem</summary><p>${x(t.dv)}</p></details>` : ''}
<div class="gi-pe"><p>${fontes(t)}</p>${t.v && o.temVeiculo(t.v) ? `<button type="button" class="link" data-guia-v="${esc(t.v)}" aria-describedby="gt-${t.id}">Ver veículo</button>` : ''}${t.k && o.temCarta(t.k) ? `<button type="button" class="link" data-guia-k="${esc(t.k)}" aria-describedby="gt-${t.id}">Ver carta</button>` : ''}</div></li>`; };
    const grupo = (titulo, nota, l) => { const v = E.falta ? l.filter(t => !feitas.has(t.id)) : l; return v.length ? `<section class="gg"><h3>${titulo} <span class="gg-n">${quantas(l)}/${l.length}</span></h3><p class="nota">${nota}</p><ul>${v.map(cartao).join('')}</ul></section>` : ''; };
    const abas = () => `<div class="gcaps" role="group" aria-label="Capítulos">${C.map(c => { const l = do_(c.n), q = quantas(l); return `<button type="button" data-cap="${c.n}" aria-pressed="${E.cap === c.n}" aria-label="Capítulo ${c.n}: ${q} de ${l.length} feitas"><b>${c.n}</b>${q === l.length ? '<i>✓</i>' : `<i style="--p:${Math.round(q / l.length * 100)}%"></i>`}</button>`; }).join('')}</div>`;
    const filtro = () => `<div class="seg gseg" role="group" aria-label="Mostrar tarefas"><button type="button" data-gf="todas" aria-pressed="${!E.falta}">Todas</button><button type="button" data-gf="falta" aria-pressed="${E.falta}">Faltam</button></div>`;
    const resumo = c => { const l = do_(c.n), q = quantas(l); return `<div class="pt${q === l.length ? ' cheio' : ''}"><strong>${q === l.length ? 'Capítulo completo!' : `${q} de ${l.length} feitas`}</strong>${filtro()}</div><progress max="${l.length}" value="${q}" aria-label="${plural(q, 'tarefa feita', 'tarefas feitas')}"></progress>`; };
    // como achar de novo, depois de redesenhar, o que estava com o foco
    function chaveFoco(a) {
      const d = a.dataset, li = a.closest('[data-g]');
      if (a.matches('summary')) return li ? `[data-g="${li.dataset.g}"] summary` : '.gperde summary';
      if (li) return `[data-g="${li.dataset.g}"] ` + (d.guia ? 'input' : d.guiaV ? '[data-guia-v]' : d.guiaK ? '[data-guia-k]' : `a[href="${CSS.escape(a.getAttribute('href') || '')}"]`);
      return d.cap ? `${a.classList.contains('gprox') ? '.gprox' : '.gcaps '}[data-cap="${d.cap}"]` : d.gf ? `[data-gf="${d.gf}"]` : 'gzera' in d ? '[data-gzera]' : a.matches('.doa') ? '.doa' : '#guia-t';
    }
    const focaTitulo = () => titulo().focus({ preventScroll: true }), titulo = () => document.getElementById('guia-t');
    function desenha(topo) {
      if (!E.visto && raiz.querySelector('[data-gvisto]')) return;
      if (!E.visto) { // aviso antes de qualquer nome de missão
        raiz.innerHTML = `<section class="gaviso" aria-labelledby="guia-t"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.500 21.500 20h-19zM12 10v4.500M12 17.300v.1"/></svg><h2 id="guia-t" tabindex="-1">Aviso de spoilers</h2><p>Este guia fala das missões e da história do GTA 6.</p><p>Você escolhe o capítulo em que está, e os outros continuam escondidos.</p><button type="button" class="bt grande forte" data-gvisto>Entendi, abrir o guia</button></section>`;
        return;
      }
      const st = raiz.scrollTop, a = raiz.contains(document.activeElement) ? document.activeElement : null, foco = a && chaveFoco(a), c = capAtual();
      vez = c ? (['so', 'ini', 'fim'].flatMap(g => do_(c.n).filter(t => t.g === g)).find(t => !feitas.has(t.id)) || {}).id : '';
      const cheio = c && quantas(do_(c.n)) === do_(c.n).length, prox = c && C.some(z => z.n === c.n + 1) ? `<button type="button" class="bt grande gprox" data-cap="${c.n + 1}">Abrir o Capítulo ${c.n + 1}</button>` : ''; // completo: o próximo passo fica no alto
      raiz.innerHTML = `<div class="gtopo${c ? '' : ' sem'}"><h2 id="guia-t" tabindex="-1">Em que capítulo você está?</h2>${abas()}<p class="nota gspoiler">Contém spoilers: fala das missões da história.</p></div>` + (!c ? `<p class="gcomo">Você vê o que some quando ele acaba e o que vale a pena fazer. Os outros ficam escondidos, para não dar spoiler.</p>` : `
<section class="gcap" aria-label="Capítulo ${c.n}"><p class="gcap-n">Capítulo ${c.n}</p><p class="gcap-t" role="heading" aria-level="3">${esc(IDIOMA.pronto(c.onde))}</p><p class="gcap-f"><span>Acaba na missão</span> <b>${esc(IDIOMA.pronto(c.fim))}</b></p><div id="g-res">${resumo(c)}</div>${cheio ? prox : ''}
<details class="gperde"${larga.matches || abertos.has('perde') ? ' open' : ''}><summary>O que você perde e o que fica</summary><dl><div><dt>Você perde</dt><dd>${x(c.perde)}</dd></div><div><dt>Fica com você</dt><dd>${x(c.fica)}</dd></div></dl></details></section>
${grupo('Só dá para fazer agora', 'Some ou fica diferente se você passar do ponto. Em ordem da história.', do_(c.n).filter(t => t.g === 'so'))}
${grupo('Vale a pena fazer', 'Começa neste capítulo e não some. Muita gente passa direto.', do_(c.n).filter(t => t.g === 'ini'))}
${grupo('Antes de passar', 'A última coisa a fazer no capítulo.', do_(c.n).filter(t => t.g === 'fim'))}
${E.falta && quantas(do_(c.n)) === do_(c.n).length ? '<div class="gvazio"><p><b>Capítulo completo!</b></p><p>Pode seguir a história sem medo.</p></div>' : ''}
${cheio ? '' : prox}`)
        + `${o.apoio}<p class="nota gfim">Reunido de páginas do GTA Playbook e do GTABase, lidas em 24/12/2026. Não conferimos dentro do jogo e pode haver erro.</p>${quantas(T) ? '<button type="button" class="link gzera" data-gzera>Zerar guia</button>' : ''}`;
      raiz.scrollTop = topo ? 0 : st;
      if (c && !levou && raiz.offsetParent) { // ao abrir o app, a próxima tarefa já aparece
        levou = true; const v = !st && raiz.querySelector('.gi.vez'), ant = v && v.previousElementSibling, R = raiz.getBoundingClientRect();
        if (ant && v.getBoundingClientRect().bottom > R.bottom) raiz.scrollTop = ant.getBoundingClientRect().top - R.top - 44;
      }
      if (foco) { let e = raiz.querySelector(foco); if (e && !e.getClientRects().length) e = e.closest('.gi')?.querySelector('input'); (e || titulo()).focus({ preventScroll: true }); }
    }
    raiz.addEventListener('change', e => {
      const id = e.target.dataset.guia; if (!id) return;
      const c = capAtual(), antes = quantas(do_(c.n)); salva(s => e.target.checked ? s.add(id) : s.delete(id));
      // em Faltando a tarefa marcada sai da lista: o foco passa para a vizinha, não para o começo da página
      const todas = [...raiz.querySelectorAll('.gi')], i = todas.findIndex(l => l.dataset.g === id), viz = document.activeElement === e.target && (todas[i + 1] || todas[i - 1]);
      const y = e.target.getBoundingClientRect().top; desenha(); const li = raiz.querySelector(`[data-g="${id}"]`);
      if (li) raiz.scrollTop += li.querySelector('input').getBoundingClientRect().top - y; // o que mudou de altura acima não tira a tarefa de baixo do dedo
      if (!li && viz) raiz.querySelector(`[data-guia="${viz.dataset.g}"]`)?.focus(); if (li && feitas.has(id)) li.classList.add('agora');
      if (quantas(do_(c.n)) === do_(c.n).length && antes < do_(c.n).length && !E.falta && raiz.querySelector('#g-res').getBoundingClientRect().bottom < 60) o.toast(`Capítulo ${c.n} completo!`);
      o.mudou();
    });
    raiz.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
      if ('gvisto' in d) { E.visto = true; salva(); desenha(true); focaTitulo(); o.mudou(); }
      else if (d.cap) { const mesmo = E.cap === +d.cap; E.cap = +d.cap; salva(); desenha(!mesmo); if (b.classList.contains('gprox')) focaTitulo(); o.mudou(); }
      else if (d.gf) { E.falta = d.gf === 'falta'; salva(); desenha(); }
      else if (d.guiaV) o.abreFolha({ tipo: 'ficha', id: d.guiaV });
      else if (d.guiaK) o.abreFolha({ tipo: 'carta', id: o.idCarta(d.guiaK) });
      else if ('gzera' in d) o.confirma(`Você vai desmarcar ${plural(quantas(T), 'tarefa', 'tarefas')} do guia. Veículos e cartas não mudam.`, () => { const antes = [...feitas]; salva(s => s.clear()); desenha(); focaTitulo(); o.mudou(); o.toast('Guia zerado', () => { salva(s => antes.forEach(i => s.add(i))); desenha(); (raiz.querySelector('[data-gzera]') || titulo()).focus({ preventScroll: true }); o.mudou(); }); });
    });
    addEventListener('storage', e => { // outra janela gravou ou limpou tudo
      if (e.key !== CHAVE && e.key !== null) return;
      const l = e.key === null || !e.newValue ? [] : lista(le()); if (!l) return;
      if (le().visto === true) E.visto = true; // já aceitou o aviso de spoiler na outra
      if (semDisco) l.push(...feitas); // o que esta janela não conseguiu gravar continua na tela
      const s = new Set(l); if (s.size === feitas.size && l.every(i => feitas.has(i))) return;
      feitas = s; if (raiz.offsetParent) desenha(); o.mudou();
    });
    const total = () => { const c = capAtual(), l = c ? do_(c.n) : T; return [quantas(l), l.length]; };
    return {
      desenha, inicio() { raiz.scrollTop = 0; },
      // onde deixar o foco ao fechar a ficha de um veículo ou carta, ou ao voltar do mapa
      foco: id => (id && [...raiz.querySelectorAll('[data-guia-v],[data-guia-k]')].find(b => b.dataset.guiaV === id || (b.dataset.guiaK && o.idCarta(b.dataset.guiaK) === id))) || titulo(), tidas: () => T.filter(t => feitas.has(t.id)).map(t => t.id),
      onde: () => { const c = capAtual(), [f, t] = total(); return c ? { n: c.n, f, t } : null; }, total: () => [quantas(T), T.length],
      topo: () => { const [n, t] = total(); return `<span aria-hidden="true">${ARTE.sinal('✓')} ${n}/${t}</span><span class="so-leitor">${n} de ${t} tarefas feitas</span>`; },
      junta(ids) { let n = []; salva(s => { n = [...new Set(ids)].filter(i => IDS.has(i) && !s.has(i)); n.forEach(i => s.add(i)); }); if (n.length) desenha(); return n; },
      tira(ids) { salva(s => ids.forEach(i => s.delete(i))); desenha(); }
    };
  };
})();
