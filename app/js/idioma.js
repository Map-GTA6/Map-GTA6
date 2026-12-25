/* Idioma da tela. O app é escrito em português; em inglês e francês, este arquivo troca cada texto
   assim que ele entra na página (antes de ser pintado). Texto sem tradução aparece em português. */
(function () {
  'use strict';
  const CHAVE = 'garagem.idioma', NOMES = { pt: 'Português', en: 'English', fr: 'Français' }, LOC = { pt: 'pt-BR', en: 'en-US', fr: 'fr-FR' };
  let id = null;
  try { id = localStorage.getItem(CHAVE); if (!Object.hasOwn(NOMES, id || '')) id = localStorage.getItem('garagem.v1') ? 'pt' : null; } catch { /* sem acesso */ }
  // quem vem das páginas fr/ e en/ traz o idioma no endereço; só vale se ainda não há escolha salva
  if (!id) id = (/[?&]l=(pt|en|fr)(?=&|$)/.exec(location.search) || [])[1] || null;
  // primeira vez: o idioma do aparelho. Quem já usava o app continua em português
  if (!id) id = (navigator.languages || [navigator.language]).map(l => String(l).slice(0, 2).toLowerCase()).find(l => Object.hasOwn(NOMES, l)) || 'en';
  try { localStorage.setItem(CHAVE, id); } catch { /* sem acesso */ }
  const col = id === 'fr' ? 1 : 0, faltas = new Set(), prontos = new Set();
  const troca = i => { try { localStorage.setItem(CHAVE, i); } catch { return false; } location.reload(); return true; };

  // tipografia francesa: espaço que não quebra antes de : ; ? ! % $ » e depois de «, milhares juntos e apóstrofo curvo
  const fino = id === 'fr' ? s => String(s).replace(/ (?=[:;?!%$»])/g, '\u00a0').replace(/« /g, '«\u00a0').replace(/(\d) (?=\d{3}(?!\d))/g, '$1\u00a0').replace(/(\p{L})'(?=\p{L})/gu, '$1’') : s => s;
  let t = s => s, passa = () => { }, pronto = s => s;
  if (id !== 'pt') {
    const exatos = new Map(), modelos = [];
    for (const [k, par] of [...Object.entries((window.DADOS && DADOS.traducoes) || {}), ...Object.entries(window.TEXTOS)]) {
      const v = fino(par[col]); prontos.add(v);
      if (!k.includes('{}')) { exatos.set(k, v); continue; }
      const p = k.split('{}'); // modelo que começa por {} é contagem: só aceita número
      modelos.push({ p, peso: k.length, r: new RegExp('^' + p.map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join(k.startsWith('{}') ? '([\\d.,]+)' : '(.+?)') + '$', 's'), v });
    }
    modelos.sort((a, b) => b.peso - a.peso); // o mais específico primeiro
    const cache = new Map(), numero = s => /^\d{1,3}(\.\d{3})+$/.test(s) ? (+s.replace(/\./g, '')).toLocaleString(LOC[id]) : s;
    const acha = s => {
      if (exatos.has(s)) return exatos.get(s);
      const fr = s.replace(/([.!?]) (?=\S)/g, '$1\u0001').split('\u0001'); // (sem lookbehind: o Safari só lê a partir do 16.4) várias frases: só vale se todas tiverem tradução
      if (fr.length > 1) { const l = fr.map(acha); if (l.every(x => x != null)) return l.join(' '); }
      for (const m of modelos) {
        if (!s.startsWith(m.p[0]) || !s.endsWith(m.p[m.p.length - 1])) continue;
        const r = m.r.exec(s); if (!r) continue;
        let i = 0; return m.v.replace(/\{\}/g, () => numero(acha(r[++i]) ?? r[i]));
      }
      if (s.includes(' · ')) return s.split(' · ').map(x => acha(x) ?? x).join(' · ');
      return null;
    };
    t = bruto => {
      const s = String(bruto ?? ''), m = s.trim(); if (!m || prontos.has(m) || !/\p{L}/u.test(m)) return s;
      if (!cache.has(m)) { if (cache.size > 6000) cache.clear(); const a = acha(m); if (a == null) faltas.add(m); else prontos.add(a); cache.set(m, a); }
      const r = cache.get(m); return r == null ? s : s.replace(m, () => r);
    };
    // nomes próprios e textos já escritos no idioma: não procurar tradução
    pronto = s => { prontos.add(String(s).trim()); return s; };
    const ATR = ['aria-label', 'title', 'placeholder', 'alt'];
    const texto = n => { if (n.parentNode && /^(SCRIPT|STYLE|NOSCRIPT)$/.test(n.parentNode.nodeName)) return; const r = t(n.data); if (r !== n.data) n.data = r; };
    const atributo = (e, a) => { const v = e.getAttribute(a); if (v) { const r = t(v); if (r !== v) e.setAttribute(a, r); } };
    const arvore = n => {
      if (n.nodeType === 3) return texto(n);
      if (n.nodeType !== 1 || /^(SCRIPT|STYLE|NOSCRIPT)$/.test(n.nodeName)) return;
      const w = document.createTreeWalker(n, 5); // elementos e textos
      for (let x = n; x; x = w.nextNode()) if (x.nodeType === 3) texto(x); else for (const a of ATR) if (x.hasAttribute(a)) atributo(x, a);
    };
    const trata = l => { for (const m of l) { if (m.type === 'attributes') atributo(m.target, m.attributeName); else if (m.type === 'characterData') texto(m.target); else m.addedNodes.forEach(arvore); } };
    const vigia = new MutationObserver(trata);
    passa = () => trata(vigia.takeRecords());
    document.documentElement.lang = id; document.title = t(document.title); { const d = document.querySelector('meta[name=description]'); if (d) d.content = t(d.content); } arvore(document.body);
    vigia.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATR });
  }
  // textos de um veículo; a observação de preço fica em português porque o app lê o conteúdo dela
  const veiculo = v => id === 'pt' ? v : {
    ...v, nome: t(v.nome), local_nome: v.local_nome && t(v.local_nome), como_obter: v.como_obter && t(v.como_obter), requisitos: v.requisitos && t(v.requisitos), colecao: v.colecao && t(v.colecao), local_divergencia: v.local_divergencia && t(v.local_divergencia),
    missao: v.missao && { ...v.missao, nome: v.missao.nome && t(v.missao.nome), obs: v.missao.obs && t(v.missao.obs) }
  };
  window.IDIOMA = { id, loc: LOC[id], t, fino, pronto, veiculo, passa, troca, faltas };
  const s = document.getElementById('lingua');
  if (s) {
    s.innerHTML = Object.entries(NOMES).map(([k, n]) => `<option value="${k}" lang="${k}">${n}</option>`).join('');
    s.value = id; document.getElementById('lingua-t').textContent = id.toUpperCase(); s.onchange = () => { try { if (tecla) sessionStorage.setItem(VOLTA, '1'); } catch { /* sem acesso */ } if (!troca(s.value)) s.value = id; };
    // trocar pelo teclado recarrega a página: o foco volta para o idioma, e a próxima seta segue dali
    const VOLTA = 'garagem.idioma.foco'; let tecla = false;
    s.addEventListener('keydown', () => { tecla = true; }); s.addEventListener('pointerdown', () => { tecla = false; });
    try { if (sessionStorage.getItem(VOLTA)) { sessionStorage.removeItem(VOLTA); addEventListener('DOMContentLoaded', () => { if (document.activeElement === document.body) s.focus({ preventScroll: true }); }); } } catch { /* sem acesso */ }
  }
})();
