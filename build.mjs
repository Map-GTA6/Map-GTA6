#!/usr/bin/env node
// Uso: node build.mjs         gera tudo
//      node build.mjs --pwa   gera só app/pwa, sem tocar em app/js/dados.js nem em app/dist
// Lê dados/veiculos.json e gera app/js/dados.js, app/dist/index.html (arquivo único)
// e app/pwa/ (versão instalável: publicar a pasta inteira em qualquer endereço HTTPS).
import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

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
  if (v.mapa && ![v.mapa.x, v.mapa.y].every(n => Number.isFinite(n) && n >= 0 && n <= 100)) avisos.push(`${q}: mapa inválido, será ignorado`);
  if (v.grade && !/^[A-M][1-9]$/.test(v.grade)) avisos.push(`${q}: grade "${v.grade}" inválida, será ignorada`);
  if (v.ponto_oficial && ![v.ponto_oficial.x, v.ponto_oficial.y].every(n => Number.isFinite(n) && n >= 0 && n <= 100)) avisos.push(`${q}: ponto_oficial inválido, será ignorado`);
  for (const u of [v.foto_url, v.foto_pagina, ...(v.fontes ?? []), ...(v.precos_fontes ?? []), ...(v.missao?.fontes ?? [])])
    if (u && !/^https?:\/\//i.test(u)) avisos.push(`${q}: endereço ignorado (não é http/https): ${u}`);
  if (v.foto_url && !v.foto_credito) avisos.push(`${q}: foto sem crédito`);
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
const le = f => f === 'js/dados.js' ? dadosJs : readFileSync(join(app, f), 'utf8');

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
  let pag = troca(html, '</head>', `${txt('cabeca.html')}<style>\n${txt('pwa.css')}</style>\n</head>`);
  pag = troca(pag, '</body>', `<script>\n${txt('mapa-offline.js')}</script>\n<script>\n${txt('fotos-offline.js')}</script>\n<script>\n${txt('pwa.js')}</script>\n</body>`);
  const manifesto = txt('manifest.webmanifest'), sw = troca(txt('sw.js'), '__MAPA__', /const BASE = '([^']+)'/.exec(readFileSync(join(app, 'js/oficial.js'), 'utf8'))[1]);
  // versão = conteúdo: qualquer mudança em dados, app ou ícones gera uma nova
  const h = createHash('sha256').update(pag).update(manifesto).update(sw);
  icones.forEach(f => h.update(f).update(readFileSync(join(src, 'icones', f))));
  const versao = h.digest('hex').slice(0, 12);
  rmSync(fora, { recursive: true, force: true });
  mkdirSync(join(fora, 'icones'), { recursive: true });
  writeFileSync(join(fora, 'index.html'), troca(pag, '__VERSAO__', versao));
  writeFileSync(join(fora, 'manifest.webmanifest'), manifesto);
  writeFileSync(join(fora, 'sw.js'), troca(troca(sw, '__VERSAO__', versao), '/*__ICONES__*/', icones.map(f => `'icones/${f}'`).join(', ')));
  icones.forEach(f => writeFileSync(join(fora, 'icones', f), readFileSync(join(src, 'icones', f))));
  console.log(`ok: app/pwa versão ${versao}, ${dados.veiculos.length} veículos`);
}
