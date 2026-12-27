/* Minhas fotos: álbum pessoal. As fotos ficam só neste aparelho (IndexedDB) e nunca são enviadas. */
(function () {
  'use strict';
  const MAX = 2560, MINI = 420;
  const db = () => new Promise((ok, no) => {
    const r = indexedDB.open('garagem-album', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('fotos', { keyPath: 'id' });
    r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => no(r.error);
  });
  const faz = async (modo, f) => { const d = await db(); try { return await new Promise((ok, no) => { const t = d.transaction('fotos', modo), r = f(t.objectStore('fotos')); t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => no(t.error); }); } finally { d.close(); } };
  async function abre(arq) {
    if (window.createImageBitmap) try { return await createImageBitmap(arq, { imageOrientation: 'from-image' }); } catch { /* tenta pelo <img> */ }
    const i = new Image(), u = URL.createObjectURL(arq); try { i.src = u; await i.decode(); return i; } finally { setTimeout(() => URL.revokeObjectURL(u), 1000); }
  }
  function reduz(i, lado, quadrado) {
    const w = i.naturalWidth || i.width, h = i.naturalHeight || i.height, c = document.createElement('canvas'), x = c.getContext('2d');
    if (quadrado) { const m = Math.min(w, h); c.width = c.height = lado; x.imageSmoothingQuality = 'high'; x.drawImage(i, (w - m) / 2, (h - m) / 2, m, m, 0, 0, lado, lado); }
    else { const e = Math.min(1, lado / Math.max(w, h)); c.width = Math.max(1, Math.round(w * e)); c.height = Math.max(1, Math.round(h * e)); x.fillStyle = '#0d0c1a'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, c.width, c.height); }
    return Editor.jpeg(c, quadrado ? .8 : .92);
  }
  window.Album = function (o) {
    const { raiz, plural } = o, arq = document.getElementById('arq-album'), SX = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`, IC = 'M3.500 5h17v14h-17zM3.500 16l5-5 4 4 2.500-2.500 5.500 5M15.500 8.500a1.500 1.500 0 1 0 0 .100z';
    let fotos = [], minis = new Map(), falha = false, trab = '', vis = null, atual = null, urlG = null;
    const mini = f => { if (!minis.has(f.id)) minis.set(f.id, URL.createObjectURL(f.m)); return minis.get(f.id); };
    const solta = id => { if (minis.has(id)) { URL.revokeObjectURL(minis.get(id)); minis.delete(id); } };
    const dia = f => new Date(f.d).toLocaleDateString(IDIOMA.loc, { day: 'numeric', month: 'long', year: 'numeric' });
    async function le() { try { fotos = (await faz('readonly', s => s.getAll())).filter(f => f.g instanceof Blob && f.m instanceof Blob).sort((a, b) => b.d - a.d); falha = false; } catch { falha = true; } desenha(); o.mudou(); }
    async function guarda(f) { await faz('readwrite', s => s.put(f)); solta(f.id); fotos = [f, ...fotos.filter(x => x.id !== f.id)].sort((a, b) => b.d - a.d); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { }); if (falha) await le(); else { desenha(); o.mudou(); } }
    const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

    function desenha() {
      if (!o.naTela()) return; const st = raiz.scrollTop, foca = raiz.contains(document.activeElement) && document.activeElement, k = foca && (foca.dataset.al ? `[data-al="${foca.dataset.al}"]${foca.dataset.id ? `[data-id="${foca.dataset.id}"]` : ''}` : '#al-t');
      const mais = `<button type="button" class="bt forte" data-al="mais"${trab ? ' disabled' : ''}>${SX('M12 5v14M5 12h14')}<span>Adicionar fotos</span></button>`, beta = '<p class="al-beta"><span class="beta">Beta</span> <span>O editor ainda está em teste e algo pode falhar. A foto original do aparelho não muda.</span></p>';
      raiz.innerHTML = `<div class="al-cab"><button type="button" class="link" data-al="volta">${ARTE.sinal('‹ Cartas')}</button><div class="al-tit"><h2 id="al-t" tabindex="-1">Minhas fotos</h2>${fotos.length ? `<b class="al-n">${fotos.length}</b>${mais}` : ''}</div><p class="al-msg" role="status">${trab}</p></div>
${falha ? '<p class="alerta">Este navegador não deixou abrir o álbum. No modo privado as fotos não podem ser guardadas.</p>' : ''}
${fotos.length ? `<ul class="al-g">${fotos.map((f, i) => `<li><button type="button" data-al="abre" data-id="${f.id}" aria-label="${IDIOMA.pronto(`${IDIOMA.t('Abrir foto')} ${i + 1}, ${dia(f)}${f.r ? ', ' + IDIOMA.t('Editada') : ''}`)}"><img src="${mini(f)}" alt="" decoding="async">${f.r ? '<span class="al-ed" aria-hidden="true">Editada</span>' : ''}</button></li>`).join('')}</ul><div class="al-notas"><p>As fotos ficam só neste aparelho. Limpar os dados do navegador ou apagar o app apaga as fotos. Salve as que quiser manter.</p>${window.PWA && PWA.limpaSozinho() ? '<p>No Safari, elas também podem sumir após 7 dias sem abrir o site, e não passam para o app instalado. Instale o app antes de guardar fotos.</p>' : ''}${beta}</div>`
          : `<div class="al-vazio"><span class="al-leque" aria-hidden="true"><i></i><i></i><i>${SX(IC)}</i></span><h3>Seu álbum está vazio</h3><p>Guarde as suas capturas do jogo e edite aqui. As fotos ficam só neste aparelho.</p>${mais}${beta}</div>`}`;
      raiz.scrollTop = st; if (k) (raiz.querySelector(k) || document.getElementById('al-t')).focus({ preventScroll: true });
    }
    async function recebe(l) {
      let n = 0, erro = 0;
      for (let i = 0; i < l.length; i++) {
        trab = l.length > 1 ? `Guardando ${i + 1} de ${l.length}…` : 'Preparando a foto…'; desenha();
        let im = null;
        try { im = await abre(l[i]); } catch { erro = 1; continue; }
        try { const g = await reduz(im, MAX), m = await reduz(im, MINI, true); await guarda({ id: id(), d: Date.now(), g, m }); n++; } catch { erro = 2; break; } finally { if (im.close) im.close(); }
      }
      trab = ''; desenha();
      o.toast(erro === 2 ? 'Não deu para guardar. Pode faltar espaço ou ser uma aba privada.' : erro ? 'Não foi possível abrir alguma imagem. Tente JPG ou PNG.' : n === 1 ? 'Foto guardada no álbum.' : `${n} fotos guardadas no álbum.`);
    }
    arq.onchange = () => { const l = [...arq.files]; arq.value = ''; if (l.length) recebe(l); };

    /* ---- ver uma foto ---- */
    const acha = i => fotos.find(f => f.id === i);
    // fita: mesmos endereços do álbum, refeita só quando as fotos mudam. No teclado é uma parada só; as setas andam
    function fita(f) {
      const e = vis.querySelector('.vz-fita'), ch = fotos.map(mini).join(); e.hidden = fotos.length < 2;
      if (e.dataset.fita !== ch) { e.dataset.fita = ch; e.innerHTML = fotos.map((x, i) => `<button type="button" data-al="abre" data-id="${x.id}" aria-label="${IDIOMA.pronto(`${IDIOMA.t('Abrir foto')} ${i + 1}`)}"><img src="${mini(x)}" alt="" loading="lazy" decoding="async"></button>`).join(''); }
      const foca = e.contains(document.activeElement);
      for (const b of e.children) { const a = b.dataset.id === f.id; b.tabIndex = a ? 0 : -1; if (a) { b.setAttribute('aria-current', 'true'); if (foca) b.focus({ preventScroll: true }); } else b.removeAttribute('aria-current'); }
      requestAnimationFrame(() => { const b = e.querySelector('[aria-current]'); if (b) e.scrollLeft = b.offsetLeft + b.offsetWidth / 2 - e.clientWidth / 2; });
    }
    function mostra(i) {
      const f = atual = acha(i); if (!f) { fechaVis(); return; }
      if (urlG) URL.revokeObjectURL(urlG); urlG = URL.createObjectURL(f.g);
      const n = fotos.indexOf(f);
      vis.querySelector('img').src = urlG; vis.querySelector('.vz-d').textContent = IDIOMA.pronto(dia(f)); vis.querySelector('.vz-n').textContent = `${n + 1}/${fotos.length}`;
      fita(f); vis.querySelector('[data-al=ant]').disabled = n === 0; vis.querySelector('[data-al=prox]').disabled = n === fotos.length - 1;
    }
    function abreVis(i) {
      if (!vis) {
        vis = document.createElement('dialog'); vis.id = 'visor'; vis.className = 'editor visor'; vis.setAttribute('aria-label', 'Foto');
        vis.innerHTML = `<div class="ed-topo"><div class="vz-tx"><b class="vz-d"></b><span class="vz-n"></span></div><button type="button" class="xis" data-al="fecha" aria-label="Fechar">${ARTE.sinal('×')}</button></div><div class="ed-palco"><button type="button" class="vz-s" data-al="ant" aria-label="Foto anterior">${ARTE.sinal('‹')}</button><img alt="Sua foto"><button type="button" class="vz-s" data-al="prox" aria-label="Próxima foto">${ARTE.sinal('›')}</button></div>
<div class="vz-fita" role="group" aria-label="Minhas fotos"></div><div class="vz-pe"><button type="button" class="vz-b" data-al="baixa">${SX('M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19.5h14')}<span>Salvar no aparelho</span></button><button type="button" class="bt forte" data-al="edita">Editar <span class="beta">Beta</span></button><button type="button" class="vz-b" data-al="apaga">${SX('M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 12.5h9l1-12.5M10.3 10.5V16M13.7 10.5V16')}<span>Apagar</span></button></div><p class="ed-dica" role="status"></p>`;
        document.body.appendChild(vis);
        vis.addEventListener('close', () => { const f = atual, l = vis.querySelector('.vz-fita'); l.innerHTML = l.dataset.fita = ''; vis.querySelector('img').removeAttribute('src'); if (urlG) URL.revokeObjectURL(urlG); urlG = null; atual = null; const e = f && raiz.querySelector(`[data-id="${f.id}"]`) || document.getElementById('al-t'); if (e && o.naTela()) e.focus({ preventScroll: true }); dispatchEvent(new Event('camada')); });
        let x0 = null; const pal = vis.querySelector('.ed-palco');
        pal.addEventListener('touchstart', e => { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
        pal.addEventListener('touchend', e => { if (x0 === null) return; const d = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(d) > 60) passa(d < 0 ? 1 : -1); }, { passive: true });
        vis.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') passa(-1); if (e.key === 'ArrowRight') passa(1); });
      }
      vis.querySelector('.ed-dica').textContent = ''; mostra(i); if (!vis.open) { vis.showModal(); dispatchEvent(new Event('camada')); }
    }
    const fechaVis = () => { if (vis && vis.open) vis.close(); };
    const passa = d => { const f = atual && fotos[fotos.indexOf(atual) + d]; if (f) { vis.querySelector('.ed-dica').textContent = ''; mostra(f.id); } };
    function baixa() {
      const f = atual, a = new File([f.g], `map-gta6-foto-${f.id}.jpg`, { type: 'image/jpeg' }), diz = t => { vis.querySelector('.ed-dica').textContent = t; };
      const link = () => { const u = URL.createObjectURL(a), l = document.createElement('a'); l.href = u; l.download = a.name; l.click(); setTimeout(() => URL.revokeObjectURL(u), 60000); diz(matchMedia('(pointer: coarse)').matches ? 'Se a foto não apareceu nos downloads, abra o app no Safari ou no Chrome.' : 'Foto salva nos downloads.'); };
      // no celular abre o menu de compartilhar, que tem Salvar imagem
      if (matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [a] })) navigator.share({ files: [a] }).then(() => { }, e => { if (!['AbortError', 'InvalidStateError'].includes(e.name)) link(); }); else link();
    }
    let abrindo = false; // dois toques rápidos não abrem dois editores
    async function edita() {
      if (abrindo) return; abrindo = true; try { await abreEd(); } finally { abrindo = false; }
    }
    async function abreEd() {
      const f = atual; if (!f) return; const orig = f.r && acha(f.de), vi = vis.querySelector('.ed-dica'); let im;
      try { im = await abre((orig || f).g); } catch { vi.textContent = 'Não deu para abrir esta foto.'; return; }
      Editor({
        img: im, st: orig ? f.r : null, confirma: o.confirma,
        async salva(g, r) { // a original fica como está; editar de novo atualiza a mesma cópia
          const j = await abre(g), m = await reduz(j, MINI, true); if (j.close) j.close();
          const n = { id: orig ? f.id : id(), d: orig ? f.d : Date.now(), g, m, r, de: orig ? f.de : f.id };
          await guarda(n); mostra(n.id); vi.textContent = 'Foto editada salva no álbum. A original continua lá.';
        }
      });
    }
    function apaga() {
      const f = atual; o.confirma('A foto sai do álbum e não dá para desfazer.', async () => {
        const n = fotos.indexOf(f);
        try { await faz('readwrite', s => s.delete(f.id)); } catch { vis.querySelector('.ed-dica').textContent = 'Não deu para apagar. Tente de novo.'; return; }
        fotos = fotos.filter(x => x !== f); solta(f.id); desenha(); o.mudou(); const p = fotos[Math.min(n, fotos.length - 1)]; if (p) mostra(p.id); else fechaVis();
      }, 'Apagar esta foto?', 'Apagar');
    }
    document.addEventListener('click', e => {
      const b = e.target.closest('[data-al]'); if (!b) return;
      ({ entra: () => { o.abre(); document.getElementById('al-t').focus({ preventScroll: true }); }, volta: o.volta, mais: () => arq.click(), abre: () => abreVis(b.dataset.id), fecha: fechaVis, ant: () => passa(-1), prox: () => passa(1), edita, baixa, apaga })[b.dataset.al]();
    });
    le();
    return {
      desenha,
      botao: () => `<button type="button" class="al-bt" id="al-bt" data-al="entra"><span class="al-pilha">${fotos.length ? fotos.slice(0, 3).map(f => `<img src="${mini(f)}" alt="">`).join('') : SX(IC)}</span><span class="al-tx"><b>Minhas fotos</b><small>${fotos.length ? plural(fotos.length, 'foto', 'fotos') : 'Guarde e edite as suas capturas'}</small></span><span class="al-vai" aria-hidden="true">${ARTE.sinal('›')}</span></button>`
    };
  };
})();
