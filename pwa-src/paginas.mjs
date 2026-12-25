// Páginas fr/ e en/: texto simples, sem JavaScript, para buscadores e para quem está sem JS.
// Não têm manifesto nem registram o service worker: o app continua sendo só a página principal.
export const SITIO = 'https://map-gta6.github.io/Map-GTA6/';
const L = {
  fr: {
    loc: 'fr_FR', titulo: 'Map GTA6 : carte et checklist des véhicules', alt: 'Icône de Map GTA6 et le texte : carte et checklist des véhicules',
    desc: (v, c) => `Projet de fan non officiel. ${v} véhicules, ${c} cartes à collectionner, hors ligne et gratuit.`,
    aviso: 'Projet de fan, non officiel et sans lien avec Rockstar Games ou Take-Two. Les données viennent de guides et peuvent contenir des erreurs.',
    intro: 'Où trouver les véhicules spéciaux de GTA 6, et de quoi suivre votre progression.',
    faz: (v, c) => [`Carte avec ${v} véhicules, à filtrer par type et par région.`, 'Fiche de chaque véhicule : lieu, prix, sécurité et sources.', `Album des ${c} cartes à collectionner et guide par chapitre.`, 'Fonctionne hors ligne après la première visite. Votre progression reste sur votre appareil.'],
    abre: 'Ouvrir l’app', js: 'L’app a besoin de JavaScript. Cette page, non.', lista: 'Véhicules par région', toque: 'Touchez un nom pour ouvrir sa fiche dans l’app.', linguas: 'Langues'
  },
  en: {
    loc: 'en_US', titulo: 'Map GTA6: vehicle map and checklist', alt: 'Map GTA6 icon and the text: vehicle map and checklist, in French',
    desc: (v, c) => `Unofficial fan project. ${v} vehicles, ${c} collectible cards, offline and free.`,
    aviso: 'Unofficial fan project, not affiliated with Rockstar Games or Take-Two. The data comes from guides and may contain mistakes.',
    intro: 'Where to find the special vehicles in GTA 6, and a way to track your progress.',
    faz: (v, c) => [`Map with ${v} vehicles, filtered by type and region.`, 'A page for each vehicle: location, prices, security and sources.', `Album of the ${c} collectible cards and a guide by chapter.`, 'Works offline after the first visit. Your progress stays on your device.'],
    abre: 'Open the app', js: 'The app needs JavaScript. This page does not.', lista: 'Vehicles by region', toque: 'Tap a name to open its page in the app.', linguas: 'Languages'
  }
};
const CAT = { carro: 'Carro', moto: 'Moto', barco: 'Barco', aviao: 'Avião', helicoptero: 'Helicóptero' };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export function paginas(dados, textos) {
  const V = dados.veiculos, nv = V.length, nc = dados.cartas.cartas.length;
  return Object.entries(L).map(([l, x]) => {
    const col = l === 'fr' ? 1 : 0, t = s => (dados.traducoes[s] || textos[s] || [s, s])[col], ordem = (a, b) => t(a).localeCompare(t(b), l);
    if (!textos['Região desconhecida']) throw new Error('paginas: falta a tradução de "Região desconhecida"');
    const regs = [...new Set(V.map(v => v.regiao).filter(Boolean))].sort(ordem); if (V.some(v => !v.regiao)) regs.push(null);
    const lista = regs.map(r => { const g = V.filter(v => (v.regiao || null) === r).sort((a, b) => ordem(a.nome, b.nome)); return `<h3>${esc(r ? t(r) : t('Região desconhecida'))} <small>${g.length}</small></h3>\n<ul>\n${g.map(v => `<li><a href="../?l=${l}#v=${encodeURIComponent(v.id)}">${esc(t(v.nome))}</a> <small>${esc(t(CAT[v.categoria] || 'Outro'))}</small></li>`).join('\n')}\n</ul>`; }).join('\n');
    return [l, `<!DOCTYPE html>
<html lang="${l}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#0d0c1a">
<title>${esc(x.titulo)}</title>
<meta name="description" content="${esc(x.desc(nv, nc))}">
<link rel="canonical" href="${SITIO}${l}/">
<link rel="alternate" hreflang="pt" href="${SITIO}">
<link rel="alternate" hreflang="fr" href="${SITIO}fr/">
<link rel="alternate" hreflang="en" href="${SITIO}en/">
<link rel="alternate" hreflang="x-default" href="${SITIO}">
<link rel="icon" href="../icones/icone-192.png">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Map GTA6">
<meta property="og:title" content="${esc(x.titulo)}">
<meta property="og:description" content="${esc(x.desc(nv, nc))}">
<meta property="og:url" content="${SITIO}${l}/">
<meta property="og:image" content="${SITIO}divulgacao/partage.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(x.alt)}">
<meta property="og:locale" content="${x.loc}">
<meta name="twitter:card" content="summary_large_image">
<style>
*{box-sizing:border-box}body{margin:0;background:#0d0c1a;color:#f8f4fc;font:16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;-webkit-text-size-adjust:100%;color-scheme:dark}
main{max-width:860px;margin:0 auto;padding:max(24px,env(safe-area-inset-top)) max(16px,env(safe-area-inset-right)) 40px max(16px,env(safe-area-inset-left))}
header{display:flex;align-items:center;gap:14px}header img{border-radius:14px}h1{font-size:24px;line-height:1.15;letter-spacing:-.03em;margin:0}h2{font-size:21px;margin:32px 0 4px}h3{font-size:17px;margin:24px 0 6px}
a{color:#89f5e3}small,.nota{color:#aca8c6;font-size:14px;font-weight:400}.abre{display:inline-block;margin:8px 0;padding:14px 24px;border-radius:999px;background:linear-gradient(100deg,#f976b0,#ffab84);color:#210a18;font-weight:700;text-decoration:none}
a:focus-visible{outline:2px solid #89f5e3;outline-offset:2px}main>ul:first-of-type{padding-left:20px}h3+ul{list-style:none;padding:0;margin:0;columns:2 260px;column-gap:24px}h3+ul li{break-inside:avoid;overflow-wrap:anywhere}h3+ul a{display:inline-block;padding:9px 0;text-decoration:none;font-weight:600}
</style>
</head>
<body>
<main>
<header><img src="../icones/icone-192.png" width="56" height="56" alt=""><h1>${esc(x.titulo)}</h1></header>
<p>${esc(x.intro)}</p>
<ul>
${x.faz(nv, nc).map(s => `<li>${esc(s)}</li>`).join('\n')}
</ul>
<p><a class="abre" href="../?l=${l}">${esc(x.abre)}</a><br><span class="nota">${esc(x.js)}</span></p>
<p class="nota">${esc(x.aviso)}</p>
<h2>${esc(x.lista)}</h2>
<p class="nota">${esc(x.toque)}</p>
${lista}
<h2>${esc(x.linguas)}</h2>
<p><a href="../fr/" hreflang="fr" lang="fr">Français</a> · <a href="../en/" hreflang="en" lang="en">English</a> · <a href="../?l=pt" hreflang="pt" lang="pt">Português</a></p>
</main>
</body>
</html>
`];
  });
}
