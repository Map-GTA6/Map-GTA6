/* Aba Cartas: o álbum de figurinhas das cartas colecionáveis. As frentes são carregadas da GTA Wiki;
   enquanto não chegam, sem internet ou quando não são mostradas, aparece um desenho nosso.
   O progresso fica em uma chave própria e nunca mexe no dos veículos. */
(function () {
  'use strict';
  const CHAVE = 'garagem.cartas.v1', PRE = 'carta:', LIMITE = 60;
  // cor da carta: nome em português, classe do estilo
  const CORES = {
    Standard: ['Comum', 'comum'], Silver: ['Prata', 'prata'], Gold: ['Ouro', 'ouro'], Bronze: ['Bronze', 'bronze'], Pink: ['Rosa', 'rosa'], Purple: ['Roxo', 'roxo'],
    'Deep Red': ['Vermelho-escuro', 'vinho'], Blue: ['Azul', 'azul'], 'Light Blue': ['Azul-claro', 'celeste'], Orange: ['Laranja', 'laranja'], 'Navy Blue': ['Azul-marinho', 'marinho'],
    Maroon: ['Bordô', 'bordo'], Red: ['Vermelho', 'vermelho'], White: ['Branco', 'branco'], Teal: ['Verde-água', 'agua'], Yellow: ['Amarelo', 'amarelo'], Green: ['Verde', 'verde'], 'Bright Orange': ['Laranja vivo', 'vivo']
  };
  // duas cores para cada álbum, na ordem dos dados
  const TINTAS = [['#ff6fa5', '#7a1f5c'], ['#e0a526', '#17402f'], ['#1fb5b0', '#123a6b'], ['#e0459b', '#1d2266'], ['#e2483d', '#1c2b57'], ['#ff8a2b', '#4b2280'], ['#d8344f', '#2a0f1f'], ['#b8486b', '#3d2a12'], ['#f0b91f', '#50207a'],
    ['#4a8fe0', '#1b2742'], ['#ef5a24', '#5a1414'], ['#d95be0', '#3a1766'], ['#8f6bff', '#2a1a63'], ['#ef4668', '#5c0f2f'], ['#2f9bff', '#1a1560'], ['#6fae3d', '#1f3326'], ['#d8343f', '#173a7a'], ['#19b7d8', '#6b3a00']];
  const ICO = {
    beisebol: '<circle cx="32" cy="32" r="22" fill="#fff"/><path d="M17 16c8 9 8 23 0 32M47 16c-8 9-8 23 0 32" fill="none" stroke="#d33" stroke-width="3"/><path d="M18 24l6-2M19 32h6M18 40l6 2M46 24l-6-2M45 32h-6M46 40l-6 2" stroke="#d33" stroke-width="2"/>',
    basquete: '<circle cx="32" cy="32" r="22" fill="#f58a2b"/><path d="M10 32h44M32 10v44M16 17c10 8 10 22 0 30M48 17c-10 8-10 22 0 30" fill="none" stroke="#3a1a06" stroke-width="2.6"/>',
    americano: '<g transform="rotate(-35 32 32)"><path d="M6 32c8-20 44-20 52 0-8 20-44 20-52 0z" fill="#9a5430"/><path d="M15 21v22M49 21v22" stroke="#fff" stroke-width="3"/><path d="M22 32h20M26 28v8M32 28v8M38 28v8" stroke="#fff" stroke-width="2.6"/></g>',
    futebol: '<circle cx="32" cy="32" r="22" fill="#fff"/><path d="M32 22l9 7-3.5 11h-11L23 29zM32 10l6 4-6 4-6-4zM53 27l-2 8-6-3 2-7zM11 27l2 8 6-3-2-7zM21 51l1-8 7 3-1 7zM43 51l-1-8-7 3 1 7z" fill="#1c1c2e"/>',
    luta: '<path d="M6 24h13v16H6zM45 24h13v16H45z" fill="#7a2a1a"/><path d="M32 12l17 8v24l-17 8-17-8V20z" fill="#ffd45c"/><path d="M32 19l4 8 9 1-6.5 6 1.7 9-8.2-4.4L23.8 43l1.7-9L19 28l9-1z" fill="#8a4a00"/>',
    estrela: '<path d="M32 7l7.7 16.2L57 25.5 44.3 37.8l3.2 17.7L32 47l-15.5 8.5 3.2-17.7L7 25.5l17.3-2.3z" fill="#ffe27a"/>',
    coracao: '<path d="M32 55C12 41 7 31 9 21c2-10 17-12 23-1 6-11 21-9 23 1 2 10-3 20-23 34z" fill="#ff5a78"/>',
    mascara: '<circle cx="14" cy="17" r="10" fill="#b9bfa8"/><circle cx="50" cy="17" r="10" fill="#b9bfa8"/><circle cx="14" cy="17" r="5" fill="#e79aa6"/><circle cx="50" cy="17" r="5" fill="#e79aa6"/><path d="M12 28c2-12 38-12 40 0 1 11-12 22-20 27-8-5-21-16-20-27z" fill="#d5d9c6"/><path d="M19 28l9 4-8 3zM45 28l-9 4 8 3z" fill="#22261b"/><circle cx="32" cy="51" r="4" fill="#e06a80"/><path d="M26 46l-14-2M26 49l-13 4M38 46l14-2M38 49l13 4" stroke="#22261b" stroke-width="1.6"/>',
    heroi: '<path d="M32 7l22 7c1 20-6 34-22 43C16 48 9 34 10 14z" fill="#fff"/><path d="M32 12l17 5.5C49.5 33 44 44 32 51z" fill="#d8343f"/><path d="M32 12l-17 5.5C14.5 33 20 44 32 51z" fill="#2b5fc0"/><path d="M32 21l3 7 7.5.6-5.7 5 1.8 7.4L32 37l-6.6 4 1.8-7.4-5.7-5 7.5-.6z" fill="#fff"/>',
    gibi: '<path d="M32 5l6 11 11-7-1 13 12 1-9 9 9 9-12 1 1 13-11-7-6 11-6-11-11 7 1-13-12-1 9-9-9-9 12-1-1-13 11 7z" fill="#ffd93b" stroke="#1c1030" stroke-width="2.5" stroke-linejoin="round"/><path d="M31 18h7l-4 11h6L27 47l3-13h-6z" fill="#e2305c"/>'
  };

  window.Cartas = function (o) {
    const { esc, norm, url, sitio, plural, T, raiz } = o, D = o.dados, col = { pt: 0, en: 1, fr: 2 }[IDIOMA.id] || 0;
    const $ = i => document.getElementById(i);
    // texto que já está no idioma certo ou é nome próprio: entra na tela sem passar pela tradução
    const nome = s => esc(IDIOMA.pronto(s));
    const tipoDe = t => Object.hasOwn(ICO, t) ? t : 'estrela', ico = t => `<svg class="ct-ico" viewBox="0 0 64 64" aria-hidden="true">${ICO[t]}</svg>`;
    const ALB = D.colecoes.map((c, i) => ({ id: String(c.id), nome: c.nome, tipo: tipoDe(c.tipo), pagina: url(c.pagina), tinta: TINTAS[i % TINTAS.length], l: [] }));
    const num = n => Number.isFinite(n) && n >= 0 && n <= 100;
    const semente = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
    // a imagem inteira ocupa mais que a moldura: as margens vazias (cima, direita, baixo, esquerda) ficam de fora
    const corta = m => {
      const [c, d, b, e] = Array.isArray(m) && m.length === 4 && m.every(n => n >= 0 && n < .45) ? m : [0, 0, 0, 0], w = 100 / (1 - d - e), h = 100 / (1 - c - b), p = n => +n.toFixed(2) + '%';
      return `top:${p(-c * h)};left:${p(-e * w)};width:${p(w)};height:${p(h)}`;
    };
    const C = D.cartas.filter(k => ALB[k.c]).map(k => {
      const a = ALB[k.c], cor = Object.hasOwn(CORES, k.cor) ? CORES[k.cor] : [k.cor || 'Comum', 'comum'], onde = IDIOMA.fino(k.onde[col] || k.onde[0]), ar = k.arte && url(k.arte.mini || k.arte.url);
      const c = {
        id: PRE + k.id, nome: k.nome, cor: T(cor[0]), cls: 'ck-' + cor[1], a, area: k.area || '', onde, outro: k.outro ? IDIOMA.fino(k.outro[col]) : '', exato: k.prec === 'captura',
        p: num(k.x) && num(k.y) ? { id: PRE + k.id, x: k.x * 10, y: k.y / 100 * OFICIAL.ALTURA, r: 20, exato: k.prec === 'captura' } : null,
        foto: k.foto ? url(k.foto) : null, arte: ar ? { u: ar, g: url(k.arte.url), p: url(k.arte.pagina), outra: !!k.arte.dup, corte: corta(k.arte.m) } : null, semarte: k.semarte ? url(k.semarte) : null, original: k.ver ? url(k.ver) : null, n: k.n > 0 ? k.n : null, s: semente(k.id),
        busca: norm([k.nome, k.cor, cor[0], T(cor[0]), k.area, onde, a.nome, k.n && 'nº ' + k.n].join(' \n ')), nn: norm(k.nome)
      };
      a.l.push(c); return c;
    });
    ALB.forEach(a => a.l.sort((x, y) => (x.n || 999) - (y.n || 999)));
    const BUSCADOR = Busca(C, k => ({ nome: k.nn, lugar: norm([k.cor, k.area, k.a.nome].join('\n')), tudo: k.busca }));
    const WIKI = 'https://gta.wiki/w/Collectible_Card_Sets', fontesGerais = [...(D.fontes || []), ...(C.some(k => k.arte || k.semarte || k.original) && !(D.fontes || []).some(f => /^https:\/\/gta\.wiki\//.test(f)) ? [WIKI] : [])];
    const POR = new Map(C.map(k => [k.id, k]));
    const rotulo = k => `${k.nome}, ${k.cor}`;

    /* ---- estado salvo ---- */
    // a busca vale até fechar o app: trocar o idioma recarrega a página
    const BUSCA = 'garagem.cartas.busca', guardada = () => { try { return (sessionStorage.getItem(BUSCA) || '').slice(0, 80); } catch { return ''; } };
    const poeBusca = v => { E.q = v; try { if (v) sessionStorage.setItem(BUSCA, v); else sessionStorage.removeItem(BUSCA); } catch { /* sem acesso */ } };
    const E = { album: null, filtro: 'todas', q: guardada() }, tenho = new Set();
    let semDisco = false, colando = null, tCola = 0, ultimo = null, ver = null;
    const le = () => { try { const d = JSON.parse(localStorage.getItem(CHAVE)); return d && typeof d === 'object' ? d : null; } catch { return null; } };
    const lista = d => d && Array.isArray(d.tenho) ? d.tenho.filter(i => typeof i === 'string') : null;
    { const d = le(); (lista(d) || []).forEach(i => tenho.add(i)); if (d && ALB.some(a => a.id === d.album)) E.album = d.album; if (d && ['todas', 'faltando', 'tenho'].includes(d.filtro)) E.filtro = d.filtro; }
    // antes de gravar relê o que está salvo: outra janela pode ter marcado algo
    function salva(muda) {
      const l = semDisco ? null : lista(le());
      if (l) { tenho.clear(); l.forEach(i => tenho.add(i)); }
      if (muda) muda(tenho);
      try { localStorage.setItem(CHAVE, JSON.stringify({ tenho: [...tenho], album: E.album, filtro: E.filtro })); semDisco = false; } catch { if (!semDisco) { semDisco = true; o.toast('O progresso não será salvo neste navegador.'); } }
    }
    addEventListener('storage', e => {
      if (e.key !== CHAVE && e.key !== null) return;
      const l = e.key === null || !e.newValue ? [] : lista(le());
      if (l && semDisco) tenho.forEach(i => { if (!l.includes(i)) l.push(i); }); // o que esta janela não conseguiu gravar continua na tela
      if (!l || (l.length === tenho.size && l.every(i => tenho.has(i)))) return;
      tenho.clear(); l.forEach(i => tenho.add(i)); depois();
    });
    const chave = id => id.slice(PRE.length), tem = k => tenho.has(chave(k.id)), quantas = l => l.filter(tem).length;

    /* ---- figurinha ---- */
    const iniciais = k => { const p = k.nome.replace(/[^\p{L}\p{N}\s]/gu, ' ').trim().split(/\s+/).filter(w => !/^(the|of|and|de|la)$/i.test(w)); return ((p[0] || '?')[0] + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase(); };
    const desenho = k => { const g = k.s % 24 - 12; return `<svg class="ct-des" viewBox="0 0 100 130" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path class="luz" d="M30 0h40l26 130H4z"/><g class="po"><circle cx="16" cy="${30 + g}" r="2.5"/><circle cx="85" cy="${40 - g}" r="3.5"/><circle cx="${78 + g / 2}" cy="104" r="2"/><circle cx="${22 - g / 2}" cy="98" r="3"/></g><svg x="13" y="12" width="74" height="74" viewBox="0 0 64 64"><g transform="rotate(${g} 32 32)">${ICO[k.a.tipo]}</g></svg><text x="50" y="115" text-anchor="middle">${nome(iniciais(k))}</text></svg>`; };
    const urlBoa = u => u && !FOTOS.bloqueia(u) && !FOTOS.ruim(u.href) && !o.naoBaixada(u) ? u : null;
    const tinta = a => `--a:${a.tinta[0]};--b:${a.tinta[1]}`;
    const img = (u, corte) => u ? `<img class="arte" style="${corte}"${FOTOS.cors(u) ? ' crossorigin="anonymous"' : ''} data-src="${esc(u.href)}" alt="" decoding="async" referrerpolicy="no-referrer" data-foto>` : '';
    // carta com nudez: a imagem não é carregada; por cima do desenho fica uma tela opaca, e o link abre a página dela
    const tampa = (k, modo) => `<span class="ct-tampa"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM4 3l16 18"/><circle cx="12" cy="12" r="3"/></svg>${modo === 'mi' ? '' : '<span>Contém nudez</span>'}${modo === 'gr' ? `<a class="bt" href="${esc(k.semarte.href)}" target="_blank" rel="noopener noreferrer">Ver imagem original<span class="so-leitor"> (abre em outra aba)</span></a><small>Abre no GTA Wiki</small>` : ''}</span>`;
    // modo: '' = na página do álbum, 'mi' = miniatura, 'gr' = na ficha
    function figura(k, modo = '') {
      const m = FOTOS.minhas.get(k.id), ar = !m && k.arte;
      return `<span class="fig ${k.cls} ${tem(k) ? 'cheia' : 'falta'} ${modo}${colando === k.id ? ' colou' : ''}" style="${tinta(k.a)}"><span class="fig-q">${desenho(k)}${m ? `<img class="ok" src="${m[modo === 'gr' ? 'g' : 'm']}" alt="">` : ar ? img(urlBoa(ar.u), ar.corte) + (modo === 'gr' ? img(urlBoa(ar.g), ar.corte) : '') : k.semarte ? tampa(k, modo) : ''}</span></span>`;
    }
    const caixa = k => `<button type="button" class="ct-ok" data-c="alterna" aria-pressed="${tem(k)}" aria-label="${nome(T('Já tenho') + ': ' + rotulo(k))}"><span aria-hidden="true">${ARTE.sinal('✓')}</span></button>`;
    const numero = k => nome(T('Nº {}').replace('{}', k.n));
    const corH = k => `<span class="ct-sub"><i class="ct-cor ${k.cls}"></i><span>${nome(k.cor)}</span></span>`;
    const celula = k => `<li class="ct-cel${tem(k) ? ' tem' : ''}" data-id="${esc(k.id)}" style="--g:${((k.s % 7 - 3) * .35).toFixed(2)}deg"><button type="button" class="ct-fig" data-c="abre" aria-label="${nome([k.semarte && T('Contém nudez'), k.nome, k.n && T('Nº {}').replace('{}', k.n), k.cor, T(tem(k) ? 'já tenho' : 'ainda falta')].filter(Boolean).join(', '))}">${figura(k)}<b>${nome(k.nome)}</b>${k.n ? `<span class="ct-num">${numero(k)}</span>` : ''}${corH(k)}</button>${caixa(k)}</li>`;
    const linha = k => `<li class="ct-lin${tem(k) ? ' tem' : ''}" data-id="${esc(k.id)}"><button type="button" class="ct-ab" data-c="abre">${figura(k, 'mi')}<span class="tx"><strong>${nome(k.nome)}</strong>${corH(k)}<small>${nome(k.a.nome)}</small><small class="ct-onde"><b>${nome(k.area)}.</b> <span>${nome(k.onde)}</span></small></span></button>${caixa(k)}</li>`;

    /* ---- telas ---- */
    const barra = (n, t, r) => `<progress max="${t}" value="${n}" aria-label="${r}"></progress>`;
    // sem aria-label: o nome para o leitor de tela é o próprio texto da capa (time, 9/24, Completo)
    function capa(a) {
      const n = quantas(a.l), t = a.l.length;
      return `<li><button type="button" class="ct-capa${n === t ? ' completo' : ''}" data-c="album" data-album="${esc(a.id)}" style="${tinta(a)}"><span class="ct-arte">${ico(a.tipo)}</span>${n === t ? '<span class="ct-selo">Completo</span>' : ''}<span class="ct-tit"><strong>${nome(a.nome)}</strong><span class="ct-n">${n}/${t}</span><progress max="${t}" value="${n}" aria-hidden="true"></progress></span></button></li>`;
    }
    // buscando: só o campo e os resultados, como na Lista
    const poeBuscando = () => raiz.classList.toggle('buscando', !E.album && !!norm(E.q).trim());
    const album = () => ALB.find(a => a.id === E.album);
    const resumo = () => {
      const n = quantas(C), cheios = ALB.filter(a => a.l.length && quantas(a.l) === a.l.length).length;
      return `<div class="pt"><strong>${n === C.length ? 'Todas as cartas coladas!' : `${n} de ${C.length} cartas`}</strong><button type="button" class="bt no-mapa" data-c="mapa-todas" aria-label="Ver no mapa">${o.PINO}<span>Mapa</span></button></div>${barra(n, C.length, 'Progresso das cartas')}
<p class="ct-comp">${cheios} de ${ALB.length} coleções completas</p><small class="ct-meta">Meta dos guias: 15</small>`;
    };
    function achadas() {
      const { tem: n } = BUSCADOR.procura(norm(E.q));
      return [...n.keys()].sort((a, b) => n.get(a) - n.get(b));
    }
    // favoritas de todos os álbuns, no alto: as 4 primeiras, e o resto por um botão
    const estrelas = () => C.filter(k => o.FAV.tem(k.id));
    let todasFav = false;
    function favoritas() {
      const l = estrelas(), pinos = l.filter(k => k.p).length; if (!l.length) return '';
      return `<section class="ct-favs"><h2 class="ct-h">Cartas favoritas <span>${l.length}</span></h2><ul class="ct-lins">${(todasFav ? l : l.slice(0, 4)).map(linha).join('')}</ul>${l.length > 4 || pinos > 1 ? `<div class="ct-fb">${l.length > 4 ? `<button type="button" class="bt" data-c="fav-todas" aria-expanded="${todasFav}">${todasFav ? 'Mostrar menos' : `Ver as ${l.length} favoritas`}</button>` : ''}${pinos > 1 ? `<button type="button" class="bt" data-c="mapa-fav">Ver as ${pinos} no mapa</button>` : ''}</div>` : ''}</section>`;
    }
    function miolo() {
      if (!norm(E.q).trim()) return `${favoritas()}<h2 class="ct-h">Álbuns</h2><ul class="ct-capas">${ALB.map(capa).join('')}</ul><p class="nota">Segundo os guias, os 100% do jogo pedem 15 coleções completas, e vender uma carta não tira ela da coleção.</p><button type="button" class="link ct-zera" data-c="zerar" ${quantas(C) ? '' : 'disabled'}>Zerar cartas</button>`;
      const l = achadas(), pinos = l.filter(k => k.p).length, perto = BUSCADOR.procura(norm(E.q)).perto;
      return l.length ? `${perto ? `<p class="nota perto">Nada com “${esc(E.q.trim())}”. Você quis dizer:</p>` : ''}<h2 class="ct-h">${plural(l.length, 'carta encontrada', 'cartas encontradas')}</h2>${pinos > 1 ? `<button type="button" class="bt ct-ver" data-c="mapa-busca">Ver as ${pinos} no mapa</button>` : ''}<ul class="ct-lins">${l.slice(0, LIMITE).map(linha).join('')}</ul>${l.length > LIMITE ? `<p class="nota">Aparecem as primeiras ${LIMITE}. Escreva mais para achar as outras.</p>` : ''}` : '<div class="nada"><p>Nenhuma carta com esse nome, cor ou lugar.</p><button type="button" class="bt forte" data-c="limpa2">Limpar busca</button></div>';
    }
    const inicioH = () => `<div class="busca ct-busca" role="search"><label class="so-leitor" for="ct-q">Buscar carta, cor ou lugar</label><svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/></svg><input id="ct-q" type="text" inputmode="search" enterkeyhint="search" placeholder="Buscar carta, cor ou lugar" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(E.q)}"><button type="button" class="ct-limpa" data-c="limpa" aria-label="Limpar busca" ${E.q ? '' : 'hidden'}>${ARTE.sinal('×')}</button></div>
<section class="progresso" aria-label="Progresso das cartas"><div id="ct-res">${resumo()}</div></section>
<div id="ct-miolo">${miolo()}</div><button type="button" class="cq-bt" data-acao="conquistas">${o.conquistas()}</button>${o.album()}<a class="doa" href="https://ko-fi.com/mapgta6" target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5C5 15.5 2.5 12 2.5 8.6A4.9 4.9 0 0 1 12 6.8a4.9 4.9 0 0 1 9.5 1.8c0 3.4-2.5 6.9-9.5 11.9z"/></svg><span>Gostou do app?</span> <b>Apoiar no Ko-fi</b><span class="so-leitor"> (abre em outra aba)</span></a><div data-cartas-off></div><footer class="rodape">Os lugares vêm de guias e podem ter erros. <button type="button" class="link" data-acao="sobre">Sobre os dados</button></footer>`;
    const doFiltro = a => a.l.filter(k => E.filtro === 'todas' || (E.filtro === 'tenho') === tem(k));
    const cabeca = a => { const n = quantas(a.l), t = a.l.length; return `<strong>${n === t ? 'Álbum completo!' : `${n} de ${t}`}</strong>${barra(n, t, 'Progresso do álbum')}`; };
    const pe = a => { const n = quantas(a.l); return `${n < a.l.length ? '<button type="button" class="bt" data-c="todas">Marcar todas</button>' : ''}${n ? '<button type="button" class="bt" data-c="nenhuma">Desmarcar todas</button>' : ''}`; };
    function pagina(a) {
      const l = doFiltro(a);
      return l.length ? `<ul class="ct-grade">${l.map(celula).join('')}</ul>` : `<div class="nada"><p>${E.filtro === 'tenho' ? 'Nenhuma figurinha colada ainda. Toque no círculo de uma carta quando pegar.' : 'Não falta nenhuma!'}</p><button type="button" class="bt forte" data-c="filtro" data-v="todas">Ver todas</button></div>`;
    }
    const albumH = a => `<div class="ct-album${quantas(a.l) === a.l.length ? ' cheio' : ''}" style="${tinta(a)}"><header class="ct-cab"><button type="button" class="bt" data-c="inicio">${ARTE.sinal('‹ Álbuns')}</button>${ico(a.tipo)}<h2 id="ct-t" tabindex="-1">${nome(a.nome)}</h2><div id="ct-pn" class="ct-pn">${cabeca(a)}</div></header>
<div class="ct-bar"><div class="seg" role="group" aria-label="Mostrar">${[['todas', 'Todas'], ['faltando', 'Faltam'], ['tenho', 'Tenho']].map(([v, n]) => `<button type="button" data-c="filtro" data-v="${v}" aria-pressed="${E.filtro === v}">${n}</button>`).join('')}</div>${a.l.some(k => k.p) ? '<button type="button" class="bt ct-mapa" data-c="mapa-album" aria-label="Ver coleção no mapa"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/></svg><span>Ver no mapa</span></button>' : ''}</div>
<div id="ct-pag" class="ct-pag">${pagina(a)}</div><div id="ct-pe" class="ct-pe">${pe(a)}</div>${a.l.some(k => k.arte) ? '<p class="nota ct-cred">Imagens das cartas: GTA Wiki. O link de cada uma está na ficha.</p>' : ''}</div>`;

    const rol = {}, vista = () => E.album || 'inicio', visivel = () => $('app').classList.contains('aba-cartas'); // sem medir a página
    raiz.addEventListener('scroll', () => { if (visivel()) rol[vista()] = raiz.scrollTop; }, { passive: true });
    const acha = id => [...raiz.querySelectorAll('[data-id]')].find(e => e.dataset.id === id);
    const titulo = () => $('ct-t') || raiz;
    function desenha() {
      if (!visivel()) return;
      const f = raiz.contains(document.activeElement) ? document.activeElement : null, li = f && f.closest('[data-id]'), fc = f && f.dataset.c, fv = f && (f.dataset.v || f.dataset.album), a = album(), st = rol[vista()] || 0, lugar = li ? [...raiz.querySelectorAll('[data-id]')].indexOf(li) : -1;
      if (f && f.id === 'ct-q' && !a) { $('ct-res').innerHTML = resumo(); $('ct-miolo').innerHTML = miolo(); } else raiz.innerHTML = a ? albumH(a) : inicioH();
      poeBuscando();
      raiz.scrollTop = st; FOTOS.observa(raiz); if (window.FOTOS_OFF) FOTOS_OFF.desenha();
      if (f && f !== raiz && f.id !== 'ct-q') {
        const ls = [...raiz.querySelectorAll('[data-id]')], saiu = li && !acha(li.dataset.id), e = saiu ? ls[Math.min(lugar, ls.length - 1)] : li ? acha(li.dataset.id) : raiz, b = e && fc && [...e.querySelectorAll(`[data-c="${fc}"]`)].find(x => !fv || (x.dataset.v || x.dataset.album) === fv);
        (b || titulo()).focus({ preventScroll: true });
        if (saiu && b) e.scrollIntoView({ block: 'nearest' }); // a carta saiu do filtro: segue na que ficou no lugar dela
      }
    }
    function abre(id) {
      E.album = id; if (id) { rol[id] = 0; E.filtro = 'todas'; } salva(); desenha(); o.mudouAlbum();
      const c = !id && ultimo && [...raiz.querySelectorAll('[data-album]')].find(x => x.dataset.album === ultimo);
      (c || titulo()).focus({ preventScroll: true });
    }

    /* ---- marcar ---- */
    // só troca o que mudou, para a página não piscar nem perder a posição
    function troca(id) {
      const e = acha(id); if (!e) return;
      const foco = e.contains(document.activeElement) && document.activeElement.dataset.c, t = document.createElement('ul');
      t.innerHTML = celula(POR.get(id)); const n = t.firstChild; e.replaceWith(n);
      if (foco) n.querySelector(`[data-c="${foco}"]`).focus({ preventScroll: true });
    }
    function depois(ids) {
      const a = album();
      if (visivel()) {
        if (ids && a && E.filtro === 'todas') {
          ids.forEach(troca); $('ct-pn').innerHTML = cabeca(a); raiz.querySelector('.ct-album').classList.toggle('cheio', quantas(a.l) === a.l.length);
          const fp = $('ct-pe').contains(document.activeElement); $('ct-pe').innerHTML = pe(a); if (fp) $('ct-pe').querySelector('button').focus({ preventScroll: true });
          FOTOS.observa(raiz);
        } else desenha();
      }
      o.mudou();
      const t = o.topoFolha(); if (o.folhaAberta() && t && /^cartas?$/.test(t.tipo)) o.desenhaFolha();
    }
    // álbum completo: só as figurinhas à vista pulam, uma depois da outra; não segura toques nem rolagem
    function festa() {
      if (!visivel()) return;
      const r = raiz.getBoundingClientRect(), l = [...raiz.querySelectorAll('.ct-cel')].filter(c => { const q = c.getBoundingClientRect(); return q.bottom > r.top && q.top < r.bottom; });
      l.forEach((c, i) => { c.style.setProperty('--i', i); c.classList.add('pula'); });
      setTimeout(() => l.forEach(c => c.classList.remove('pula')), 600 + l.length * 55);
    }
    function marca(ids, on) {
      const antes = new Set(ids.filter(i => tem(POR.get(i)))), a = POR.get(ids[0]).a, cheio = quantas(a.l) === a.l.length;
      clearTimeout(tCola); colando = on && ids.length === 1 ? ids[0] : null; if (colando) tCola = setTimeout(() => { colando = null; }, 700);
      const muda = f => { salva(p => ids.forEach(i => f(i) ? p.add(chave(i)) : p.delete(chave(i)))); depois(ids); };
      muda(() => on);
      if (o.folhaAberta() && !o.larga()) return; // o próprio botão da ficha desfaz
      const completou = on && !cheio && quantas(a.l) === a.l.length;
      if (completou) festa();
      o.toast(semDisco ? `${on ? 'Marcado' : 'Desmarcado'}, mas não será salvo neste navegador` : completou ? 'Álbum completo!' : ids.length > 1 ? (on ? 'Álbum marcado' : 'Álbum desmarcado') : on ? 'Figurinha colada' : 'Figurinha retirada', () => { colando = null; muda(i => antes.has(i)); });
    }

    /* ---- ficha da carta ---- */
    const linkFora = (u, t, extra = '') => `<a class="verfoto" href="${esc(u.href)}" target="_blank" rel="noopener noreferrer"${extra}>${t}</a>`;
    const denovo = '<button type="button" class="link refoto" data-acao="refoto">Tentar de novo</button>';
    const caiu = u => !!u && FOTOS.ruim(u.href) && !o.naoBaixada(u);
    function creditoArte(k) {
      if (FOTOS.minhas.has(k.id)) return '<p class="credito ct-ca"><span>Minha foto</span></p>';
      if (!k.arte) return k.semarte ? '' : `<div class="credito ct-ca"><p>Desenho nosso, não a arte do jogo.</p>${k.original ? `<a class="bt ct-orig" href="${esc(k.original.href)}" target="_blank" rel="noopener noreferrer">Ver imagem original<span class="so-leitor"> (abre em outra aba)</span></a><p>Abre no GTA Wiki</p>` : ''}</div>`;
      const t = 'Imagem: GTA Wiki · © Rockstar Games';
      return `<p class="credito ct-ca">${k.arte.p ? linkFora(k.arte.p, t) : t}${caiu(k.arte.u) || caiu(k.arte.g) ? denovo : ''}</p>${k.arte.outra ? '<p class="nota ct-ca">A imagem é de outra cor da mesma carta.</p>' : ''}`;
    }
    function fotoLugar(k) {
      if (!k.foto || !k.a.pagina) return '';
      const u = urlBoa(k.foto), v = `Ver foto no ${sitio(k.a.pagina)}`, off = o.naoBaixada(k.foto);
      return `<figure class="foto ct-foto"><div class="quadro"><svg class="ct-alf" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22c-5-6-7-9-7-13a7 7 0 0 1 14 0c0 4-2 7-7 13z"/><circle cx="12" cy="9" r="2.5"/></svg>${u ? `<img data-src="${esc(u.href)}" alt="Foto do lugar da carta" decoding="async" referrerpolicy="no-referrer" data-foto>` : ''}<span class="semfoto"${u ? ' hidden' : ''}>${off ? 'foto não baixada' : 'foto indisponível'}</span></div><figcaption class="credito">${linkFora(k.a.pagina, u ? 'Foto: PowerPyx' : esc(v), ` data-ver="${esc(v)}"`)}${!u && !off ? denovo : ''}</figcaption></figure>`;
    }
    function hCarta(id) {
      const k = POR.get(id), m = tem(k), l = k.a.l, so = o.noMapa() && ver && ver.ids.length === 1 ? ' disabled style="visibility:hidden"' : '';
      return `<div class="ct-palco" style="${tinta(k.a)}"><button type="button" class="ct-seta"${so} data-c="ant" aria-label="Carta anterior">${ARTE.sinal('‹')}</button>${figura(k, 'gr')}<button type="button" class="ct-seta"${so} data-c="prox" aria-label="Próxima carta">${ARTE.sinal('›')}</button></div>${creditoArte(k)}
<h2 id="folha-t" tabindex="-1">${nome(k.nome)}</h2><p>${corH(k)}</p><p class="sub"><span>${nome(k.a.nome)}</span> ${k.n ? `· <span class="ct-pos">${numero(k)}</span>` : ''}</p>
<button type="button" class="bt grande${m ? ' feito' : ' forte'}" data-c="alterna"${m ? ' aria-label="Tenho (toque para desmarcar)"' : ''}>${m ? ARTE.sinal('✓ Tenho') : 'Já tenho'}</button>${quantas(l) === l.length ? '<p class="ct-cheio" role="status">Álbum completo!</p>' : ''}${o.hEnvia(k.id)}
<h3>Onde fica</h3><p><strong>${nome(k.area)}</strong></p><p>${nome(k.onde)}</p>${k.outro ? `<p class="alerta neutro"><strong>Outro guia indica outro lugar:</strong> <span>${nome(k.outro)}</span></p>` : ''}
${k.p ? `<button type="button" class="bt" data-c="mapa">Ver no mapa</button><p class="nota">${k.exato ? 'Local medido em uma captura do mapa do jogo. Pode haver uma diferença de alguns metros.' : 'Posição aproximada: vem do mapa do guia, não de uma medida nossa.'}</p>` : '<p class="nota">Posição no mapa ainda desconhecida.</p>'}${fotoLugar(k)}
<h3>Sua foto desta carta</h3>${o.hMinhaFoto(k)}
<h3>Fontes</h3>${o.fontes([k.a.pagina && k.a.pagina.href, ...fontesGerais.filter(f => { const u = url(f); return u && (!k.a.pagina || u.hostname !== k.a.pagina.hostname); })], 'Sem fonte')}`;
    }
    const hGrupo = ids => `<h2 id="folha-t" tabindex="-1">${plural(ids.length, 'carta', 'cartas')} nesta área</h2><p class="nota">Estas cartas ficam no mesmo lugar ou muito perto umas das outras.</p><ul class="ct-lins">${ids.map(i => linha(POR.get(i))).join('')}</ul>`;
    function passa(d) {
      const t = o.topoFolha(), k = POR.get(t.id), l = k.a.l, n = l[(l.indexOf(k) + d + l.length) % l.length];
      t.id = n.id; t.passou = true; o.trocaEndereco(); if (o.noMapa() && ver && ver.ids.includes(n.id)) ver.sel = n.id;
      o.desenhaFolha(); o.pinos(); o.diz(IDIOMA.pronto(`${rotulo(n)}, ${T(tem(n) ? 'já tenho' : 'ainda falta')}`)); // o foco fica na seta
    }

    /* ---- no mapa ---- */
    const ponto = i => POR.get(i).p;
    // busca = o que foi procurado, quando as cartas vêm da busca e não de um álbum
    function noMapa(ids, sel, busca = '') {
      const a = POR.get(ids[0]).a, l0 = ids.map(i => POR.get(i)), t = o.topoFolha(), pts = ids.map(ponto).filter(Boolean);
      const v = { ids, sel, busca, foco: o.noMapa() && ver ? ver.foco : (o.folhaAberta() && t && t.id) || null }; ver = v;
      const rot = k => IDIOMA.pronto(`${rotulo(k)}, ${k.area}${tem(k) ? ', ' + T('já tenho') : ''}`), abreK = id => o.abreFolha({ tipo: 'carta', id });
      o.poeOutra({
        pontos: () => pts, sel: () => v.sel ? ponto(v.sel) : null,
        enquadra: m => v.sel ? m.vaiPara(ponto(v.sel), true) : m.mostra(pts),
        pino(p) { const k = POR.get(p.id), m = tem(k); return o.FAV.pino({ cls: `carta ${k.cls}${m ? ' feito' : ''}`, html: m ? `<i>${ARTE.sinal('✓')}</i>` : `<i>${ico(k.a.tipo)}</i>`, rot: rot(k), acao: () => { v.sel = k.id; o.pinos(); } }, k.id); },
        pinoSel(p) { const k = POR.get(p.id); return o.FAV.pino({ cls: `sel carta ${k.cls}`, html: `<i>${ico(k.a.tipo)}</i>`, rot: IDIOMA.pronto(T('Carta selecionada') + ': ' + rot(k)), acao: () => abreK(k.id) }, k.id); },
        grupo(l) { const n = l.filter(i => tem(POR.get(i))).length, q = l.length; return o.FAV.pino({ cls: 'junto carta' + (n === q ? ' feito' : ''), html: `<i>${q}</i>`, anel: `conic-gradient(var(--ok) 0 ${n / q * 360}deg,${busca ? 'var(--accent)' : a.tinta[0]} 0)`, rot: IDIOMA.pronto(`${T(`${q} cartas próximas`)}, ${n}/${q}`) }, ...l); },
        cartao(c) {
          const k = v.sel && POR.get(v.sel), f = o.topoFolha(), at = c.contains(document.activeElement) ? document.activeElement.dataset.c : null;
          c.hidden = !!k && o.larga() && o.folhaAberta() && !!f && f.id === k.id; if (c.hidden) return;
          if (!k) {
            delete c.dataset.id;
            if (busca) { c.innerHTML = `<div class="tx ct-tx"><strong>${nome(busca)}</strong><span>${quantas(l0)} de ${l0.length}</span><small>Toque em um pino para ver a carta</small></div>`; return; }
            c.innerHTML = `<span class="ct-mini" style="${tinta(a)}">${ico(a.tipo)}</span><div class="tx"><strong>${nome(a.nome)}</strong><span>${quantas(a.l)} de ${a.l.length}</span><small>Toque em um pino para ver a carta</small></div>`;
            return;
          }
          c.dataset.id = k.id;
          c.innerHTML = `<button type="button" class="ct-bmini" data-c="abre" aria-label="Abrir figurinha">${figura(k, 'mi')}</button><div class="tx"><strong>${nome(k.nome)}</strong>${corH(k)}<span>${nome(k.area)}</span><small>${k.exato ? 'Local medido no mapa do jogo' : 'Posição aproximada'}</small></div>
<div class="cb"><button type="button" class="bt${tem(k) ? '' : ' forte'}" data-c="alterna">${tem(k) ? ARTE.sinal('✓ Tenho') : 'Já tenho'}</button><button type="button" class="bt" data-c="abre">Abrir figurinha</button></div>`;
          if (at) { const e = c.querySelector(`.cb [data-c="${at}"]`); if (e) e.focus({ preventScroll: true }); }
        },
        volta() { ver = null; desenha(); foco(v.foco).focus({ preventScroll: true }); }
      });
    }
    const tudoNoMapa = () => noMapa(C.filter(k => k.p).map(k => k.id), null, T('Cartas colecionáveis'));
    // onde deixar o foco ao fechar a ficha ou voltar do mapa
    function foco(id) { const e = id && acha(id); return (e && e.querySelector('[data-c="abre"]')) || titulo(); }

    document.addEventListener('click', e => {
      const b = e.target.closest('[data-c]'); if (!b) return;
      const it = b.closest('[data-id]'), t = o.topoFolha(), id = it ? it.dataset.id : t && t.id, a = album();
      ({
        abre: () => o.abreFolha({ tipo: 'carta', id }), alterna: () => marca([id], !tem(POR.get(id))),
        album: () => { ultimo = b.dataset.album; abre(ultimo); }, inicio: () => { ultimo = E.album; abre(null); },
        filtro: () => { E.filtro = b.dataset.v; salva(); desenha(); },
        todas: () => marca(a.l.map(k => k.id), true), nenhuma: () => marca(a.l.map(k => k.id), false),
        mapa: () => o.noMapa() && ver && ver.ids.includes(id) ? noMapa(ver.ids, id, ver.busca) : noMapa([id], id), 'mapa-busca': () => noMapa(achadas().filter(k => k.p).map(k => k.id), null, E.q.trim()), 'mapa-todas': tudoNoMapa, 'mapa-album': () => noMapa(a.l.map(k => k.id), null),
        'fav-todas': () => { todasFav = !todasFav; desenha(); const x = raiz.querySelector('[data-c="fav-todas"]'); if (x) x.focus({ preventScroll: true }); }, 'mapa-fav': () => noMapa(estrelas().filter(k => k.p).map(k => k.id), null, T('Cartas favoritas')),
        ant: () => passa(-1), prox: () => passa(1),
        limpa2: () => raiz.querySelector('.ct-limpa').click(),
        limpa: () => { poeBusca($('ct-q').value = ''); b.hidden = true; $('ct-q').focus(); desenha(); },
        zerar: () => o.confirma(`Você vai desmarcar ${plural(quantas(C), 'carta', 'cartas')}. Os veículos não mudam.`, () => { const antes = [...tenho]; salva(p => p.clear()); depois(); o.toast('Cartas zeradas', () => { salva(p => antes.forEach(i => p.add(i))); depois(); }, true); })
      })[b.dataset.c]();
    });
    raiz.addEventListener('input', e => {
      if (e.target.id !== 'ct-q') return;
      poeBusca(e.target.value.slice(0, 80)); raiz.querySelector('.ct-limpa').hidden = !E.q; $('ct-miolo').innerHTML = miolo(); poeBuscando(); raiz.scrollTop = 0; FOTOS.observa(raiz);
      const n = norm(E.q).trim() && achadas().length; o.diz(n === '' ? '' : n ? plural(n, 'carta encontrada', 'cartas encontradas') : 'Nenhuma carta com esse nome, cor ou lugar.');
    });
    raiz.addEventListener('keydown', e => { if (e.target.id !== 'ct-q') return; if (e.key === 'Enter') e.target.blur(); else if (e.key === 'Escape' && E.q) { e.stopPropagation(); raiz.querySelector('.ct-limpa').click(); } });

    const boas = l => [...new Set(l.filter(u => u && !FOTOS.bloqueia(u)).map(u => u.href))], artes = boas(C.map(k => k.arte && k.arte.u)), todas = boas(C.flatMap(k => [k.foto, k.arte && k.arte.u, k.arte && k.arte.g]));
    return {
      desenha, foco, naTela: id => !!acha(id), hCarta, hGrupo, eh: id => POR.has(id), idDe: i => PRE + i, // id do arquivo de dados -> id usado no app
     
      inicio() { if (E.album) { ultimo = E.album; abre(null); } else raiz.scrollTop = 0; },
      album: () => E.album, topo: () => { const n = quantas(C); return `<span aria-hidden="true">${ARTE.sinal('✓')} ${n}/${C.length}</span><span class="so-leitor">${n} de ${C.length} cartas</span>`; },
      tudoNoMapa, busca: ps => { const { tem: n, perto } = BUSCADOR.procura(ps.join(' ')); return perto ? [] : [...n.keys()].sort((a, b) => n.get(a) - n.get(b)).map(k => ({ n: k.nome, l: k.area + ' · ' + k.onde, ic: `<span class="ct-ic">${ico(k.a.tipo)}</span>`, abre: () => k.p ? noMapa([k.id], k.id) : o.abreFolha({ tipo: 'carta', id: k.id }) })); },
      tidas: () => C.filter(tem).map(k => chave(k.id)),
      // da cópia do progresso: põe só as que faltam e diz quais foram; tira: desfaz
      junta(ids) { const l = [...new Set(ids)].filter(i => POR.has(PRE + i)); let novas = []; salva(s => { novas = l.filter(i => !s.has(i)); novas.forEach(i => s.add(i)); }); depois(); return novas; },
      tira(ids) { salva(s => ids.forEach(i => s.delete(i))); depois(); },
      numeros: () => ({ n: quantas(C), t: C.length, albuns: ALB.length, tam: ALB.map(a => a.l.length).sort((x, y) => x - y), cheios: ALB.filter(a => a.l.length && quantas(a.l) === a.l.length).length }),
      artes: () => artes, fotos: () => todas,
      refoto(id) { const k = POR.get(id); for (const u of [k.foto, k.arte && k.arte.u, k.arte && k.arte.g]) if (u) FOTOS.esquece(u.href); desenha(); o.pinos(); if (o.folhaAberta()) o.desenhaFolha(); },
      hSobre: () => `<p>São ${C.length} cartas em ${ALB.length} coleções. A lista vem do GTA Playbook e os lugares, dos guias do PowerPyx; os textos foram resumidos e traduzidos por nós.</p><p>${C.filter(k => k.exato).length} pinos foram medidos em capturas do mapa do jogo; os outros seguem o mapa do guia. As fotos dos lugares são do PowerPyx.</p>${artes.length ? '<p>As imagens das cartas vêm da GTA Wiki, com link para a página de cada uma na ficha. A arte é da Rockstar Games. As que têm nudez ficam cobertas, com um botão que abre a página original.</p>' : ''}${o.fontes(fontesGerais, 'Sem fonte')}`,
      estado: () => ({ tenho: [...tenho], album: E.album, filtro: E.filtro })
    };
  };
})();
