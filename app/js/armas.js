/* Aba Armas: as armas lendárias, onde achar cada uma e os atributos. O passo a passo só aparece ao abrir a arma.
   Os textos vêm prontos nos três idiomas em dados/armas.json, cada arma com as páginas que a descrevem. */
(function () {
  'use strict';
  const CHAVE = 'garagem.armas.v1', PRE = 'arma:', L = { pt: 0, en: 1, fr: 2 }[IDIOMA.id] || 0;
  const MIRA = 'M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM12 2v6M12 16v6M2 12h6M16 12h6';
  const MODOS = { achar: 'No mapa', gangue: 'Pontos de gangue', missao: 'Missões', loja: 'Lojas', ultimate: 'Edição Ultimate' };
  const CLASSES = { pistola: ['Pistola', 'Pistolas'], sub: ['Submetralhadora', 'Submetralhadoras'], fuzil: ['Fuzil', 'Fuzis'], rifle: ['Rifle de precisão', 'Rifles de precisão'], escopeta: ['Escopeta', 'Escopetas'], metralhadora: ['Metralhadora', 'Metralhadoras'], branca: ['Taco ou faca', 'Tacos e facas'] };
  const ATRIB = ['Dano', 'Precisão', 'Manuseio', 'Alcance'];
  window.Armas = function (o) {
    const { esc, plural, raiz, FAV } = o, D = o.dados, S = D.armas, POR = new Map(S.map(s => [PRE + s.id, s])), PAG = o.url(D.pag);
    S.forEach(s => { s.k = PRE + s.id; s.u = D.foto + s.foto + '-l.webp'; s.pts = (s.p || []).map(([x, y], i) => ({ id: s.k + '~' + i, x: x * 10, y: y / 100 * OFICIAL.ALTURA, r: 20 })); });
    const dono = id => POR.get(id.split('~')[0]);
    const le = () => { try { const d = JSON.parse(localStorage.getItem(CHAVE)); return d && typeof d === 'object' ? d : {}; } catch { return {}; } };
    const lista = d => Array.isArray(d.pegas) ? d.pegas.filter(i => i && typeof i === 'string') : null;
    const ini = le(), E = { falta: ini.falta === true, modo: ['*fav', '*perde'].includes(ini.modo) || Object.hasOwn(MODOS, ini.modo || '') ? ini.modo : '', classe: Object.hasOwn(CLASSES, ini.classe || '') ? ini.classe : '', visto: ini.visto === true };
    let pegas = new Set(lista(ini)), semDisco = false, ver = null;
    function salva(muda) {
      if (muda) { if (!semDisco) { const d = le(), l = lista(d); if (l) pegas = new Set(l); if (d.visto === true) E.visto = true; } muda(pegas); }
      try { localStorage.setItem(CHAVE, JSON.stringify({ pegas: [...pegas], falta: E.falta, modo: E.modo, classe: E.classe, visto: E.visto })); semDisco = false; } catch { if (!semDisco) { semDisco = true; o.toast('O progresso não será salvo neste navegador.'); } }
    }
    const x = l => { const s = l[L].replace(/ (?=[:;?!%»])/g, '\u00a0').replace(/« /g, '«\u00a0'); IDIOMA.pronto(s); return esc(s); }, nome = s => esc(IDIOMA.pronto(s.n));
    const tem = s => pegas.has(s.id), quantas = l => l.filter(tem).length, fav = s => FAV.tem(s.k);
    const preco = s => { const n = String(s.pr).replace(/\B(?=(\d{3})+$)/g, ['.', ',', '\u202f'][L]); return esc(IDIOMA.pronto(L === 2 ? n + '\u00a0$' : '$' + n)); };
    const num = v => esc(IDIOMA.pronto(L === 1 ? v.toFixed(1) : v.toFixed(1).replace('.', ',')));
    const ico = (c = 'sg-ic') => `<svg class="${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${MIRA}"/></svg>`;
    const ALERTA = '<svg class="sg-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4l9 16H3zM12 10v4M12 17v.1"/></svg>';
    function foto(s) {
      const u = o.url(s.u), ok = u && !o.naoBaixada(u) && !FOTOS.ruim(u.href);
      return `<div class="ar-foto${ok ? '' : ' sem'}">${ico('sg-fundo')}${ok ? `<img data-src="${esc(u.href)}" alt="" decoding="async" referrerpolicy="no-referrer" data-foto>` : ''}</div>`;
    }
    const doModo = (s, m) => !m || (m === '*fav' ? fav(s) : m === '*perde' ? !!s.perde : s.m === m);
    const filtradas = () => S.filter(s => doModo(s, E.modo) && (!E.classe || s.cl === E.classe) && (!E.falta || !tem(s)));
    const cartao = s => `<li class="ar-i${tem(s) ? ' achado' : ''}" data-ar="${s.id}"><button type="button" class="ar-abre" data-a="abre">${foto(s)}<span class="ar-tx"><strong>${nome(s)}</strong><span>${x(s.l)}</span>${s.pr ? `<b class="ar-pr">${preco(s)}</b>` : s.perde ? '<em class="ar-pe">Dá para perder</em>' : ''}</span></button><button type="button" class="fav" data-a="fav" aria-pressed="${fav(s)}" aria-label="Favorito: ${nome(s)}">${FAV.ESTRELA}</button>
<label class="sg-ok ar-ok"><input type="checkbox" data-amarca="${s.id}" ${tem(s) ? 'checked' : ''}><span class="so-leitor">Já peguei:</span> <span class="so-leitor">${nome(s)}</span></label></li>`;
    const titulo = () => document.getElementById('ar-t');
    function desenha(topo) {
      if (!E.visto) {
        if (raiz.querySelector('[data-a=visto]')) return;
        raiz.innerHTML = `<section class="gaviso" aria-labelledby="ar-t">${ico('')}<h2 id="ar-t" tabindex="-1">Armas lendárias</h2><p>${plural(S.length, 'arma especial', 'armas especiais')}, com o lugar de cada uma. Algumas vêm de missões: os nomes são spoilers.</p><p>O passo a passo só aparece ao abrir. Este aviso vale também para os segredos.</p><button type="button" class="bt grande forte" data-a="visto">Mostrar as armas</button></section>`;
        return;
      }
      const st = raiz.scrollTop, a = raiz.contains(document.activeElement) ? document.activeElement : null, li = a && a.closest('[data-ar]');
      const foco = !a ? null : li ? `[data-ar="${li.dataset.ar}"] ${a.matches('input') ? 'input' : a.matches('.fav') ? '.fav' : '.ar-abre'}` : a.id === 'ar-cl' ? '#ar-cl' : a.dataset.a ? `[data-a="${a.dataset.a}"]${'v' in a.dataset ? `[data-v="${a.dataset.v}"]` : ''}` : '#ar-t';
      if (E.modo === '*fav' && !S.some(fav)) E.modo = ''; // a última saiu: volta a mostrar todas
      const l = filtradas(), n = quantas(S), noMapaL = l.filter(s => s.pts.length);
      const chip = (v, i, t) => `<button type="button" class="chip${v === '*fav' ? ' chip-fav' : ''}" data-a="modo" data-v="${v}" aria-pressed="${E.modo === v}">${i}<span>${t}</span>${v ? ` <b>${S.filter(s => doModo(s, v)).length}</b>` : ''}</button>`;
      raiz.innerHTML = `<h2 id="ar-t" class="so-leitor" tabindex="-1">Armas lendárias</h2><section class="sg-topo"><div class="pt"><strong>${n === S.length ? 'Todas as armas pegas!' : `<span aria-hidden="true">${n} de ${S.length}</span><span class="so-leitor">${n} de ${S.length} pegas</span>`}</strong><button type="button" class="chip" data-a="falta" aria-pressed="${E.falta}">Faltando</button><button type="button" class="bt no-mapa" data-a="todas" aria-label="Ver no mapa"${noMapaL.length ? '' : ' disabled'}>${o.PINO}<span>Mapa</span></button></div><progress max="${S.length}" value="${n}" aria-label="Armas pegas"></progress></section>
<div class="sg-tipos" role="group" aria-label="Filtrar armas"><button type="button" class="chip" data-a="modo" data-v="" aria-pressed="${!E.modo && !E.classe}">Todas</button><span class="chip-sel${E.classe ? ' on' : ''}"><label class="so-leitor" for="ar-cl">Tipo de arma</label><select id="ar-cl"><option value="">Tipo de arma</option>${Object.keys(CLASSES).map(c => `<option value="${c}"${E.classe === c ? ' selected' : ''}>${CLASSES[c][1]}</option>`).join('')}</select></span>${S.some(fav) ? chip('*fav', `<span class="est">${FAV.ESTRELA}</span>`, 'Favoritos') : ''}${chip('*perde', ALERTA, 'Dá para perder')}${Object.keys(MODOS).map(m => chip(m, '', MODOS[m])).join('')}</div>
<p class="ar-q${E.modo || E.classe || E.falta ? '' : ' so-leitor'}" role="status">${plural(l.length, 'arma', 'armas')}</p>
${l.length ? `<ul class="ar-l">${l.map(cartao).join('')}</ul>` : `<div class="gvazio"><p><b>Nenhuma arma aqui</b></p><p>${E.falta ? 'Você já pegou todas deste filtro, ou nenhuma combina com ele.' : 'Nenhuma arma combina com esses filtros.'}</p><button type="button" class="bt forte" data-a="tudo">Limpar filtros</button></div>`}
${o.apoio}<p class="nota gfim">Reunido de páginas do GTA Playbook, do GTA Boss, do HeistAtlas e do GTA6 Pocket, lidas em 28/12/2026. Não conferimos dentro do jogo e pode haver erro. As fotos são do GTA6 Pocket, com imagens do jogo da Rockstar Games.</p>${n ? '<button type="button" class="link gzera" data-a="zera">Zerar armas</button>' : ''}`;
      raiz.scrollTop = topo ? 0 : st; const ch = raiz.querySelector('.sg-tipos [aria-pressed=true]'); if (ch && E.modo) ch.parentNode.scrollLeft = ch.offsetLeft - 60;
      FOTOS.observa(raiz);
      if (foco) (raiz.querySelector(foco) || titulo()).focus({ preventScroll: true });
    }
    const depois = () => { desenha(); if (o.folhaAberta()) o.desenhaFolha(); o.mudou(); };
    function marca(id, sim) { salva(s => { if (sim) s.add(id); else s.delete(id); }); depois(); if (sim && quantas(S) === S.length) o.toast('Todas as armas pegas!'); }

    /* ---- ficha ---- */
    const hAtrib = s => s.st ? `<h3>Atributos</h3><dl class="ar-st">${ATRIB.map((t, i) => `<div><dt>${t}</dt><dd><span class="ar-bar" aria-hidden="true"><i style="width:${s.st[i] * 10}%"></i></span><b>${num(s.st[i])}</b></dd></div>`).join('')}</dl><p class="nota">De 0 a 10, sem acessórios.</p>` : '<h3>Atributos</h3><p class="ni">Os sites não mostram atributos para tacos e facas.</p>';
    function hArma(k) {
      const s = POR.get(k);
      return `<figure class="foto sg-g heroi ar-g">${foto(s)}<figcaption class="credito"><a class="verfoto" href="${esc(PAG.href)}" target="_blank" rel="noopener noreferrer">${esc(IDIOMA.pronto(o.sitio(PAG)))}<span class="so-leitor"> (abre em outra aba)</span></a></figcaption></figure>
<h2 id="folha-t" tabindex="-1">${nome(s)}</h2><p class="sub sg-sub">${ico()}<span>${CLASSES[s.cl][0]}</span><span aria-hidden="true">·</span><span>${esc(IDIOMA.pronto(s.ba))}</span></p>
<div class="acao2"><button type="button" class="bt grande${tem(s) ? ' feito' : ' forte'}" data-a="alterna">${tem(s) ? ARTE.sinal('✓ Peguei') : 'Já peguei'}</button>${s.pts.length ? `<button type="button" class="bt" data-a="mapa">${o.PINO}<span>Ver no mapa</span></button>` : ''}</div>
<p class="envia sg-op"><button type="button" class="link fav-f${fav(s) ? ' on' : ''}" data-a="fav">${FAV.ESTRELA}<span>${fav(s) ? 'Nos favoritos' : 'Favoritar'}</span></button>${o.hManda()}</p>
${s.perde ? `<p class="alerta"><strong>Dá para perder:</strong> <span>pegue na hora, porque ela pode não voltar.</span></p>` : ''}${hAtrib(s)}
<h3>Onde fica</h3><p>${x(s.l)}</p><p class="nota">${s.pts.length > 1 ? `São ${s.pts.length} pinos no mapa. ` : ''}${s.pts.length ? 'Posição aproximada: vem do mapa do guia, não de uma medida nossa.' : 'Sem ponto fixo no mapa.'}</p>
${s.q ? `<h3>Quando</h3><p>${x(s.q)}</p>` : ''}<h3>Como pegar</h3>${s.c.length > 1 ? `<ol class="ar-ps">${s.c.map((c, i) => `<li><i aria-hidden="true">${i + 1}</i><span>${x(c)}</span></li>`).join('')}</ol>` : `<p>${x(s.c[0])}</p>`}
${s.dv ? `<p class="alerta neutro"><strong>Fontes divergem:</strong> <span>${x(s.dv)}</span></p>` : ''}<h3>Fontes</h3>${o.fontes(s.f, 'Sem fonte')}`;
    }
    const donos = ids => [...new Set(ids.map(dono))];
    const hGrupo = ids => { const l = donos(ids); return `<h2 id="folha-t" tabindex="-1">${plural(l.length, 'arma', 'armas')} nesta área</h2><ul class="ar-l sg-gr">${l.map(cartao).join('')}</ul>`; };

    /* ---- no mapa ---- */
    function noMapa(l, sel) {
      const pts = l.flatMap(s => s.pts), v = ver = { sel, foco: sel || null }, rot = s => IDIOMA.pronto(`${s.n}, ${s.l[L]}${tem(s) ? ', ' + o.T('já peguei') : ''}`), abre = k => o.abreFolha({ tipo: 'arma', id: k });
      const so = () => { const s = v.sel && POR.get(v.sel); return s && s.pts.length === 1 ? s : null; }; // um rifle tem quatro casas possíveis
      o.poeOutra({
        tipo: 'armas', pontos: () => pts, sel: () => so() ? so().pts[0] : null,
        enquadra: m => so() ? m.vaiPara(so().pts[0], true) : m.mostra(v.sel ? POR.get(v.sel).pts : pts),
        pino(p) { const s = dono(p.id), m = tem(s); return FAV.pino({ cls: `segredo arma${m ? ' feito' : ''}${v.sel === s.k ? ' vez' : ''}`, html: m ? `<i>${ARTE.sinal('✓')}</i>` : `<i>${ico()}</i>`, rot: rot(s), acao: () => { v.sel = s.k; o.pinos(); } }, s.k); },
        pinoSel(p) { const s = dono(p.id); return FAV.pino({ cls: 'sel segredo arma', html: `<i>${ico()}</i>`, rot: rot(s), acao: () => abre(s.k) }, s.k); },
        grupo(ids) { const q = ids.length, n = ids.filter(i => tem(dono(i))).length; return FAV.pino({ cls: 'junto segredo arma' + (n === q ? ' feito' : ''), html: `<i>${q}</i>`, anel: `conic-gradient(var(--ok) 0 ${n / q * 360}deg,var(--pista) 0)`, rot: IDIOMA.pronto(o.T(`${q} armas próximas`)) }, ...ids.map(i => dono(i).k)); },
        cartao(c) {
          const s = v.sel && POR.get(v.sel), f = o.topoFolha(), at = c.contains(document.activeElement) ? document.activeElement.dataset.a : null;
          c.hidden = !!s && o.larga() && o.folhaAberta() && !!f && f.id === s.k; if (c.hidden) return;
          delete c.dataset.id; delete c.dataset.sg; c.dataset.ar = s ? s.id : '';
          c.innerHTML = s ? `<button type="button" class="sg-mini" data-a="abre" aria-label="Abrir arma">${foto(s)}</button><div class="tx"><strong>${nome(s)}</strong><span>${x(s.l)}</span><small>Posição aproximada</small></div><div class="cb"><button type="button" class="bt${tem(s) ? '' : ' forte'}" data-a="alterna">${tem(s) ? ARTE.sinal('✓ Peguei') : 'Já peguei'}</button><button type="button" class="bt" data-a="abre">Como pegar</button></div>`
            : `<span class="sg-mini">${ico()}</span><div class="tx"><strong>Armas lendárias</strong><span>${quantas(l)} de ${l.length}</span><small>Toque em um pino para ver a arma</small></div>`;
          if (at) { const e = c.querySelector(`.cb [data-a="${at}"]`); if (e) e.focus({ preventScroll: true }); }
        },
        volta() { delete document.getElementById('cartao').dataset.ar; ver = null; desenha(); foco(v.foco).focus({ preventScroll: true }); }
      });
    }
    function foco(k) { const s = k && POR.get(k), e = s && raiz.querySelector(`[data-ar="${s.id}"] .ar-abre`); return e || titulo(); }

    document.addEventListener('change', e => { const id = e.target.dataset.amarca; if (id) marca(id, e.target.checked); if (e.target.id === 'ar-cl') { E.classe = e.target.value; salva(); desenha(); } });
    document.addEventListener('click', e => {
      const b = e.target.closest('button[data-a]'); if (!b) return;
      const li = b.closest('[data-ar]'), t = o.topoFolha(), k = li && li.dataset.ar ? PRE + li.dataset.ar : t && t.id, s = POR.get(k), v = b.dataset.v;
      ({
        visto() { E.visto = true; salva(); o.aceitou(); desenha(true); titulo().focus({ preventScroll: true }); o.mudou(); },
        falta() { E.falta = !E.falta; salva(); desenha(); }, modo() { E.modo = v; if (!v) E.classe = ''; salva(); desenha(); }, tudo() { E.falta = false; E.modo = E.classe = ''; salva(); desenha(); titulo().focus({ preventScroll: true }); },
        abre: () => o.abreFolha({ tipo: 'arma', id: k }), alterna: () => marca(s.id, !tem(s)),
        mapa: () => noMapa([s], k), todas: () => noMapa(filtradas().filter(z => z.pts.length), null),
        fav() { FAV.poe(k, !fav(s)); depois(); },
        zera: () => o.confirma('Você vai desmarcar as armas pegas. O resto não muda.', () => { const antes = [...pegas]; salva(z => z.clear()); depois(); titulo().focus({ preventScroll: true }); o.toast('Armas zeradas', () => { salva(z => antes.forEach(i => z.add(i))); depois(); }); }, 'Zerar armas?', 'Zerar armas')
      })[b.dataset.a]();
    });
    addEventListener('storage', e => {
      if (e.key !== CHAVE && e.key !== null) return;
      const l = e.key === null || !e.newValue ? [] : lista(le()); if (!l) return;
      if (le().visto === true) E.visto = true; pegas = new Set(semDisco ? [...l, ...pegas] : l); if (raiz.offsetParent) desenha(); if (ver) o.pinos(); o.mudou();
    });
    return {
      desenha, foco, hArma, hGrupo, inicio() { raiz.scrollTop = 0; },
      topo: () => `<span aria-hidden="true">${ARTE.sinal('✓')} ${quantas(S)}/${S.length}</span><span class="so-leitor">${quantas(S)} de ${S.length} armas pegas</span>`,
      tidas: () => S.filter(tem).map(s => s.id), fotos: () => S.map(s => s.u),
      junta(ids) { let n = []; salva(z => { n = [...new Set(ids)].filter(i => POR.has(PRE + i) && !z.has(i)); n.forEach(i => z.add(i)); }); if (n.length) desenha(); return n; },
      tira(ids) { salva(z => ids.forEach(i => z.delete(i))); desenha(); },
      aceita() { if (!E.visto) { E.visto = true; salva(); } }, tudoNoMapa: () => noMapa(S.filter(s => s.pts.length), null),
      busca: ps => S.filter(s => ps.every(p => (s.txt = s.txt || o.norm([s.n, ...s.l].join(' '))).includes(p))).map(s => ({ n: s.n, l: s.l[L], ic: ico(), abre: () => s.pts.length ? noMapa([s], s.k) : o.abreFolha({ tipo: 'arma', id: s.k }) })),
      // para a tela de entrada
      visto: () => E.visto, total: () => [quantas(S), S.length], favoritos: () => S.filter(fav).length, soFavoritos() { E.modo = '*fav'; E.falta = false; E.classe = ''; salva(); }, eh: k => POR.has(k)
    };
  };
})();
