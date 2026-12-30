(function () {
  'use strict';
  const $ = i => document.getElementById(i);
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ESC[c]);
  const norm = s => String(s ?? '').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[’‘`]/g, "'").replace(/[\u00a0\u202f]/g, ' ');
  const url = u => { try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x : null; } catch { return null; } };
  const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;

  const CATS = { carro: ['Carros', 'Carro'], moto: ['Motos', 'Moto'], barco: ['Barcos', 'Barco'], aviao: ['Aviões', 'Avião'], helicoptero: ['Helicópteros', 'Helicóptero'], outro: ['Outros', 'Outro'] };
  // tipo do carro, segundo o GTA Boss e, em poucos, outras fontes; sem fonte fica em "Não informado"
  const TIPOS_C = { esportivo: ['Esportivos', 'Esportivo'], super: ['Superesportivos', 'Superesportivo'], muscle: ['Muscle', 'Muscle'], '4x4': ['4x4', '4x4'], suv: ['SUVs', 'SUV'], picape: ['Picapes', 'Picape'], cupe: ['Cupês', 'Cupê'], seda: ['Sedãs', 'Sedã'], van: ['Vans', 'Van'], caminhao: ['Caminhões', 'Caminhão'], ni: ['Não informado', ''] };
  const CONF = { confirmado: [ARTE.sinal('✓'), 'Fontes concordam'], provavel: ['≈', 'Provável'], nao_verificado: ['?', 'Não verificado'] };
  // só define a ordem; a lista de regiões vem dos dados
  const ORDEM_REG = ['Vice City', 'Port Gellhorn', 'Ambrosia', 'Grassrivers', 'Leonida Keys', 'Mount Kalaga'];
  const SEM = '?'; // chave interna de "Região desconhecida"
  // nomes que viram rótulo no mapa se algum veículo com posição os citar
  const LUGARES = ['Capri', 'Watson Bay', 'Draper Island', 'Bobcat Key', 'Waning Sands', 'Belville', 'Hamlet', 'Grayson', 'Millport', 'Key Lento', 'Bonanza', 'Frogswater', 'Peacock Estates', 'Port Vice City', 'Balsero', 'Moreau', 'Mount Hailes', 'Buckskin Swamp', 'Starfish Island', 'Vespucci Island', 'Ocean Beach', 'Washington Beach', 'VCIA', 'La Perle', 'Little Cuba', 'Tequesta', 'Rockridge', 'Lago Leonida'];

  const D = window.DADOS;
  if (!D || !Array.isArray(D.veiculos)) {
    $('app').innerHTML = '<div class="erro"><p>Não foi possível abrir os dados dos veículos.</p><button type="button" class="bt forte">Tentar de novo</button></div>';
    $('app').querySelector('button').onclick = () => location.reload();
    return;
  }
  const num = n => typeof n === 'number' && Number.isFinite(n) && n > 0 ? n : null;
  const T = IDIOMA.t;
  const V = D.veiculos.map(original => {
    const v = IDIOMA.veiculo(original);
    const m = v.mapa && [v.mapa.x, v.mapa.y].every(n => Number.isFinite(n) && n >= 0 && n <= 100) ? v.mapa : null;
    return {
      ...v, id: String(v.id), categoria: Object.hasOwn(CATS, v.categoria) ? v.categoria : 'outro', confianca: Object.hasOwn(CONF, v.confianca) ? v.confianca : 'nao_verificado',
      reg: v.regiao || SEM, mapa: m, quad: OFICIAL.quadrado(v.grade),
      oficial: v.ponto_oficial && [v.ponto_oficial.x, v.ponto_oficial.y].every(n => Number.isFinite(n) && n >= 0 && n <= 100) ? v.ponto_oficial : null, exato: v.ponto_precisao === 'captura', tarde: /cap(?:[ií]tulo|\.) ?[345]/i.test([original.requisitos, original.como_obter].join(' ')), registro: num(v.preco_registro), venda: num(v.preco_venda_perfeito), compra: num(v.preco_compra),
      busca: norm([v.nome, v.local_nome, v.regiao, v.como_obter, v.colecao, ...(CATS[v.categoria] || CATS.outro), ...(v === original ? [] : [original.nome, original.local_nome, ...(CATS[v.categoria] || CATS.outro).map(T)])].join(' \n ')), nn: norm(v.nome),
      lugares: norm([v.local_nome, v.regiao, ...(v === original ? [] : [original.local_nome])].join('\n')), nomes: norm(v === original || v.nome === original.nome ? v.nome : v.nome + '\n' + original.nome)
    };
  });
  const BUSCA = Busca(V, v => ({ nome: v.nomes, lugar: v.lugares, tudo: v.busca })), procura = () => BUSCA.procura(norm(F.q));
  // posição no mapa que está na tela: no oficial, o ponto ou o quadrado da grade; no esquema, x/y
  const tem = v => E.modo === 'oficial' ? !!(v.oficial || v.quad) : !!v.mapa;
  const POR = new Map(V.map(v => [v.id, v]));
  const REGS = [...new Set(V.map(v => v.reg))].filter(r => r !== SEM).sort((a, b) => (ORDEM_REG.indexOf(a) + 1 || 99) - (ORDEM_REG.indexOf(b) + 1 || 99) || a.localeCompare(b, 'pt'));
  if (V.some(v => v.reg === SEM)) REGS.push(SEM);
  const nomeReg = r => r === SEM ? T('Região desconhecida') : r;

  /* ---- estado salvo ---- */
  // a busca vale ao recarregar ou trocar o idioma, não numa visita nova: some 5 min depois de a página sair da tela
  const RECENTE = 'garagem.busca';
  function buscaRecente() { try { const [t, ...q] = (sessionStorage.getItem(RECENTE) || '').split('|'); return Date.now() - t < 3e5 ? q.join('|').slice(0, 80) : ''; } catch { return ''; } }
  function guardaBusca() { try { if (F.q) sessionStorage.setItem(RECENTE, Date.now() + '|' + F.q); else sessionStorage.removeItem(RECENTE); } catch { /* sem acesso */ } }
  const CHAVE = 'garagem.v1', PADRAO = { cats: [], tipos: [], regs: [], status: 'todos', missao: 'todas', acesso: 'todos', alarme: 'todos', rastreador: 'todos', pos: 'todas', foto: 'todas', fav: false, ordem: 'regiao', q: '' };
  let salvo = null, semDisco = false;
  try { salvo = JSON.parse(localStorage.getItem(CHAVE)); } catch { /* sem acesso ou texto inválido */ }
  if (!salvo || typeof salvo !== 'object') salvo = {};
  const peguei = new Set(Array.isArray(salvo.peguei) ? salvo.peguei.filter(i => typeof i === 'string') : []);
  const F = { ...PADRAO }, soCarros = () => F.cats.length === 1 && F.cats[0] === 'carro'; // os tipos só valem com Carros escolhido
  {
    const s = salvo.filtros && typeof salvo.filtros === 'object' ? salvo.filtros : {}, um = (c, l) => { if (l.includes(s[c])) F[c] = s[c]; };
    if (Array.isArray(s.cats)) F.cats = s.cats.filter(c => Object.hasOwn(CATS, c));
    if (soCarros() && Array.isArray(s.tipos)) F.tipos = s.tipos.filter(c => Object.hasOwn(TIPOS_C, c));
    if (Array.isArray(s.regs)) F.regs = s.regs.filter(r => REGS.includes(r));
    um('status', ['todos', 'faltando', 'pegos']); um('missao', ['todas', 'necessaria', 'nao_precisa', 'desconhecido']);
    um('acesso', ['todos', 'destrancado', 'trancado', 'clonador', 'ni']); um('alarme', ['todos', 'sim', 'nao', 'ni']); um('rastreador', ['todos', 'nenhum', 'padrao', 'avancado', 'ni']);
    um('pos', ['todas', 'com', 'sem']); um('foto', ['todas', 'sem']); um('ordem', ['regiao', 'nome', 'venda-', 'venda+', 'registro-', 'registro+']);
    F.fav = s.fav === true; F.q = buscaRecente();
  }
  const temCartas = !!(window.Cartas && D.cartas && Array.isArray(D.cartas.cartas) && Array.isArray(D.cartas.colecoes));
  // atalhos do ícone instalado: ?aba=lista. Sai do endereço logo, para recarregar não voltar sempre a ela
  const pedida = (/[?&]aba=(mapa|lista|cartas|guia|segredos|armas)(?=&|$)/.exec(location.search) || [])[1], abaIni = pedida || salvo.aba, jaUsou = !!salvo.avisoVisto, comInicio = !!(window.Inicio && D.inicio && D.segredos) && Inicio.abre(pedida);
  if (pedida) try { history.replaceState(history.state, '', location.pathname + location.hash); } catch { /* sem histórico (iframe) */ }
  const E = {
    aba: comInicio ? 'inicio' : abaIni === 'lista' || (abaIni === 'cartas' && temCartas) || (abaIni === 'guia' && D.guia) || (abaIni === 'segredos' && D.segredos) || (abaIni === 'armas' && D.armas) || (abaIni === 'album' && temCartas) ? abaIni : 'mapa', avisoVisto: !!salvo.avisoVisto, spoiler: !!salvo.spoiler,
    marca: salvo.marca && Number.isFinite(salvo.marca.x) && Number.isFinite(salvo.marca.y) ? { x: salvo.marca.x, y: salvo.marca.y } : null, sel: null,
    base: ['oficial', 'esquema'].includes(salvo.base) ? salvo.base : V.some(v => v.quad || v.oficial) ? 'oficial' : 'esquema', modo: 'esquema',
    outro: salvo.outro && typeof salvo.outro === 'object' ? salvo.outro : {}, col: ['cartas', 'segredos', 'armas'].includes(salvo.col) ? salvo.col : 'cartas' // a parte da Coleção aberta por último
  };
  let ultima = ['lista', 'cartas', 'guia', 'segredos', 'armas', 'album'].includes(salvo.aba) && (salvo.aba !== 'cartas' && salvo.aba !== 'album' || temCartas) ? salvo.aba : 'mapa'; // a tela de entrada não conta como aba
  // vista e marcador valem por mapa: as coordenadas dos dois são diferentes
  const lugar = { esquema: { marca: E.marca, vista: salvo.vista }, oficial: { marca: E.outro.marca && Number.isFinite(E.outro.marca.x) && Number.isFinite(E.outro.marca.y) ? { x: E.outro.marca.x, y: E.outro.marca.y } : null, vista: E.outro.vista } };
  let mapa = null, pronto = false, tSalva = 0;
  // outra = o que o mapa mostra no lugar dos veículos (as cartas); força o mapa oficial, o único em que elas têm posição
  let outra = null;
  // muda = alteração a aplicar em "peguei". Antes de gravar, relê o que está salvo:
  // outra janela do app pode ter marcado algo nesse meio-tempo.
  function salva(muda) {
    const d = semDisco ? null : leProgresso();
    if (d) { peguei.clear(); d.forEach(i => peguei.add(i)); releMarcas(); } else if (!semDisco) GUARDA_ILEGIVEL(CHAVE);
    if (typeof muda === 'function') muda(peguei);
    if (!pronto) return;
    clearTimeout(tSalva); tSalva = 0; if (!outra) lugar[E.modo] = { marca: E.marca, vista: mapa.vista() };
    try {
      localStorage.setItem(CHAVE, JSON.stringify({ peguei: [...peguei], avisoVisto: E.avisoVisto, spoiler: E.spoiler, marca: lugar.esquema.marca, vista: lugar.esquema.vista, outro: lugar.oficial, base: E.base, aba: E.aba === 'inicio' ? ultima : E.aba, col: E.col, filtros: { ...F, q: '' } })); guardaBusca();
      for (const m in mexi) mexi[m] = false;
      semDisco = false; // voltou a gravar, com o que só estava na memória
    } catch {
      if (!semDisco) { semDisco = true; toast('O progresso não será salvo neste navegador.'); }
    }
  }
  // o marcador só é regravado pela janela que mexeu nele; as outras adotam o que está salvo
  const mexi = { esquema: false, oficial: false };
  function releMarcas() {
    let d = null, mudou = false; try { d = JSON.parse(localStorage.getItem(CHAVE)); } catch { return false; }
    const p = m => m && Number.isFinite(m.x) && Number.isFinite(m.y) ? { x: m.x, y: m.y } : null, novo = { esquema: p(d && d.marca), oficial: p(d && d.outro && d.outro.marca) };
    for (const m in novo) {
      const a = m === E.modo && mapa ? E.marca : lugar[m].marca, b = novo[m];
      if (mexi[m] || (a ? b && a.x === b.x && a.y === b.y : !b)) continue;
      mudou = true; lugar[m] = { ...lugar[m], marca: b };
      if (m === E.modo) { E.marca = b; if (mapa && !outra) mapa.marca(b); }
    }
    return mudou;
  }
  function leProgresso() {
    try { const d = JSON.parse(localStorage.getItem(CHAVE)); return d && Array.isArray(d.peguei) ? d.peguei.filter(i => typeof i === 'string') : null; } catch { return null; }
  }
  addEventListener('storage', e => { // outra janela gravou
    if (e.key !== CHAVE && e.key !== null) return;
    const d = e.key === null || !e.newValue ? [] : leProgresso();
    if (d && semDisco) peguei.forEach(i => { if (!d.includes(i)) d.push(i); }); // o que esta janela não conseguiu gravar continua na tela
    const marcou = d && releMarcas();
    if (!d || (d.length === peguei.size && d.every(i => peguei.has(i)) && !marcou)) return;
    peguei.clear(); d.forEach(i => peguei.add(i));
    tudo(); if (folha.open && topoFolha() && topoFolha().tipo !== 'sobre') desenhaFolha();
  });
  const salvaLogo = () => { clearTimeout(tSalva); tSalva = setTimeout(salva, 250); };
  addEventListener('pagehide', () => { if (tSalva) salva(); guardaBusca(); });

  /* ---- segurança: como se entra, alarme e rastreador, como no painel do WAiNK ---- */
  const SEGS = ['acesso', 'alarme', 'rastreador'], seg = v => v.seguranca || {};
  const SEG = {
    acesso: { t: 'Como abrir', d: 'M7.500 20a4.500 4.500 0 1 0 0-9 4.500 4.500 0 0 0 0 9zM10.700 12.300 19.500 3.500M15 8l3.500 3.500M17.500 5.500l3 3', destrancado: ['Destrancado', 'bom'], trancado: ['Trancado', 'medio'], clonador: ['Chave clonada', 'alto'] },
    alarme: { t: 'Alarme', d: 'M6 17v-6a6 6 0 0 1 12 0v6l1.500 2h-15zM10 21.500h4M12 5V2.500', nao: ['Sem alarme', 'bom'], desligado: ['Desligado', 'bom'], sim: ['Com alarme', 'medio'] },
    rastreador: { t: 'Rastreador', d: 'M12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM7.800 16.200a6 6 0 0 1 0-8.400M16.200 7.800a6 6 0 0 1 0 8.400M4.900 19.100a10 10 0 0 1 0-14.200M19.100 4.900a10 10 0 0 1 0 14.200', nenhum: ['Sem rastreador', 'bom'], padrao: ['Padrão', 'medio'], avancado: ['Avançado', 'alto'] }
  };
  const segIc = k => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${SEG[k].d}"/></svg>`;
  // na lista: só o que atrapalha, mais o rastreador, que sempre interessa
  function segLinha(v) {
    const s = seg(v), CURTO = { padrao: 'Rastreador padrão', avancado: 'Rastreador avançado', sim: 'Alarme' };
    const l = [['rastreador', s.rastreador], ['acesso', s.acesso === 'destrancado' ? null : s.acesso], ['alarme', s.alarme === 'sim' ? 'sim' : null]].filter(x => x[1]);
    return l.length ? `<span class="segl">${l.map(([k, c]) => `<span class="g-${SEG[k][c][1]}">${segIc(k)}<span>${CURTO[c] || SEG[k][c][0]}</span></span>`).join(' ')}</span>` : '';
  }
  function hSeg(v) {
    const s = seg(v), rodas = ['carro', 'moto'].includes(v.categoria), reg = rodas && v.registro != null, l = [];
    if (!v.seguranca) return '<h3>Segurança</h3><p class="ni">não informado</p>';
    if (s.acesso === 'trancado') l.push(rodas ? 'Trancado: quebre o vidro ou use o Slim Jim, que o Moses dá no capítulo 2. Depois faça a ligação direta.' : 'Trancado: é preciso abrir antes de ligar.');
    if (s.acesso === 'clonador') l.push('Chave clonada: só liga com o Key Cloner, o app que o Randy dá no capítulo 3.');
    if (s.alarme === 'sim' && v.categoria === 'carro') l.push(s.acesso === 'trancado' ? 'Alarme: toca se você quebrar o vidro. Com o Slim Jim, fica quieto.' : 'Alarme: toca se você quebrar o vidro.');
    if (s.rastreador === 'nenhum' && reg) l.push(s.acesso === 'clonador' || v.tarde ? 'Sem rastreador: dá para registrar com o Moses.' : 'Sem rastreador: dá para registrar com o Moses a partir do capítulo 2.'); // quem só aparece do capítulo 3 em diante não cita o 2
    if (s.rastreador === 'padrao') l.push('Rastreador padrão: se você ficar parado, a polícia acha.' + (reg ? ' Sai quando você registra em um Pay ’n’ Spray, a partir do capítulo 3.' : ''));
    if (s.rastreador === 'avancado') l.push('Rastreador avançado: se você andar devagar, a polícia acha. Vá rápido.' + (reg ? ' Só dá para registrar mais adiante, depois de um serviço do Randy.' : ''));
    return `<h3>Segurança</h3><dl class="segs">${SEGS.map(k => { const c = SEG[k][s[k]]; return `<div class="${c ? 'g-' + c[1] : 'g-ni'}">${segIc(k)}<dt>${SEG[k].t}</dt><dd>${c ? c[0].replace(/^(Sem|Com) .*/, (_, p) => p === 'Sem' ? 'Não tem' : 'Tem') : 'não informado'}</dd></div>`; }).join('')}</dl>
${l.length ? `<ul class="pontos">${l.map(x => `<li>${x}</li>`).join('')}</ul>` : ''}${s.guia ? `<p class="alerta neutro"><strong>Fontes divergem:</strong> ${`a tela do jogo mostra ${s.rastreador === 'nenhum' ? 'sem rastreador' : 'rastreador'}; o GTA Boss informa rastreador ${s.guia === 'padrao' ? 'padrão' : s.guia === 'avancado' ? 'avançado' : 'nenhum'}.`}</p>` : ''}
<p class="nota">${s.lido ? s.fonte ? 'Rastreador lido na tela do jogo; o resto, segundo o GTA Boss.' : 'Rastreador lido na tela do jogo.' : 'Segundo o GTA Boss.'} Vale para o veículo parado no local. No jogo, confira com o WAiNK.</p>`;
  }

  /* ---- favoritos ---- */
  const FAV = Favoritos({ semDisco: () => toast('O progresso não será salvo neste navegador.'), mudou: () => { desenhaFiltros(); guardadas.clear(); listaVelha = true; if (pronto) { desenhaLista(); desenhaPinos(); } if (cartas) cartas.desenha(); if (segredos && E.aba === 'segredos') segredos.desenha(); if (armas && E.aba === 'armas') armas.desenha(); if (folha.open) desenhaFolha(); } });
  const nFav = () => V.filter(v => FAV.tem(v.id)).length;
  // estrela no canto da foto: vazada = guardar, cheia = já é favorito
  const hEstrela = (id, n) => `<button type="button" class="fav" data-acao="fav" aria-pressed="${FAV.tem(id)}" aria-label="Favorito: ${n}">${FAV.ESTRELA}</button>`;
  function favorita(id) {
    const on = !FAV.tem(id), naFolha = folha.open && !larga.matches; FAV.poe(id, on); guardadas.delete(id);
    document.querySelectorAll('.fav').forEach(b => { const i = b.closest('[data-id]'); if (i && i.dataset.id === id) b.setAttribute('aria-pressed', on); });
    desenhaFiltros(); if (F.fav) desenhaLista(); desenhaPinos(); // a estrelinha do pino acompanha
    if (cartas && cartas.eh(id)) cartas.desenha();
    if (folha.open && topoFolha() && ['ficha', 'carta'].includes(topoFolha().tipo)) desenhaFolha();
    if (!on && F.fav && !naFolha && POR.has(id)) toast('Saiu dos favoritos', () => favorita(id), true);
  }

  /* ---- filtros ---- */
  function filtrados(menos, semFav) {
    const achados = norm(F.q).trim() ? procura().tem : null;
    return V.filter(v => (menos === 'cats' || !F.cats.length || F.cats.includes(v.categoria))
      && (menos === 'cats' || menos === 'tipos' || !F.tipos.length || (v.categoria === 'carro' && F.tipos.includes(v.tipo_carro || 'ni')))
      && (menos === 'regs' || !F.regs.length || F.regs.includes(v.reg))
      && (F.status === 'todos' || (F.status === 'pegos') === peguei.has(v.id))
      && (F.missao === 'todas' || (v.missao_status || 'desconhecido') === F.missao)
      && SEGS.every(k => F[k] === 'todos' || (k === 'alarme' && seg(v)[k] === 'desligado' ? 'nao' : seg(v)[k] || 'ni') === F[k])
      && (F.pos === 'todas' || (F.pos === 'com') === tem(v))
      && (F.foto === 'todas' || semFoto(v))
      && (semFav || !F.fav || FAV.tem(v.id))
      && (!achados || achados.has(v)));
  }
  const temFiltro = () => !!(F.q.trim() || F.cats.length || F.regs.length || F.status !== 'todos' || F.missao !== 'todas' || SEGS.some(k => F[k] !== 'todos') || F.pos !== 'todas' || F.fav);
  // busca sem resultado exato: o aviso vem antes dos parecidos
  const avisoPerto = () => norm(F.q).trim() && procura().perto ? `<p class="nota perto">Nada com “${esc(F.q.trim())}”. Você quis dizer:</p>` : '';
  const larga = matchMedia('(min-width: 900px)');
  // o cifrão segue o idioma: 6 750 $ em francês, $6,750 em inglês, $ 6.750 em português
  const NUM = new Intl.NumberFormat(IDIOMA.loc, { maximumFractionDigits: 0 }); // um só: criar outro a cada preço custa caro
  const cifra = n => { const x = NUM.format(n); return IDIOMA.id === 'fr' ? x + '\u00a0$' : (IDIOMA.id === 'en' ? '$' : '$ ') + x; };
  const preco = n => n == null ? '<span class="ni">não informado</span>' : `<b>${cifra(n)}</b>`;
  // "não se aplica" só quando a própria observação diz isso
  const pRegistro = v => v.registro == null && /não pode ser registrad/i.test(v.precos_obs || '') ? '<span class="ni">não se registra, segundo guias</span>' : preco(v.registro);
  const pVenda = v => v.venda == null && /nem vendid|não pode ser vendid/i.test(v.precos_obs || '') ? '<span class="ni">não se vende, segundo guias</span>' : preco(v.venda);
  const selo = c => `<span class="selo s-${c}"><span aria-hidden="true">${CONF[c][0]}</span> ${CONF[c][1]}</span>`;
  const local = v => v.local_nome ? semSpoiler(v.local_nome, v, E.spoiler || revelado === v.id) + (v.regiao && !norm(v.local_nome).includes(norm(v.regiao)) ? ' · ' + esc(v.regiao) : '') : 'Local desconhecido' + (v.regiao ? ' · ' + esc(v.regiao) : '');
  const sitio = u => u.hostname.replace(/^www\./, '');
  const GR = '-render-480.webp', fUrl = s => { const u = s && url(s); return u && !FOTOS.bloqueia(u) ? u : null; };
  // de onde vem a foto: a de estúdio (na ficha, a grande) e, se ela não abrir, a do lugar onde o veículo fica
  function fotosDe(v, grande) {
    const l = [], p = (u, credito, pagina) => { const x = fUrl(u); if (x) l.push({ u: x, credito, pagina }); };
    if (grande && v.foto_url && v.foto_url.endsWith(GR)) p(v.foto_url.replace(GR, '-render-1200.webp'), v.foto_credito, v.foto_pagina);
    p(v.foto_url, v.foto_credito, v.foto_pagina); if (v.foto_lugar) p(v.foto_lugar.url, v.foto_lugar.credito, v.foto_lugar.pagina);
    return l;
  }
  const abreFoto = f => !FOTOS.ruim(f.u.href) && !naoBaixada(f.u);
  const melhorFoto = (v, grande) => { const l = fotosDe(v, grande); return l.find(abreFoto) || l[0] || null; };
  const fotoUtil = (v, grande) => { const f = melhorFoto(v, grande); return f && f.u; };
  // sem internet só vale a que está salva; no arquivo avulso não há como salvar
  const naoBaixada = u => navigator.onLine === false && window.FOTOS_OFF && !FOTOS_OFF.tem(u.href);
  const fotoSite = (v, grande) => { const f = melhorFoto(v, grande); return f && abreFoto(f) ? f.u : null; };
  const semFoto = v => !FOTOS.minhas.has(v.id) && !fotoUtil(v);
  const faltaFoto = v => { const u = fotoUtil(v); return !u ? (v.foto_url ? 'foto indisponível' : 'sem foto') : naoBaixada(u) ? 'foto não baixada' : 'foto indisponível'; };
  // a foto da pessoa vem antes da do site; por baixo fica sempre a ilustração
  function foto(v, grande) {
    const m = FOTOS.minhas.get(v.id), u = !m && fotoSite(v, grande), alt = `alt="Foto de ${esc(v.nome)}" decoding="async"`;
    return ARTE.ilustra(v.categoria) + (m ? `<img class="ok" src="${m[grande ? 'g' : 'm']}" ${alt}>` : u ? `<img data-src="${esc(u.href)}" ${alt} referrerpolicy="no-referrer" data-foto>` : '')
      + `<span class="semfoto"${m || u ? ' hidden' : ''}>${faltaFoto(v)}</span>`;
  }
  // embaixo da foto: crédito com link, ou link para ver no site quando a foto não abre aqui
  const denovo = '<button type="button" class="link refoto" data-acao="refoto">Tentar de novo</button>';
  function credito(v, ficha) { const u = fotoUtil(v, ficha); return creditoTxt(v, ficha) + (u && !FOTOS.minhas.has(v.id) && FOTOS.ruim(u.href) && !naoBaixada(u) ? denovo : ''); }
  function creditoTxt(v, ficha) {
    if (FOTOS.minhas.has(v.id)) return `<span class="verfoto ni">Minha foto</span>`;
    const f = melhorFoto(v, ficha), p = f ? f.pagina && url(f.pagina) : v.foto_pagina && url(v.foto_pagina), u = f && abreFoto(f), nome = f && f.credito || (p ? sitio(p) : f && sitio(f.u));
    if (!p || (u && !ficha)) return u ? `<span class="verfoto ni" data-cred>Foto: ${esc(IDIOMA.pronto(nome))}</span>` : ''; // na lista só o nome; o link fica na ficha
    const ver = `Ver foto no ${sitio(p)}`;
    return `<a class="verfoto" href="${esc(p.href)}" target="_blank" rel="noopener noreferrer" data-ver="${esc(ver)}">${u ? `Foto: ${esc(nome)}` : esc(ver)}</a>`;
  }
  document.addEventListener('error', e => {
    const i = e.target;
    if (!i.matches || !i.matches('img[data-foto]')) return;
    const c = i.parentNode, s = c && c.querySelector('.semfoto'), l = c && c.parentNode.querySelector('.verfoto');
    const alvo = c && (c.closest('.col') || c.parentNode.querySelector('.credito'));
    const ln = i.closest('#linhas .item'); if (ln) guardadas.delete(ln.dataset.id);
    FOTOS.fim(i, false);
    const dono = i.closest('[data-id]') || (i.closest('.heroi') && pilha.length ? { dataset: topoFolha() } : null), v = dono && POR.get(dono.dataset.id), quadro = i.closest('.foto-lugar') ? null : v;
    if (quadro && navigator.onLine !== false && fotoSite(v, !!i.closest('.heroi'))) { // a de estúdio caiu: entra a seguinte
      const gr = !!i.closest('.heroi'), nova = document.createElement('div'); nova.innerHTML = foto(v, gr); const ni = nova.querySelector('img'), raiz = i.closest('#lista,#folha-c,#cartao,#inicio,#guia'), cr = alvo && alvo.querySelector('.verfoto');
      i.replaceWith(ni); if (cr) cr.outerHTML = creditoTxt(v, gr); if (raiz) FOTOS.observa(raiz); return;
    }
    if (i.closest('.foto-lugar')) { i.closest('.foto-lugar').remove(); return; }
    i.remove(); if (alvo && navigator.onLine !== false && !alvo.querySelector('.refoto')) alvo.insertAdjacentHTML('beforeend', denovo); if (s) { s.hidden = false; if (navigator.onLine === false && window.FOTOS_OFF) s.textContent = 'foto não baixada'; }
    if (l && l.dataset.ver) l.textContent = l.dataset.ver; else if (l && 'cred' in l.dataset) l.remove();
  }, true);
  addEventListener('offline', () => { desenhaLista(); if (cartas) cartas.desenha(); if (folha.open) desenhaFolha(); });
  addEventListener('online', () => { FOTOS.esquece(); desenhaLista(); if (cartas) cartas.desenha(); if (folha.open) desenhaFolha(); });

  // "perfeito" só quando a fonte afirma que o valor é do veículo sem danos
  const perfeito = v => /sem danos|(estado|condiç[ãa]o) perfeit|perfeit[oa] (estado|condiç)|intact[oa]/i.test(v.precos_obs || '') && !/não (declara|informa|diz) o estado/i.test(v.precos_obs);
  // lido no painel de escaneamento, onde o veículo aparece: não é o valor em estado perfeito
  const lido = v => /Valor lido na tela do jogo/i.test(v.precos_obs || '');
  const guia = v => { const m = /Guia informa venda de \$ ?(\d{1,3}(?:\.\d{3})+|\d+)(?=\.?(?:\s|$))/.exec(v.precos_obs || ''); return m ? +m[1].replace(/\./g, '') : null; };
  const rVenda = v => v.venda == null ? 'Venda' : lido(v) ? 'Venda (tela do jogo)' : perfeito(v) ? 'Venda (perfeito)' : 'Venda';
  const nVenda = v => v.venda == null ? '' : lido(v) ? (guia(v) ? `guia: ${preco(guia(v))}` : '') : perfeito(v) ? '' : 'estado não informado pela fonte', nGuia = v => /^guia/.test(nVenda(v));

  const PINO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.500s7-6.700 7-12a7 7 0 0 0-14 0c0 5.300 7 12 7 12zM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z"/></svg>';
  let semReg = false;
  function linha(v) {
    const p = peguei.has(v.id), n = esc(v.nome), fim = ' · ' + esc(v.regiao || ''); let onde = local(v);
    if (semReg && v.regiao && onde.endsWith(fim)) onde = onde.slice(0, -fim.length);
    return `<li class="item${p ? ' pego' : ''}" data-id="${esc(v.id)}">
<div class="col"><button type="button" class="mini" data-acao="ficha" tabindex="-1" aria-hidden="true">${foto(v)}</button>${hEstrela(v.id, n)}${credito(v)}</div>
<button type="button" class="corpo" data-acao="ficha"><span class="tx"><span class="nome">${n}</span><span class="loc"><span class="so-leitor">${CATS[v.categoria][1]}</span> ${onde}</span>
<span class="precos"><span><em>Registro</em> ${pRegistro(v)}</span><span><em>${rVenda(v)}</em> ${pVenda(v)}${nVenda(v) ? (/^guia/.test(nVenda(v)) ? ` <small>${nVenda(v)}</small>` : `<i class="ast" aria-hidden="true"></i> <small class="so-leitor">${nVenda(v)}</small>`) : ''}</span></span></span></button>
<label class="ck"><input type="checkbox" data-pego ${p ? 'checked' : ''} aria-label="Peguei: ${n}"></label>
<div class="pe"><span class="sinais">${segLinha(v)}${v.missao_status === 'necessaria' ? '<span class="selo s-missao">Missão</span>' : ''}${perde(v) ? '<span class="selo s-perde">Dá para perder</span>' : ''}${tem(v) ? '' : `<span class="ni">${v.local_nome ? 'Sem pino no mapa' : 'Local desconhecido'}</span>`}</span>${tem(v) ? `<button type="button" class="ir" data-acao="ver" aria-label="Ver no mapa: ${n}">${PINO}</button>` : ''}</div></li>`;
  }
  const porNome = (a, b) => a.nn < b.nn ? -1 : a.nn > b.nn ? 1 : 0;
  function ordena(l) {
    const m = /^(venda|registro)([+-])$/.exec(F.ordem);
    return l.sort(!m ? porNome : (a, b) => {
      const x = a[m[1]], y = b[m[1]];
      return x == null || y == null ? (x == null) - (y == null) || porNome(a, b) : (m[2] === '-' ? y - x : x - y) || porNome(a, b);
    });
  }
  const acha = (raiz, id) => [...raiz.querySelectorAll('.item')].find(e => e.dataset.id === id);
  // as linhas que não mudaram ficam onde estão: nada é refeito, retraduzido nem perde a foto
  const guardadas = new Map(), blocos = new Map(); // id -> { h, e }. Quem mexe direto na linha apaga a entrada dela
  const filhosDe = h => { const t = document.createElement('template'); t.innerHTML = h; return [...t.content.children]; };
  function poeFilhos(pai, quer) {
    const fica = new Set(quer); for (const e of [...pai.childNodes]) if (!fica.has(e)) e.remove();
    let c = pai.firstChild; for (const e of quer) if (e === c) c = c.nextSibling; else { e.classList.remove('real'); e.querySelectorAll('.real').forEach(x => x.classList.remove('real')); pai.insertBefore(e, c); }
  }
  const bloco = (k, h) => { const b = blocos.get(k); if (b && b.h === h) return b.e; const e = filhosDe(h)[0]; blocos.set(k, { h, e }); return e; };
  // a faixa de apoio entra depois do sexto veículo; com menos que isso, fica no fim da lista
  const liApoio = document.createElement('li'); liApoio.className = 'li-doa'; liApoio.append(document.querySelector('#lista>.doa').cloneNode(true)); let apoioEm = -1;
  function itens(k, l) {
    const hs = l.map(linha), nv = l.map((v, i) => i).filter(i => { const g = guardadas.get(l[i].id); return !g || g.h !== hs[i]; });
    if (nv.length) filhosDe(nv.map(i => hs[i]).join('')).forEach((e, j) => guardadas.set(l[nv[j]].id, { h: hs[nv[j]], e }));
    const u = bloco('u' + k, '<ul class="itens"></ul>'); const es = l.map(v => guardadas.get(v.id).e); if (apoioEm >= 0 && apoioEm < l.length) es.splice(apoioEm + 1, 0, liApoio); apoioEm -= l.length; poeFilhos(u, es); return u;
  }
  /* linha que acaba de entrar só é calculada perto da tela (fim de numeros.css), e a lista abre logo.
     As outras viram "real" poucas por vez, com a página parada: assim o leitor de tela alcança todas e a rolagem fica exata */
  let tReal = 0, rolou = 0;
  const completa = window.CSS && CSS.supports && CSS.supports('content-visibility', 'auto') ? () => { if (!tReal) tReal = setTimeout(maisReais, 60); } : () => { };
  function maisReais() {
    const L = $('lista'), l = L.clientWidth ? [...$('linhas').querySelectorAll('.item:not(.real)')].slice(0, 12) : [];
    if (!l.length) { tReal = 0; return; }
    if (performance.now() - rolou < 150) { tReal = setTimeout(maisReais, 150); return; }
    // se crescer algo acima do que está à vista, a página acompanha; onde o navegador já faz isso, a diferença é zero
    const y = L.scrollTop > 0 && L.getBoundingClientRect().top, vista = y !== false && [...$('linhas').querySelectorAll('.item')].find(e => e.getBoundingClientRect().bottom > y), antes = vista && vista.getBoundingClientRect().top;
    l.forEach(e => e.classList.add('real'));
    if (vista) { const d = vista.getBoundingClientRect().top - antes; if (Math.abs(d) >= 1) L.scrollTop += d; }
    tReal = setTimeout(maisReais, 40);
  }
  $('lista').addEventListener('scroll', () => { rolou = performance.now(); }, { passive: true });
  if (window.ResizeObserver) new ResizeObserver(completa).observe($('linhas')); // quando a lista volta a aparecer
  let listaVelha = true;
  // só a busca está em uso: a tela vazia culpa o texto digitado, não os filtros
  const soBusca = () => !!F.q.trim() && Object.keys(PADRAO).every(k => k === 'q' || k === 'ordem' || (Array.isArray(F[k]) ? !F[k].length : F[k] === PADRAO[k]));
  const semNada = () => soBusca() ? IDIOMA.pronto(T('Nenhum resultado para “{}”.').replace('{}', () => F.q.trim())) : F.fav && !nFav() ? 'Nenhum veículo favorito ainda.' : 'Nada por aqui com esses filtros.', rLimpa = () => soBusca() ? 'Limpar busca' : 'Limpar filtros';
  const poeLista = () => { if (listaVelha && pronto) desenhaLista(); };
  function desenhaLista() {
    const l = ordena(filtrados()), alvo = $('linhas');
    // com busca ou filtro, os resultados vêm logo no alto; o filtro sem foto se desliga no cartão de progresso
    $('lista').classList.toggle('filtrando', F.foto !== 'sem' && temFiltro());
    const foco = alvo.contains(document.activeElement) ? document.activeElement : null;
    const fid = foco && foco.closest('.item'), idx = fid ? [...alvo.querySelectorAll('.item')].indexOf(fid) : -1;
    $('n-lista').textContent = plural(l.length, 'veículo', 'veículos');
    $('contagem').textContent = plural(l.length, 'veículo encontrado', 'veículos encontrados');
    // no celular, a lista só é montada quando alguém a abre: o mapa aparece bem mais rápido
    listaVelha = !(E.aba === 'lista' || (E.aba === 'mapa' && larga.matches));
    if (listaVelha) return;
    semReg = F.ordem === 'regiao'; // a região já é o título do grupo
    apoioEm = l.length > 6 ? 5 : -1; $('lista').classList.toggle('com-doa', apoioEm > 0);
    const b = [];
    if (!l.length) {
      const nada = F.status === 'pegos' && !V.some(v => peguei.has(v.id)), cheio = F.status === 'faltando' && V.every(v => peguei.has(v.id));
      b.push(bloco('nada', `<div class="nada"><span class="nada-i${cheio ? ' cheio' : ''}" aria-hidden="true">${cheio && conq ? conq.trofeu() : ARTE.icone(F.cats[0] || 'carro')}</span><strong>${nada ? 'Você ainda não marcou nenhum veículo.' : cheio ? 'Garagem completa!' : esc(semNada())}</strong>${nada ? '<p>Marque os que você já tem e eles aparecem aqui.</p>' : F.fav && !nFav() ? '<p>Toque na estrela de um veículo para guardar aqui.</p>' : ''}<button type="button" class="bt forte" data-acao="limpar">${rLimpa()}</button></div>`));
    } else if (F.ordem === 'regiao') {
      for (const r of REGS) { const g = l.filter(v => v.reg === r); if (g.length) b.push(bloco('h' + r, `<h2 class="grupo">${esc(nomeReg(r))} <span>${g.length}</span></h2>`), itens(r, g)); }
    } else {
      const m = /^(venda|registro)/.exec(F.ordem);
      if (m) { const s = l.filter(v => v[m[1]] == null).length; if (s) b.push(bloco('nota', `<p class="nota">${s} de ${l.length} sem preço de ${m[1]} informado; ficam no fim.</p>`)); }
      b.push(itens('', l));
    }
    semReg = false;
    if (l.length && avisoPerto()) b.unshift(bloco('perto', avisoPerto()));
    poeFilhos(alvo, b); FOTOS.observa($('lista')); completa();
    $('lista').classList.toggle('por-reg', !!b[0] && b[0].matches('.grupo')); // no celular, a ordem divide a linha com o primeiro título
    if (foco && document.activeElement !== foco) {
      const its = alvo.querySelectorAll('.item'), it = (fid && acha(alvo, fid.dataset.id)) || its[Math.min(idx, its.length - 1)];
      ((foco.isConnected && foco) || (it && it.querySelector('input')) || alvo.querySelector('.nada .bt') || $('n-lista')).focus({ preventScroll: true });
    }
  }
  // no celular os filtros ficam atrás de um botão: ele diz quantos estão ligados ali; no mapa, também os tipos e os favoritos
  let nFiltros = 0;
  function contaFiltros(n = nFiltros) {
    nFiltros = n; const t = n + (E.aba === 'mapa' ? F.fav + (F.cats.length > 0) + (F.tipos.length > 0) : 0), bf = $('b-filtros');
    bf.setAttribute('aria-label', t ? `Filtros, ${t} em uso` : 'Filtros'); bf.lastElementChild.textContent = t || '';
  }
  function desenhaProgresso() {
    const n = V.filter(v => peguei.has(v.id)).length;
    $('prog-topo').innerHTML = E.aba === 'cartas' ? cartas.topo() : E.aba === 'guia' ? roteiro.topo() : E.aba === 'segredos' ? segredos.topo() : E.aba === 'armas' ? armas.topo() : E.aba === 'album' ? cartas.topo() : `<span aria-hidden="true">${ARTE.sinal('✓')} ${n}/${V.length}</span><span class="so-leitor">${n} de ${V.length} veículos pegos</span>`;
    $('progresso').innerHTML = `<div class="pt"><strong>${n === V.length ? 'Garagem completa!' : `<span class="pg" aria-hidden="true"><small>Pegos</small> <span>${n}/${V.length}</span></span><span class="so-leitor">${n} de ${V.length} pegos</span>`}</strong><button type="button" class="link" data-acao="zerar" ${n ? '' : 'disabled'}>Zerar progresso</button></div>
<progress max="${V.length}" value="${n}" aria-label="Progresso total"></progress>
${V.some(semFoto) || F.foto === 'sem' ? `<button type="button" class="link" data-acao="semfoto" aria-pressed="${F.foto === 'sem'}">${F.foto === 'sem' ? 'Mostrar todos de novo' : `${plural(V.filter(semFoto).length, 'veículo', 'veículos')} sem foto: ver quais`}</button>` : ''}<div data-fotos-off></div>
<ul>${Object.keys(CATS).map(c => { const t = V.filter(v => v.categoria === c), k = t.filter(v => peguei.has(v.id)).length; return t.length ? `<li class="cor-${c}"><span>${ARTE.icone(c)}<em>${CATS[c][0]}</em></span><span><em>${k} de ${t.length}</em></span><progress max="${t.length}" value="${k}" aria-label="${CATS[c][0]}"></progress></li>` : ''; }).join('')}</ul>`;
    $('progresso').classList.toggle('cheio', n === V.length);
    if (window.FOTOS_OFF) FOTOS_OFF.desenha();
    if (conq) document.querySelectorAll('.cq-bt').forEach(b => { b.innerHTML = conq.botao(); });
  }
  function desenhaFiltros() {
    const b = filtrados('cats'), foco = document.activeElement && document.activeElement.dataset.cat, favs = nFav(), temFav = favs > 0 || F.fav;
    const pegos = c => { const l = V.filter(v => !c || v.categoria === c); return [l.filter(v => peguei.has(v.id)).length, l.length]; };
    const dica = c => { const [n, t] = pegos(c); return `title="${n} de ${t} pegos"`; }, barra = c => { const [n, t] = pegos(c); return `<progress aria-hidden="true"${c ? ` class="cor-${c}"` : ''} max="${t || 1}" value="${n}"></progress>`; };
    $('chips').innerHTML = `<button type="button" class="chip" data-cat="" aria-pressed="${!F.cats.length && !F.fav}" ${dica('')}><span class="cn">Todos</span> <b>${F.fav ? filtrados('cats', true).length : b.length}</b>${barra('')}</button>` + (temFav ? `<button type="button" class="chip chip-fav" data-cat="*" aria-pressed="${F.fav}"><span class="est">${FAV.ESTRELA}</span><span class="cn">Favoritos</span> <b>${favs}</b></button>` : '') + Object.keys(CATS).map(c => {
      const n = b.filter(v => v.categoria === c).length, on = F.cats.includes(c);
      return `<button type="button" class="chip" data-cat="${c}" aria-pressed="${on}" ${n || on ? '' : 'disabled'} ${dica(c)}><span class="cor-${c}">${ARTE.icone(c)}</span><span class="cn">${CATS[c][0]}</span> <b>${n}</b>${barra(c)}</button>`;
    }).join('');
    { // tipos de carro: aparecem quando só Carros está escolhido
      const e = $('tipos-c'), at = e.contains(document.activeElement) ? document.activeElement.dataset.tipo : null, m = soCarros() ? filtrados('tipos') : [], era = e.hidden, bt = (c, n, q, on) => `<button type="button" class="chip" data-tipo="${c}" aria-pressed="${on}"${q || on ? '' : ' disabled'}><span class="cn">${n}</span> <b>${q}</b></button>`;
      e.hidden = !soCarros(); if (era !== e.hidden) e.scrollLeft = 0;
      e.innerHTML = e.hidden ? '' : bt('', 'Todos', m.length, !F.tipos.length) + Object.keys(TIPOS_C).filter(c => V.some(v => v.categoria === 'carro' && (v.tipo_carro || 'ni') === c)).map(c => bt(c, TIPOS_C[c][0], m.filter(v => (v.tipo_carro || 'ni') === c).length, F.tipos.includes(c))).join('');
      if (at != null) { const x = e.querySelector(`[data-tipo="${at}"]`); if (x) x.focus({ preventScroll: true }); }
      if (era !== e.hidden) acerta();
    }
    if (foco != null) { const e = $('chips').querySelector(`[data-cat="${foco}"]`); if (e) e.focus({ preventScroll: true }); }
    $('seg').querySelectorAll('button').forEach(e => e.setAttribute('aria-pressed', e.dataset.status === F.status));
    const r = F.regs.length;
    $('b-regiao').textContent = r === 1 ? (F.regs[0] === SEM ? 'Desconhecida' : F.regs[0]) : r ? `${r} regiões` : 'Região';
    $('b-regiao').setAttribute('aria-label', r ? 'Região: ' + F.regs.map(nomeReg).join(', ') : 'Região: todas');
    $('b-regiao').classList.toggle('on', r > 0);
    const m = (F.missao !== 'todas') + SEGS.filter(k => F[k] !== 'todos').length + (F.pos !== 'todas') + (F.foto !== 'todas');
    $('b-mais').textContent = m ? `Mais (${m})` : 'Mais'; $('b-mais').classList.toggle('on', m > 0);
    $('b-mais').setAttribute('aria-label', 'Mais filtros: missão, segurança, posição e foto' + (m ? `, ${m} em uso` : ''));
    contaFiltros((F.status !== 'todos') + (r > 0) + m); $('ordem').value = F.ordem;
    if ($('q').value !== F.q) $('q').value = F.q;
    $('q-limpar').hidden = !F.q;
    if (painel) desenhaPainel();
  }

  /* ---- painel de região / missão ---- */
  let painel = null;
  function desenhaPainel() {
    const p = $('painel'), st = p.scrollTop, fa = document.activeElement, fc = p.contains(fa) ? fa.dataset.f : null, limpa = temFiltro() || F.foto !== 'todas' ? '<button type="button" class="link" data-acao="limpar" data-f="l">Limpar</button>' : '';
    if (painel === 'regiao') {
      const b = filtrados('regs');
      p.innerHTML = `<div class="pcab"><h2>Região</h2>${limpa}<button type="button" class="xis" data-f="x" aria-label="Fechar painel">${ARTE.sinal('×')}</button></div>
<label class="op"><input type="checkbox" data-reg="" data-f="r" ${F.regs.length ? '' : 'checked'}> <span>Todas</span><b>${b.length}</b></label>
${REGS.map((r, i) => `<label class="op"><input type="checkbox" data-reg="${esc(r)}" data-f="r${i}" ${F.regs.includes(r) ? 'checked' : ''}> <span>${esc(nomeReg(r))}</span><b>${b.filter(v => v.reg === r).length}</b></label>`).join('')}
${REGS.includes(SEM) ? '<p class="nota">Região desconhecida: não deu para saber a região pelas fontes. Alguns têm pino aproximado; os outros aparecem só em Veículos.</p>' : ''}`;
    } else {
      const g = (t, c, o) => `<fieldset><legend>${t}</legend>${o.map(([v, n]) => `<label class="op"><input type="radio" name="${c}" value="${v}" data-f="${c + v}" ${F[c] === v ? 'checked' : ''}> <span>${n}</span></label>`).join('')}</fieldset>`;
      p.innerHTML = `<div class="pcab"><h2>Mais filtros</h2>${limpa}<button type="button" class="xis" data-f="x" aria-label="Fechar painel">${ARTE.sinal('×')}</button></div>`
        + g('Missão', 'missao', [['todas', 'Todas'], ['necessaria', 'Precisa de missão'], ['nao_precisa', 'Não precisa de missão'], ['desconhecido', 'Não informado']])
        + g('Como abrir', 'acesso', [['todos', 'Todos'], ['destrancado', 'Destrancado'], ['trancado', 'Trancado'], ['clonador', 'Chave clonada'], ['ni', 'Não informado']])
        + g('Alarme', 'alarme', [['todos', 'Todos'], ['nao', 'Sem alarme'], ['sim', 'Com alarme'], ['ni', 'Não informado']])
        + g('Rastreador', 'rastreador', [['todos', 'Todos'], ['nenhum', 'Sem rastreador'], ['padrao', 'Padrão'], ['avancado', 'Avançado'], ['ni', 'Não informado']])
        + g('Posição no mapa', 'pos', [['todas', 'Todas'], ['com', 'Com pino'], ['sem', 'Sem posição']])
        + g('Foto', 'foto', [['todas', 'Todas'], ['sem', 'Sem foto']]);
    }
    const q = filtrados().length;
    p.insertAdjacentHTML('beforeend', `<div class="ppe"><button type="button" class="bt grande forte" data-f="ok"${q ? '' : ' disabled'}>${q ? `Ver ${plural(q, 'veículo', 'veículos')}` : 'Nenhum veículo com esses filtros'}</button></div>`);
    p.scrollTop = st;
    if (fc) { const e = p.querySelector(`[data-f="${fc}"]`); if (e) e.focus({ preventScroll: true }); }
  }
  function abrePainel(q, volta) {
    const ant = painel;
    painel = q === painel ? null : q;
    $('painel').hidden = !painel; $('painel').scrollTop = 0;
    $('b-regiao').setAttribute('aria-expanded', painel === 'regiao'); $('b-mais').setAttribute('aria-expanded', painel === 'mais');
    if (painel) { legenda(false); desenhaPainel(); $('painel').querySelector('input').focus({ preventScroll: true }); }
    else if (volta && ant) $(ant === 'regiao' ? 'b-regiao' : 'b-mais').focus({ preventScroll: true });
    acerta();
  }
  const fechaPainel = v => painel && abrePainel(painel, v);
  $('b-filtros').onclick = () => { const b = $('app').classList.toggle('f-abre'); $('b-filtros').setAttribute('aria-expanded', b); sugere(false); if (!b) fechaPainel(); };
  $('b-regiao').onclick = () => abrePainel('regiao', true);
  $('b-mais').onclick = () => abrePainel('mais', true);
  $('painel').addEventListener('click', e => { if (e.target.closest('[data-f="x"],[data-f="ok"]')) fechaPainel(true); });
  $('filtros').addEventListener('click', e => { if (e.target.id === 'filtros') fechaPainel(true); }); // fundo escuro do celular: fecha no clique, para o toque não passar ao que está atrás
  $('painel').addEventListener('change', e => {
    const r = e.target.dataset.reg;
    if (r != null) {
      F.regs = r === '' ? [] : F.regs.includes(r) ? F.regs.filter(x => x !== r) : [...F.regs, r];
      mudou(true);
    } else { F[e.target.name] = e.target.value; mudou(); }
  });
  document.addEventListener('pointerdown', e => {
    if (painel && e.target.id !== 'filtros' && !e.target.closest('#painel,#b-regiao,#b-mais')) fechaPainel();
    if (!e.target.closest('.busca')) sugere(false);
    if (!e.target.closest('#legenda,#z-legenda')) legenda(false);
  });
  // o teclado saiu de um painel aberto: ele fecha, para não cobrir o que recebeu o foco
  document.addEventListener('focusin', e => {
    if (painel && !e.target.closest('#painel,#b-regiao,#b-mais')) fechaPainel();
    if (!$('sugestoes').hidden && !e.target.closest('.busca')) sugere(false);
    if (!$('legenda').hidden && !e.target.closest('#legenda,#z-legenda')) legenda(false);
  });

  /* ---- mapa ---- */
  const pontoOf = v => v.oficial ? { id: v.id, x: v.oficial.x * 10, y: v.oficial.y / 100 * OFICIAL.ALTURA, r: 20, exato: v.exato } : { id: v.id, x: (v.quad.x0 + v.quad.x1) / 2, y: (v.quad.y0 + v.quad.y1) / 2, q: v.quad };
  const RAIO = { quadrado: 62, area: 95 };
  const ponto = v => E.modo === 'oficial' ? pontoOf(v) : ({ id: v.id, x: v.mapa.x * 10, y: v.mapa.y * 10, r: RAIO[v.mapa_precisao] || 80 });
  const rotulo = v => `${v.nome}, ${T(CATS[v.categoria][1])}, ${oculta(v.local_nome, v, E.spoiler) || T('local desconhecido')}, ${T(CONF[v.confianca][1])}${peguei.has(v.id) ? ', ' + T('já peguei') : ''}`;
  const aberta = q => { const e = $('legenda').querySelector(q); return e && e.open ? ' open' : ''; };
  const legendaH = () => `<div class="pcab"><h2>Camadas</h2><button type="button" class="xis" id="leg-x" aria-label="Fechar">${ARTE.sinal('×')}</button></div><div class="seg largo" role="group" aria-label="Mapa de fundo">${[['oficial', 'Mapa oficial'], ['esquema', 'Esquema']].map(([b, n]) => `<button type="button" data-base="${b}" aria-pressed="${E.base === b}">${n}</button>`).join('')}</div><div class="leg-ac">${[['z-cheia', 'Tela cheia'], ['z-marca', 'Meu marcador']].map(([i, n]) => `<button type="button" data-leva="${i}" aria-pressed="${$(i).getAttribute('aria-pressed')}">${$(i).innerHTML}<span>${n}</span></button>`).join('')}</div>
${E.base === 'oficial' ? `<details class="leg-mapa"${aberta('.leg-mapa')}><summary>Alta resolução e offline</summary>` + (HD.tem() ? '' : arquivo ? '<p>Usando o seu arquivo, guardado só neste aparelho.</p><button type="button" class="bt" id="arq-tira">Remover meu arquivo</button>'
    : `<p>A imagem vem do site da Rockstar Games${window.MAPA_OFF ? '.</p><div id="mapa-off"></div><p>Você também pode usar uma cópia sua:</p>' : ' e precisa de internet. Se você baixou o mapa de lá, use o seu arquivo: funciona offline.</p>'}<button type="button" class="bt" id="arq-abre">Usar meu arquivo do mapa</button>`) + '<div id="mapa-hd"></div><p id="arq-msg" class="msg" role="status"></p></details>' : ''}
<details class="leg-pinos"${aberta('.leg-pinos')}><summary>Como ler os pinos</summary><ul>${Object.keys(CATS).map(c => `<li><i class="lg cor-${c}">${ARTE.icone(c)}</i>${CATS[c][0]}</li>`).join('')}</ul>
<ul><li><i class="lg b-confirmado"></i>Borda cheia: fontes concordam</li><li><i class="lg b-provavel"></i>Tracejada: provável</li><li><i class="lg b-nao_verificado"></i>Pontilhada: não verificado</li><li><i class="lg feito">${ARTE.sinal('✓')}</i>Já peguei</li><li><i class="lg lg-fav">${FAV.ESTRELA}</i>Favorito</li><li><i class="lg num">12</i>Vários veículos juntos</li><li><i class="lg bandeira">${ARTE.sinal('⚑')}</i>Meu marcador</li></ul>
<p>${E.modo === 'oficial' ? 'A maioria dos pinos foi medida em capturas do mapa do jogo. Os outros são aproximados, e a ficha avisa. Quando só se sabe o quadrado, ele aparece contornado e os pinos ficam em fileiras dentro dele, sem indicar o ponto exato. Ao filtrar por região, ficam claros os quadrados dela; a divisão em regiões é nossa.' : 'Toda posição é aproximada: os guias só dão um quadrado ou uma área. O desenho é nosso e não segue o mapa do jogo.'}</p></details>`;
  // no celular a busca e os filtros ficam por cima do mapa: onde ele começa a aparecer
  const chao = () => $('tela').getBoundingClientRect().bottom - $('cartao').parentNode.getBoundingClientRect().bottom; // quanto a barra de baixo toma do mapa
  const fim = e => e.offsetTop + e.offsetHeight - $('mapa').offsetTop, topoLivre = () => Math.max(fim($('q').parentNode), fim($('filtros')));
  function iniciaMapa() {
    mapa = Mapa({
      margens(pino) {
        IDIOMA.passa(); // mede já com os textos traduzidos
        if (solo()) return { t: emCamada() ? topoLivre() + 8 : 64, r: larga.matches && folha.open ? folha.offsetWidth : 14, b: $('cartao').offsetHeight + 40 + chao(), l: 14 };
        if (!larga.matches) {
          const a = $('aviso'), baixa = innerHeight <= 640;
          if (!a.hidden && innerHeight <= 520) return { t: 8, r: a.offsetWidth + 20, b: 8, l: 170 };
          if (!a.hidden) return { t: Math.max(0, topoLivre()) + (baixa ? 10 : 24), r: 10, b: $('tela').getBoundingClientRect().bottom - a.getBoundingClientRect().top + 8, l: 10 };
          const k = $('cartao'); // pino: entre o fim dos filtros e o alto do cartão, contando a altura do desenho
          if (pino === true && !k.hidden && innerHeight <= 520 && innerWidth >= 600) return { t: topoLivre() + 58, r: 10, b: 24, l: k.offsetWidth + 20 }; // deitado: o cartão fica à esquerda
          if (pino === true && !k.hidden && innerHeight > 520) return { t: topoLivre() + 66, r: 56, b: $('tela').getBoundingClientRect().bottom - k.getBoundingClientRect().top, l: 4 };
          const fixo = $('camadas-m'), base = fixo.offsetHeight ? fim($('filtros')) - $('filtros').offsetHeight + fixo.offsetTop + fixo.offsetHeight : fim($('filtros')); // tipos e filtros abertos não mudam o zoom
          return { t: (pino === 'zoom' ? base : topoLivre()) + 2, r: innerHeight <= 520 ? 4 : 56, b: chao() + (innerHeight <= 520 ? 0 : 38), l: 4 };
        }
        return { t: 14, r: folha.open ? folha.offsetWidth : 14, b: E.modo === 'oficial' ? 92 : 66, l: 14 };
      },
      imagem: estadoImagem,
      quadrosDe: rs => { const m = new Map(); for (const v of V) if (v.quad && rs.includes(v.reg)) m.set(v.quad.g, v.quad); return [...m.values()]; },
      mudouVista() { salvaLogo(); veFora(150); },
      pino(p) { if (outra) return outra.pino(p); const v = POR.get(p.id), f = peguei.has(v.id); return FAV.pino({ cls: `cor-${v.categoria} b-${v.confianca}${f ? ' feito' : ''}`, html: f ? `<i>${ARTE.sinal('✓')}</i>` : `<i>${ARTE.icone(v.categoria)}</i>`, rot: rotulo(v), acao: () => { if (larga.matches) { seleciona(v); abreFicha(v.id); } else { if (innerHeight <= 640 && $('app').classList.contains('f-abre')) $('b-filtros').click(); /* tela baixa: a segunda fileira dá lugar ao pino */ tocado = v.id; seleciona(v); mapa.focaPino(ponto(v)); } } }, v.id); }, // no celular o toque mostra o cartão; no pino já escolhido, abre a ficha
      pinoSel(p) { if (outra) return outra.pinoSel(p); const v = POR.get(p.id); return FAV.pino({ cls: `sel cor-${v.categoria}`, html: `<i>${ARTE.icone(v.categoria)}</i>`, rot: 'Selecionado: ' + rotulo(v), acao: () => abreFicha(v.id) }, v.id); },
      grupo(ids) {
        if (outra) return outra.grupo(ids);
        const vs = ids.map(i => POR.get(i)), n = vs.filter(v => peguei.has(v.id)).length, t = vs.length, ps = [];
        let a = 0;
        for (const c of Object.keys(CATS)) { const q = vs.filter(v => v.categoria === c).length; if (q) ps.push(`var(--${c}) ${a / t * 360}deg ${(a += q) / t * 360}deg`); }
        return FAV.pino({ cls: 'junto' + (t > 99 ? ' tres' : '') + (n === t ? ' feito' : ''), html: `<i>${t}</i>`, anel: `conic-gradient(${ps.join()})`, rot: `${t} veículos próximos, ${plural(n, 'já pego', 'já pegos')}` }, ...ids);
      },
      marca: () => ({ cls: 'bandeira', html: `<i>${ARTE.sinal('⚑')}</i>`, rot: 'Meu marcador. Ativar para remover', acao() { const m = E.marca; poeMarca(null); toast('Marcador removido', () => poeMarca(m)); } }),
      poeMarca(p) { poeMarca(p); $('z-marca').setAttribute('aria-pressed', 'false'); toast('Marcador salvo. Toque nele para remover.'); },
      abreGrupo: ids => abreFolha({ tipo: outra ? outra.tipo || 'cartas' : 'grupo', ids })
    });
    const rs = Object.entries(ARTE.REGIOES).map(([t, r]) => ({ t, x: r.rot[0], y: r.rot[1], cls: 'rr', r: t }));
    // nomes de lugares: na coordenada mais comum dos veículos que os citam
    const grupos = new Map(), locais = V.filter(v => v.mapa).map(v => [v, norm(v.local_nome)]);
    for (const l of LUGARES) {
      const c = new Map(), nl = norm(l);
      for (const [v, n] of locais) if (n.includes(nl)) { const q = v.mapa.x + ',' + v.mapa.y; c.set(q, (c.get(q) || 0) + 1); }
      if (!c.size) continue;
      const q = [...c].sort((a, b) => b[1] - a[1])[0][0];
      if (!grupos.has(q)) grupos.set(q, []);
      grupos.get(q).push(l);
    }
    const ls = [...grupos].map(([q, t]) => { const [x, y] = q.split(',').map(Number); return { t: t.slice(0, 5).join('\n'), x: x * 10, y: y * 10, cls: 'rl' }; });
    mapa.rotulos([...rs, ...ls]);
    mapa.marca(E.marca);
  }

  /* ---- mapa oficial ou esquema ---- */
  let abriu = false, montado = false, arquivo = null, falhou = false; // arquivo = endereço blob: da imagem da pessoa
  function estadoImagem(s) {
    $('carregando').hidden = s !== 'carregando';
    if (s === 'ok') { document.dispatchEvent(new Event('garagem:mapa')); if (!E.avisoVisto && !abriu && !larga.matches && E.aba === 'mapa' && !outra) { abriu = true; mapa.abertura(); } }
    if (s === 'hdfalhou') { HD.descarta(); return; } // quadros ilegíveis: volta ao mapa normal
    if (s !== 'falhou') return;
    falhou = true;
    if (outra) { saiOutra(); toast(E.aba === 'segredos' ? 'O mapa oficial não carregou. Os segredos só têm posição nele.' : E.aba === 'armas' ? 'O mapa oficial não carregou. As armas só têm posição nele.' : 'O mapa oficial não carregou. As cartas só têm posição nele.'); return; }
    trocaMapa(); // sem trocar a preferência: na próxima abertura tenta de novo
  }
  function trocaMapa() {
    if (montado && !outra) lugar[E.modo] = { marca: E.marca, vista: mapa.vista() };
    montado = pronto;
    E.modo = (E.base === 'oficial' || outra) && !falhou ? 'oficial' : 'esquema';
    const l = lugar[E.modo], of = E.modo === 'oficial';
    E.marca = l.marca; mapa.marca(outra ? null : E.marca);
    $('carregando').hidden = true; $('mapa-aviso').hidden = !(falhou && E.base === 'oficial'); $('credito-mapa').hidden = !of;
    mapa.modo(E.modo, arquivo);
    if (!pronto) return;
    if (outra) { mapa.regioes([]); desenhaPinos(); outra.enquadra(mapa); camadas(); return; }
    tudo(); if (F.regs.length && !l.vista) desenhaPinos(true);
    mapa.regioes(F.regs, F.regs.length > 0 && !l.vista);
    if (l.vista) mapa.poeVista(l.vista);
    if (folha.open) desenhaFolha();
    camadas(); salva();
  }
  function camadas() { $('legenda').innerHTML = legendaH(); if (window.MAPA_OFF) MAPA_OFF.desenha(); HD.desenha(); }
  document.addEventListener('garagem:mapasalvo', () => { if (falhou) { falhou = false; trocaMapa(); } });
  document.addEventListener('garagem:hd', () => { falhou = false; if (E.base === 'oficial' || outra) trocaMapa(); else camadas(); });
  $('mapa-denovo').onclick = () => { falhou = false; trocaMapa(); };
  $('legenda').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'leg-x') { legenda(false); $('z-legenda').focus(); }
    if (b.dataset.leva) { const i = b.dataset.leva; legenda(false); $(i).click(); (i === 'z-marca' ? $('tela') : $('z-legenda')).focus({ preventScroll: true }); return; } // com o foco no mapa, Enter põe o marcador
    if (b.dataset.base) { E.base = b.dataset.base; falhou = false; trocaMapa(); $('legenda').querySelector(`[data-base="${b.dataset.base}"]`).focus(); }
    if (b.id === 'arq-abre') $('arq').click();
    if (b.id === 'arq-tira') {
      const u = arquivo; arquivo = null; falhou = false; trocaMapa(); URL.revokeObjectURL(u); $('arq-abre').focus();
      OFICIAL.apaga().catch(() => { $('arq-msg').textContent = 'Não deu para apagar o arquivo guardado. Limpe os dados do site no navegador.'; });
    }
  });
  $('arq').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    $('arq-msg').textContent = 'Abrindo…';
    if (await HD.serve(f).catch(() => false)) { $('arq-msg').textContent = ''; await HD.usa(f); return; }
    try { arquivo = await OFICIAL.confere(f); } catch (x) { $('arq-msg').textContent = x.message; return; }
    falhou = false; trocaMapa(); $('arq-tira').focus();
    try { await OFICIAL.guarda(f); } catch { $('arq-msg').textContent = 'O navegador não deixou guardar o arquivo; ele vale só até fechar.'; }
  };
  let versao = 0, pinosVelhos = false; // com o mapa escondido, os pinos esperam a volta a ele; ja = desenha mesmo assim
  function desenhaPinos(ja) {
    pinosVelhos = !ja && !outra && E.aba !== 'mapa'; if (pinosVelhos) return;
    if (outra) { mapa.seleciona(outra.sel()); mapa.dados(outra.pontos(), String(++versao)); $('faixa').hidden = $('vazio').hidden = $('fora').hidden = true; cartao(); return; }
    const l = filtrados(), sel = E.sel && POR.get(E.sel), so = solo() && sel && tem(sel), com = so ? [sel] : l.filter(tem), sem = so ? 0 : l.length - com.length;
    mapa.seleciona(sel && tem(sel) ? ponto(sel) : null);
    mapa.dados(com.map(ponto), String(++versao)); noMapa = com; veFora(750);
    const f = $('faixa'); f.hidden = !sem;
    f.textContent = `${sem} sem local`; f.title = `${sem} ${F.regs.length === 1 && F.regs[0] !== SEM ? 'nesta região ' : ''}sem local no mapa · ver na Lista`;
    $('vazio').hidden = com.length > 0;
    $('vazio').classList.toggle('repete', !l.length); // no computador a lista ao lado já diz isso
    $('vazio-txt').textContent = l.length ? 'Nenhum destes veículos tem posição conhecida no mapa.' : semNada(); $('vazio').querySelector('.bt').textContent = l.length ? 'Limpar filtros' : rLimpa();
    cartao();
  }
  // busca ou filtro ligado e nenhum dos achados na parte visível do mapa: um botão leva até eles
  let noMapa = [], tFora = 0;
  function nenhumAVista() {
    if (outra || solo() || E.aba !== 'mapa' || !noMapa.length || !temFiltro()) return false;
    const m = mapa.estado(), topo = larga.matches ? 0 : topoLivre(), x0 = m.x - m.W / 2 / m.k, x1 = m.x + m.W / 2 / m.k, y0 = m.y - (m.H / 2 - topo) / m.k, y1 = m.y + m.H / 2 / m.k;
    return m.W > 0 && !noMapa.map(ponto).some(p => p.x > x0 && p.x < x1 && p.y > y0 && p.y < y1);
  }
  function veFora(ms) {
    clearTimeout(tFora); tFora = setTimeout(() => { const b = nenhumAVista(); $('fora').hidden = !b; if (b) $('fora').textContent = `${noMapa.length} fora da tela · Mostrar`; }, ms);
  }
  function mostraAchados() {
    $('fora').hidden = true; E.sel = null; desenhaPinos();
    mapa.mostra(noMapa.map(ponto).flatMap(p => p.q ? [{ x: p.q.x0, y: p.q.y0 }, { x: p.q.x1, y: p.q.y1 }] : p));
  }
  $('fora').onclick = () => { mostraAchados(); $('tela').focus({ preventScroll: true }); };
  function poeMarca(m) { mexi[E.modo] = true; E.marca = m; mapa.marca(m); desenhaPinos(); salva(); }
  function seleciona(v) { E.sel = v ? v.id : null; desenhaPinos(); }
  let tocado = null; // cartão aberto por um toque no pino: o voltar do aparelho o fecha
  const cartaoAberto = () => !!tocado && tocado === E.sel && !larga.matches;
  function cartao() {
    acerta();
    if (outra) { outra.cartao($('cartao')); FOTOS.observa($('cartao')); return; }
    const v = E.sel && POR.get(E.sel), c = $('cartao'), t = topoFolha();
    c.hidden = !v || (larga.matches && folha.open && !!t && t.id === v.id);
    if (c.hidden) return;
    const p = peguei.has(v.id), fa = c.contains(document.activeElement) ? document.activeElement.dataset.acao : null;
    c.dataset.id = v.id;
    c.innerHTML = `<button type="button" class="mini" data-acao="ficha" aria-label="Abrir ficha de ${esc(v.nome)}">${foto(v)}</button><div class="tx"><strong>${esc(v.nome)}</strong><span>${local(v)}</span><small>${E.modo === 'oficial' && !v.oficial && v.quad ? `Só se sabe o quadrado ${v.quad.g}` : tem(v) ? (E.modo === 'oficial' && v.exato ? '' : 'Posição aproximada') : 'Sem posição neste mapa'}</small></div><button type="button" class="xis" data-acao="dessel" aria-label="Fechar cartão">${ARTE.sinal('×')}</button>
<div class="cb"><button type="button" class="bt${p ? '' : ' forte'}" data-acao="alterna">${p ? ARTE.sinal('✓ Peguei') : IDIOMA.id === 'pt' ? 'Já peguei' : 'Marcar como pego'}</button><button type="button" class="bt" data-acao="ficha">Abrir ficha</button></div>`;
    FOTOS.observa(c);
    if (fa) { const e = c.querySelector(`.cb [data-acao="${fa}"]`); if (e) e.focus({ preventScroll: true }); }
  }
  // "Ver no mapa" no celular: só o mapa, o veículo e um botão de fechar
  function fechaCartao() { seleciona(null); $('tela').focus({ preventScroll: true }); }
  function solo() { return $('app').classList.contains('solo'); }
  function poeSolo(b) {
    tocado = null;
    if (solo() === b) return;
    $('app').classList.toggle('solo', b); $('solo-x').hidden = !b; if (!b) origem = null; acerta();
    if (b) { endireita(); fechaPainel(); sugere(false); legenda(false); if ($('z-marca').getAttribute('aria-pressed') === 'true') $('z-marca').click(); }
    desenhaPinos(); mapa.medir();
  }
  // o mapa passa a mostrar só as cartas; a vista, o marcador e os filtros dos veículos ficam guardados
  let deOnde = null; // a carta que estava aberta ao ir para o mapa
  function poeOutra(o) {
    if (!outra) deOnde = folha.open ? topoFolha().id : null;
    fechaFolha(true);
    if (outra) { outra = o; desenhaPinos(); o.enquadra(mapa); return; }
    lugar[E.modo] = { marca: E.marca, vista: mapa.vista() }; clearTimeout(tSalva); tSalva = 0;
    outra = o; mostraAba('mapa'); poeSolo(true);
    if (E.modo !== 'oficial') { falhou = false; trocaMapa(); } else { mapa.marca(null); mapa.regioes([]); o.enquadra(mapa); }
    if (outra) $('solo-x').focus({ preventScroll: true });
  }
  function saiOutra() {
    const o = outra; fechaFolha(true); outra = null; marcaCamada(''); if (E.base !== 'oficial') falhou = false;
    desenhaPinos(true); // tira as cartas do mapa antes de qualquer outro desenho
    if (E.modo !== (E.base === 'oficial' && !falhou ? 'oficial' : 'esquema')) { montado = false; trocaMapa(); }
    else { mapa.marca(E.marca); mapa.regioes(F.regs); mapa.repoe(lugar[E.modo].vista); }
    poeSolo(false); mostraAba(E.aba); o.volta(); if (E.aba === 'guia') roteiro.foco(deOnde).focus({ preventScroll: true }); if (E.aba === 'segredos') segredos.foco(deOnde).focus({ preventScroll: true }); if (E.aba === 'armas') armas.foco(deOnde).focus({ preventScroll: true }); if (E.aba === 'inicio') { inicio.desenha(); inicio.foco().focus({ preventScroll: true }); }
  }
  /* no celular, os botões de cima trocam o que o mapa mostra: veículos, segredos, armas ou cartas */
  const emCamada = () => !!outra && $('app').classList.contains('com-camada') && !larga.matches;
  const marcaCamada = k => { $('app').classList.toggle('com-camada', !!k); $('camadas-m').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.camada === k)); };
  function camadaMapa(k) {
    if (outra) saiOutra();
    if (k) {
      const m = { segredos, armas, cartas }[k];
      if (m.visto && !m.visto()) { trocaAba(k); focaAba(); return; } // primeiro o aviso de spoiler
      marcaCamada(k); m.tudoNoMapa(); if (!outra) marcaCamada('');
    }
    const b = $('camadas-m').querySelector(`[data-camada="${k}"]`); if (b.offsetParent) b.focus({ preventScroll: true });
  }
  $('camadas-m').addEventListener('click', e => { const b = e.target.closest('[data-camada]'); if (b && b.getAttribute('aria-pressed') !== 'true') camadaMapa(b.dataset.camada); });
  let origem = null; // de que aba veio o "Ver no mapa": fechar volta para lá, no mesmo ponto
  function saiSolo() { if (outra) return saiOutra(); const o = origem; poeSolo(false); soltaSel(); desenhaPinos(); const v = E.sel && POR.get(E.sel); if (v && tem(v)) mapa.vaiPara(ponto(v), false); if (o) voltaOrigem(o); else $('tela').focus({ preventScroll: true }); } // os filtros voltaram: o pino vai para o espaço livre
  function voltaOrigem(o) {
    trocaAba(o.aba); $(o.aba).scrollTop = o.st;
    if (o.aba === 'inicio') { inicio.foco().focus({ preventScroll: true }); return; }
    if (o.aba === 'guia') { roteiro.foco(o.id).focus({ preventScroll: true }); return; }
    const it = acha($('linhas'), o.id), b = it && it.querySelector('[data-acao=ver]');
    if (it) it.scrollIntoView({ block: 'nearest' }); (b || $('n-lista')).focus({ preventScroll: true });
  }
  function vaiAoMapa(v) {
    if (!tem(v)) return;
    const o = origem || (!larga.matches && ['lista', 'guia', 'inicio'].includes(E.aba) ? { aba: E.aba, id: v.id, st: $(E.aba).scrollTop } : null);
    if (!larga.matches) fechaFolha(true);
    pinosVelhos = false; trocaAba('mapa'); seleciona(v); if (!larga.matches) { poeSolo(true); origem = o; }
    mapa.vaiPara(ponto(v), solo());
    if (solo()) $('solo-x').focus({ preventScroll: true }); else if (!folha.open) $('tela').focus({ preventScroll: true });
  }
  function legenda(b) { $('legenda').hidden = !b; if (b) for (const e of $('legenda').querySelectorAll('[data-leva]')) e.setAttribute('aria-pressed', $(e.dataset.leva).getAttribute('aria-pressed')); $('z-legenda').setAttribute('aria-expanded', b); cabeLegenda(); acerta(); }
  // Camadas fica entre os filtros e os controles; se não couber direito, os filtros saem enquanto ela está aberta
  function cabeLegenda() {
    const l = $('legenda'), abre = !l.hidden; document.body.classList.toggle('com-legenda', abre);
    if (!abre) { document.body.classList.remove('sem-filtros'); return; }
    const fundo = l.getBoundingClientRect().bottom, tela = $('tela').getBoundingClientRect().top, topo = larga.matches ? tela : Math.max(tela, $('q').parentNode.getBoundingClientRect().bottom + 4), fil = larga.matches ? topo : $('filtros').getBoundingClientRect().bottom;
    const aperta = fundo - fil - 8 < 320 && !larga.matches; document.body.classList.toggle('sem-filtros', aperta);
    l.style.maxHeight = Math.max(90, Math.min(440, fundo - (aperta ? topo : fil) - 8)) + 'px';
  }
  addEventListener('resize', cabeLegenda); $('legenda').addEventListener('toggle', cabeLegenda, true);
  $('z-mais').onclick = () => mapa.zoomBt(1.7);
  $('z-menos').onclick = () => mapa.zoomBt(1 / 1.7);
  $('z-centro').onclick = () => { mapa.volta(); salvaLogo(); };
  $('z-legenda').onclick = () => { const b = $('legenda').hidden; legenda(b); if (b) $('legenda').querySelector('.seg [aria-pressed=true]').focus({ preventScroll: true }); };
  $('z-marca').onclick = e => {
    const on = e.currentTarget.getAttribute('aria-pressed') !== 'true';
    e.currentTarget.setAttribute('aria-pressed', on); mapa.modoMarca(on);
    if (on) toast('Toque no mapa para pôr seu marcador.'); else someToast();
  };
  function cheia(b) {
    $('app').classList.toggle('cheia', b);
    $('z-cheia').setAttribute('aria-pressed', b); $('z-cheia').setAttribute('aria-label', b ? 'Sair da tela cheia' : 'Tela cheia');
    mapa.medir(); acerta();
  }
  async function alternaCheia() {
    const b = !$('app').classList.contains('cheia'); cheia(b);
    try { if (b) await document.documentElement.requestFullscreen(); else if (document.fullscreenElement) await document.exitFullscreen(); } catch { /* sem API: fica só o modo do app */ }
  }
  $('solo-x').onclick = saiSolo;
  document.querySelector('[data-pula]').onclick = () => $('tela').focus({ preventScroll: true });
  { // no iPhone o clique do × pode se perder: fecha quando o dedo solta, pela posição do toque
    // só vale o × da janela tocada: o de uma janela que está atrás não rouba o toque dos botões da frente
    let t0 = null;
    const botao = (x, y, alvo) => { const m = alvo.closest && alvo.closest('dialog') || [...document.querySelectorAll('dialog[open]')].filter(d => d.matches('.confirma,[aria-modal=true]')).pop() || document; return [...m.querySelectorAll('.xis,.solo-x')].find(b => { const r = b.getBoundingClientRect(); return r.width && x >= r.left - 6 && x <= r.right + 6 && y >= r.top - 6 && y <= r.bottom + 6; }); };
    addEventListener('touchstart', e => { const t = e.touches.length === 1 ? e.touches[0] : null, b = t && botao(t.clientX, t.clientY, e.target); t0 = b ? { b, x: t.clientX, y: t.clientY } : null; }, { capture: true, passive: true });
    addEventListener('touchcancel', () => { t0 = null; }, true);
    addEventListener('touchend', e => {
      if (!t0) return; const { b, x, y } = t0, t = e.changedTouches[0]; t0 = null;
      if (Math.hypot(t.clientX - x, t.clientY - y) > 24 || !b.isConnected) return;
      if (e.cancelable) { e.preventDefault(); b.click(); } // sem o clique repetido no que estava atrás
    }, { capture: true, passive: false });
    // pinçar sobre o mapa ou o topo da folha não amplia a página (o mapa tem o próprio zoom)
    document.addEventListener('gesturestart', e => { if (e.target.closest && e.target.closest('#mapa,#folha-topo')) e.preventDefault(); }, { passive: false });
  }
  // página ampliada ou deslocada pelo teclado deixa os botões da direita fora da tela: volta ao normal
  function endireita() {
    if (scrollX || scrollY) scrollTo(0, 0);
    const v = window.visualViewport; if (!v || v.scale < 1.02) return;
    const m = document.querySelector('meta[name=viewport]'), c = m.content; m.content = c + ',maximum-scale=1'; setTimeout(() => { m.content = c; }, 300);
  }
  $('z-cheia').onclick = alternaCheia;
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) cheia(false); });
  $('faixa').onclick = () => { F.pos = 'sem'; trocaAba('lista'); mudou(); $('n-lista').focus(); };

  /* ---- folha (ficha, grupo, sobre) ---- */
  const folha = $('folha'); let pilha = [], volta = null, revelado = null;
  function topoFolha() { return pilha[pilha.length - 1]; }
  const estiloAberto = document.head.appendChild(document.createElement('style'));
  function marcaAberto() { const t = folha.open && topoFolha(); estiloAberto.textContent = t && t.id ? `:is(#lista,#cartas) [data-id="${CSS.escape(t.id)}"]{--aberto:2px solid var(--text)}` : ''; }
  const fontes = (l, vazio) => {
    const u = (Array.isArray(l) ? l : []).map(url).filter(Boolean);
    return u.length ? `<ul class="fontes">${u.map(x => `<li><a href="${esc(x.href)}" target="_blank" rel="noopener noreferrer">${esc(x.hostname.replace(/^www\./, ''))}<span class="so-leitor"> (abre em outra aba)</span></a></li>`).join('')}</ul>` : `<p class="ni">${vazio}</p>`;
  };
  const perde = v => v.perdivel === true || !!v.missao && v.missao.perdivel === true;
  const TIPO = { principal: 'Principal', secundaria: 'Secundária' }, REL = { desbloqueia: 'É preciso fazer a missão antes de conseguir o veículo', recompensa: 'O veículo é a recompensa', aparece_durante: 'O veículo aparece durante a missão' };
  // esconde o nome da missão quando ele aparece em outros textos da ficha
  const semSpoiler = (t, v, mostra) => esc(oculta(t, v, mostra));
  function oculta(t, v, mostra) {
    if (mostra || !v.missao || !t) return t ?? '';
    let s = String(t);
    for (const p of String(v.missao.nome || '').split(/[()]/).map(x => x.trim()).filter(x => x.length > 5 && /[A-Z]/.test(x)))
      s = s.replace(new RegExp('#?' + p.split(/\s+/).map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/['’]/g, "['’]")).join('\\s*') + '\\w*', 'gi'), T('[missão oculta]'));
    return s;
  }
  function hMissao(v, mostra) {
    const m = v.missao, aviso = perde(v) ? '<p class="alerta">' + ARTE.sinal('⚠ Dá para perder: depois de certo ponto não é mais possível conseguir.') + '</p>' : '';
    if (v.missao_status === 'nao_precisa') return aviso + '<p>Não precisa de missão.</p>';
    if (v.missao_status !== 'necessaria') return aviso + '<p class="ni">não informado</p>';
    if (!m) return aviso + '<p>Precisa de missão; qual, não informado.</p>';
    return `${aviso}
<p>${mostra ? `<strong>${esc(m.nome || 'Nome não informado')}</strong>` : '<button type="button" class="bt" data-acao="revela">Mostrar nome da missão (spoiler)</button>'}</p>
<p>${esc(TIPO[m.tipo] || m.tipo || 'Tipo não informado')} · ${esc(REL[m.relacao] || m.relacao || 'relação não informada')}</p>
${mostra && m.obs ? `<p>${esc(m.obs)}</p>` : ''}<label class="op"><input type="checkbox" data-spoiler ${E.spoiler ? 'checked' : ''}> <span>Mostrar sempre os nomes de missão</span></label>
${mostra ? '<h4>Fontes da missão</h4>' + fontes(m.fontes, 'Sem fonte') : ''}`;
  }
  let msgFoto = '';
  function hMinhaFoto(v) {
    const m = FOTOS.minhas.has(v.id), cam = matchMedia('(pointer: coarse)').matches;
    return `<div class="minhafoto">${cam ? '<button type="button" class="bt" data-acao="camera">Tirar foto</button>' : ''}<button type="button" class="bt" data-acao="galeria">${m ? 'Trocar minha foto' : 'Adicionar minha foto'}</button>${m ? '<button type="button" class="bt" data-acao="tirafoto">Remover minha foto</button>' : ''}</div><p id="foto-msg" class="nota" role="status">${esc(msgFoto)}</p>`;
  }
  let fotoDe = null;
  const escolheFoto = (id, camera) => { fotoDe = id; msgFoto = ''; $(camera ? 'arq-camera' : 'arq-foto').click(); };
  async function recebeFoto(e) {
    const f = e.target.files[0], id = fotoDe; e.target.value = ''; if (!f || !id) return;
    if ($('foto-msg')) $('foto-msg').textContent = 'Preparando a foto…';
    try { msgFoto = await FOTOS.adiciona(id, f) ? 'Foto guardada só neste aparelho.' : 'O navegador não deixou guardar a foto; ela vale só até fechar.'; } catch (x) { msgFoto = x.message; }
    fotosMudaram();
  }
  function fotosMudaram() { desenhaProgresso(); desenhaFiltros(); desenhaLista(); desenhaPinos(); if (cartas) cartas.desenha(); if (folha.open) desenhaFolha(); msgFoto = ''; }
  $('arq-foto').onchange = $('arq-camera').onchange = recebeFoto;
  async function tiraFoto(id, b) {
    if (!b.dataset.certeza) { b.dataset.certeza = 1; b.textContent = 'Toque de novo para remover'; return; }
    try { await FOTOS.remove(id); msgFoto = 'Sua foto foi removida.'; } catch { msgFoto = 'Não deu para remover a foto. Tente de novo.'; }
    fotosMudaram();
  }
  const semRast = v => (v.precos_obs || '').replace(seg(v).rastreador ? / ?Rastreador: (nenhum|padrão|avançado)\./ : '', '').trim(); // some só se já aparece em Segurança
  // o print do lugar, do guia: ajuda a reconhecer o ponto. Sai se não abrir
  function hLugar(v) {
    const l = v.foto_lugar, u = l && fUrl(l.url), p = l && url(l.pagina); if (!u || FOTOS.ruim(u.href) || naoBaixada(u) || fotoUtil(v, true).href === u.href) return '';
    return `<figure class="foto foto-lugar"><div class="quadro"><img data-src="${esc(u.href)}" alt="Foto do lugar de ${esc(v.nome)}" decoding="async" referrerpolicy="no-referrer" data-foto></div><figcaption class="credito">${p ? `<a class="verfoto" href="${esc(p.href)}" target="_blank" rel="noopener noreferrer">Foto: ${esc(l.credito || sitio(p))}</a>` : ''}</figcaption></figure>`;
  }
  function hFicha(v) {
    const p = peguei.has(v.id), mostra = E.spoiler || revelado === v.id, ni = '<span class="ni">não informado</span>';
    return `<div class="heroi cor-${v.categoria}"><figure class="foto"><div class="quadro${/-render/.test((fotoUtil(v, true) || {}).href) && !FOTOS.minhas.has(v.id) ? ' estudio' : ''}">${foto(v, true)}</div><figcaption class="credito">${credito(v, true)}</figcaption></figure>
<div class="heroi-t"><h2 id="folha-t" tabindex="-1">${esc(v.nome)}</h2><p class="sub"><span class="cor-${v.categoria}">${ARTE.icone(v.categoria)}</span><span>${CATS[v.categoria][1]}${v.tipo_carro ? ' · ' + TIPOS_C[v.tipo_carro][1] : ''}${v.colecao ? ' · Coleção ' + esc(v.colecao) : ''}</span>${selo(v.confianca)}</p></div></div>
<dl class="valores"><div><dt>Registro</dt><dd>${pRegistro(v)}</dd></div><div><dt>${rVenda(v)}</dt><dd>${pVenda(v)}${nGuia(v) ? `<small>${nVenda(v)}</small>` : ''}</dd></div>${v.compra != null ? `<div><dt>Compra</dt><dd>${preco(v.compra)}</dd></div>` : ''}</dl>${nVenda(v) && !nGuia(v) ? '<p class="nota">Venda: estado do veículo não informado pela fonte.</p>' : ''}
<div class="acao2"><button type="button" class="bt grande${p ? ' feito' : ' forte'}" data-acao="alterna"${p ? ' aria-label="Peguei (toque para desmarcar)"' : ''}>${p ? ARTE.sinal('✓ Peguei') : IDIOMA.id === 'pt' ? 'Já peguei' : 'Marcar como pego'}</button>${tem(v) ? `<button type="button" class="bt" data-acao="ver">${PINO}<span>Ver no mapa</span></button>` : ''}</div>
${hEnvia(v.id)}
<h3>Onde ele fica</h3><p>${local(v)}</p>${v.local_divergencia ? `<p class="alerta neutro"><strong>Fontes divergem:</strong> ${semSpoiler(v.local_divergencia, v, mostra)}</p>` : ''}${tem(v) ? `<p class="nota">${E.modo === 'oficial' ? (v.oficial && v.exato ? 'Local medido em uma captura do mapa do jogo. Pode haver uma diferença de alguns metros.' : v.oficial ? 'Posição aproximada: marcada no nome do lugar no mapa. O ponto exato não é conhecido.' : `Só se sabe o quadrado ${v.quad.g} do mapa oficial. O lugar do pino dentro dele não indica o ponto exato.`) : v.mapa_precisao === 'quadrado' ? 'Pino aproximado: os guias indicam só o quadrado do mapa.' : v.mapa_precisao === 'area' ? 'Pino bem aproximado: só se sabe a área.' : 'Pino aproximado.'}</p>` : '<p class="nota">Posição no mapa ainda desconhecida.</p>'}${hLugar(v)}
<h3>Como pegar</h3><p>${semSpoiler(v.como_obter, v, mostra) || ni}</p>
${hSeg(v)}
<h3>Missão</h3>${hMissao(v, mostra)}
<h3>Requisitos</h3><p>${semSpoiler(v.requisitos, v, mostra) || ni}</p>
${hMinhaFoto(v)}
${CONF[v.precos_confianca] || semRast(v) || (v.precos_fontes || []).length ? dob('Preços', `${CONF[v.precos_confianca] ? `<p>${selo(v.precos_confianca)}</p>` : ''}${semRast(v) ? `<p class="nota">${esc(semRast(v))}</p>` : ''}${(v.precos_fontes || []).length ? '<h4>Fontes dos preços</h4>' + fontes(v.precos_fontes, 'Sem fonte') : ''}`) : ''}
${dob('Fontes', fontes([...new Set([...(v.fontes || []), ...(seg(v).fonte ? [seg(v).fonte] : [])])], 'Sem fonte'))}`;
  }
  /* ---- mandar o link de um veículo ou de uma carta: só o endereço, nada do que está marcado ---- */
  const hManda = () => /^https?:$/.test(location.protocol) ? '<button type="button" class="link" data-acao="compartilha"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3.5M7.500 8 12 3.500 16.500 8M6 12H5v8.500h14V12h-1"/></svg><span>Compartilhar</span></button><span class="nota" role="status"></span>' : '';
  const hEnvia = (id, antes = '') => `<p class="envia">${antes}<button type="button" class="link fav-f${FAV.tem(id) ? ' on' : ''}" data-acao="fav">${FAV.ESTRELA}${FAV.tem(id) ? 'Nos favoritos' : 'Favoritar'}</button>` + hManda() + '</p>';
  async function compartilha(b) {
    const t = topoFolha(); if (!t) return;
    const u = location.origin + location.pathname + endereco(t);
    if (matchMedia('(pointer: coarse)').matches && navigator.share) {
      try { await navigator.share({ title: $('folha-t').textContent + ' · Map GTA6', url: u }); return; } catch (x) { if (x.name === 'AbortError') return; } // fechou o menu
    }
    let ok = false;
    try { await navigator.clipboard.writeText(u); ok = true; } catch { // navegadores de dentro de outros apps
      const c = document.createElement('textarea'); c.value = u; c.readOnly = true; c.style.cssText = 'position:fixed;top:0;opacity:0;font-size:16px'; folha.append(c); c.select();
      try { ok = document.execCommand('copy'); } catch { /* sem cópia */ } c.remove(); b.focus({ preventScroll: true });
    }
    const m = b.nextElementSibling; m.textContent = ok ? 'Link copiado' : 'Não deu para copiar o link.'; setTimeout(() => { m.textContent = ''; }, 4000);
  }
  /* ---- cópia do progresso: um arquivo com o que está marcado, para outro aparelho ou depois de apagar o app ---- */
  let msgCopia = '', desfazCopia = null;
  const hCopia = () => `<p>Salve um arquivo com tudo o que você marcou e recupere depois, neste ou em outro aparelho. As suas fotos não vão no arquivo.</p><div class="copia"><button type="button" class="bt" data-acao="copia">Salvar cópia</button><button type="button" class="bt" data-acao="recupera">Recuperar cópia</button><button type="button" class="link" data-acao="zerar" ${V.some(v => peguei.has(v.id)) ? '' : 'disabled'}>Zerar progresso</button></div><div class="copia-msg" role="status">${msgCopia ? `<p>${msgCopia}</p>${desfazCopia ? '<button type="button" class="link" data-acao="descopia">Desfazer</button>' : ''}` : ''}</div>`;
  function avisaCopia(m, desfaz) { msgCopia = m; desfazCopia = desfaz || null; if (folha.open) { desenhaFolha(); const e = document.querySelector('.copia-msg'); if (e) requestAnimationFrame(() => e.scrollIntoView({ block: 'nearest' })); } else toast(m, desfaz); }
  const contas = (v, c, g, s = [], f = [], p = [], a = []) => { p = p.filter(i => !i.endsWith(':vai')); const l = [T(plural(v.length, 'veículo', 'veículos')), T(plural(c.length, 'carta', 'cartas'))]; if (g.length) l.push(T(plural(g.length, 'tarefa', 'tarefas'))); if (s.length) l.push(T(plural(s.length, 'segredo', 'segredos'))); if (p.length) l.push(T(plural(p.length, 'passo', 'passos'))); if (a.length) l.push(T(plural(a.length, 'arma', 'armas'))); if (f.length) l.push(T(plural(f.length, 'favorito', 'favoritos'))); const u = l.pop(); return `${l.join(', ')} ${T('e')} ${u}`; };
  function salvaCopia() {
    const v = V.filter(x => peguei.has(x.id)).map(x => x.id), c = cartas ? cartas.tidas() : [], g = roteiro ? roteiro.tidas() : [], s = segredos ? segredos.tidas() : [], ps = segredos ? segredos.passos() : [], ar = armas ? armas.tidas() : [], f = FAV.lista();
    if (!v.length && !c.length && !g.length && !s.length && !ps.length && !ar.length && !f.length) { avisaCopia('Ainda não há nada marcado para salvar.'); return; }
    const d = new Date(), dia = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-');
    const a = new File([JSON.stringify({ app: 'map-gta6', versao: 1, data: dia, veiculos: v, cartas: c, guia: g, segredos: s, passos: ps, armas: ar, favoritos: f })], `map-gta6-progresso-${dia}.json`, { type: 'application/json' });
    const feito = () => avisaCopia(IDIOMA.pronto(`${contas(v, c, g, s, f, ps, ar)} ${T('no arquivo.')}`));
    const baixa = () => { const u = URL.createObjectURL(a), l = document.createElement('a'); l.href = u; l.download = a.name; l.click(); setTimeout(() => URL.revokeObjectURL(u), 60000); feito(); };
    // no celular abre o menu de compartilhar, onde dá para guardar em Arquivos ou mandar para si
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [a] })) navigator.share({ files: [a] }).then(feito, e => { if (e.name !== 'AbortError') baixa(); });
    else baixa();
  }
  async function leCopia(arq) {
    let d = null;
    try { if (arq.size < 1e6) d = JSON.parse(await arq.text()); } catch { /* não é uma cópia */ }
    if (!d || d.app !== 'map-gta6' || !Array.isArray(d.veiculos) || !Array.isArray(d.cartas)) { avisaCopia('Este arquivo não é uma cópia do progresso deste app.'); return; }
    const so = l => l.filter(i => typeof i === 'string'), antes = ganhas(), l = [...new Set(so(d.veiculos))].filter(i => POR.has(i)); let nv = [];
    salva(p => { nv = l.filter(i => !p.has(i)); nv.forEach(i => p.add(i)); }); // só soma: nada do que já está marcado sai
    const nc = cartas ? cartas.junta(so(d.cartas)) : [], ng = roteiro && Array.isArray(d.guia) ? roteiro.junta(so(d.guia)) : [], ns = segredos && Array.isArray(d.segredos) ? segredos.junta(so(d.segredos)) : [], np = segredos && Array.isArray(d.passos) ? segredos.juntaPassos(so(d.passos)) : [], na = armas && Array.isArray(d.armas) ? armas.junta(so(d.armas)) : [], nf = Array.isArray(d.favoritos) ? FAV.junta(so(d.favoritos).filter(i => POR.has(i) || (cartas && cartas.eh(i)) || (segredos && segredos.eh(i)) || (armas && armas.eh(i)))) : [];
    guardadas.clear(); tudo(); ganhasCartas = ganhas();
    if (!nv.length && !nc.length && !ng.length && !ns.length && !np.length && !na.length && !nf.length) { avisaCopia('Tudo o que está na cópia já estava marcado aqui.'); return; }
    avisaCopia(IDIOMA.pronto(`${T('Recuperado:')} ${contas(nv, nc, ng, ns, nf, np, na)}. ${semDisco ? T('O progresso não será salvo neste navegador.') : T('O que já estava marcado continua.')}`), () => { salva(p => nv.forEach(i => p.delete(i))); if (cartas) cartas.tira(nc); if (roteiro) roteiro.tira(ng); if (segredos) { segredos.tira(ns); segredos.tiraPassos(np); } if (armas) armas.tira(na); FAV.tira(nf); guardadas.clear(); tudo(); ganhasCartas = ganhas(); escondeMedalha(); avisaCopia('Recuperação desfeita.'); });
    premia(antes);
  }
  $('arq-copia').onchange = e => { const a = e.target.files[0]; e.target.value = ''; if (a) leCopia(a); };
  const dob = (t, h) => `<details class="dob" data-dob="${t}"><summary><h3>${t}</h3></summary><div>${h}</div></details>`; // seção que abre, no Sobre
  $('folha-c').addEventListener('scroll', e => folha.classList.toggle('rolou', e.target.scrollTop > 260), { passive: true }); // na carta, o topo ganha fundo quando o texto chega nele
  function hSobre() {
    const n = f => V.filter(f).length, d = /^(\d{4})-(\d\d)-(\d\d)/.exec(D.atualizado_em || '');
    return `<h2 id="folha-t" tabindex="-1">Sobre</h2><p class="nota sb-data">${D.versoes ? `<span>Versão ${D.versoes[0].versao}</span> · ` : ''}<span>Atualizado em</span> <span>${d ? esc(IDIOMA.pronto(new Date(d[0]).toLocaleDateString(IDIOMA.loc, { dateStyle: 'long', timeZone: 'UTC' }))) : 'não informado'}</span></p>
${(D.versoes || []).map((v, i) => `<div class="sb-gr sb-novo">${dob(i ? `Versão ${v.versao}` : 'O que há de novo', `<ul class="pontos">${v.itens.map(x => `<li>${x}</li>`).join('')}</ul>`)}</div>`).join('')}
<p class="nota sb-nof">Projeto de fã, não oficial e sem ligação com a Rockstar Games ou a Take-Two. As posições no mapa foram medidas ou estimadas por nós e podem ter erros.</p>
<section class="sb-cx sb-doa"><h3>Apoie o projeto</h3><p>O app é grátis para todos. Se ele te ajudou, você pode fazer uma doação. É opcional e não libera nada a mais.</p><p><a class="bt grande forte apoio" href="https://ko-fi.com/mapgta6" target="_blank" rel="noopener noreferrer"><span>Apoiar no Ko-fi</span><span class="so-leitor"> (abre em outra aba)</span></a></p></section>
<section class="sb-cx"><h3>Seu progresso</h3><p>Fica só neste aparelho e neste navegador. Limpar os dados do navegador apaga tudo, inclusive as suas fotos.</p>${window.PWA && PWA.limpaSozinho() ? '<p class="sb-7">No iPhone e no iPad, o Safari pode apagar tudo se você passar 7 dias sem abrir o site. Instale o app ou salve uma cópia.</p>' : ''}${hCopia()}</section>
<div class="sb-gr"><div data-instala></div><div data-versao></div><label class="op"><input type="checkbox" data-spoiler ${E.spoiler ? 'checked' : ''}> <span>Mostrar sempre os nomes de missão</span></label></div>
<h3 class="sb-gt">Sobre os dados</h3><div class="sb-gr">${dob('De onde vêm', `<p>${esc(D.aviso || 'De resumos de busca de guias publicados na internet.')}</p><p>Nem tudo foi conferido nas páginas originais e nada foi conferido dentro do jogo. Pode haver erro.</p>
<p>A lista pode estar incompleta: aqui há ${V.length} veículos, e os guias divergem sobre o total.</p>`)}
${dob('O que falta', `<ul class="pontos"><li>${n(v => !tem(v))} sem posição no mapa e ${n(v => v.reg === SEM)} sem região conhecida.</li><li>${n(v => v.registro == null)} sem preço de registro e ${n(v => v.venda == null)} sem preço de venda.</li><li>${n(v => (v.missao_status || 'desconhecido') === 'desconhecido')} sem informação sobre missão.</li><li>${n(v => !v.seguranca)} sem informação de segurança.</li><li>${n(semFoto)} sem foto; no lugar aparece uma ilustração da categoria.</li></ul><p>Quando não sabemos, aparece “não informado” ou “local desconhecido”.</p>`)}
${dob('Selos', `<dl class="selos"><dt>${selo('confirmado')}</dt><dd>Mais de uma fonte diz o mesmo. Uma pode ter copiado a outra; não quer dizer conferido no jogo.</dd><dt>${selo('provavel')}</dt><dd>Uma fonte só, ou fontes com alguma diferença.</dd><dt>${selo('nao_verificado')}</dt><dd>Sem local claro ou com informação em conflito.</dd></dl>`)}
${dob('Mapa', `<p>O mapa oficial é da Rockstar Games e é baixado do <a href="https://www.rockstargames.com/VI/media" target="_blank" rel="noopener noreferrer">site dela</a>. ${window.MAPA_OFF ? 'O app guarda uma cópia só neste aparelho, para abrir sem internet; dá para remover em Camadas.' : 'Só fica guardado neste aparelho se você baixar a alta resolução ou escolher um arquivo seu, em Camadas.'} Quando o mapa não abre, aparece o esquema, um desenho nosso que não segue a costa nem as ruas do jogo.</p><p>A maior parte dos pinos foi medida em capturas do mapa do jogo publicadas pelo PowerPyx. Nos demais, o pino fica no nome do lugar ou no quadrado da grade, e a ficha avisa. A região de cada lugar foi deduzida por nós.</p>`)}
${cartas ? dob('Cartas colecionáveis', cartas.hSobre()) : ''}
${dob('Preços', `<p>“Venda (tela do jogo)” é o valor lido no painel de escaneamento, no lugar onde o veículo aparece. Não é o valor em estado perfeito, e guias às vezes dão outro bem maior; quando há, ele aparece como “guia”. “Venda (perfeito)” só aparece quando a fonte diz que o valor é do veículo sem danos. Nos outros casos fica “Venda”, com o aviso de que o estado não foi informado. Danos reduzem o valor.</p>`)}
${window.MAPA_OFF ? dob('Visitas', '<p>O site conta as visitas com o Cloudflare Web Analytics, sem cookies. Ele recebe dados técnicos, como país e tipo de navegador. O que você marca e as suas fotos não são enviados.</p>') : ''}
${dob('Fotos', `<p>As fotos vêm dos sites citados embaixo de cada uma e ${window.FOTOS_OFF ? 'ficam guardadas só neste aparelho depois de vistas ou baixadas; antes disso precisam de internet' : 'precisam de internet'}. As que você adiciona ficam só neste aparelho, funcionam sem internet e aparecem no lugar das do site.</p><div data-fotos-off></div>`)}
${dob('Fontes gerais', fontes(D.fontes_gerais, 'Sem fonte'))}</div>`;
  }
  function desenhaFolha(topo) {
    const t = topoFolha(); if (!t) return;
    const c = $('folha-c'), st = c.scrollTop, abertas = topo ? [] : [...c.querySelectorAll('.dob[open]')].map(e => e.dataset.dob), at = c.contains(document.activeElement) ? document.activeElement : null;
    const item = at && at.closest('[data-id]'), alvo = !at ? '' : at.matches('[data-pego]') ? '[data-pego]' : at.matches('[data-spoiler]') ? '[data-spoiler]' : at.matches('.dob>summary') ? `[data-dob="${at.parentNode.dataset.dob}"]>summary` : at.dataset.acao ? `[data-acao="${at.dataset.acao}"]` : at.dataset.c ? `[data-c="${at.dataset.c}"]` : at.dataset.s ? `[data-s="${at.dataset.s}"]` : at.dataset.smarca ? `[data-smarca="${at.dataset.smarca}"]` : at.dataset.passo ? `[data-passo="${at.dataset.passo}"]` : '';
    c.innerHTML = t.tipo === 'sobre' ? hSobre() : t.tipo === 'conquistas' ? conq.folha() + '<h3>Cópia do progresso</h3>' + hCopia() : t.tipo === 'ficha' ? hFicha(POR.get(t.id)) : t.tipo === 'carta' ? cartas.hCarta(t.id) : t.tipo === 'cartas' ? cartas.hGrupo(t.ids) : t.tipo === 'segredo' ? segredos.hSegredo(t.id) : t.tipo === 'segredos' ? segredos.hGrupo(t.ids) : t.tipo === 'arma' ? armas.hArma(t.id) : t.tipo === 'armas' ? armas.hGrupo(t.ids) : t.tipo === 'tema' ? inicio.hTema(t.id)
      : `<h2 id="folha-t" tabindex="-1">${plural(t.ids.length, 'veículo', 'veículos')} nesta área</h2><p class="nota">Estes veículos ficam no mesmo lugar ou muito perto uns dos outros.</p><ul class="itens">${t.ids.map(i => POR.get(i)).sort(porNome).map(linha).join('')}</ul>`;
    FOTOS.observa(c); if (window.FOTOS_OFF) FOTOS_OFF.desenha(); if (window.INSTALA) INSTALA.desenha();
    if (!topo) c.querySelectorAll('.dob').forEach(e => { e.open = abertas.includes(e.dataset.dob); }); // depois de INSTALA, que põe as gavetas dela e já abre a que importa
    $('folha-volta').hidden = pilha.length < 2; marcaAberto();
    c.scrollTop = topo ? t.st || 0 : st;
    if (topo) $('folha-t').focus({ preventScroll: true });
    else if (at) { const r = item ? [...c.querySelectorAll('[data-id]')].find(e => e.dataset.id === item.dataset.id) : c; ((r && alvo && r.querySelector(alvo)) || $('folha-t')).focus({ preventScroll: true }); }
  }
  const mostraFolha = () => { larga.matches ? folha.show() : folha.showModal(); folha.setAttribute('aria-modal', String(!larga.matches)); };
  const endereco = t => t.tipo === 'ficha' ? '#v=' + encodeURIComponent(t.id) : t.tipo === 'carta' ? '#c=' + encodeURIComponent(t.id) : t.tipo === 'segredo' ? '#s=' + encodeURIComponent(t.id.replace('segredo:', '')) : t.tipo === 'arma' ? '#a=' + encodeURIComponent(t.id.replace('arma:', '')) : t.tipo === 'tema' ? '#t=' + encodeURIComponent(t.id) : ''; // o voltar do aparelho fecha a ficha
  // no computador a ficha abre ao lado e a página estreita: o item tocado continua à vista,
  // e ao fechar a página volta para onde estava, se ninguém rolou enquanto isso
  let rolagem = null;
  const rolavel = () => larga.matches && !outra && E.aba !== 'mapa' ? $(E.aba) : null;
  function mantem() {
    const i = rolavel() && volta && volta.isConnected && volta.closest('[data-id],[data-g]'); if (i) i.scrollIntoView({ block: 'nearest' });
    const r = rolagem; if (r) requestAnimationFrame(() => requestAnimationFrame(() => { r.depois = r.e.scrollTop; })); // o navegador ainda ajusta a rolagem ao estreitar
  }
  function devolve(parada) { const r = rolagem; rolagem = null; if (parada && r.e === rolavel()) { r.e.scrollTop = r.antes; r.e.dispatchEvent(new Event('scroll')); } } // avisa já: o álbum anota a posição antes de o mapa cobrir a página
  function abreFolha(t) {
    if (!folha.open) { pilha = []; volta = document.activeElement; if (volta && volta.matches('input:not([type=checkbox],[type=radio])')) endireita(); else if (scrollX || scrollY) scrollTo(0, 0); const e = rolavel(); rolagem = e && { e, antes: e.scrollTop }; mostraFolha(); }
    const a = topoFolha();
    if (a && ((a.tipo === 'tema' && ['ficha', 'segredo'].includes(t.tipo)) || (a.tipo === 'grupo' && ['ficha', 'segredo'].includes(t.tipo)) || (a.tipo === 'segredo' && t.tipo === 'ficha') || (a.tipo === 'cartas' && t.tipo === 'carta') || (a.tipo === 'armas' && t.tipo === 'arma'))) a.st = $('folha-c').scrollTop; else pilha = [];
    pilha.push(t); revelado = null; $('toast').hidden = true;
    if (t.tipo === 'ficha' && E.aba === 'mapa' && E.sel !== t.id) seleciona(POR.get(t.id)); // destaca o lugar
    desenhaFolha(true); mapa.medir(); cartao(); mantem();
    acerta();
  }
  function fechaFolha(semFoco) {
    if (!folha.open && !pilha.length) return;
    const era = topoFolha();
    const r = rolagem, parada = !!r && (r.depois == null || Math.abs(r.e.scrollTop - r.depois) < 2); // medido antes de a página alargar
    pilha = []; folha.close(); marcaAberto(); folha.style.transform = ''; acerta(); devolve(parada);
    mapa.medir(); cartao();
    if (!semFoco && era && era.passou && !outra && E.aba === 'cartas' && cartas.naTela(era.id)) cartas.foco(era.id).focus(); // depois das setas, para na última carta vista
    else if (!semFoco) { const e = volta && volta.isConnected && volta !== document.body && volta.offsetParent ? volta : E.aba === 'mapa' || outra ? !$('cartao').hidden && $('cartao').querySelector('.cb [data-acao=ficha]') || $('tela') : E.aba === 'cartas' ? cartas.foco(era && era.id) : E.aba === 'guia' ? roteiro.foco(era && era.id) : E.aba === 'segredos' ? segredos.foco(era && era.id) : E.aba === 'armas' ? armas.foco(era && era.id) : E.aba === 'album' ? $('al-t') : E.aba === 'inicio' ? inicio.foco() : $('n-lista'); e.focus({ preventScroll: true }); }
    volta = null;
    if (E.aba === 'inicio' && !outra) inicio.desenha(); // o que foi marcado na ficha muda os números daqui
  }
  const abreFicha = id => { if (POR.has(id)) abreFolha({ tipo: 'ficha', id }); };
  $('folha-x').onclick = () => fechaFolha();
  $('folha-c').addEventListener('scroll', e => folha.classList.toggle('rolada', e.target.scrollTop > 100), { passive: true }); // o topo ganha fundo quando o texto chega nele
  const voltaFolha = () => { pilha.pop(); revelado = null; desenhaFolha(true); acerta(); cartao(); };
  $('folha-volta').onclick = voltaFolha;
  $('b-sobre').onclick = () => { msgCopia = ''; abreFolha({ tipo: 'sobre' }); };
  // no Android o voltar também chega como 'cancel': na ficha aberta por um grupo, volta ao grupo
  folha.addEventListener('cancel', e => { e.preventDefault(); if (e.cancelable && pilha.length > 1 && matchMedia('(pointer: coarse)').matches) voltaFolha(); else fechaFolha(); });
  folha.addEventListener('close', () => { if (!folha.open && pilha.length) fechaFolha(); }); // o navegador fechou sozinho
  folha.addEventListener('click', e => { if (e.target === folha && !larga.matches && e.clientY < folha.getBoundingClientRect().top) fechaFolha(); });
  folha.addEventListener('keydown', e => { // foco preso só quando modal
    if (e.key !== 'Tab' || larga.matches) return;
    const l = [...folha.querySelectorAll('a[href],button:not([disabled]),input,select')].filter(x => x.offsetParent !== null);
    const p = l[0], u = l[l.length - 1], a = document.activeElement;
    if (e.shiftKey && a === p) { e.preventDefault(); u.focus(); } else if (!e.shiftKey && a === u) { e.preventDefault(); p.focus(); }
  });
  { // puxar para baixo fecha: pela alça sempre, pelo texto quando ele está no começo. A folha segue o dedo
    let y0 = null, x0 = 0, d = 0, t0 = 0, vel = 0, ant = 0; const topo = $('folha-topo'), c = $('folha-c');
    const comeca = (x, y) => { x0 = x; y0 = y; d = vel = 0; ant = y; t0 = performance.now(); };
    const leva = y => { const n = performance.now(); if (n > t0) vel = .6 * (y - ant) / (n - t0) + .4 * vel; ant = y; t0 = n; d = Math.max(0, y - y0); folha.style.transform = `translateY(${d}px)`; };
    const solta = () => { if (y0 == null) return; y0 = null; if (d > folha.offsetHeight * .22 || d > 90 || (d > 24 && vel > .6)) fechaFolha(); else folha.style.transform = ''; };
    topo.addEventListener('pointerdown', e => { if (larga.matches || e.target.closest('button,a')) return; comeca(e.clientX, e.clientY); topo.setPointerCapture(e.pointerId); });
    topo.addEventListener('pointermove', e => { if (y0 != null) leva(e.clientY); });
    topo.addEventListener('pointerup', solta); topo.addEventListener('pointercancel', solta);
    let decide = false;
    c.addEventListener('touchstart', e => { decide = !larga.matches && e.touches.length === 1 && c.scrollTop <= 0 && !e.target.closest('input[type=range],select'); if (decide) { x0 = e.touches[0].clientX; ant = e.touches[0].clientY; } else if (y0 != null) { y0 = null; folha.style.transform = ''; } }, { passive: true });
    c.addEventListener('touchmove', e => {
      const p = e.touches[0];
      if (decide) { const dy = p.clientY - ant, dx = Math.abs(p.clientX - x0); if (Math.abs(dy) < 6 && dx < 6) return; decide = false; if (dy > dx && c.scrollTop <= 0 && e.cancelable) comeca(p.clientX, p.clientY); }
      if (y0 != null) { if (e.cancelable) e.preventDefault(); leva(p.clientY); }
    }, { passive: false });
    c.addEventListener('touchend', solta); c.addEventListener('touchcancel', solta);
  }
  larga.addEventListener('change', () => { if (larga.matches && outra) marcaCamada(''); });
  larga.addEventListener('change', () => { if (larga.matches && !outra) poeSolo(false); if (folha.open) { folha.close(); mostraFolha(); } sugere(false); mapa.medir(); cartao(); });
  /* ---- voltar do aparelho: cada camada aberta tem uma entrada no histórico, e só enquanto está aberta ----
     voltar fecha a de cima; fechar pelo × recua o histórico. O número da camada fica em history.state.gl */
  let histPronto = false, agendado = false, indo = 0, abas = []; // abas = as já visitadas, sem repetir; a última é a atual
  const visor = () => { const v = $('visor'); return v && v.open ? v : null; };
  addEventListener('camada', () => acerta()); // o álbum e o editor avisam quando abrem ou fecham
  function quantasCamadas() {
    if (!origem && abas[abas.length - 1] !== E.aba) abas = [...abas.filter(a => a !== E.aba && !(COL.includes(a) && COL.includes(E.aba))), E.aba]; // dentro da Coleção, trocar não empilha
    return abas.length - 1 + (abas.includes('cartas') && cartas.album() ? 1 : 0) + (solo() ? 1 : 0) + (cartaoAberto() ? 1 : 0) + ($('app').classList.contains('cheia') ? 1 : 0)
      + ($('legenda').hidden ? 0 : 1) + (painel ? 1 : 0) + pilha.length + (visor() ? 1 : 0) + (Editor.volta ? 1 : 0) + ($('confirma').open ? 1 : 0);
  }
  function fechaCamada() {
    if ($('confirma').open) $('confirma').close();
    else if (Editor.volta) Editor.volta(); // com mudanças, pergunta antes de sair
    else if (visor()) visor().close();
    else if (pilha.length > 1) voltaFolha(); else if (pilha.length) fechaFolha();
    else if (painel) fechaPainel(true); else if (!$('legenda').hidden) { legenda(false); $('z-legenda').focus({ preventScroll: true }); }
    else if (cartaoAberto()) fechaCartao();
    else if ($('app').classList.contains('cheia')) alternaCheia();
    else if (solo()) saiSolo(); else if (E.aba === 'cartas' && cartas.album()) cartas.inicio();
    else if (abas.length > 1) { abas.pop(); const a = abas[abas.length - 1]; trocaAba(a); (document.querySelector(`[data-aba=${a}]`) || (a === 'inicio' ? inicio.foco() : $('al-t'))).focus({ preventScroll: true }); }
  }
  // o que o endereço abre: [tipo, id], ou null se não é nosso (esse fica como está)
  function alvoHash() {
    const m = /^#([vcsta])=(.+)$/.exec(location.hash); let id = null;
    try { id = m && decodeURIComponent(m[2]); } catch { /* endereço inválido */ }
    if (id && m[1] === 's') return segredos && segredos.eh('segredo:' + id) ? ['s', 'segredo:' + id] : null;
    if (id && m[1] === 'a') return armas && armas.eh('arma:' + id) ? ['a', 'arma:' + id] : null;
    if (id && m[1] === 't') return inicio && inicio.eh(id) ? ['t', id] : null;
    return id && (m[1] === 'v' ? POR.has(id) : cartas && cartas.eh(id)) ? [m[1], id] : null;
  }
  const semHash = () => location.pathname + location.search + (alvoHash() ? '' : location.hash);
  function acerta() { if (histPronto && !agendado) { agendado = true; Promise.resolve().then(() => { agendado = false; historico(); }); } } // depois de tudo o que o toque abriu e fechou
  function historico() {
    if (indo) return; // recuando: continua quando chegar
    const d = quantasCamadas(), s = history.state, p = s && s.gl || 0, e = folha.open ? endereco(topoFolha()) : '';
    try {
      if (d < p && history.length > p - d) { indo = setTimeout(() => { indo = 0; }, 2000); history.go(d - p); return; }
      for (let i = p + 1; i <= d; i++) history.pushState({ gl: i, abas }, '', i < d || !e ? semHash() : e);
      if (d <= p && (!s || s.gl !== d || String(s.abas) !== String(abas) || (e ? e !== location.hash : alvoHash()))) history.replaceState({ gl: d, abas }, '', e || semHash());
    } catch { /* sem histórico (iframe) ou navegador recusou */ }
  }
  addEventListener('popstate', e => {
    if (!histPronto) return;
    if (indo) { clearTimeout(indo); indo = 0; historico(); return; }
    const g = e.state && e.state.gl;
    if (g == null) { leHash(); try { history.replaceState({ gl: quantasCamadas(), abas }, ''); } catch { /* sem histórico */ } } // endereço digitado ou link
    else if (g < quantasCamadas()) { for (let n; (n = quantasCamadas()) > g;) { fechaCamada(); if (quantasCamadas() >= n) break; } }
    else leHash(); // avançar: reabre a ficha do endereço; o resto não reabre
    acerta();
  });
  function iniciaHistorico() {
    const s = history.state, l = s && s.gl > 0 && Array.isArray(s.abas) ? s.abas : [];
    abas = l.length < 8 && l[l.length - 1] === E.aba && l.every(a => ['inicio', 'mapa', 'lista', 'cartas', 'guia', 'segredos', 'armas', 'album'].includes(a)) ? [...l] : [E.aba]; // recarregou: as entradas continuam lá
    if (!s || s.gl == null) try { history.replaceState({ gl: 0, abas }, '', semHash()); } catch { /* sem histórico */ }
    histPronto = true; historico(); // já, para o endereço da ficha não sumir na partida
  }
  function leHash() {
    const [k, id] = alvoHash() || [], t = topoFolha();
    if (k === 'c') { if (!t || t.id !== id) { if (!outra && !['cartas', 'guia', 'segredos', 'armas', 'inicio'].includes(E.aba)) trocaAba('cartas'); abreFolha({ tipo: 'carta', id }); } }
    else if (k === 'v') { if (outra) saiOutra(); if (!t || t.id !== id) abreFicha(id); }
    else if (k === 's' || k === 't' || k === 'a') { if (!t || t.id !== id) { if (outra) saiOutra(); k === 's' ? abreFolha({ tipo: 'segredo', id }) : k === 'a' ? abreFolha({ tipo: 'arma', id }) : inicio.abreTema(id); } }
    else if (folha.open && t && ['ficha', 'carta', 'segredo', 'arma', 'tema'].includes(t.tipo)) fechaFolha();
  }

  /* ---- marcar ---- */
  function marca(id, on, quieto) {
    const antes = ganhas(); guardadas.delete(id);
    salva(p => on ? p.add(id) : p.delete(id)); desenhaProgresso(); desenhaFiltros();
    const it = F.status === 'todos' && acha($('linhas'), id);
    if (it) { it.classList.toggle('pego', on); it.classList.toggle('agora', on); setTimeout(() => it.classList.remove('agora'), 800); it.querySelector('[data-pego]').checked = on; } else if (F.status !== 'todos') desenhaLista();
    desenhaPinos(); if (folha.open && topoFolha() && topoFolha().tipo !== 'sobre') desenhaFolha();
    if (!quieto && !(folha.open && !larga.matches)) toast(semDisco ? `${on ? 'Marcado' : 'Desmarcado'}, mas não será salvo neste navegador` : on ? 'Guardado na garagem' : 'Desmarcado', () => marca(id, !on, true));
    premia(antes);
  }

  /* ---- conquistas ---- */
  let conq = null, tMedalha; const avisadas = new Set(); // cada uma é anunciada uma vez por visita
  const ganhas = () => new Set(conq ? conq.lista().filter(c => c.ok).map(c => c.id) : []);
  function escondeMedalha() { clearTimeout(tMedalha); $('medalha').innerHTML = ''; }
  function premia(antes) {
    const l = conq.lista().filter(c => c.ok && !antes.has(c.id) && !avisadas.has(c.id)); if (!l.length) return;
    l.forEach(c => avisadas.add(c.id));
    const c = l[l.length - 1], m = $('medalha'), modal = folha.open && !larga.matches;
    (modal ? folha : document.body).insertBefore(m, modal ? null : folha); // a ficha aberta no celular cobre todo o resto
    m.innerHTML = `<button type="button" data-acao="conquistas"><span class="cq-m cq-s${c.selo}">${c.ic}</span><span class="cq-tx"><small>Conquista desbloqueada</small><b>${esc(c.nome)}</b>${l.length > 1 ? `<small>e mais ${l.length - 1}</small>` : ''}</span></button><span class="confete" aria-hidden="true">${Array.from({ length: 18 }, (_, i) => `<i style="--x:${(i * 73 % 100 - 50) * 3.2}px;--y:${70 + i * 37 % 90}px;--g:${i * 97 % 540}deg;--h:${['#f976b0', '#ffab84', '#ffdf80', '#89f5e3', '#bdb1ff'][i % 5]}"></i>`).join('')}</span>`;
    clearTimeout(tMedalha); tMedalha = setTimeout(escondeMedalha, 4500);
  }
  // avisos para o leitor de tela: as regiões já estão na página, só o texto entra e sai
  let tDiz;
  function diz(t) {
    clearTimeout(tDiz); $('diz').textContent = $('folha-diz').textContent = '';
    if (t) tDiz = setTimeout(() => { $(folha.open && !larga.matches ? 'folha-diz' : 'diz').textContent = t; tDiz = setTimeout(diz, 5000); }, 150);
  }
  let tToast, antesToast = null; // de onde o foco veio ao entrar no aviso
  const noToast = () => $('toast').contains(document.activeElement);
  const focaAba = () => { (E.aba === 'inicio' ? inicio.foco() : E.aba === 'mapa' ? $('tela') : E.aba === 'cartas' ? cartas.foco() : E.aba === 'guia' ? roteiro.foco() : $('n-lista')).focus({ preventScroll: true }); if (document.activeElement === document.body) (document.querySelector('[data-aba][aria-current]') || $('b-inicio')).focus({ preventScroll: true }); }; // o início das Cartas não tem título que receba foco
  $('toast').addEventListener('focusin', e => { if (!$('toast').contains(e.relatedTarget)) antesToast = e.relatedTarget; });
  function someToast() {
    const foco = noToast(), a = antesToast; antesToast = null; $('toast').hidden = true; if (!foco) return;
    if (a && a.isConnected && a.offsetParent) a.focus({ preventScroll: true });
    if (document.activeElement !== a || !a) focaAba();
  }
  // foca: quando o botão usado deixou de existir (zerar), o foco vai para o Desfazer
  function toast(t, desfaz, foca) {
    $('toast-txt').textContent = t; $('toast').hidden = false; $('toast-bt').hidden = !desfaz; diz(t);
    $('toast-bt').onclick = () => { someToast(); desfaz(); if (document.activeElement === document.body) focaAba(); };
    if (foca && document.activeElement === document.body) $('toast-bt').focus({ preventScroll: true });
    // com o foco ou o mouse no aviso, ele espera; no toque, até 20 s
    const mouse = matchMedia('(hover: hover)').matches; let vezes = 0;
    const vence = () => { if ((noToast() || (mouse && $('toast').matches(':hover'))) && (mouse || vezes++ < 3)) tToast = setTimeout(vence, 5000); else someToast(); };
    clearTimeout(tToast); tToast = setTimeout(vence, 5000);
  }

  /* ---- ações por delegação ---- */
  document.addEventListener('change', e => {
    if (e.target.matches('[data-pego]')) marca(e.target.closest('[data-id]').dataset.id, e.target.checked);
    if (e.target.matches('[data-spoiler]')) { E.spoiler = e.target.checked; if (!E.spoiler) revelado = null; salva(); desenhaFolha(); }
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-acao]'); if (!b) return;
    const it = b.closest('[data-id]'), t = topoFolha(), id = it ? it.dataset.id : t && t.id;
    ({
      ficha: () => abreFicha(id), ver: () => vaiAoMapa(POR.get(id)), alterna: () => marca(id, !peguei.has(id)),
      refoto: () => { if (cartas && cartas.eh(id)) { cartas.refoto(id); return; } const l = fotosDe(POR.get(id), true); if (!l.length) return; l.forEach(f => FOTOS.esquece(f.u.href)); desenhaLista(); desenhaPinos(); if (folha.open) desenhaFolha(); },
      fav: () => favorita(id),
      camera: () => escolheFoto(id, true), galeria: () => escolheFoto(id), tirafoto: () => tiraFoto(id, b),
      semfoto: () => { F.foto = F.foto === 'sem' ? 'todas' : 'sem'; mudou(); const x = document.querySelector('[data-acao=semfoto]'); if (x) x.focus({ preventScroll: true }); },
      revela: () => { revelado = id; desenhaFolha(); }, dessel: fechaCartao,
      limpar: () => { const r = F.regs.length > 0; Object.assign(F, PADRAO, { cats: [], tipos: [], regs: [], ordem: F.ordem }); fechaPainel(true); mudou(r); },
      compartilha: () => compartilha(b), copia: salvaCopia, recupera: () => $('arq-copia').click(), descopia: () => desfazCopia(),
      sobre: () => { msgCopia = ''; abreFolha({ tipo: 'sobre' }); }, conquistas: () => { escondeMedalha(); msgCopia = ''; abreFolha({ tipo: 'conquistas' }); },
      zerar: () => confirma(`Você vai desmarcar ${plural(V.filter(x => peguei.has(x.id)).length, 'veículo', 'veículos')}.`, zera)
    })[b.dataset.acao]();
  });
  $('conf-nao').onclick = () => $('confirma').close();
  let aoConfirmar = null;
  function confirma(texto, sim, titulo = 'Zerar o progresso?', botao = 'Zerar tudo') { $('conf-t').textContent = titulo; $('conf-sim').textContent = botao; $('conf-p').textContent = texto; aoConfirmar = sim; $('confirma').showModal(); $('conf-nao').focus(); acerta(); }
  $('confirma').addEventListener('close', () => acerta());
  $('conf-sim').onclick = () => { $('confirma').close(); aoConfirmar(); };
  function zera() {
    const antes = [...peguei]; salva(p => p.clear()); tudo(); if (folha.open) larga.matches ? desenhaFolha() : fechaFolha(); // o Desfazer não aparece por cima da folha no celular
    toast('Progresso zerado', () => { salva(p => antes.forEach(i => p.add(i))); tudo(); if (folha.open) desenhaFolha(); }, true);
  }
  $('chips').addEventListener('click', e => {
    const b = e.target.closest('[data-cat]'); if (!b) return;
    const c = b.dataset.cat; if (c === '*') { F.fav = !F.fav; mudou(); return; } if (!c) F.fav = false; F.cats = !c ? [] : F.cats.includes(c) ? F.cats.filter(x => x !== c) : [...F.cats, c]; if (!soCarros()) F.tipos = []; mudou();
  });
  $('tipos-c').addEventListener('click', e => { const b = e.target.closest('[data-tipo]'); if (!b) return; const c = b.dataset.tipo; F.tipos = !c ? [] : F.tipos.includes(c) ? F.tipos.filter(x => x !== c) : [...F.tipos, c]; mudou(); });
  $('seg').addEventListener('click', e => { const s = e.target.dataset.status; if (s) { F.status = s; mudou(); } });
  $('ordem').onchange = e => { F.ordem = e.target.value; mudou(); };

  /* ---- busca e sugestões ---- */
  let sug = [], outros = [], digitou = false, tDigita = 0;
  // segredos e armas só entram depois do aviso de spoiler
  function achaOutros() {
    const ps = norm(F.q).trim().split(/\s+/).filter(Boolean); outros = [];
    if (ps.join('').length > 1) for (const [g, m] of [['Segredos', segredos], ['Armas', armas], ['Cartas', cartas]]) if (m && (!m.visto || m.visto())) outros.push(...m.busca(ps).slice(0, 4).map(x => ({ g, ...x })));
  }
  function escolheOutro(x) { digitou = false; F.q = ''; q.blur(); mudou(); sugere(false); if (outra) saiOutra(); x.abre(); }
  const q = $('q');
  const melhores = l => { const { tem: n } = procura(); return l.sort((a, b) => n.get(a) - n.get(b) || porNome(a, b)); };
  function sugere(b) {
    const c = $('sugestoes');
    if (!b || !norm(F.q).trim() || E.aba !== 'mapa' || larga.matches) { c.hidden = true; sug = []; return; }
    const r = melhores([...procura().tem.keys()]); achaOutros();
    sug = r.slice(0, outros.length ? 5 : 8);
    const dentro = new Set(filtrados().map(v => v.id)), pinos = r.filter(v => dentro.has(v.id) && tem(v)).length, resto = r.slice(sug.length).filter(v => dentro.has(v.id)).length;
    const hV = sug.length ? `${outros.length ? '<p class="sug-t">Veículos</p>' : ''}${avisoPerto()}${pinos > 1 ? `<button type="button" class="sug-ir" data-ir="mapa">Ver os ${pinos} no mapa</button>` : ''}<ul aria-label="Sugestões">${sug.map((v, i) => `<li><button type="button" data-sug="${i}" class="cor-${v.categoria}">${ARTE.icone(v.categoria)}<span><b>${esc(v.nome)}</b><small>${local(v)}${tem(v) ? '' : ' · sem pino'}${dentro.has(v.id) ? '' : ' · fora dos filtros'}</small></span></button></li>`).join('')}</ul>${resto ? `<button type="button" class="sug-ir" data-ir="lista">Ver mais ${plural(resto, 'veículo', 'veículos')}</button>` : ''}` : '';
    const hO = ['Segredos', 'Armas', 'Cartas'].map(g => { const m = outros.filter(x => x.g === g); return m.length ? `<p class="sug-t">${g}</p><ul aria-label="${g}">${m.map(x => `<li><button type="button" data-outro="${outros.indexOf(x)}">${x.ic}<span><b>${esc(IDIOMA.pronto(x.n))}</b><small>${esc(IDIOMA.pronto(x.l))}</small></span></button></li>`).join('')}</ul>` : ''; }).join('');
    // o que casou de verdade vem antes dos nomes só parecidos
    c.innerHTML = (procura().perto && hO ? hO + hV : hV + hO) || '<p class="nota">Nada em Leonida com esse nome.</p>';
    c.hidden = false;
  }
  // Enter: o nome de um só veículo leva a ele; um lugar ou um modelo com vários mostra todos no mapa
  function entra() {
    const l = melhores(filtrados()), { tem: n, nomes } = procura(), todos = melhores([...n.keys()]), certo = !procura().perto && n.get(todos[0]) === 0;
    if (nomes.size !== 1 && !certo && l.filter(tem).length > 1) { digitou = false; q.blur(); sugere(false); mostraAchados(); $('tela').focus({ preventScroll: true }); return; }
    const v = nomes.size === 1 ? [...nomes][0] : todos[0];
    if (!larga.matches) escolhe(v); else { const w = l.includes(v) && tem(v) ? v : l.find(tem); if (w) vaiAoMapa(w); }
  }
  function escolhe(v) {
    digitou = false; F.q = ''; q.blur(); mudou(); sugere(false); if (outra) saiOutra();
    if (tem(v)) vaiAoMapa(v); else abreFicha(v.id);
  }
  q.addEventListener('input', () => {
    F.q = q.value.slice(0, 80); digitou = true; clearTimeout(tDigita);
    // uma ou duas letras acham quase tudo: a Lista espera uma pausa para não travar quem digita
    if ((E.aba === 'lista' || larga.matches) && /^\s*\S{1,2}\s*$/.test(F.q)) { $('q-limpar').hidden = false; tDigita = setTimeout(mudou, 200); } else mudou();
    sugere(true);
  });
  q.addEventListener('focus', () => { BUSCA.prepara(); sugere(true); });
  // terminou de digitar tocando fora: se nenhum achado estiver à vista, o mapa vai até eles
  q.addEventListener('blur', () => {
    if (!digitou || larga.matches) return; digitou = false;
    setTimeout(() => { if (F.q.trim() && !folha.open && !E.sel && document.activeElement !== q && nenhumAVista()) mostraAchados(); }, 200);
  });
  q.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      if (E.aba === 'mapa' && !larga.matches && outros.length && !$('sugestoes').hidden && (!procura().tem.size || procura().perto)) { e.preventDefault(); escolheOutro(outros[0]); }
      else if (E.aba === 'mapa' && norm(F.q).trim() && procura().tem.size) { e.preventDefault(); if (outra) saiOutra(); entra(); }
      else q.blur();
    } else if (e.key === 'ArrowDown' && (sug.length || outros.length)) { e.preventDefault(); $('sugestoes').querySelector('button').focus(); }
    else if (e.key === 'Escape' && F.q) { e.stopPropagation(); F.q = ''; mudou(); sugere(false); }
  });
  $('sugestoes').addEventListener('click', e => { const b = e.target.closest('[data-sug]'), ir = e.target.closest('[data-ir]'); if (b) escolhe(sug[+b.dataset.sug]); const ou = e.target.closest('[data-outro]'); if (ou) escolheOutro(outros[+ou.dataset.outro]);
    if (!ir) return;
    digitou = false; sugere(false); q.blur(); if (outra) saiOutra();
    if (ir.dataset.ir === 'mapa') { mostraAchados(); $('tela').focus({ preventScroll: true }); } else { trocaAba('lista'); $('lista').scrollTop = 0; $('n-lista').focus({ preventScroll: true }); }
  });
  $('sugestoes').addEventListener('keydown', e => {
    const l = [...$('sugestoes').querySelectorAll('button')], i = l.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); (l[i + 1] || l[0]).focus(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); (l[i - 1] || q).focus(); }
    if (e.key === 'Escape') { e.stopPropagation(); q.focus(); sugere(false); }
  });
  $('q-limpar').onclick = () => { F.q = ''; mudou(); q.focus(); sugere(false); };
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || $('confirma').open) return;
    if ($('z-marca').getAttribute('aria-pressed') === 'true') { $('z-marca').click(); return; }
    if (painel) fechaPainel(true); else if (!$('legenda').hidden) { legenda(false); $('z-legenda').focus(); }
    else if (folha.open && larga.matches) fechaFolha(); else if (cartaoAberto() && !folha.open) fechaCartao(); else if (solo() && !folha.open) saiSolo(); else if ($('app').classList.contains('cheia')) cheia(false);
  });

  /* ---- abas e laço geral ---- */
  const COL = ['cartas', 'segredos', 'armas'], naCol = a => COL.includes(a) || a === 'album', PAG = { lista: 'Veículos', guia: 'Guia', cartas: 'Coleção', segredos: 'Coleção', armas: 'Coleção', album: 'Coleção' };
  function mostraAba(a) {
    for (const x of ['inicio', 'mapa', 'lista', 'cartas', 'guia', 'segredos', 'armas', 'album']) $('app').classList.toggle('aba-' + x, a === x);
    for (const x of ['mapa', 'lista']) $(x).setAttribute('role', a === x ? 'main' : 'region');
    $('app').classList.toggle('na-colecao', naCol(a)); $('app').classList.toggle('com-pag', a in PAG); $('pag-t').textContent = PAG[a] || '';
    const geral = a === 'mapa' && !larga.matches; $('q').placeholder = geral ? 'Buscar em Leonida' : 'Buscar veículo ou lugar'; $('q-rot').textContent = $('q').placeholder;
    document.querySelectorAll('[data-aba]').forEach(b => [a === 'album' ? 'cartas' : a, naCol(a) ? 'colecao' : ''].includes(b.dataset.aba) ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
    contaFiltros();
  }
  function trocaAba(a) {
    const volta = a === 'mapa' && E.aba !== 'mapa' && F.pos === 'sem';
    const deInicio = pronto && E.aba === 'inicio' && a !== 'inicio' && !E.avisoVisto;
    poeSolo(false); E.aba = a; if (COL.includes(a)) E.col = a; if (a !== 'inicio') ultima = a; fechaPainel(); a === 'inicio' ? $('b-inicio').setAttribute('aria-current', 'page') : $('b-inicio').removeAttribute('aria-current');
    if (deInicio) { E.avisoVisto = true; $('aviso').hidden = true; } /* o aviso legal já estava na tela de entrada */ sugere(false); legenda(false); escondeMedalha();
    if (volta) F.pos = 'todas'; // esse filtro esvaziaria o mapa
    if (a !== 'mapa' && $('app').classList.contains('cheia')) alternaCheia();
    mostraAba(a); if (a === 'mapa' || a === 'lista') poeLista(); if (a === 'mapa') { if (pinosVelhos) desenhaPinos(); mapa.medir(); }
    desenhaProgresso(); if (a === 'cartas') cartas.desenha(); if (a === 'guia') roteiro.desenha(); if (a === 'segredos') segredos.desenha(); if (a === 'armas') armas.desenha(); if (a === 'album') album.desenha(); if (a === 'inicio') { inicio.desenha(); inicio.vista(); }
    if (volta) tudo();
    salva(); acerta();
    if (deInicio && a === 'mapa') toast('Toque em um pino para ver onde está.');
  }
  const tenhoCol = a => !!{ cartas, segredos, armas }[a];
  $('b-inicio').onclick = () => { fechaFolha(true); if (E.aba === 'inicio') inicio.inicio(); else { trocaAba('inicio'); inicio.inicio(); inicio.foco().focus({ preventScroll: true }); } };
  document.querySelectorAll('[data-aba]').forEach(b => { b.onclick = () => {
    fechaFolha(true); if (outra) saiOutra();
    const a = b.dataset.aba !== 'colecao' ? b.dataset.aba : naCol(E.aba) && E.aba !== 'album' ? E.aba : COL.find(x => x === (E.aba === 'album' ? 'cartas' : E.col) && tenhoCol(x)) || COL.find(tenhoCol);
    if (a === 'cartas' && E.aba === 'cartas') cartas.inicio(); else { const ja = E.aba === a && { guia: roteiro, segredos, armas }[E.aba]; trocaAba(a); if (ja) ja.inicio(); } // tocar de novo na aba volta ao começo
  }; });
  function tudo() { if (E.aba === 'inicio') inicio.desenha(); if (segredos && E.aba === 'segredos') segredos.desenha(); if (armas && E.aba === 'armas') armas.desenha(); desenhaProgresso(); desenhaFiltros(); desenhaLista(); desenhaPinos(); }
  // o cartão não fica aberto com um veículo que os filtros esconderam
  function soltaSel() {
    if (!E.sel || filtrados().some(v => v.id === E.sel)) return;
    const foco = $('cartao').contains(document.activeElement);
    E.sel = null; if (foco) $('tela').focus({ preventScroll: true });
  }
  function mudou(regiao) {
    soltaSel(); desenhaProgresso();
    desenhaFiltros(); desenhaLista(); $('lista').scrollTop = 0; desenhaPinos(regiao); // o enquadramento da região usa os pinos
    if (regiao) mapa.regioes(F.regs, true);
    salva();
  }
  let album = null; // fotos da pessoa, dentro da aba Cartas
  let ganhasCartas = null; // como estavam na última mudança do álbum
  const cartas = temCartas ? Cartas({
    dados: D.cartas, raiz: $('cartas'), esc, norm, url, sitio, plural, fontes, T, naoBaixada, hMinhaFoto, hEnvia, FAV, abreFolha, fechaFolha, desenhaFolha, topoFolha, trocaEndereco: () => acerta(), mudouAlbum: () => acerta(), poeOutra, confirma, toast, diz, PINO,
    larga: () => larga.matches, folhaAberta: () => folha.open, noMapa: () => !!outra, mudou() { const a = ganhasCartas; ganhasCartas = ganhas(); desenhaProgresso(); if (outra) desenhaPinos(); if (a) premia(a); }, conquistas: () => conq ? conq.botao() : '', album: () => album ? album.botao() : '', pinos: () => { if (outra) desenhaPinos(); }
  }) : null;
  const roteiro = D.guia ? Guia({ dados: D.guia, raiz: $('guia'), esc, plural, abreFolha, confirma, toast, apoio: document.querySelector('#lista .doa').outerHTML, temVeiculo: i => POR.has(i), temCarta: i => !!cartas && cartas.eh(cartas.idDe(i)), idCarta: i => cartas.idDe(i), mudou: () => desenhaProgresso() }) : null;
  const segredos = D.segredos ? Segredos({ dados: D.segredos, raiz: $('segredos'), esc, norm, hManda, PINO, aceitou: () => { if (armas) armas.aceita(); }, plural, url, sitio, fontes, T, naoBaixada, abreFolha, desenhaFolha, topoFolha, poeOutra, confirma, toast, FAV, apoio: document.querySelector('#lista .doa').outerHTML, temVeiculo: i => POR.has(i), larga: () => larga.matches, folhaAberta: () => folha.open, pinos: () => { if (outra) desenhaPinos(); }, mudou: () => { desenhaProgresso(); if (outra) desenhaPinos(); } }) : null;
  const armas = D.armas ? Armas({ dados: D.armas, raiz: $('armas'), esc, norm, hManda, PINO, aceitou: () => { if (segredos) segredos.aceita(); }, plural, url, sitio, fontes, T, naoBaixada, abreFolha, desenhaFolha, topoFolha, poeOutra, confirma, toast, FAV, apoio: document.querySelector('#lista .doa').outerHTML, larga: () => larga.matches, folhaAberta: () => folha.open, pinos: () => { if (outra) desenhaPinos(); }, mudou: () => { desenhaProgresso(); if (outra) desenhaPinos(); } }) : null;
  if (armas) $('armas').hidden = false; else document.querySelector('[data-aba=armas]').hidden = true;
  if (segredos) $('segredos').hidden = false; else document.querySelector('[data-aba=segredos]').hidden = true;
  album = cartas && window.Album ? Album({ raiz: $('album'), esc, plural, confirma, toast, abre: () => trocaAba('album'), volta: () => { trocaAba('cartas'); $('al-bt').focus({ preventScroll: true }); }, naTela: () => E.aba === 'album', mudou: () => { if (E.aba === 'cartas') cartas.desenha(); } }) : null;
  if (album) $('album').hidden = false;
  if (roteiro) $('guia').hidden = false; else document.querySelector('[data-aba=guia]').hidden = true;
  if (cartas) $('cartas').hidden = false; else document.querySelector('[data-aba=cartas]').hidden = true;
  for (const a of COL) if (!tenhoCol(a)) document.querySelector(`[data-camada=${a}]`).hidden = true;
  if (!COL.some(tenhoCol)) document.querySelector('[data-aba=colecao]').hidden = true;
  conq = Conquistas({ V, CATS, REGS, SEM, esc, tenho: id => peguei.has(id), cartas: () => cartas && cartas.numeros() }); ganhasCartas = ganhas();
  const marcou = () => peguei.size > 0 || !!(cartas && cartas.tidas().length) || !!(roteiro && roteiro.tidas().length) || !!(segredos && (segredos.tidas().length || segredos.passos().length)) || !!(armas && armas.tidas().length) || FAV.lista().length > 0;
  const inicio = window.Inicio && D.inicio && segredos ? Inicio({
    dados: D.inicio, raiz: $('inicio'), esc, url, V, naoBaixada, abreFolha, segredos, armas, guia: roteiro, foto, local, linhaV: i => linha(POR.get(i)), fotoV: i => POR.get(i).foto_url, tenho: i => peguei.has(i), apoio: document.querySelector('#lista .doa').outerHTML,
    ultima: () => ultima, usa: () => jaUsou || marcou(), vai: a => { trocaAba(a); if (a === 'lista') $('n-lista').focus({ preventScroll: true }); else focaAba(); },
    favoritos: () => ({ v: nFav(), k: cartas ? FAV.lista().filter(i => cartas.eh(i)).length : 0, s: segredos.favoritos(), a: armas ? armas.favoritos() : 0 }), favVeiculos: () => { Object.assign(F, PADRAO, { cats: [], tipos: [], regs: [], ordem: F.ordem, fav: true }); trocaAba('lista'); mudou(); $('n-lista').focus({ preventScroll: true }); },
    numeros: () => { const c = cartas && cartas.numeros(); return { v: [V.filter(v => peguei.has(v.id)).length, V.length], s: segredos.total(), a: armas && armas.total(), k: c && [c.n, c.t], g: roteiro && roteiro.total() }; }
  }) : null;
  if (inicio) $('inicio').hidden = false; else $('b-inicio').hidden = true;
  $('aviso').hidden = E.avisoVisto; $('aviso-n').textContent = V.length;
  $('b-aviso').onclick = () => { E.avisoVisto = true; $('aviso').hidden = true; salva(); mapa.medir(true); if (E.aba === 'mapa') $('tela').focus({ preventScroll: true }); };
  iniciaMapa(); trocaAba(E.aba); pronto = true; trocaMapa();
  HD.le().catch(() => { /* sem acesso */ });
  if (E.base === 'oficial') OFICIAL.le().then(async f => { if (f && !arquivo) { arquivo = await OFICIAL.confere(f); falhou = false; trocaMapa(); } }).catch(() => { /* sem arquivo guardado */ });
  FOTOS.le().then(n => { if (n) fotosMudaram(); }).catch(() => { /* sem acesso: só as fotos dos sites */ });
  leHash(); iniciaHistorico(); larga.addEventListener('change', poeLista);
  $('app').classList.add('pronto');
  const deSites = [...new Set(V.map(v => fUrl(v.foto_url)).filter(Boolean).map(u => u.href))];
  window.GARAGEM = { camadas, copia: salvaCopia, marcou, fotosCartas: () => cartas ? cartas.fotos() : [], artes: () => cartas ? cartas.artes() : [], fotosSegredos: () => [...V.map(v => v.foto_lugar && fUrl(v.foto_lugar.url)).filter(Boolean).map(u => u.href), ...(segredos ? segredos.fotos() : []), ...(armas ? armas.fotos() : [])], fotos: () => deSites, redesenha: () => { desenhaProgresso(); desenhaLista(); if (cartas) cartas.desenha(); if (folha.open) desenhaFolha(); }, estado: () => ({ ...mapa.estado(), filtros: { ...F }, peguei: [...peguei], aba: E.aba, sel: E.sel }) }; // leitura, para testes
})();
