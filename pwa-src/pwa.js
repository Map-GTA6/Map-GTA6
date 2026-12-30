/* Instalação, uso sem internet e aviso de nova versão. Só roda em https ou localhost. */
(function () {
  'use strict';
  if (!/^https?:$/.test(location.protocol) || !isSecureContext) return;
  const CHAVE = 'garagem.pwa.v1'; // só "dispensou o aviso"; o progresso continua em garagem.v1
  const instalado = () => matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches && !document.fullscreenElement || navigator.standalone === true;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  // navegador de dentro de outro app: não instala, não funciona sem internet, e o que se marca ali não passa para o Safari nem o Chrome
  const APPS = [[/musical_ly|BytedanceWebview|TikTok/i, 'do TikTok'], [/Instagram/i, 'do Instagram'], [/FBAN|FBAV/, 'do Facebook'], [/Snapchat/i, 'do Snapchat']];
  const dentro = () => {
    const u = navigator.userAgent; if (instalado() || !(ios || /Android/.test(u))) return '';
    const a = APPS.find(x => x[0].test(u)); return a ? a[1] : /iPhone|iPad|iPod/.test(u) && !/Safari\//.test(u) ? 'deste app' : '';
  };
  const app = dentro();
  window.PWA = { limpaSozinho: () => ios && !app && !instalado() }; // o Safari apaga os dados de sites sem uso por 7 dias; o app instalado escapa
  let dispensou = false;
  try { dispensou = localStorage.getItem(CHAVE) === 'dispensou'; } catch { /* sem acesso */ }

  function barra(id, texto, acao, nome, aoFechar, leve) {
    const d = document.createElement('div'), p = document.createElement('p'), x = document.createElement('button');
    d.id = id; d.className = 'aviso pwa-barra'; d.hidden = true; p.textContent = texto; d.append(p);
    if (acao) { const b = document.createElement('button'); b.type = 'button'; b.className = leve ? 'bt' : 'bt forte'; b.textContent = nome; b.onclick = acao; d.append(b); }
    x.type = 'button'; x.className = 'xis'; x.innerHTML = ARTE.sinal('×'); x.setAttribute('aria-label', 'Fechar aviso');
    x.onclick = () => { d.hidden = true; if (aoFechar) aoFechar(); };
    d.append(x);
    return d;
  }

  /* ---- instalar ---- */
  let convite = null;
  async function copiaLink(b, p) {
    const u = location.origin + location.pathname; let ok = false;
    try { await navigator.clipboard.writeText(u); ok = true; } catch {
      const c = document.createElement('textarea'); c.value = u; c.readOnly = true; c.style.cssText = 'position:fixed;top:0;opacity:0;font-size:16px'; document.body.append(c); c.select(); c.setSelectionRange(0, u.length);
      try { ok = document.execCommand('copy'); } catch { /* sem suporte */ }
      c.remove(); b.focus({ preventScroll: true });
    }
    if (ok) b.textContent = 'Link copiado'; else { p.parentNode.classList.remove('curto'); p.textContent = u; p.style.cssText = 'user-select:text;-webkit-user-select:text;overflow-wrap:anywhere'; b.hidden = true; } // sem cópia: mostra o endereço para copiar à mão
  }
  const instala = app ? barra('pwa-instala', `Você está no navegador ${app}. Copie o link e abra no ${ios ? 'Safari' : 'Chrome'} para guardar o que marcar e usar sem internet.`,
    e => copiaLink(e.currentTarget, instala.querySelector('p')), 'Copiar link', dispensa) : barra('pwa-instala', ios
    ? 'Instalar app: toque em Compartilhar e depois em “Adicionar à Tela de Início”. O que você marcou aqui pode não passar para o app instalado.'
    : 'Instale no celular ou computador para abrir como app, até sem internet.',
  ios ? () => GARAGEM.copia() : pede, ios ? 'Salvar uma cópia' : 'Instalar app', dispensa, true);
  function dispensa() { dispensou = true; try { localStorage.setItem(CHAVE, 'dispensou'); } catch { /* sem acesso */ } }
  if (app) instala.classList.add('curto'); // nas outras abas o aviso encolhe; no Mapa e no Sobre está inteiro
  const SEM_COPIA = instala.querySelector('p').textContent;
  function ofereceCopia() { // iPhone: o app instalado começa vazio; quem já marcou algo leva por uma cópia
    if (!ios || app) return;
    const tem = !!window.GARAGEM && GARAGEM.marcou();
    instala.querySelector('.bt').hidden = !tem;
    instala.querySelector('p').textContent = tem ? 'Instalar app: toque em Compartilhar e depois em “Adicionar à Tela de Início”. Salve uma cópia e recupere no app instalado.' : SEM_COPIA;
  }
  // só oferece a quem já usa: 2ª visita ou algo marcado. O link na Lista e o Sobre valem sempre.
  // Dentro do TikTok, Instagram etc. avisa logo: ali o que se marca não fica guardado
  const lido = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } };
  const marcou = () => [lido('garagem.v1').peguei, lido('garagem.cartas.v1').tenho, lido('garagem.guia.v1').feitas, lido('garagem.segredos.v1').achados, lido('garagem.armas.v1').pegas, lido('garagem.favoritos.v1').ids].some(l => Array.isArray(l) && l.length > 0);
  let usa = !!app || marcou();
  try { // na mesma aba continua sendo a mesma visita, mesmo recarregando
    const v = sessionStorage.getItem('garagem.visita') || (lido('garagem.v1').avisoVisto === true ? '2' : '1');
    sessionStorage.setItem('garagem.visita', v); if (v === '2') usa = true;
  } catch { /* sem acesso */ }
  // quem marca algo pela primeira vez vê o convite só na próxima troca de aba: a lista não pula debaixo do dedo
  document.querySelector('.abas').addEventListener('click', () => { if (!usa && marcou()) { usa = true; mostra(); } });
  const link = document.createElement('button');
  link.type = 'button'; link.className = 'link'; link.id = 'pwa-link'; link.textContent = 'Instalar app'; link.hidden = true;
  link.onclick = () => { if (ios) { ofereceCopia(); instala.hidden = false; } else pede(); };
  async function pede() {
    if (!convite) return;
    const c = convite; convite = null; mostra();
    c.prompt();
    try { await c.userChoice; } catch { /* fechado */ }
  }
  function mostra() {
    const pode = !instalado() && (ios || !!convite || !!app);
    ofereceCopia(); link.hidden = !pode || !!app; instala.hidden = !pode || dispensou || !usa; desenha();
  }
  // passo a passo no Sobre, junto de "Seu progresso"; dentro do TikTok, Instagram etc. os passos não valem: lá, copiar o link
  const gaveta = (t, h, abre) => `<details class="dob sb-inst" data-dob="${t}"${abre ? ' open' : ''}><summary><h3>${t}</h3></summary><div>${h}</div></details>`;
  function desenha() {
    const c = document.querySelector('[data-instala]'); if (!c) return;
    const d = c.querySelector('details'), aberta = d ? d.open : !!app; // dentro do TikTok, Instagram etc. já vem aberta
    if (app) {
      c.innerHTML = gaveta('Instalar app', `<p>Você está no navegador ${app}. Copie o link e abra no ${ios ? 'Safari' : 'Chrome'} para guardar o que marcar e usar sem internet.</p><p><button type="button" class="bt">Copiar link</button></p>`, aberta);
      const [p] = c.querySelectorAll('p'), b = c.querySelector('button'); b.onclick = () => copiaLink(b, p); return;
    }
    if (instalado() || !(ios || convite)) { c.innerHTML = ''; return; }
    c.innerHTML = gaveta('Instalar app', `<p>Abre como um app, em tela cheia e até sem internet.</p>${ios
      ? '<ol><li>Salve uma cópia do progresso no botão aqui em cima. O que você marcou pode não passar para o app instalado.</li><li>Toque em Compartilhar. Se não aparecer, toque primeiro em “•••”.</li><li>Escolha “Adicionar à Tela de Início” e toque em “Adicionar”.</li><li>No app instalado, abra o Sobre e recupere a cópia.</li></ol>'
      : '<p><button type="button" class="bt" data-pwa-pede>Instalar app</button></p>'}`, aberta);
    const b = c.querySelector('[data-pwa-pede]'); if (b) b.onclick = pede;
  }
  window.INSTALA = { desenha: () => { desenha(); desenhaVersao(); } };
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); convite = e; mostra(); });
  addEventListener('appinstalled', () => { convite = null; link.hidden = instala.hidden = true; desenha(); });

  /* ---- nova versão ---- */
  let reg = null, pediu = false;
  const atualiza = () => { pediu = true; if (reg && reg.waiting) reg.waiting.postMessage('ATIVAR'); else location.reload(); };
  const nova = barra('pwa-nova', 'Nova versão disponível.', atualiza, 'Atualizar');
  nova.setAttribute('role', 'status');
  const semOff = barra('pwa-falha', 'Não deu para preparar o uso sem internet. O app funciona, mas só com internet. Recarregue a página para tentar de novo.');
  semOff.setAttribute('role', 'status');
  // no Sobre: procurar uma versão nova na hora, sem fechar o app
  const pronta = () => !!(reg && reg.waiting && navigator.serviceWorker.controller);
  let ultima = Date.now(), msgVersao = '', procurando = false;
  function desenhaVersao() {
    const c = document.querySelector('[data-versao]'); if (!c || !('serviceWorker' in navigator)) return;
    if (!c.firstChild) { c.innerHTML = gaveta('Atualização do app', '<p role="status"></p><p><button type="button" class="bt"></button></p>'); c.querySelector('button').onclick = () => { if (pronta()) atualiza(); else procura(); }; }
    const [m] = c.querySelectorAll('p'), b = c.querySelector('button'), tx = pronta() ? 'Nova versão disponível.' : msgVersao || 'O app procura sozinho e avisa quando houver uma versão nova.', nb = pronta() ? 'Atualizar' : 'Procurar atualização';
    if (m._t !== tx) { m.textContent = tx; m._t = tx; } if (b._t !== nb) { b.textContent = nb; b._t = nb; }
    if (pronta() && !b.classList.contains('forte')) c.firstChild.open = true; // versão nova: a gaveta abre sozinha, uma vez
    b.classList.toggle('forte', pronta()); if (procurando) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled');
  }
  async function procura() {
    if (procurando) return;
    const diz = (m, p) => { msgVersao = m; procurando = p; desenhaVersao(); };
    diz('Procurando…', true); ultima = Date.now();
    try {
      if (navigator.onLine === false) throw 0;
      const r = reg || await navigator.serviceWorker.getRegistration(); if (!r) throw 0; reg = r;
      await r.update();
      const w = r.installing; // achou: espera ficar pronta
      if (w) await new Promise(ok => { const f = () => { if (w.state !== 'installing') ok(); }; w.addEventListener('statechange', f); f(); setTimeout(ok, 75000); });
      if (w && !r.waiting && w.state !== 'activated' && w.state !== 'activating') throw 0;
      diz('Você já está com a versão mais recente.', false);
    } catch { diz(navigator.onLine === false ? 'Sem internet. Tente de novo mais tarde.' : 'Não deu para procurar agora. Tente de novo em alguns minutos.', false); }
  }
  document.getElementById('aviso').after(nova, semOff, instala);
  document.querySelector('.rodape').append(' ', link);
  mostra();
  document.querySelector('.abas').addEventListener('click', ofereceCopia); // só ao trocar de aba, para a lista não pular ao marcar

  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (pediu) { pediu = false; location.reload(); } });
  addEventListener('load', async () => {
    try {
      reg = await navigator.serviceWorker.register('sw.js', { scope: './', updateViaCache: 'none' });
    } catch { semOff.hidden = navigator.onLine === false; return; } // o app funciona igual, só não abre offline
    // a primeira preparação falhou ou travou
    const olha = () => { if (!reg.active) semOff.hidden = false; }, w0 = reg.installing;
    if (w0 && !reg.active) {
      const t = setTimeout(olha, 75000);
      w0.addEventListener('statechange', () => { if (w0.state === 'redundant') olha(); if (w0.state === 'activated') { clearTimeout(t); semOff.hidden = true; } });
    }
    const avisa = () => { if (reg.waiting && navigator.serviceWorker.controller) { nova.hidden = false; desenhaVersao(); } };
    const segue = w => { if (w) w.addEventListener('statechange', () => { if (w.state === 'installed') avisa(); }); };
    avisa(); segue(reg.installing);
    reg.addEventListener('updatefound', () => segue(reg.installing));
    // com o app aberto: ao voltar para ele, quando a internet volta e a cada 10 minutos. Confere só um arquivo pequeno
    const confere = espera => {
      if (document.visibilityState !== 'visible' || navigator.onLine === false || Date.now() - ultima < espera) return;
      ultima = Date.now(); reg.update().catch(() => { /* sem internet */ });
    };
    document.addEventListener('visibilitychange', () => confere(60e3)); addEventListener('pageshow', () => confere(60e3)); addEventListener('online', () => confere(60e3));
    setInterval(() => confere(10 * 60e3 - 5e3), 60e3);
  });
})();
