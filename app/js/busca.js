/* Busca de veículos e cartas. Primeiro o que está escrito; só quando não há nada, sem apóstrofo, hífen
   e espaço; só quando ainda não há nada, nomes e lugares parecidos (perto = true, e a tela avisa).
   Recebe textos já sem acento e em minúsculas. */
(function () {
  'use strict';
  const SEP = /[\x00-\/:-`{-\xa9\xab-\xb9\xbb-\xbf\u2000-\u206f]+/, partes = s => s.split(SEP).filter(Boolean), semApos = s => s.replace(/'/g, '');
  const TROCAS = { k: 'c', q: 'c', z: 's', y: 'i' }, inicial = p => TROCAS[p[0]] || p[0]; // letras que se confundem no começo
  // quantas letras trocar, pôr, tirar ou inverter para p virar a palavra w; .5 a mais quando p é só o começo dela
  function distancia(p, w, max) {
    const n = p.length, m = w.length; if (n - m > max) return 9;
    let a = null, b = Array.from({ length: m + 1 }, (_, j) => j);
    for (let i = 1; i <= n; i++) {
      const c = [i]; let menor = i;
      for (let j = 1; j <= m; j++) {
        let v = Math.min(b[j] + 1, c[j - 1] + 1, b[j - 1] + (p[i - 1] !== w[j - 1]));
        if (i > 1 && j > 1 && p[i - 1] === w[j - 2] && p[i - 2] === w[j - 1]) v = Math.min(v, a[j - 2] + 1);
        c.push(v); if (v < menor) menor = v;
      }
      if (menor > max) return 9;
      a = b; b = c;
    }
    const comeco = n > 4 ? Math.min(...b) : 9;
    return Math.min(b[m] <= max ? b[m] : 9, comeco <= max ? comeco + .5 : 9);
  }

  // campos(item) = { nome, lugar, tudo }; linhas separadas por \n
  window.Busca = function (itens, campos) {
    let I = null, dic = null, antes = null, saida = null;
    // cada palavra colada às seguintes: "fcr1000" acha "FCR 1000"
    const cola = s => s.split('\n').map(l => { const p = partes(semApos(l)); return p.map((_, i) => '\n' + p.slice(i, i + 5).join('')).join(''); }).join('');
    // o básico, na primeira letra; o resto, só quando a busca exata não acha nada
    function prepara() {
      I = I || itens.map(k => {
        const c = campos(k), i = { k, nome: c.nome, tudo: c.tudo, ini: ' ' + partes(c.tudo).join(' ') + ' ', nini: [...c.nome.split('\n'), ...semApos(c.nome).split('\n')].map(s => ' ' + partes(s).join(' ') + ' '), lini: ' ' + partes(c.lugar).join(' ') + ' ', lugar: c.lugar, njunto: '', junto: '' };
        return i;
      });
    }
    function preparaResto() {
      if (dic) return; dic = new Map();
      for (const i of I) {
        i.njunto = cola(i.nome); i.junto = i.njunto + cola(i.lugar);
        for (const [s, eNome] of [[i.nome, true], [i.lugar, false]]) for (const p of new Set(partes(semApos(s)))) {
          if (p.length < 4 || /\d/.test(p)) continue;
          if (!dic.has(p)) dic.set(p, new Map());
          if (!dic.get(p).get(i)) dic.get(p).set(i, eNome);
        }
      }
    }
    const CURTA = /^[\p{L}\p{N}]{1,3}$/u, acha = (i, p) => CURTA.test(p) ? i.ini.includes(' ' + p) : i.tudo.includes(p); // até 3 letras, só começo de palavra
    const noNome = (i, ps) => ps.every(p => i.nini.some(n => n.includes(' ' + p)) || i.njunto.includes('\n' + p));
    // menor vem antes: nome inteiro, começo do nome, começo de palavra do nome, cor ou lugar, começo deles, resto
    function posicao(i, t, ps) {
      if (i.nome === t || i.nini.some(n => n === t)) return 0;
      if (i.nome.startsWith(t.trim()) || i.nini.some(n => n.startsWith(t.trimEnd()))) return 1;
      if (i.nini.some(n => n.includes(t.trimEnd()))) return 2;
      if (noNome(i, ps)) return 3;
      if (i.lini.includes(t)) return 4;
      return i.lini.includes(t.trimEnd()) ? 5 : 6;
    }
    // nome de 7 letras ou mais aceita 2 erros; lugar, só 1 até 8 letras, porque tem muita palavra comum
    function parecidos(ps) {
      const soma = new Map(I.map(i => [i, { n: 0, nome: true }]));
      for (const p of ps) {
        const max = p.length < 4 || /\d/.test(p) ? 0 : p.length < 7 ? 1 : 2, custo = new Map();
        if (max) for (const [w, l] of dic) {
          if (inicial(w) !== inicial(p)) continue;
          const d = distancia(p, w, max); if (d > 8) continue;
          for (const [i, eNome] of l) { if (!eNome && d >= 2 && p.length < 9) continue; const v = custo.get(i); if (!v || d < v.n || (d === v.n && eNome)) custo.set(i, { n: d, nome: eNome }); }
        }
        for (const [i, s] of soma) {
          const v = acha(i, p) || i.junto.includes('\n' + p) ? { n: 0, nome: noNome(i, [p]) } : custo.get(i);
          if (v) { s.n += v.n; s.nome = s.nome && v.nome; } else soma.delete(i);
        }
        if (!soma.size) return soma;
      }
      const menor = Math.min(...[...soma.values()].map(s => s.n)); // ficam só os mais parecidos
      for (const [i, s] of soma) if (s.n > menor) soma.delete(i);
      return soma;
    }
    // { tem: Map(item -> posição), nomes: itens achados pelo nome, perto }
    function procura(texto) {
      const q = texto.trim(); if (q === antes) return saida;
      prepara();
      const ps = q.split(/\s+/).filter(Boolean), cs = ps.map(p => partes(p).join('')).filter(Boolean), t = ' ' + partes(q).join(' ') + ' ', tudo = cs.join('');
      let l = I.filter(i => ps.every(p => acha(i, p))), perto = null;
      if (!l.length) l = I.filter(i => ps.every(p => i.tudo.includes(p)));
      if (!l.length && tudo) { preparaResto(); l = I.filter(i => cs.every(p => acha(i, p) || i.junto.includes('\n' + p)) || (tudo.length > 3 && i.junto.includes('\n' + tudo))); }
      if (!l.length && tudo) { perto = parecidos(cs); l = [...perto.keys()]; }
      antes = q;
      return saida = {
        tem: new Map(l.map(i => [i.k, perto ? (perto.get(i).nome ? 0 : 1) : posicao(i, t, cs)])),
        nomes: new Set(l.filter(i => perto ? perto.get(i).nome : noNome(i, cs)).map(i => i.k)), perto: !!(perto && l.length)
      };
    }
    return { procura, prepara };
  };
})();
