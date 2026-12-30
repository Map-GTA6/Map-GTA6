/* Aba Segredos: easter eggs que o mapa do jogo não marca. O como fazer só aparece ao abrir o segredo.
   Os textos vêm prontos nos três idiomas em dados/segredos.json, cada um com as páginas que o descrevem. */
(function () {
  'use strict';
  const CHAVE = 'garagem.segredos.v1', PRE = 'segredo:', L = { pt: 0, en: 1, fr: 2 }[IDIOMA.id] || 0;
  // Mistérios e Curiosos: Tabler Icons, MIT (licencas/tabler-icons-MIT.txt)
  const TIPOS = {
    fantasma: ['Fantasmas', 'M5 21V11a7 7 0 0 1 14 0v10l-2.300-2-2.300 2-2.400-2-2.400 2-2.300-2zM9.500 11v.1M14.500 11v.1'],
    mito: ['Criaturas', 'M12 3c5 0 8 3.500 8 7.500 0 5-4.500 10.500-8 10.500S4 15.500 4 10.500C4 6.500 7 3 12 3zM7.500 10c2 0 3.300 1.200 3.300 3-2 0-3.300-1.200-3.300-3zM16.500 10c-2 0-3.300 1.200-3.300 3 2 0 3.300-1.200 3.300-3z'],
    misterio: ['Mistérios', 'M3 10a7 7 0 1 0 14 0a7 7 0 1 0-14 0M21 21l-6-6M10 13v.01M10 10a1.5 1.5 0 1 0-1.14-2.474'],
    cultura: ['Filmes e jogos', 'M4 5h16v14H4zM4 9h16M4 15h16M8 5v4M8 15v4M16 5v4M16 15v4'],
    curioso: ['Curiosos', 'M3 12h1m8-9v1m8 8h1m-15.4-6.4l.7 .7m12.1-.7l-.7 .7M9 16a5 5 0 1 1 6 0a3.5 3.5 0 0 0-1 3a2 2 0 0 1-4 0a3.5 3.5 0 0 0-1-3M9.7 17h4.6']
  };
  window.Segredos = function (o) {
    const { esc, plural, raiz, FAV } = o, S = o.dados.segredos, POR = new Map(S.map(s => [PRE + s.id, s]));
    S.forEach(s => { s.k = PRE + s.id; s.pts = s.p.map(([x, y], i) => ({ id: s.k + '~' + i, x: x * 10, y: y / 100 * OFICIAL.ALTURA, r: 20 })); });
    const dono = id => POR.get(id.split('~')[0]);
    const le = () => { try { const d = JSON.parse(localStorage.getItem(CHAVE)); return d && typeof d === 'object' ? d : {}; } catch { return {}; } };
    const lista = d => Array.isArray(d.achados) ? d.achados.filter(i => i && typeof i === 'string') : null;
    const ini = le(), E = { falta: ini.falta === true, tipo: ['*fav', '*vai'].includes(ini.tipo) || Object.hasOwn(TIPOS, ini.tipo || '') ? ini.tipo : '', visto: ini.visto === true };
    const lp = d => Array.isArray(d.passos) ? d.passos.filter(i => typeof i === 'string' && valePasso(i)) : [], valePasso = i => { const m = /^([a-z-]+):(\d+|vai)$/.exec(i), s = m && POR.get(PRE + m[1]); return !!s && (m[2] === 'vai' || +m[2] < s.c.length); };
    let passos = new Set(lp(ini)); // passo feito: "ovni:0"; em progresso: "ovni:vai"
    let achados = new Set(lista(ini)), semDisco = false, ver = null;
    function salva(muda) {
      if (muda) { if (!semDisco) { const d = le(), l = lista(d); if (l) { achados = new Set(l); passos = new Set(lp(d)); } if (d.visto === true) E.visto = true; } muda(achados, passos); }
      try { localStorage.setItem(CHAVE, JSON.stringify({ achados: [...achados], passos: [...passos], falta: E.falta, tipo: E.tipo, visto: E.visto })); semDisco = false; } catch { if (!semDisco) { semDisco = true; o.toast('O progresso não será salvo neste navegador.'); } }
    }
    const x = l => { const s = l[L].replace(/ (?=[:;?!%»])/g, '\u00a0').replace(/« /g, '«\u00a0'); IDIOMA.pronto(s); return esc(s); };
    const tem = s => achados.has(s.id), quantos = l => l.filter(tem).length, fav = s => FAV.tem(s.k), vai = s => !tem(s) && passos.has(s.id + ':vai'), feitos = s => s.c.filter((_, i) => passos.has(s.id + ':' + i)).length;
    const ico = (t, c = 'sg-ic') => `<svg class="${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${TIPOS[t][1]}"/></svg>`;
    function foto(s) {
      const u = s.foto && o.url(s.foto), off = u && o.naoBaixada(u);
      return `<div class="sg-foto t-${s.tipo}">${ico(s.tipo, 'sg-fundo')}${u && !off && !FOTOS.ruim(u.href) ? `<img data-src="${esc(u.href)}" alt="" decoding="async" referrerpolicy="no-referrer" data-foto>` : ''}</div>`;
    }
    const filtrados = () => S.filter(s => (!E.tipo || (E.tipo === '*fav' ? fav(s) : E.tipo === '*vai' ? vai(s) : s.tipo === E.tipo)) && (!E.falta || !tem(s)));
    const cartao = s => `<li class="sg-i${tem(s) ? ' achado' : ''}" data-sg="${s.id}"><button type="button" class="sg-abre" data-s="abre">${foto(s)}${s.novo && !tem(s) ? '<span class="novo">Novo</span>' : ''}<span class="sg-tx"><strong>${x(s.n)}</strong><span>${x(s.l)}</span>${vai(s) ? `<span class="sg-and">Em progresso${feitos(s) ? `: ${feitos(s)} de ${s.c.length}` : ''}</span>` : !tem(s) && feitos(s) ? `<span class="sg-and">Passos: ${feitos(s)} de ${s.c.length}</span>` : ''}</span></button><button type="button" class="fav" data-s="fav" aria-pressed="${fav(s)}" aria-label="Favorito: ${x(s.n)}">${FAV.ESTRELA}</button>
<label class="sg-ok"><input type="checkbox" data-smarca="${s.id}" ${tem(s) ? 'checked' : ''}><span class="so-leitor">Já achei:</span> <span class="so-leitor">${x(s.n)}</span></label></li>`;
    const VAI = '<svg class="sg-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4a8 8 0 1 0 8 8M12 8v4l3 2M16 4.700l.1.100M19.300 8l.100.100"/></svg>';
    const titulo = () => document.getElementById('sg-t');
    function desenha(topo) {
      if (!E.visto) {
        if (raiz.querySelector('[data-s=visto]')) return;
        raiz.innerHTML = `<section class="gaviso" aria-labelledby="sg-t">${ico('misterio', '')}<h2 id="sg-t" tabindex="-1">Segredos de Leonida</h2><p>Easter eggs que o mapa do jogo não marca. Os nomes e as fotos já são spoilers.</p><p>O passo a passo só aparece ao abrir. Este aviso vale também para as armas.</p><button type="button" class="bt grande forte" data-s="visto">Mostrar os segredos</button></section>`;
        return;
      }
      const st = raiz.scrollTop, a = raiz.contains(document.activeElement) ? document.activeElement : null, li = a && a.closest('[data-sg]');
      const foco = !a ? null : li ? `[data-sg="${li.dataset.sg}"] ${a.matches('input') ? 'input' : a.matches('.fav') ? '.fav' : '.sg-abre'}` : a.dataset.s ? `[data-s="${a.dataset.s}"]${'v' in a.dataset ? `[data-v="${a.dataset.v}"]` : ''}` : '#sg-t';
      const nf = S.filter(fav).length, nv = S.filter(vai).length; if ((E.tipo === '*fav' && !nf) || (E.tipo === '*vai' && !nv)) E.tipo = ''; // o último saiu: volta a mostrar todos
      const l = filtrados(), n = quantos(S), meu = (v, q, i, t) => q ? `<button type="button" class="chip${v === '*fav' ? ' chip-fav' : ''}" data-s="tipo" data-v="${v}" aria-pressed="${E.tipo === v}">${i}<span>${t}</span> <b>${q}</b></button>` : '';
      raiz.innerHTML = `<h2 id="sg-t" class="so-leitor" tabindex="-1">Segredos de Leonida</h2><section class="sg-topo"><div class="pt"><strong>${n === S.length ? 'Todos os segredos achados!' : `<span aria-hidden="true">${n} de ${S.length}</span><span class="so-leitor">${n} de ${S.length} achados</span>`}</strong><button type="button" class="chip" data-s="falta" aria-pressed="${E.falta}">Faltando</button><button type="button" class="bt no-mapa" data-s="todos" aria-label="Ver no mapa"${l.length ? '' : ' disabled'}>${o.PINO}<span>Mapa</span></button></div><progress max="${S.length}" value="${n}" aria-label="Segredos achados"></progress></section>
<div class="sg-tipos" role="group" aria-label="Tipos de segredo"><button type="button" class="chip" data-s="tipo" data-v="" aria-pressed="${!E.tipo}">Todos</button>${meu('*vai', nv, VAI, 'Em progresso')}${meu('*fav', nf, `<span class="est">${FAV.ESTRELA}</span>`, 'Favoritos')}${Object.keys(TIPOS).map(t => `<button type="button" class="chip" data-s="tipo" data-v="${t}" aria-pressed="${E.tipo === t}">${ico(t)}<span>${TIPOS[t][0]}</span></button>`).join('')}</div>
${l.length ? `<ul class="sg-l">${l.map(cartao).join('')}</ul>` : '<div class="gvazio"><p><b>Nada faltando aqui</b></p><p>Você já achou todos deste tipo.</p><button type="button" class="bt forte" data-s="tudo">Mostrar todos</button></div>'}
${o.apoio}<p class="nota gfim">Reunido de páginas do GTA Playbook, do PowerPyx, do GTA Boss, do VGTimes, do Beebom, do Gfinity e do The Loadout, lidas em 28/12/2026. Não conferimos dentro do jogo e pode haver erro. As fotos são desses sites, com imagens do jogo da Rockstar Games.</p>${n || passos.size ? '<button type="button" class="link gzera" data-s="zera">Zerar segredos</button>' : ''}`;
      raiz.scrollTop = topo ? 0 : st; const ch = raiz.querySelector('.sg-tipos [aria-pressed=true]'); if (ch && E.tipo) ch.parentNode.scrollLeft = ch.offsetLeft - 60;
      FOTOS.observa(raiz);
      if (foco) (raiz.querySelector(foco) || titulo()).focus({ preventScroll: true });
    }
    const depois = () => { desenha(); if (o.folhaAberta()) o.desenhaFolha(); o.mudou(); };
    function marca(id, sim) { salva((s, p) => { if (sim) { s.add(id); p.delete(id + ':vai'); } else s.delete(id); }); depois(); if (sim && quantos(S) === S.length) o.toast('Todos os segredos achados!'); }

    function passo(cx) { // muda só o que precisa: a ficha não pula nem perde o foco
      const id = cx.dataset.passo, s = POR.get(PRE + id.split(':')[0]), sim = cx.checked; salva((z, p) => { if (sim) p.add(id); else p.delete(id); if (s.c.some((_, i) => p.has(s.id + ':' + i))) p.add(s.id + ':vai'); else p.delete(s.id + ':vai'); }); // começou a marcar: fica em progresso
      const n = feitos(s), v = document.querySelector('#folha [data-s=vai]'), e = document.getElementById('sg-pn'); if (e) e.textContent = `${n}/${s.c.length}`; if (v) { v.setAttribute('aria-pressed', vai(s)); v.classList.toggle('on', vai(s)); }
      // o último passo marca o segredo; desmarcar um passo do completo desfaz
      if (sim ? n === s.c.length && !tem(s) : n === s.c.length - 1 && tem(s)) marca(s.id, sim); else { desenha(); o.mudou(); }
    }
    const hPassos = s => `<h3 class="sg-h">Como fazer <span id="sg-pn">${feitos(s)}/${s.c.length}</span></h3><ol class="sg-ps">${s.c.map((c, i) => `<li><label><input type="checkbox" data-passo="${s.id}:${i}" ${passos.has(s.id + ':' + i) ? 'checked' : ''}><i aria-hidden="true">${i + 1}</i><span>${x(c)}</span></label></li>`).join('')}</ol><p class="sg-fim" role="status">${tem(s) && feitos(s) === s.c.length ? `${ARTE.sinal('✓')} <span>Segredo achado!</span>` : ''}</p>${s.h ? `<p class="sg-dica"><strong>Dica:</strong> <span>${x(s.h)}</span></p>` : ''}`;

    /* ---- ficha ---- */
    function hSegredo(k) {
      const s = POR.get(k), p = s.pag && o.url(s.pag);
      return `<figure class="foto sg-g heroi">${foto(s)}${p ? `<figcaption class="credito"><a class="verfoto" href="${esc(p.href)}" target="_blank" rel="noopener noreferrer">${esc(IDIOMA.pronto(o.sitio(p)))}<span class="so-leitor"> (abre em outra aba)</span></a></figcaption>` : ''}</figure>
<h2 id="folha-t" tabindex="-1">${x(s.n)}</h2><p class="sub sg-sub">${ico(s.tipo)}<span>${TIPOS[s.tipo][0]}</span></p>
<div class="acao2"><button type="button" class="bt grande${tem(s) ? ' feito' : ' forte'}" data-s="alterna">${tem(s) ? ARTE.sinal('✓ Achei') : 'Já achei'}</button><button type="button" class="bt" data-s="mapa">${o.PINO}<span>Ver no mapa</span></button></div>
<p class="envia sg-op">${tem(s) ? '' : `<button type="button" class="link${vai(s) ? ' on' : ''}" data-s="vai" aria-pressed="${vai(s)}">${VAI}<span>Em progresso</span></button>`}<button type="button" class="link fav-f${fav(s) ? ' on' : ''}" data-s="fav">${FAV.ESTRELA}<span>${fav(s) ? 'Nos favoritos' : 'Favoritar'}</span></button>${o.hManda()}</p>
<h3>Onde fica</h3><p>${x(s.l)}</p><p class="nota">${s.pts.length > 1 ? `São ${s.pts.length} pinos no mapa. ` : ''}Posição aproximada: vem do mapa do guia, não de uma medida nossa.</p>
<h3>Quando</h3><p>${x(s.q)}</p>${hPassos(s)}
${s.r ? `<h3>O que você ganha</h3><p>${x(s.r)}</p>` : ''}${s.dv ? `<p class="alerta neutro"><strong>Fontes divergem:</strong> <span>${x(s.dv)}</span></p>` : ''}
${s.v && o.temVeiculo(s.v) ? '<button type="button" class="bt" data-s="veiculo">Ver veículo</button>' : ''}<h3>Fontes</h3>${o.fontes(s.f, 'Sem fonte')}`;
    }
    const donos = ids => [...new Set(ids.map(dono))];
    const hGrupo = ids => { const l = donos(ids); return `<h2 id="folha-t" tabindex="-1">${plural(l.length, 'segredo', 'segredos')} nesta área</h2><ul class="sg-l sg-gr">${l.map(cartao).join('')}</ul>`; };

    /* ---- no mapa ---- */
    function noMapa(l, sel) {
      const pts = l.flatMap(s => s.pts), v = ver = { sel, foco: sel || null }, rot = s => IDIOMA.pronto(`${s.n[L]}, ${s.l[L]}${tem(s) ? ', ' + o.T('já achei') : ''}`), abre = k => o.abreFolha({ tipo: 'segredo', id: k });
      o.poeOutra({
        tipo: 'segredos', pontos: () => pts, sel: () => v.sel && POR.get(v.sel).pts.length === 1 ? POR.get(v.sel).pts[0] : null,
        enquadra: m => v.sel && POR.get(v.sel).pts.length === 1 ? m.vaiPara(POR.get(v.sel).pts[0], true) : m.mostra(v.sel ? POR.get(v.sel).pts : pts),
        pino(p) { const s = dono(p.id), m = tem(s); return FAV.pino({ cls: `segredo${m ? ' feito' : ''}${v.sel === s.k ? ' vez' : ''}`, html: m ? `<i>${ARTE.sinal('✓')}</i>` : `<i>${ico(s.tipo)}</i>`, rot: rot(s), acao: () => { v.sel = s.k; o.pinos(); } }, s.k); },
        pinoSel(p) { const s = dono(p.id); return FAV.pino({ cls: 'sel segredo', html: `<i>${ico(s.tipo)}</i>`, rot: rot(s), acao: () => abre(s.k) }, s.k); },
        grupo(ids) { const q = ids.length, n = ids.filter(i => tem(dono(i))).length; return FAV.pino({ cls: 'junto segredo' + (n === q ? ' feito' : ''), html: `<i>${q}</i>`, anel: `conic-gradient(var(--ok) 0 ${n / q * 360}deg,var(--pista) 0)`, rot: IDIOMA.pronto(o.T(`${q} segredos próximos`)) }, ...ids.map(i => dono(i).k)); },
        cartao(c) {
          const s = v.sel && POR.get(v.sel), f = o.topoFolha(), at = c.contains(document.activeElement) ? document.activeElement.dataset.s : null;
          c.hidden = !!s && o.larga() && o.folhaAberta() && !!f && f.id === s.k; if (c.hidden) return;
          delete c.dataset.id; c.dataset.sg = s ? s.id : '';
          c.innerHTML = s ? `<button type="button" class="sg-mini" data-s="abre" aria-label="Abrir segredo">${foto(s)}</button><div class="tx"><strong>${x(s.n)}</strong><span>${x(s.l)}</span><small>Posição aproximada</small></div><div class="cb"><button type="button" class="bt${tem(s) ? '' : ' forte'}" data-s="alterna">${tem(s) ? ARTE.sinal('✓ Achei') : 'Já achei'}</button><button type="button" class="bt" data-s="abre">Como fazer</button></div>`
            : `<span class="sg-mini">${ico('misterio')}</span><div class="tx"><strong>Segredos de Leonida</strong><span>${quantos(l)} de ${l.length}</span><small>Toque em um pino para ver o segredo</small></div>`;
          if (at) { const e = c.querySelector(`.cb [data-s="${at}"]`); if (e) e.focus({ preventScroll: true }); }
        },
        volta() { delete document.getElementById('cartao').dataset.sg; ver = null; desenha(); foco(v.foco).focus({ preventScroll: true }); }
      });
    }
    function foco(k) { const s = k && POR.get(k), e = s && raiz.querySelector(`[data-sg="${s.id}"] .sg-abre`); return e || titulo(); }

    document.addEventListener('change', e => { const id = e.target.dataset.smarca; if (id) marca(id, e.target.checked); if (e.target.dataset.passo) passo(e.target); });
    document.addEventListener('click', e => {
      const b = e.target.closest('button[data-s]'); if (!b) return;
      const li = b.closest('[data-sg]'), t = o.topoFolha(), k = li && li.dataset.sg ? PRE + li.dataset.sg : t && t.id, s = POR.get(k), v = b.dataset.v;
      ({
        visto() { E.visto = true; salva(); o.aceitou(); desenha(true); titulo().focus({ preventScroll: true }); o.mudou(); },
        falta() { E.falta = !E.falta; salva(); desenha(); }, tudo() { E.falta = false; E.tipo = ''; salva(); desenha(); titulo().focus({ preventScroll: true }); }, tipo() { E.tipo = v; salva(); desenha(); },
        abre: () => o.abreFolha({ tipo: 'segredo', id: k }), alterna: () => marca(s.id, !tem(s)), veiculo: () => o.abreFolha({ tipo: 'ficha', id: s.v }),
        mapa: () => noMapa([s], k), todos: () => noMapa(filtrados(), null),
        fav() { FAV.poe(k, !fav(s)); depois(); }, vai() { salva((z, p) => p.has(s.id + ':vai') ? p.delete(s.id + ':vai') : p.add(s.id + ':vai')); depois(); },
        zera: () => o.confirma('Você vai desmarcar os segredos achados e os passos feitos. O resto não muda.', () => { const antes = [...achados], ap = [...passos]; salva((z, p) => { z.clear(); p.clear(); }); depois(); titulo().focus({ preventScroll: true }); o.toast('Segredos zerados', () => { salva((z, p) => { antes.forEach(i => z.add(i)); ap.forEach(i => p.add(i)); }); depois(); }); }, 'Zerar segredos?', 'Zerar segredos')
      })[b.dataset.s]();
    });
    addEventListener('storage', e => {
      if (e.key !== CHAVE && e.key !== null) return;
      const l = e.key === null || !e.newValue ? [] : lista(le()); if (!l) return;
      if (le().visto === true) E.visto = true; achados = new Set(semDisco ? [...l, ...achados] : l); passos = new Set([...lp(le()), ...(semDisco ? passos : [])]); if (raiz.offsetParent) desenha(); if (ver) o.pinos(); o.mudou();
    });
    return {
      desenha, foco, hSegredo, hGrupo, inicio() { raiz.scrollTop = 0; },
      topo: () => `<span aria-hidden="true">${ARTE.sinal('✓')} ${quantos(S)}/${S.length}</span><span class="so-leitor">${quantos(S)} de ${S.length} segredos achados</span>`,
      tidas: () => S.filter(tem).map(s => s.id), fotos: () => S.map(s => s.foto && o.url(s.foto)).filter(u => u && !FOTOS.bloqueia(u)).map(u => u.href),
      junta(ids) { let n = []; salva(z => { n = [...new Set(ids)].filter(i => POR.has(PRE + i) && !z.has(i)); n.forEach(i => z.add(i)); }); if (n.length) desenha(); return n; },
      tira(ids) { salva(z => ids.forEach(i => z.delete(i))); desenha(); },
      aceita() { if (!E.visto) { E.visto = true; salva(); } }, tudoNoMapa: () => noMapa(S.filter(s => s.pts.length), null),
      busca: ps => S.filter(s => ps.every(p => (s.txt = s.txt || o.norm([...s.n, ...s.l].join(' '))).includes(p))).map(s => ({ n: s.n[L], l: s.l[L], ic: ico(s.tipo), abre: () => s.pts.length ? noMapa([s], s.k) : o.abreFolha({ tipo: 'segredo', id: s.k }) })),
      // para a tela de entrada
      chave: i => PRE + i, visto: () => E.visto, cartao: i => cartao(POR.get(PRE + i)), fotoDe: i => POR.get(PRE + i).foto, total: () => [quantos(S), S.length],
      andamento: () => S.filter(vai).map(s => ({ k: s.k, n: s.n[L], f: feitos(s), t: s.c.length })), favoritos: () => S.filter(fav).length, soFavoritos() { E.tipo = '*fav'; E.falta = false; salva(); },
      eh: k => POR.has(k), passos: () => [...passos],
      juntaPassos(ids) { let n = []; salva((z, p) => { n = [...new Set(ids)].filter(i => valePasso(i) && !p.has(i)); n.forEach(i => p.add(i)); }); if (n.length) desenha(); return n; },
      tiraPassos(ids) { salva((z, p) => ids.forEach(i => p.delete(i))); desenha(); }
    };
  };
})();
