/* Roda antes de tudo e não depende de nada: em navegador antigo ou se outro arquivo quebrar, a pessoa vê o que fazer.
   Escrito em JavaScript antigo de propósito (sem const, => nem ?.): não modernizar. Nunca apaga o que está salvo. */
(function () {
  'use strict';
  // Safari anterior ao 15.4
  if (!Object.hasOwn) Object.hasOwn = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
  ['folha', 'confirma'].forEach(function (id) {
    var d = document.getElementById(id); if (!d || d.showModal) return;
    var abre = function () { d.setAttribute('open', ''); };
    d.className += ' sem-dialogo'; d.setAttribute('role', 'dialog'); d.show = d.showModal = abre;
    d.close = function () { if (!d.open) return; d.removeAttribute('open'); d.dispatchEvent(new Event('close')); };
    Object.defineProperty(d, 'open', { get: function () { return d.hasAttribute('open'); }, set: function (v) { if (v) abre(); else d.removeAttribute('open'); } });
  });
  // progresso salvo que não dá mais para ler: guarda o texto antes que a próxima marcação grave por cima
  window.GUARDA_ILEGIVEL = function (k) {
    var cru = null, d = null;
    try { cru = localStorage.getItem(k); d = JSON.parse(cru); } catch (x) { /* sem acesso ou ilegível */ }
    if (cru && cru !== 'null' && (!d || typeof d !== 'object')) try { localStorage.setItem(k + '.ilegivel', cru); } catch (x) { /* cheio */ }
  };
  ['garagem.v1', 'garagem.cartas.v1', 'garagem.guia.v1'].forEach(GUARDA_ILEGIVEL);

  var TEXTOS = {
    pt: ['O app não conseguiu abrir', 'Recarregue a página ou atualize o navegador. O que você marcou não foi apagado.', 'Recarregar'],
    en: ['The app could not start', 'Reload the page or update your browser. What you ticked has not been erased.', 'Reload'],
    fr: ['L’appli n’a pas pu démarrer', 'Rechargez la page ou mettez à jour votre navigateur. Votre progression n’est pas effacée.', 'Recharger']
  };
  function idioma() {
    var l = '';
    try { l = localStorage.getItem('garagem.idioma') || ''; } catch (x) { /* sem acesso */ }
    if (!TEXTOS.hasOwnProperty(l)) l = String(navigator.language || '').slice(0, 2).toLowerCase();
    return TEXTOS.hasOwnProperty(l) ? l : 'en';
  }
  function recarrega() { // se já houver versão nova baixada, entra nela
    var foi = false, vai = function () { if (!foi) { foi = true; location.reload(); } };
    try {
      navigator.serviceWorker.addEventListener('controllerchange', vai);
      navigator.serviceWorker.getRegistration().then(function (r) { if (r && r.waiting) { r.waiting.postMessage('ATIVAR'); setTimeout(vai, 3000); } else vai(); }, vai);
    } catch (x) { vai(); }
  }
  document.addEventListener('DOMContentLoaded', function () { // aqui todos os outros já rodaram
    var app = document.getElementById('app');
    if (/(^| )pronto( |$)/.test(app.className) || document.querySelector('.erro')) return;
    var l = idioma(), t = TEXTOS[l], c = document.createElement('div'), h = document.createElement('h2'), p = document.createElement('p'), b = document.createElement('button');
    c.id = 'falhou'; c.className = 'falhou'; c.lang = l; c.setAttribute('role', 'alert');
    h.textContent = t[0]; p.textContent = t[1]; b.textContent = t[2]; b.type = 'button'; b.className = 'bt forte'; b.onclick = recarrega;
    c.appendChild(h); c.appendChild(p); c.appendChild(b); document.body.appendChild(c);
  });
})();
