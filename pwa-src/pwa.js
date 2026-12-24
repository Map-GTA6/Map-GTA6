/* Instalação, uso sem internet e aviso de nova versão. Só roda em https ou localhost. */
(function () {
  'use strict';
  if (!/^https?:$/.test(location.protocol) || !isSecureContext) return;
  const CHAVE = 'garagem.pwa.v1'; // só "dispensou o aviso"; o progresso continua em garagem.v1
  const instalado = () => matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches && !document.fullscreenElement || navigator.standalone === true;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  let dispensou = false;
  try { dispensou = localStorage.getItem(CHAVE) === 'dispensou'; } catch { /* sem acesso */ }

  function barra(id, texto, acao, nome, aoFechar) {
    const d = document.createElement('div'), p = document.createElement('p'), x = document.createElement('button');
    d.id = id; d.className = 'aviso pwa-barra'; d.hidden = true; p.textContent = texto; d.append(p);
    if (acao) { const b = document.createElement('button'); b.type = 'button'; b.className = 'bt forte'; b.textContent = nome; b.onclick = acao; d.append(b); }
    x.type = 'button'; x.className = 'xis'; x.textContent = '×'; x.setAttribute('aria-label', 'Fechar aviso');
    x.onclick = () => { d.hidden = true; if (aoFechar) aoFechar(); };
    d.append(x);
    return d;
  }

  /* ---- instalar ---- */
  let convite = null;
  const instala = barra('pwa-instala', ios
    ? 'Instalar app: toque em Compartilhar e depois em “Adicionar à Tela de Início”. O que você marcou aqui pode não passar para o app instalado.'
    : 'Instale no celular ou computador para abrir como app, até sem internet.',
  ios ? null : pede, 'Instalar app', () => { dispensou = true; try { localStorage.setItem(CHAVE, 'dispensou'); } catch { /* sem acesso */ } });
  const link = document.createElement('button');
  link.type = 'button'; link.className = 'link'; link.id = 'pwa-link'; link.textContent = 'Instalar app'; link.hidden = true;
  link.onclick = () => { if (ios) { instala.hidden = false; } else pede(); };
  async function pede() {
    if (!convite) return;
    const c = convite; convite = null; mostra();
    c.prompt();
    try { await c.userChoice; } catch { /* fechado */ }
  }
  function mostra() {
    const pode = !instalado() && (ios || !!convite);
    link.hidden = !pode; instala.hidden = !pode || dispensou;
  }
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); convite = e; mostra(); });
  addEventListener('appinstalled', () => { convite = null; link.hidden = instala.hidden = true; });

  /* ---- nova versão ---- */
  let reg = null, pediu = false;
  const nova = barra('pwa-nova', 'Nova versão disponível.', () => {
    pediu = true;
    if (reg && reg.waiting) reg.waiting.postMessage('ATIVAR'); else location.reload();
  }, 'Atualizar');
  nova.setAttribute('role', 'status');
  const semOff = barra('pwa-falha', 'Não deu para preparar o uso sem internet. O app funciona, mas só com internet. Recarregue a página para tentar de novo.');
  semOff.setAttribute('role', 'status');
  document.getElementById('aviso').after(nova, semOff, instala);
  document.querySelector('.rodape').append(' ', link);
  mostra();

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
    const avisa = () => { if (reg.waiting && navigator.serviceWorker.controller) nova.hidden = false; };
    const segue = w => { if (w) w.addEventListener('statechange', () => { if (w.state === 'installed') avisa(); }); };
    avisa(); segue(reg.installing);
    reg.addEventListener('updatefound', () => segue(reg.installing));
    let ultima = Date.now();
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible' || Date.now() - ultima < 30 * 60e3) return;
      ultima = Date.now(); reg.update().catch(() => { /* sem internet */ });
    });
  });
})();
