/* Gerado por build.mjs a partir de pwa-src/sw.js. */
'use strict';
const VERSAO = '7880173a4cb3';
const ESCOPO = new URL('./', self.location).href;
// o endereço entra no nome: outros apps do mesmo domínio não são afetados
const PREFIXO = 'garagem-leonida|' + new URL(ESCOPO).pathname + '|';
const CACHE = PREFIXO + VERSAO;
// mapa oficial: cache próprio, fora do PREFIXO, para sobreviver às atualizações do app
const MAPA = 'https://www.rockstargames.com/VI/_next/static/media/Leonida_Map_Poster.08ir77j-.26ny.jpg';
const CACHE_MAPA = 'garagem-leonida-mapa|' + new URL(ESCOPO).pathname;
const SALVO = MAPA + '?garagem=salvo', PROVA = MAPA + '?garagem=conferir';
// fotos dos veículos e das cartas: outro cache próprio, também fora do PREFIXO
const CACHE_FOTOS = 'garagem-leonida-fotos|' + new URL(ESCOPO).pathname;
const RESERVA = 60e6; // espaço que as fotos nunca ocupam: fica para o mapa, o progresso e as fotos da pessoa
const PAGINA = ESCOPO;
const EXTRAS = ['manifest.webmanifest', 'icones/apple-touch-icon.png', 'icones/icone-192.png'].map(f => new URL(f, ESCOPO).href);

// desiste depois de ms; o Safari antes do 16 não tem AbortSignal.timeout
const prazo = ms => { if (AbortSignal.timeout) return AbortSignal.timeout(ms); const c = new AbortController(); setTimeout(() => c.abort(), ms); return c.signal; };

async function prepara() {
  // lê o corpo logo: com Cache-Control: no-store, respostas deixadas abertas travam a instalação no Chromium
  // 'no-cache' confere com o servidor e só baixa de novo o que mudou; a página já veio na visita
  const pega = async (u, cache = 'no-cache') => {
    const r = await fetch(u, { cache, signal: prazo(60000) });
    if (!r.ok) throw new Error('falha ao baixar ' + u);
    return new Response(await r.blob(), { headers: { 'Content-Type': r.headers.get('content-type') || '' } });
  };
  const certa = t => t.includes(`name="garagem-versao" content="${VERSAO}"`);
  let texto = await (await pega(PAGINA)).text();
  if (!certa(texto)) texto = await (await pega(PAGINA, 'reload')).text(); // sem passar pelo cache do navegador
  // hospedagem ainda servindo a página antiga: desiste e tenta na próxima visita
  if (!certa(texto)) throw new Error('página de outra versão');
  const outros = await Promise.all(EXTRAS.map(u => pega(u)));
  const c = await caches.open(CACHE);
  await c.put(PAGINA, new Response(texto, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }));
  await Promise.all(outros.map((o, i) => c.put(EXTRAS[i], o)));
}
self.addEventListener('install', e => e.waitUntil(prepara()));
// o navegador apagou o que estava guardado: prepara de novo, com a mesma conferência de versão. Se falhar, não insiste até o próximo início
let refazendo = null;
const refaz = () => refazendo || (refazendo = prepara().then(() => { refazendo = null; }, () => { /* hospedagem já com outra versão, ou sem internet */ }));

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const n of await caches.keys()) if (n.startsWith(PREFIXO) && n !== CACHE) await caches.delete(n);
  await self.clients.claim();
})()));

self.addEventListener('message', e => {
  if (e.data === 'ATIVAR') { self.skipWaiting(); return; }
  const f = e.data && ACOES[e.data.tipo], porta = e.ports[0];
  if (f && porta) e.waitUntil(f(e.data).then(r => porta.postMessage({ ok: true, ...r }), () => porta.postMessage({ ok: false })));
});
const naFoto = u => caches.match(u, { cacheName: CACHE_FOTOS });
const esperando = new Map(); // fotos recebidas que a página ainda não confirmou
async function foto(req) {
  const s = await naFoto(req.url); if (s) return s;
  const r = await fetch(req);
  esperando.set(req.url, r.clone());
  if (esperando.size > 8) esperando.delete(esperando.keys().next().value);
  return r;
}
const noMapa = u => caches.match(u, { cacheName: CACHE_MAPA });
const ACOES = {
  MAPA_ESTADO: async () => ({ salvo: !!(await noMapa(SALVO)) }),
  // a resposta é opaca (o site não manda CORS): a página confere se a imagem abre antes de confirmar
  MAPA_BAIXAR: async () => {
    const r = await fetch(MAPA, { mode: 'no-cors', credentials: 'omit', cache: 'reload', referrerPolicy: 'no-referrer', signal: prazo(180000) });
    await (await caches.open(CACHE_MAPA)).put(PROVA, r);
  },
  MAPA_CONFERIDO: async () => {
    const c = await caches.open(CACHE_MAPA), r = await c.match(PROVA);
    if (!r) throw new Error('nada a confirmar');
    await c.put(SALVO, r); await c.delete(PROVA);
  },
  MAPA_DESCARTAR: async () => { if (await noMapa(PROVA)) await (await caches.open(CACHE_MAPA)).delete(PROVA); if (!(await noMapa(SALVO))) await caches.delete(CACHE_MAPA); },
  MAPA_REMOVER: async () => { await caches.delete(CACHE_MAPA); },
  // a página avisa que a foto abriu; só então ela é guardada
  FOTO_ABRIU: async ({ url, cors }) => {
    let r = esperando.get(url); esperando.delete(url);
    if (await naFoto(url)) return { salva: true };
    const { quota = Infinity, usage = 0 } = navigator.storage && navigator.storage.estimate ? await navigator.storage.estimate().catch(() => ({})) : {}; // o Safari antes do 17 não informa
    if (quota - usage < RESERVA) return { cota: true };
    if (!r) r = await fetch(url, { mode: cors ? 'cors' : 'no-cors', credentials: 'omit', cache: 'force-cache', referrerPolicy: 'no-referrer', signal: prazo(30000) });
    try { await (await caches.open(CACHE_FOTOS)).put(url, r); } catch (x) { if (x.name === 'QuotaExceededError') return { cota: true }; throw x; }
    return { salva: true };
  },
  // devolve as salvas e apaga as que não estão mais nos dados
  FOTOS_ESTADO: async ({ atuais }) => {
    if (!(await caches.has(CACHE_FOTOS))) return { urls: [] };
    const c = await caches.open(CACHE_FOTOS), s = new Set(atuais), urls = [];
    for (const q of await c.keys()) s.has(q.url) ? urls.push(q.url) : await c.delete(q);
    return { urls };
  },
  // apaga só estas; sem lista, todas
  FOTOS_REMOVER: async ({ quais }) => {
    if (!quais) { esperando.clear(); await caches.delete(CACHE_FOTOS); return; }
    if (!(await caches.has(CACHE_FOTOS))) return;
    const c = await caches.open(CACHE_FOTOS); for (const u of quais) { esperando.delete(u); await c.delete(u); }
    if (!(await c.keys()).length) await caches.delete(CACHE_FOTOS);
  }
};

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (u.origin + u.pathname === MAPA) { // só para <img>; qualquer tamanho pedido usa a imagem inteira salva
    if (e.request.destination !== 'image') return;
    e.respondWith((async () => u.searchParams.get('garagem') === 'conferir' ? (await noMapa(PROVA)) || Response.error() : (await noMapa(SALVO)) || fetch(e.request))());
    return;
  }
  if (e.request.destination === 'image' && u.origin !== self.location.origin) { e.respondWith(foto(e.request)); return; } // só as fotos dos veículos e das cartas vêm de fora
  u.search = u.hash = '';
  const chave = e.request.mode === 'navigate' && (u.href === PAGINA || u.href === PAGINA + 'index.html') ? PAGINA : EXTRAS.includes(u.href) ? u.href : null;
  if (!chave) return; // o resto vai direto para a rede
  e.respondWith((async () => {
    const r = await (await caches.open(CACHE)).match(chave); if (r) return r;
    e.waitUntil(refaz()); return fetch(e.request);
  })());
});
