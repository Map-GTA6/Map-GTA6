#!/usr/bin/env node
// Uso: node build.mjs         gera tudo
//      node build.mjs --pwa   gera só app/pwa, sem tocar em app/js/dados.js nem em app/dist
// Lê dados/veiculos.json e dados/cartas.json e gera app/js/dados.js, app/dist/index.html (arquivo único)
// e app/pwa/ (versão instalável: publicar a pasta inteira em qualquer endereço HTTPS).
import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { paginas, SITIO } from './pwa-src/paginas.mjs';

const soPwa = process.argv.includes('--pwa');
const raiz = dirname(fileURLToPath(import.meta.url));
const app = join(raiz, 'app');
const dados = JSON.parse(readFileSync(join(raiz, 'dados/veiculos.json'), 'utf8'));

// textos dos veículos em inglês e francês: português -> [en, fr]
dados.traducoes = JSON.parse(readFileSync(join(raiz, 'dados/traducoes.json'), 'utf8'));
for (const [k, v] of Object.entries(dados.traducoes)) if (!Array.isArray(v) || v.length !== 2 || !v.every(x => typeof x === 'string' && x)) throw new Error('tradução incompleta: ' + k);

const erros = [], avisos = [], ids = new Set();
const cats = ['carro', 'moto', 'barco', 'aviao', 'helicoptero', 'outro'];
if (!Array.isArray(dados.veiculos) || !dados.veiculos.length) erros.push('"veiculos" vazio ou ausente');
for (const v of dados.veiculos ?? []) {
  const q = v.id ?? v.nome ?? '?';
  if (!v.id || !v.nome) erros.push(`${q}: sem id ou nome`);
  if (ids.has(v.id)) erros.push(`${q}: id repetido`);
  ids.add(v.id);
  if (!cats.includes(v.categoria)) avisos.push(`${q}: categoria "${v.categoria}" será tratada como "outro"`);
  if (v.tipo_carro && !(v.categoria === 'carro' && ['esportivo', 'super', 'muscle', '4x4', 'suv', 'picape', 'cupe', 'seda', 'van', 'caminhao'].includes(v.tipo_carro))) erros.push(`${q}: tipo de carro inválido`);
  if (v.mapa && ![v.mapa.x, v.mapa.y].every(n => Number.isFinite(n) && n >= 0 && n <= 100)) avisos.push(`${q}: mapa inválido, será ignorado`);
  if (v.grade && !/^[A-M][1-9]$/.test(v.grade)) avisos.push(`${q}: grade "${v.grade}" inválida, será ignorada`);
  if (v.ponto_oficial && ![v.ponto_oficial.x, v.ponto_oficial.y].every(n => Number.isFinite(n) && n >= 0 && n <= 100)) avisos.push(`${q}: ponto_oficial inválido, será ignorado`);
  for (const u of [v.foto_url, v.foto_pagina, ...(v.fontes ?? []), ...(v.precos_fontes ?? []), ...(v.missao?.fontes ?? [])])
    if (u && !/^https?:\/\//i.test(u)) avisos.push(`${q}: endereço ignorado (não é http/https): ${u}`);
  if (v.foto_url && !v.foto_credito) avisos.push(`${q}: foto sem crédito`);
  if (v.foto_lugar && !['url', 'pagina', 'credito'].every(c => v.foto_lugar[c] && (c === 'credito' || /^https?:\/\//i.test(v.foto_lugar[c])))) erros.push(`${q}: foto do lugar incompleta`);
}
// cartas colecionáveis: arquivo à parte, mostradas na aba Cartas
dados.cartas = JSON.parse(readFileSync(join(raiz, 'dados/cartas.json'), 'utf8'));
{
  const { colecoes: cs = [], cartas: l = [] } = dados.cartas, http = u => typeof u === 'string' && /^https?:\/\//i.test(u), vistos = new Set(), cols = new Set();
  const tres = t => Array.isArray(t) && t.length === 3 && t.every(x => typeof x === 'string' && x.trim());
  for (const c of cs) { if (!c.id || !c.nome || cols.has(c.id)) erros.push(`coleção ${c.id ?? '?'}: sem id ou nome, ou id repetido`); cols.add(c.id); if (!http(c.pagina)) erros.push(`coleção ${c.id}: página inválida`); }
  for (const k of l) {
    const q = 'carta ' + (k.id ?? '?');
    if (!k.id || !k.nome) erros.push(`${q}: sem id ou nome`);
    if (vistos.has(k.id)) erros.push(`${q}: id repetido`);
    vistos.add(k.id);
    if (!Number.isInteger(k.c) || !cs[k.c]) erros.push(`${q}: coleção inexistente`);
    if (!tres(k.onde)) erros.push(`${q}: "onde" precisa de 3 textos`);
    if (k.outro !== undefined && !tres(k.outro)) erros.push(`${q}: "outro" precisa de 3 textos`);
    for (const u of [k.foto, k.arte?.mini, k.arte?.url, k.arte?.pagina, k.semarte, k.ver]) if (u !== undefined && !http(u)) erros.push(`${q}: endereço inválido: ${u}`);
    if (k.arte && !(k.arte.mini && k.arte.url && k.arte.pagina)) erros.push(`${q}: arte sem miniatura, imagem ou página`);
    if (k.arte?.m !== undefined && !(Array.isArray(k.arte.m) && k.arte.m.length === 4 && k.arte.m.every(n => n >= 0 && n < .45))) erros.push(`${q}: margens inválidas`);
    if (k.n !== undefined && !(Number.isInteger(k.n) && k.n > 0)) avisos.push(`${q}: número inválido`);
    else if (k.n && l.some(z => z !== k && z.c === k.c && z.n === k.n)) avisos.push(`${q}: número ${k.n} repetido na coleção`);
    if (![k.x, k.y].every(n => Number.isFinite(n) && n >= 0 && n <= 100)) avisos.push(`${q}: sem posição no mapa`);
    else if (!['captura', 'guia'].includes(k.prec)) avisos.push(`${q}: precisão "${k.prec}" desconhecida`);
  }
  console.log(`cartas: ${l.length} em ${cs.length} coleções, ${l.filter(k => k.foto).length} com foto do lugar, ${l.filter(k => k.arte).length} com imagem da carta`);
}
// guia por capítulo: textos prontos nos três idiomas, cada tarefa com fonte
dados.guia = JSON.parse(readFileSync(join(raiz, 'dados/guia.json'), 'utf8'));
{
  const tres = t => Array.isArray(t) && t.length === 3 && t.every(x => typeof x === 'string' && x.trim()), vistos = new Set(), caps = new Set(dados.guia.capitulos.map(c => c.n)), cartas = new Set(dados.cartas.cartas.map(k => k.id));
  for (const c of dados.guia.capitulos) if (!tres(c.perde) || !tres(c.fica) || !c.onde || !c.fim) erros.push(`guia: capítulo ${c.n} incompleto`);
  for (const t of dados.guia.tarefas) {
    if (!t.id || vistos.has(t.id)) erros.push(`guia ${t.id}: sem id ou repetido`); vistos.add(t.id);
    if (!caps.has(t.c) || !['so', 'ini', 'fim'].includes(t.g)) erros.push(`guia ${t.id}: capítulo ou grupo inválido`);
    for (const k of ['t', 'd', 'ate', 'dv']) if ((t[k] || k === 't' || k === 'd') && !tres(t[k])) erros.push(`guia ${t.id}: "${k}" precisa de 3 textos`);
    if (!t.f?.length || !t.f.every(u => /^https:\/\//.test(u))) erros.push(`guia ${t.id}: sem fonte`);
    if (t.v && !ids.has(t.v)) erros.push(`guia ${t.id}: veículo inexistente`); if (t.k && !cartas.has(t.k)) erros.push(`guia ${t.id}: carta inexistente`);
  }
}
// segredos: textos prontos nos três idiomas, cada um com posição e fonte
dados.segredos = JSON.parse(readFileSync(join(raiz, 'dados/segredos.json'), 'utf8'));
{
  const tres = t => Array.isArray(t) && t.length === 3 && t.every(x => typeof x === 'string' && x.trim()), http = u => /^https:\/\//.test(u), vistos = new Set();
  for (const s of dados.segredos.segredos) {
    if (!s.id || vistos.has(s.id)) erros.push(`segredo ${s.id}: sem id ou repetido`); vistos.add(s.id);
    if (!['fantasma', 'mito', 'misterio', 'cultura', 'curioso'].includes(s.tipo)) erros.push(`segredo ${s.id}: tipo inválido`);
    if (!s.c?.length || !s.c.every(tres)) erros.push(`segredo ${s.id}: "c" precisa de passos com 3 textos`);
    for (const k of ['n', 'l', 'q', 'h', 'r', 'dv']) if ((s[k] || 'nlq'.includes(k)) && !tres(s[k])) erros.push(`segredo ${s.id}: "${k}" precisa de 3 textos`);
    if (!s.p?.length || !s.p.every(([x, y]) => x >= 0 && x <= 100 && y >= 0 && y <= 100)) erros.push(`segredo ${s.id}: sem posição`);
    if (!s.f?.length || !s.f.every(http) || (s.foto && !(http(s.foto) && http(s.pag)))) erros.push(`segredo ${s.id}: sem fonte ou foto sem página`);
    if (s.v && !ids.has(s.v)) erros.push(`segredo ${s.id}: veículo inexistente`);
  }
}
// armas: textos prontos nos três idiomas; posição é opcional (algumas não têm ponto fixo)
dados.armas = JSON.parse(readFileSync(join(raiz, 'dados/armas.json'), 'utf8'));
{
  const tres = t => Array.isArray(t) && t.length === 3 && t.every(x => typeof x === 'string' && x.trim()), http = u => /^https:\/\//.test(u), vistos = new Set();
  if (!http(dados.armas.foto) || !http(dados.armas.pag)) erros.push('armas: endereço das fotos inválido');
  for (const s of dados.armas.armas) {
    if (!/^[a-z0-9-]+$/.test(s.id) || vistos.has(s.id) || !s.n || !s.ba) erros.push(`arma ${s.id}: sem id, repetida ou sem nome`); vistos.add(s.id);
    if (!['achar', 'gangue', 'missao', 'loja', 'ultimate'].includes(s.m) || !['pistola', 'sub', 'fuzil', 'rifle', 'escopeta', 'metralhadora', 'branca'].includes(s.cl)) erros.push(`arma ${s.id}: tipo inválido`);
    if (!s.c?.length || !s.c.every(tres) || !tres(s.l)) erros.push(`arma ${s.id}: lugar ou passos precisam de 3 textos`);
    for (const k of ['q', 'dv']) if (s[k] && !tres(s[k])) erros.push(`arma ${s.id}: "${k}" precisa de 3 textos`);
    if (s.p && !s.p.every(([x, y]) => x >= 0 && x <= 100 && y >= 0 && y <= 100)) erros.push(`arma ${s.id}: posição inválida`);
    if (s.st && !(s.st.length === 4 && s.st.every(n => n > 0 && n <= 10))) erros.push(`arma ${s.id}: atributos inválidos`);
    if (!s.foto || !s.f?.length || !s.f.every(http)) erros.push(`arma ${s.id}: sem foto ou fonte`);
  }
}
// versões do app, a mais nova primeiro: a cada publicação, uma entrada nova (1.1, 1.2…; mudança grande, 2.0)
dados.versoes = JSON.parse(readFileSync(join(raiz, 'dados/versoes.json'), 'utf8'));
dados.versoes.forEach((v, i, l) => { if (!/^\d+\.\d+$/.test(v.versao) || !/^\d{4}-\d\d-\d\d$/.test(v.data) || !v.itens?.length || v.itens.some(x => /[<&]/.test(x)) || (i && v.data > l[i - 1].data) || l.findIndex(x => x.versao === v.versao) !== i) erros.push(`versão ${v.versao} inválida`); });
if (dados.versoes[0]?.data !== dados.atualizado_em) erros.push('a data da versão mais nova é diferente de "atualizado_em"');
// tela de entrada: fotos por endereço, assuntos dos vídeos com itens que existem
dados.inicio = JSON.parse(readFileSync(join(raiz, 'dados/inicio.json'), 'utf8'));
{
  const tres = t => Array.isArray(t) && t.length === 3 && t.every(x => typeof x === 'string' && x.trim()), http = u => /^https:\/\//.test(u), sg = new Set(dados.segredos.segredos.map(s => s.id)), vistos = new Set(), I = dados.inicio;
  if (!Object.values(I.capa).every(http)) erros.push('início: endereço inválido');
  for (const t of I.temas) if (!/^[a-z0-9]+$/.test(t.id) || vistos.has(t.id) || !tres(t.t) || (t.d && !tres(t.d)) || (t.f && !ids.has(t.f)) || !!t.s === !!t.v || !(t.s || t.v).length || !(t.s ? t.s.every(i => sg.has(i)) : t.v.every(i => ids.has(i)))) erros.push(`início: assunto ${t.id} inválido`); else vistos.add(t.id);
}
avisos.forEach(a => console.warn('aviso:', a));
const BLOQUEIA = /^https?:\/\/([^/]+\.)?gtabase\.com\//i; // esse site impede que outros exibam as imagens
const semFoto = (dados.veiculos ?? []).filter(v => !v.foto_url || BLOQUEIA.test(v.foto_url));
console.log(`fotos: ${(dados.veiculos?.length ?? 0) - semFoto.length} de ${dados.veiculos?.length ?? 0} veículos com foto que abre no app; sem foto: ${semFoto.length}`);
const bloqueadas = (dados.veiculos ?? []).filter(v => BLOQUEIA.test(v.foto_url ?? ''));
if (bloqueadas.length) console.warn(`aviso: ${bloqueadas.length} foto(s) do gtabase.com contam como sem foto: o site bloqueia e o app nem pede`);
semFoto.forEach(v => console.log(`  sem foto: ${v.nome} (${v.id})${v.foto_pagina ? ' tem página: ' + v.foto_pagina : ''}`));
if (erros.length) { erros.forEach(e => console.error('ERRO:', e)); process.exit(1); }

// "<" e separadores de linha escapados: seguro dentro de <script>
const js = 'window.DADOS=' + JSON.stringify(dados)
  .replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029') + ';\n';
const dadosJs = '// Gerado por build.mjs. Não editar.\n' + js;
if (!soPwa) writeFileSync(join(app, 'js/dados.js'), dadosJs);
// nas folhas de estilo, comentário e linha vazia ficam só no código; os de licença vão junto. Nenhum endereço embutido contém "/*"
const enxuga = c => c.replace(/\/\*(?![^*]*licen)[^*]*\*+(?:[^/*][^*]*\*+)*\//gi, '').replace(/^\s+/gm, '');
const le = f => f === 'js/dados.js' ? dadosJs : f.endsWith('.css') ? enxuga(readFileSync(join(app, f), 'utf8')) : readFileSync(join(app, f), 'utf8');

let html = readFileSync(join(app, 'index.html'), 'utf8');
html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, f) =>
  '<style>\n' + le(f) + '</style>');
html = html.replace(/<script src="([^"]+)"><\/script>/g, (_, f) =>
  '<script>\n' + le(f).replace(/<\/script/gi, '<\\/script') + '</script>');
if (!soPwa) {
  mkdirSync(join(app, 'dist'), { recursive: true });
  writeFileSync(join(app, 'dist/index.html'), html);
  console.log(`ok: ${dados.veiculos.length} veículos, app/dist/index.html com ${(html.length / 1024).toFixed(0)} KB, ${avisos.length} aviso(s)`);
}

/* ---- versão instalável ---- */
{
  const src = join(raiz, 'pwa-src'), fora = join(app, 'pwa'), txt = f => readFileSync(join(src, f), 'utf8');
  const icones = readdirSync(join(src, 'icones')).filter(f => f.endsWith('.png')).sort();
  const troca = (t, de, por) => { if (!t.includes(de)) throw new Error('marcador ausente: ' + de); return t.replace(de, () => por); };
  const cabeca = txt('cabeca.html').replaceAll('__SITIO__', SITIO).replaceAll('__VEICULOS__', dados.veiculos.length).replaceAll('__CARTAS__', dados.cartas.cartas.length);
  let pag = troca(html, '</head>', `${cabeca}<style>\n${txt('pwa.css')}</style>\n</head>`);
  pag = troca(pag, '</body>', `<script>\n${txt('mapa-offline.js')}</script>\n<script>\n${txt('fotos-offline.js')}</script>\n<script>\n${txt('pwa.js')}</script>\n${txt('visitas.html')}</body>`);
  pag = troca(pag, '</div></noscript>', '<br><p><a style="color:#89f5e3" href="fr/" lang="fr">Liste des véhicules, sans JavaScript</a></p><br><p><a style="color:#89f5e3" href="en/" lang="en">Vehicle list, without JavaScript</a></p></div></noscript>');
  // o contador só aceita visitas com a origem; fotos, mapa e links pedem no-referrer um a um
  pag = troca(pag, '<meta name="referrer" content="no-referrer">', '<meta name="referrer" content="strict-origin">');
  const manifesto = txt('manifest.webmanifest'), sw = troca(txt('sw.js'), '__MAPA__', /const BASE = '([^']+)'/.exec(readFileSync(join(app, 'js/oficial.js'), 'utf8'))[1]);
  // versão = conteúdo: qualquer mudança em dados, app ou ícones gera uma nova
  const h = createHash('sha256').update(pag).update(manifesto).update(sw);
  icones.forEach(f => h.update(f).update(readFileSync(join(src, 'icones', f))));
  const versao = h.digest('hex').slice(0, 12);
  rmSync(fora, { recursive: true, force: true });
  mkdirSync(join(fora, 'icones'), { recursive: true });
  // trava: só rodam os scripts deste arquivo (pelo resumo de cada um) e o contador; o resto da página não executa nada de fora
  let final = troca(pag, '__VERSAO__', versao);
  const resumos = [...final.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => `'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`), CF = 'https://static.cloudflareinsights.com';
  final = troca(final, '<meta charset="utf-8">', `<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src ${resumos.join(' ')} ${CF}; style-src 'unsafe-inline'; img-src 'self' data: blob: https:; connect-src 'self' https://cloudflareinsights.com ${CF} https://media-rockstargames-com.akamaized.net; manifest-src 'self'; worker-src 'self'; font-src 'self' data:; base-uri 'none'; form-action 'none'">`);
  writeFileSync(join(fora, 'index.html'), final);
  writeFileSync(join(fora, 'manifest.webmanifest'), manifesto);
  writeFileSync(join(fora, 'sw.js'), troca(troca(sw, '__VERSAO__', versao), '/*__ICONES__*/', icones.filter(f => !f.startsWith('icone-512')).map(f => `'icones/${f}'`).join(', ')));
  icones.forEach(f => writeFileSync(join(fora, 'icones', f), readFileSync(join(src, 'icones', f))));
  // divulgação: só para quem abre o link, fora do que o service worker guarda
  mkdirSync(join(fora, 'divulgacao'));
  for (const f of readdirSync(join(src, 'divulgacao')).filter(f => /\.(jpg|png)$/.test(f))) writeFileSync(join(fora, 'divulgacao', f), readFileSync(join(src, 'divulgacao', f)));
  const w = {}; new Function('window', readFileSync(join(app, 'js/textos.js'), 'utf8'))(w);
  for (const [l, h] of paginas(dados, w.TEXTOS)) { mkdirSync(join(fora, l)); writeFileSync(join(fora, l, 'index.html'), h); }
  console.log(`ok: app/pwa versão ${versao}, ${dados.veiculos.length} veículos`);
}
