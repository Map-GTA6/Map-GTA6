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
    const ini = le(), E = { cap: C.some(c => c.n === ini.cap) ? ini.cap : 0, falta: !!ini.falta, visto: ini.visto === true };
    let feitas = new Set((Array.isArray(ini.feitas) ? ini.feitas : []).map(String)), semDisco = false;
    function salva(muda) {
      if (muda) { if (!semDisco) { const d = le(); if (Array.isArray(d.feitas)) feitas = new Set(d.feitas.map(String)); } muda(feitas); } // outra janela pode ter marcado
      try { localStorage.setItem(CHAVE, JSON.stringify({ feitas: [...feitas], cap: E.cap, falta: E.falta, visto: E.visto })); } catch { if (!semDisco) { semDisco = true; o.toast('O progresso não será salvo neste navegador.'); } }
    }
    const x = l => { const s = l[L]; IDIOMA.pronto(s); return esc(s); }, do_ = n => T.filter(t => t.c === n), quantas = l => l.filter(t => feitas.has(t.id)).length;
    const capAtual = () => C.find(c => c.n === E.cap);
    const NOME = { 'gtaplaybook.com': 'GTA Playbook', 'www.gtabase.com': 'GTABase' };
    function fontes(t) { // uma ligação por site: a página mais específica vem primeiro
      const v = new Map(); for (const u of t.f) { const h = new URL(u).hostname; if (!v.has(h)) v.set(h, u); }
      return `<span>${v.size > 1 ? 'Fontes:' : 'Fonte:'}</span> ` + [...v].map(([h, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(IDIOMA.pronto(NOME[h] || h))}<span class="so-leitor"> (abre em outra aba)</span></a>`).join(', ');
    }
    const cartao = t => { const ok = feitas.has(t.id);
      return `<li class="gi${ok ? ' feita' : ''}" data-g="${t.id}"><label><input type="checkbox" data-guia="${t.id}" ${ok ? 'checked' : ''}><svg class="gi-ic t-${t.tipo}" viewBox="0 0 24 24" aria-hidden="true"><path d="${DES[t.tipo]}"/></svg><strong>${x(t.t)}</strong></label>
${t.ate ? `<p class="gi-ate">${x(t.ate)}</p>` : ''}<p>${x(t.d)}</p>${t.dv ? `<p class="gi-dv"><b>Fontes divergem:</b> <span>${x(t.dv)}</span></p>` : ''}
<div class="gi-pe"><p>${fontes(t)}</p>${t.v && o.temVeiculo(t.v) ? `<button type="button" class="link" data-guia-v="${esc(t.v)}">Ver veículo</button>` : ''}${t.k && o.temCarta(t.k) ? `<button type="button" class="link" data-guia-k="${esc(t.k)}">Ver carta</button>` : ''}</div></li>`; };
    const grupo = (titulo, nota, l) => { const v = E.falta ? l.filter(t => !feitas.has(t.id)) : l; return v.length ? `<section class="gg"><h3>${titulo} <span class="gg-n">${quantas(l)}/${l.length}</span></h3><p class="nota">${nota}</p><ul>${v.map(cartao).join('')}</ul></section>` : ''; };
    const abas = () => `<div class="gcaps" role="group" aria-label="Capítulos">${C.map(c => { const l = do_(c.n), q = quantas(l); return `<button type="button" data-cap="${c.n}" aria-pressed="${E.cap === c.n}" aria-label="Capítulo ${c.n}"><b>${c.n}</b>${q === l.length ? '<i>✓</i>' : `<i style="--p:${Math.round(q / l.length * 100)}%"></i>`}</button>`; }).join('')}</div>`;
    const resumo = c => { const l = do_(c.n), q = quantas(l); return `<div class="pt"><strong>${q === l.length ? 'Capítulo completo!' : `${q} de ${l.length} feitas`}</strong></div><progress max="${l.length}" value="${q}" aria-label="${plural(q, 'tarefa feita', 'tarefas feitas')}"></progress>`; };
    function desenha(topo) {
      if (!E.visto) { // aviso antes de qualquer nome de missão
        raiz.innerHTML = `<section class="gaviso" aria-labelledby="guia-t"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.500 21.500 20h-19zM12 10v4.500M12 17.300v.1"/></svg><h2 id="guia-t" tabindex="-1">Aviso de spoilers</h2><p>Este guia fala das missões e da história do GTA 6.</p><p>Você escolhe o capítulo em que está, e os outros continuam escondidos.</p><button type="button" class="bt grande forte" data-gvisto>Entendi, abrir o guia</button></section>`;
        return;
      }
      const st = raiz.scrollTop, a = raiz.contains(document.activeElement) ? document.activeElement : null, foco = a && ['guia', 'cap', 'gf'].map(k => a.dataset[k] && `[data-${k}="${a.dataset[k]}"]`).find(Boolean), c = capAtual();
      raiz.innerHTML = `<div class="gtopo"><h2 id="guia-t" tabindex="-1">Em que capítulo você está?</h2>${abas()}<p class="nota gspoiler">Contém spoilers: fala das missões da história.</p></div>` + (!c ? `<div class="gvazio"><p><b>Escolha o seu capítulo</b></p><p>Você vê o que some quando ele acaba e o que vale a pena fazer. Os outros ficam escondidos, para não dar spoiler.</p></div>` : `
<section class="gcap" aria-label="Capítulo ${c.n}"><p class="gcap-n">Capítulo ${c.n}</p><p class="gcap-t">${esc(IDIOMA.pronto(c.onde))}</p><p class="gcap-f"><span>Acaba na missão</span> <b>${esc(IDIOMA.pronto(c.fim))}</b></p><div id="g-res">${resumo(c)}</div>
<dl><div><dt>Você perde</dt><dd>${x(c.perde)}</dd></div><div><dt>Fica com você</dt><dd>${x(c.fica)}</dd></div></dl></section>
<div class="seg gseg" role="group" aria-label="Mostrar tarefas"><button type="button" data-gf="todas" aria-pressed="${!E.falta}">Todas</button><button type="button" data-gf="falta" aria-pressed="${E.falta}">Faltando</button></div>
${grupo('Só dá para fazer agora', 'Some ou fica diferente se você passar do ponto.', do_(c.n).filter(t => t.g === 'so'))}
${grupo('Vale a pena fazer', 'Começa neste capítulo e não some. Muita gente passa direto.', do_(c.n).filter(t => t.g === 'ini'))}
${grupo('Antes de passar', 'A última coisa a fazer no capítulo.', do_(c.n).filter(t => t.g === 'fim'))}
${E.falta && quantas(do_(c.n)) === do_(c.n).length ? '<div class="gvazio"><p><b>Capítulo completo!</b></p><p>Pode seguir a história sem medo.</p></div>' : ''}
${C.some(z => z.n === c.n + 1) ? `<button type="button" class="bt grande gprox" data-cap="${c.n + 1}">Abrir o Capítulo ${c.n + 1}</button>` : ''}`)
        + `${o.apoio}<p class="nota gfim">Reunido de páginas do GTA Playbook e do GTABase, lidas em 24/12/2026. Não conferimos dentro do jogo e pode haver erro.</p>${feitas.size ? '<button type="button" class="link gzera" data-gzera>Zerar guia</button>' : ''}`;
      raiz.scrollTop = topo ? 0 : st;
      if (foco) { const e = raiz.querySelector(foco) || document.getElementById('guia-t'); if (e) e.focus({ preventScroll: true }); }
    }
    raiz.addEventListener('change', e => {
      const id = e.target.dataset.guia; if (!id) return;
      const c = capAtual(), antes = quantas(do_(c.n)); salva(s => e.target.checked ? s.add(id) : s.delete(id));
      desenha(); const li = raiz.querySelector(`[data-g="${id}"]`); if (li && feitas.has(id)) li.classList.add('agora');
      if (quantas(do_(c.n)) === do_(c.n).length && antes < do_(c.n).length) o.toast(`Capítulo ${c.n} completo!`);
      o.mudou();
    });
    raiz.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
      if ('gvisto' in d) { E.visto = true; salva(); desenha(true); document.getElementById('guia-t').focus({ preventScroll: true }); o.mudou(); }
      else if (d.cap) { const mesmo = E.cap === +d.cap; E.cap = +d.cap; salva(); desenha(!mesmo); if (b.classList.contains('gprox')) document.getElementById('guia-t').focus({ preventScroll: true }); o.mudou(); }
      else if (d.gf) { E.falta = d.gf === 'falta'; salva(); desenha(); }
      else if (d.guiaV) o.abreFolha({ tipo: 'ficha', id: d.guiaV });
      else if (d.guiaK) o.abreFolha({ tipo: 'carta', id: d.guiaK });
      else if ('gzera' in d) o.confirma(`Você vai desmarcar ${plural(feitas.size, 'tarefa', 'tarefas')} do guia. Veículos e cartas não mudam.`, () => { const antes = [...feitas]; salva(s => s.clear()); desenha(); o.mudou(); o.toast('Guia zerado', () => { salva(s => antes.forEach(i => s.add(i))); desenha(); o.mudou(); }); });
    });
    addEventListener('storage', e => { if (e.key !== CHAVE) return; feitas = new Set((le().feitas || []).map(String)); if (raiz.offsetParent) desenha(); o.mudou(); });
    const total = () => { const c = capAtual(), l = c ? do_(c.n) : T; return [quantas(l), l.length]; };
    return {
      desenha, foco: () => document.getElementById('guia-t'), tidas: () => T.filter(t => feitas.has(t.id)).map(t => t.id),
      topo: () => { const [n, t] = total(); return `<span aria-hidden="true">✓ ${n}/${t}</span><span class="so-leitor">${n} de ${t} tarefas feitas</span>`; },
      junta(ids) { let n = []; salva(s => { n = [...new Set(ids)].filter(i => IDS.has(i) && !s.has(i)); n.forEach(i => s.add(i)); }); if (n.length) desenha(); return n; },
      tira(ids) { salva(s => ids.forEach(i => s.delete(i))); desenha(); }
    };
  };
})();
