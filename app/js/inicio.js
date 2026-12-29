/* Tela de entrada: o que saiu nos vídeos, atalhos, achado do dia e, para quem já usa, de onde parou.
   Abre na primeira visita e uma vez por dia; o nome no alto da página traz de volta. Assuntos em dados/inicio.json. */
(function () {
  'use strict';
  const CHAVE = 'garagem.inicio.v1', L = { pt: 0, en: 1, fr: 2 }[IDIOMA.id] || 0;
  const le = () => { try { const d = JSON.parse(localStorage.getItem(CHAVE)); return d && typeof d === 'object' ? d : {}; } catch { return {}; } };
  const grava = m => { try { localStorage.setItem(CHAVE, JSON.stringify({ ...le(), ...m })); } catch { /* sem acesso: a tela abre de novo na próxima vez */ } };
  const hoje = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
  // decide antes de o app desenhar: recarregar fica onde estava; ?aba= e quem preferiu ir direto não passam por aqui
  function abre(pedida) {
    const s = history.state, a = s && Array.isArray(s.abas) ? s.abas : null;
    if (a) return a[a.length - 1] === 'inicio';
    const d = le(); return !pedida && !d.direto && d.dia !== hoje();
  }
  window.Inicio = function (o) {
    const { esc, raiz, url, V } = o, D = o.dados, TEMAS = new Map(D.temas.map(t => [t.id, t]));
    const x = l => esc(IDIOMA.pronto(IDIOMA.fino(l[L].replace(/ (?=[:;?!%»])/g, '\u00a0'))));
    // um veículo por dia, igual para todos: passa por todos antes de repetir. Os de missão ficam fora, pelo spoiler
    const FILA = V.filter(v => v.missao_status !== 'necessaria' && v.local_nome && url(v.foto_url) && !FOTOS.bloqueia(url(v.foto_url))).sort((a, b) => a.id < b.id ? -1 : 1);
    const mdc = (a, b) => b ? mdc(b, a % b) : a; let PASSO = 97; while (FILA.length && mdc(PASSO, FILA.length) > 1) PASSO++;
    const doDia = (d = new Date()) => FILA[Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5) * PASSO % FILA.length];
    const img = (u, c = '') => { const z = url(u); return z && !FOTOS.bloqueia(z) && !FOTOS.ruim(z.href) && !o.naoBaixada(z) ? `<img class="${c}" data-src="${esc(z.href)}" alt="" decoding="async" referrerpolicy="no-referrer" data-foto>` : ''; };
    const SETA = '<svg class="in-seta" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
    const NOME = { mapa: 'Continuar no Mapa', lista: 'Continuar na Lista', cartas: 'Continuar nas Cartas', guia: 'Continuar no Guia', segredos: 'Continuar nos Segredos', armas: 'Continuar nas Armas', album: 'Continuar nas Cartas' };
    const fotoTema = t => t.f || t.v ? o.fotoV(t.f || t.v[0]) : o.segredos.fotoDe(t.s[t.s.length - 1]);
    const tema = t => `<li><button type="button" class="in-tema${t.s && !t.f && !o.segredos.visto() ? ' borra' : ''}" data-in="tema" data-v="${t.id}"><span class="in-f">${img(fotoTema(t))}</span><b>${x(t.t)}</b></button></li>`;
    const linha = (d, v, t, n, q, m) => `<li><button type="button" class="in-l" data-in="${d}" data-v="${esc(v)}"><span class="in-lt"><b>${t}</b>${m ? `<progress max="${m}" value="${q}" aria-hidden="true"></progress>` : ''}</span><span class="in-n">${n}</span>${SETA}</button></li>`;
    function continua() {
      const l = [], g = o.guia && o.guia.onde(), f = o.favoritos();
      for (const s of o.segredos.andamento().slice(0, 3)) l.push(linha('segredo', s.k, `<span>${esc(IDIOMA.pronto(s.n))}</span>`, `${s.f}/${s.t}`, s.f, s.t));
      if (g) l.push(linha('aba', 'guia', `Capítulo ${g.n}`, `${g.f}/${g.t}`, g.f, g.t));
      if (f.v) l.push(linha('favv', '', 'Veículos favoritos', f.v)); if (f.k) l.push(linha('aba', 'cartas', 'Cartas favoritas', f.k)); if (f.s) l.push(linha('favs', '', 'Segredos favoritos', f.s)); if (f.a) l.push(linha('fava', '', 'Armas favoritas', f.a));
      return l.length ? `<ul class="in-ls">${l.join('')}</ul>` : '';
    }
    function atalho(aba, titulo, sub, n, t) {
      return `<li><button type="button" class="in-at" data-in="aba" data-v="${aba}"><span class="in-f${aba === 'segredos' && !o.segredos.visto() ? ' borra' : ''}${aba === 'armas' ? ' in-lilas' : ''}">${img(D.atalhos[aba])}</span><span class="in-tx"><b>${titulo}</b><span>${n ? `${n} de ${t}` : sub}</span>${n ? `<progress max="${t}" value="${n}" aria-hidden="true"></progress>` : ''}</span></button></li>`;
    }
    const titulo = () => document.getElementById('in-t');
    function desenha() {
      const st = raiz.scrollTop, a = raiz.contains(document.activeElement) ? document.activeElement : null, foco = a && (a.dataset.in ? `[data-in="${a.dataset.in}"][data-v="${CSS.escape(a.dataset.v || '')}"]` : a.dataset.acao ? `[data-acao="${a.dataset.acao}"]` : a.matches('input') ? '[data-indireto]' : '#in-t');
      const n = o.numeros(), usa = o.usa(), v = doDia(), capa = img(innerWidth * devicePixelRatio > 900 ? D.capa.foto : D.capa.mini), pag = url(D.capa.pag), so = TEMAS.size;
      const dia = v ? `<section class="in-s" aria-labelledby="in-dia"><h3 id="in-dia">Achado do dia</h3><div class="in-dia" data-id="${esc(v.id)}"><button type="button" class="in-db" data-acao="ficha"><span class="in-f">${o.foto(v)}</span><span class="in-tx"><b>${esc(v.nome)}</b><span>${o.local(v)}</span>${o.tenho(v.id) ? '<em>Você já tem este</em>' : ''}</span></button></div><p class="nota">Um veículo diferente a cada dia.</p></section>` : '';
      const tiktok = so ? `<section class="in-s" aria-labelledby="in-tk"><h3 id="in-tk">Visto no TikTok</h3><ul class="in-ts">${[...TEMAS.values()].map(tema).join('')}</ul></section>` : '';
      raiz.innerHTML = `<section class="in-capa${usa ? ' volta' : ''}"><div class="in-f">${capa}</div>${pag ? `<a class="in-cr" href="${esc(pag.href)}" target="_blank" rel="noopener noreferrer">Imagem: Rockstar Games<span class="so-leitor"> (abre em outra aba)</span></a>` : ''}
<div class="in-ct"><h2 id="in-t" tabindex="-1">${usa ? 'Continue de onde parou' : 'Ache tudo no GTA 6'}</h2>${usa ? '' : '<p>Grátis, sem anúncios e sem conta.</p>'}<button type="button" class="bt grande forte" data-in="aba" data-v="${usa ? o.ultima() : 'mapa'}">${usa ? NOME[o.ultima()] : 'Abrir o mapa'}</button></div></section>
${usa ? continua() + dia + tiktok : tiktok}
<section class="in-s" aria-labelledby="in-tudo"><h3 id="in-tudo">Tudo no app</h3><ul class="in-as">${atalho('lista', `${n.v[1]} veículos`, 'Onde estão e quanto valem', ...n.v)}${atalho('segredos', `${n.s[1]} segredos`, 'Passo a passo', ...n.s)}${n.a ? atalho('armas', `${n.a[1]} armas lendárias`, 'Onde achar e atributos', ...n.a) : ''}${n.k ? atalho('cartas', `${n.k[1]} cartas`, 'O lugar de cada uma', ...n.k) : ''}${n.g ? atalho('guia', 'Guia da história', 'O que fazer em cada capítulo', ...n.g) : ''}</ul></section>
${usa ? '' : dia}
<label class="op in-op"><input type="checkbox" data-indireto ${le().direto ? 'checked' : ''}><span>Pular esta tela ao abrir o app</span></label>
${o.apoio}<p class="nota gfim">Projeto de fã, não oficial e sem ligação com a Rockstar Games ou a Take-Two. As posições no mapa foram medidas ou estimadas por nós e podem ter erros.</p><p class="nota">Fotos: <span>${esc(IDIOMA.pronto('Rockstar Games, GTA Boss, GTA Playbook, PowerPyx, GTA6 Pocket'))}</span></p>`;
      raiz.scrollTop = st; FOTOS.observa(raiz); if (foco) (raiz.querySelector(foco) || titulo()).focus({ preventScroll: true });
    }
    // assunto com mais de um item: uma ficha com a lista; com um só, abre direto
    function abreTema(id) { const t = TEMAS.get(id), i = [...(t.s || []), ...(t.v || [])]; if (i.length > 1) o.abreFolha({ tipo: 'tema', id }); else if (t.s) o.abreFolha({ tipo: 'segredo', id: o.segredos.chave(i[0]) }); else o.abreFolha({ tipo: 'ficha', id: i[0] }); }
    raiz.addEventListener('click', e => {
      const b = e.target.closest('[data-in]'); if (!b) return; const v = b.dataset.v;
      ({ aba: () => o.vai(v), tema: () => abreTema(v), segredo: () => o.abreFolha({ tipo: 'segredo', id: v }), favv: () => o.favVeiculos(), favs: () => { o.segredos.soFavoritos(); o.vai('segredos'); }, fava: () => { o.armas.soFavoritos(); o.vai('armas'); } })[b.dataset.in]();
    });
    raiz.addEventListener('change', e => { if (e.target.matches('[data-indireto]')) grava({ direto: e.target.checked }); });
    return {
      desenha, abreTema, eh: id => TEMAS.has(id), foco: titulo, doDia, vista: () => grava({ dia: hoje() }), inicio() { raiz.scrollTop = 0; },
      hTema(id) { const t = TEMAS.get(id); return `<h2 id="folha-t" tabindex="-1">${x(t.t)}</h2>${t.d ? `<p class="sub">${x(t.d)}</p>` : ''}${t.s ? `<ol class="sg-l sg-gr">${t.s.map(o.segredos.cartao).join('')}</ol>` : `<ul class="itens">${t.v.map(o.linhaV).join('')}</ul>`}`; }
    };
  };
  window.Inicio.abre = abre;
})();
