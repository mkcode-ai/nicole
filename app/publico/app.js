// Tela do Estúdio da Nicole. Sem bibliotecas. Todos os dados vêm da API do próprio app (mesmo endereço).
'use strict';
(() => {
  // ---------- Ajudantes ----------
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  function h(tag, attrs, ...filhos) {
    const el = document.createElement(tag);
    if (attrs) for (const [k, v] of Object.entries(attrs)) {
      if (v === null || v === undefined || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'texto') el.textContent = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const f of filhos.flat()) if (f !== null && f !== undefined && f !== false) el.append(f.nodeType ? f : String(f));
    return el;
  }
  function icone(nome) {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('class', 'ic'); s.setAttribute('aria-hidden', 'true');
    const u = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    u.setAttribute('href', '#i-' + nome); s.append(u);
    return s;
  }
  // Marca de lápis vermelho: círculo (aprovada) ou X (reprovada). Desenha na hora se "animar".
  function marcaLapis(tipo, animar) {
    const NS = 'http://www.w3.org/2000/svg';
    const s = document.createElementNS(NS, 'svg');
    s.setAttribute('class', 'marca-lapis' + (animar ? ' desenhar' : ''));
    s.setAttribute('viewBox', '0 0 90 160'); s.setAttribute('preserveAspectRatio', 'none'); s.setAttribute('aria-hidden', 'true');
    const tracos = tipo === 'aprovada'
      ? ['M 49 6 C 77 6 87 40 86 80 C 85 122 70 154 44 153 C 18 152 4 120 4 80 C 4 40 19 7 42 6 C 54 5 62 9 68 14']
      : ['M 12 20 C 33 62 57 108 79 144', 'M 79 18 C 58 62 35 106 11 146'];
    for (const d of tracos) {
      const p = document.createElementNS(NS, 'path');
      p.setAttribute('d', d); p.setAttribute('pathLength', '100');
      s.append(p);
    }
    return s;
  }
  const vazio = (v) => v === null || v === undefined || v === '';
  function usd(v, casas) {
    if (vazio(v) || !isFinite(v)) return '—';
    const c = casas !== undefined ? casas : (Math.abs(v) > 0 && Math.abs(v) < 0.1 ? 3 : 2);
    return 'US$ ' + Number(v).toLocaleString('pt-BR', { minimumFractionDigits: c, maximumFractionDigits: c });
  }
  const plural = (n, um, varios) => n + ' ' + (n === 1 ? um : varios);
  const hora = (ms) => new Date(ms).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  function nomeDia(ms) {
    const d = new Date(ms); const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
    const dif = Math.round((hoje - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 86400000);
    if (dif === 0) return 'Hoje';
    if (dif === 1) return 'Ontem';
    const t = d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'short' });
    return t.charAt(0).toUpperCase() + t.slice(1);
  }
  const NOME_ESTADO = { enviando: 'enviando', revelando: 'revelando…', conferir: 'conferir', aprovada: 'aprovada', reprovada: 'reprovada', falhou: 'falhou' };
  const NOME_PARTE = { roupa: 'roupa', lugar: 'lugar', pose: 'pose', extras: 'extras' };
  const TITULO_PARTE = { roupa: 'Roupa', lugar: 'Lugar', pose: 'Pose', extras: 'Detalhes extras' };
  function novaChave() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    const b = new Uint8Array(16); crypto.getRandomValues(b);
    return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
  }
  function cobranca(f) {
    if (!f.enviada) return 'não enviada, não cobrada';
    if (f.custo === null) return 'conferindo cobrança';
    return f.custo > 0 ? 'cobrada ' + usd(f.custo) : 'não cobrada';
  }

  // ---------- API ----------
  class ErroApi extends Error { constructor(m, status, tipo) { super(m); this.status = status; this.tipo = tipo; } }
  async function api(metodo, caminho, corpo) {
    let r;
    try {
      r = await fetch(caminho, { method: metodo, credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-Nicole': '1' }, body: corpo ? JSON.stringify(corpo) : undefined });
    } catch (e) {
      throw new ErroApi('Sem conexão com o notebook. Confira se ele está ligado e, no celular, se o Tailscale está conectado.', 0, 'conexao');
    }
    let j = null;
    try { j = await r.json(); } catch (e) { j = null; }
    if (r.status === 401 && j && j.tipo === 'pin' && caminho !== '/api/entrar') { mostrarPin(); throw new ErroApi(j.erro, 401, 'pin'); }
    if (!r.ok) throw new ErroApi((j && j.erro) || 'Algo deu errado no app. Tente de novo.', r.status, j && j.tipo);
    return j;
  }

  // ---------- Estado da tela ----------
  const E = {
    estado: null, parte: 'estudio', qtd: 1,
    pedido: { texto: '', partes: null, cena: null, entendidoDe: null },
    entendendo: false, orc: null, orcErro: null, orcando: false, orcSeq: 0,
    chave: null, enviando: false,
    roupa: null, // {id, descricao, completei, pessoa, previa} | {conferindo, previa} | {erro, previa}
    base: null, // foto dela para trocar só a roupa: {id, previa, formato, origem} | {conferindo, previa} | {erro, previa}
    conferir: [], decididasAgora: new Map(), galeria: [], filtro: 'todas',
    vistasRevelando: new Set(), chegaram: new Set(),
    timer: null,
  };

  function aviso(msg, bom) {
    const el = $('#aviso-geral');
    el.textContent = msg; el.classList.toggle('bom', !!bom); el.hidden = false;
    clearTimeout(aviso.t); aviso.t = setTimeout(() => { el.hidden = true; }, bom ? 3500 : 6500);
  }

  // ---------- PIN ----------
  function mostrarPin(texto) {
    $('#app').hidden = true; $('#tela-pin').hidden = false;
    pararAtualizacao();
    if (texto) $('#pin-texto').textContent = texto;
    setTimeout(() => $('#campo-pin').focus(), 50);
  }
  $('#form-pin').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const pin = $('#campo-pin').value.trim();
    const erro = $('#pin-erro'); erro.hidden = true;
    if (!/^\d{6}$/.test(pin)) { erro.textContent = 'O PIN tem 6 números.'; erro.hidden = false; return; }
    const b = $('#form-pin button'); b.disabled = true; b.textContent = 'Entrando…';
    try {
      await api('POST', '/api/entrar', { pin });
      $('#campo-pin').value = '';
      $('#tela-pin').hidden = true;
      await abrirApp();
    } catch (e) { erro.textContent = e.message; erro.hidden = false; $('#campo-pin').select(); }
    finally { b.disabled = false; b.textContent = 'Entrar'; }
  });

  // ---------- Início ----------
  async function iniciar() {
    let a;
    try { a = await api('GET', '/api/acesso'); } catch (e) { mostrarPin(); $('#pin-erro').textContent = e.message; $('#pin-erro').hidden = false; return; }
    if (a.entrou) return abrirApp();
    if (!a.temPin) {
      mostrarPin('O PIN ainda não foi criado. Abra o app no notebook e crie o PIN em Histórico → Ajustes.');
      $('#form-pin').hidden = true;
      return;
    }
    mostrarPin('Digite o PIN de 6 números.');
  }

  async function abrirApp() {
    $('#app').hidden = false; $('#tela-pin').hidden = true;
    await atualizarEstado();
    irPara(lerParteDoEndereco() || 'estudio', true);
    agendarAtualizacao();
  }

  function lerParteDoEndereco() {
    const p = location.hash.replace('#', '');
    return ['estudio', 'conferir', 'galeria', 'historico', 'ajustes'].includes(p) ? p : null;
  }

  // ---------- Atualização periódica ----------
  function pararAtualizacao() { clearTimeout(E.timer); E.timer = null; }
  function agendarAtualizacao() {
    pararAtualizacao();
    const rapido = E.estado && E.estado.revelando > 0;
    E.timer = setTimeout(async () => {
      if (document.visibilityState === 'visible') {
        try { await atualizarEstado(); if (E.parte === 'conferir') await carregarConferir(); } catch (e) { /* tenta de novo */ }
      }
      agendarAtualizacao();
    }, rapido ? 4000 : 30000);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && !$('#app').hidden) {
      atualizarEstado().then(() => { if (E.parte === 'conferir') carregarConferir(); }).catch(() => {});
      agendarAtualizacao();
    }
  });

  async function atualizarEstado() {
    const antes = E.estado;
    E.estado = await api('GET', '/api/estado');
    // fotos que acabaram de chegar ganham a animação de "revelar"
    for (const f of E.estado.tira) {
      if (f.estado === 'revelando' || f.estado === 'enviando') E.vistasRevelando.add(f.id);
      else if (E.vistasRevelando.has(f.id)) { E.vistasRevelando.delete(f.id); E.chegaram.add(f.id); }
    }
    desenharTopo();
    desenharTira();
    if (!antes) prepararSugestoesIniciais();
    $('#ousadia-atual').textContent = E.estado.ajustes.ousadia || 'sensual';
    if (!antes || antes.ajustes.formato !== E.estado.ajustes.formato || antes.motor.id !== E.estado.motor.id) {
      $('#formato-atual').textContent = E.estado.ajustes.formato;
      if (antes && (E.pedido.cena || modoBase())) orcar();
    }
    desenharPagar();
  }

  function desenharTopo() {
    const s = E.estado;
    const g = s.gasto;
    const el = $('#gasto'); el.textContent = '';
    el.append('hoje ', h('b', { texto: usd(g.hoje, 2) }), ' · mês ' + usd(g.mes, 2));
    if (g.aConferir) el.append(h('span', { class: 'conferindo', texto: ' · a conferir' }));
    $('#faixa-teste').hidden = !s.modoTeste;
    const fm = $('#faixa-motor');
    if (!s.motor.disponivel.ok) { fm.textContent = 'O motor "' + s.motor.nome + '" não pode gerar agora: ' + s.motor.disponivel.motivo; fm.hidden = false; }
    else fm.hidden = true;
    const c = $('#contador-conferir');
    c.textContent = s.conferir; c.hidden = !s.conferir;
    c.setAttribute('aria-label', plural(s.conferir, 'foto', 'fotos') + ' para conferir');
  }

  // ---------- Navegação ----------
  function irPara(parte, semHistorico) {
    E.parte = parte;
    for (const sec of $$('.parte')) sec.hidden = sec.dataset.parte !== parte;
    const naBarra = parte === 'ajustes' ? 'historico' : parte;
    for (const b of $$('.barra button')) {
      if (b.dataset.ir === naBarra) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    }
    if (!semHistorico) history.replaceState(null, '', '#' + parte);
    window.scrollTo(0, 0);
    if (parte !== 'conferir') E.decididasAgora.clear();
    if (parte === 'conferir') carregarConferir();
    if (parte === 'galeria') carregarGaleria();
    if (parte === 'historico') carregarHistorico();
    if (parte === 'ajustes') desenharAjustes();
  }
  for (const b of $$('.barra button')) b.addEventListener('click', () => irPara(b.dataset.ir));
  window.addEventListener('hashchange', () => { const p = lerParteDoEndereco(); if (p && p !== E.parte && !$('#app').hidden) irPara(p, true); });

  // ---------- Tira de filme ----------
  function quadroFoto(f, opcoes = {}) {
    const classe = 'quadro ' + f.estado + (opcoes.mini ? ' mini' : '');
    const caixa = h('div', { class: 'moldura-caixa' });
    const foto = h('div', { class: 'quadro-foto' });
    if (f.url && f.estado !== 'revelando') foto.append(h('img', { src: f.url, alt: 'Foto nº ' + f.quadro, loading: 'lazy', decoding: 'async', class: E.chegaram.has(f.id) ? 'foto-chega' : null }));
    if (f.estado === 'revelando' || f.estado === 'enviando') foto.append(opcoes.mini ? h('span', { class: 'rotulo-estado', texto: '…' }) : rotuloRevelando(f));
    if (f.estado === 'falhou') foto.append(h('span', { class: 'rotulo-estado', texto: 'falhou' }));
    caixa.append(foto);
    if (f.estado === 'aprovada' || f.estado === 'reprovada') caixa.append(marcaLapis(f.estado, false));
    const num = h('span', { class: 'quadro-num' }, h('span', { texto: String(f.quadro) }), opcoes.mini ? null : h('span', { class: 'est', texto: ['revelando', 'enviando', 'falhou'].includes(f.estado) ? '' : NOME_ESTADO[f.estado] }));
    return h('button', { type: 'button', class: classe, 'aria-label': 'Foto nº ' + f.quadro + ', ' + NOME_ESTADO[f.estado], onclick: () => abrirFoto(f, opcoes.lista || [f]) }, caixa, num);
  }

  function desenharTira() {
    const tira = $('#tira'); tira.textContent = '';
    const fotos = E.estado.tira.slice().reverse();
    if (!fotos.length) {
      tira.append(h('p', { class: 'tira-vazia', texto: 'As fotos que você gerar aparecem aqui, numeradas como num rolo de filme.' }));
      return;
    }
    const rolo = h('div', { class: 'tira-rolo' });
    for (const f of fotos) rolo.append(quadroFoto(f, { lista: fotos }));
    tira.append(rolo);
    requestAnimationFrame(() => { rolo.scrollLeft = rolo.scrollWidth; });
  }

  // Foto revelando: rótulo com o tempo desde o envio (o relógio anda sozinho).
  function rotuloRevelando(f) {
    const el = h('span', { class: 'rotulo-estado' }, 'revelando…');
    if (f.criadoEm) { el.append(h('small', { class: 'rotulo-tempo', 'data-desde': String(f.criadoEm), 'aria-hidden': 'true' })); setTimeout(ligarTique, 0); }
    return el;
  }

  // Abrir uma foto vinda da tira ou do histórico.
  function abrirFoto(f, lista) {
    if (f.estado === 'revelando' || f.estado === 'enviando') return aviso('A foto nº ' + f.quadro + ' ainda está revelando. Fica pronta em cerca de 1 minuto.', true);
    if (f.estado === 'falhou') return folhaFalhou(f);
    abrirVisor(lista.filter((x) => x.url && !['revelando', 'enviando', 'falhou'].includes(x.estado)), f.id);
  }

  // ---------- Pedido ----------
  const campoTexto = $('#campo-texto');
  function crescerTexto() { campoTexto.style.height = 'auto'; campoTexto.style.height = Math.min(220, campoTexto.scrollHeight + 2) + 'px'; }
  campoTexto.addEventListener('input', () => {
    E.pedido.texto = campoTexto.value;
    crescerTexto();
    desenharPagar();
  });
  $('#form-pedido').addEventListener('submit', (ev) => { ev.preventDefault(); entender(); });
  campoTexto.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)) { ev.preventDefault(); entender(); } });

  const roupaMexendo = () => !!(E.roupa && (E.roupa.separando || E.roupa.voltando));
  const roupaAtual = () => (E.roupa && E.roupa.id && !roupaMexendo() ? E.roupa.id : null);
  const roupaEsperando = () => !!(E.roupa && (E.roupa.conferindo || roupaMexendo()));
  function pedidoDesatualizado() { return E.pedido.cena && (roupaEsperando() || E.pedido.entendidoDe !== campoTexto.value.trim() || (E.pedido.roupaId || null) !== roupaAtual()); }

  // Modo "foto dela": troca só a roupa numa foto da Nicole. Não passa pelo "Entender pedido".
  function modoBase() { return !!(E.base && E.base.id); }
  function baseAtiva() { return !!(E.base && !E.base.erro); }
  function seguirComRoupa() { if (modoBase()) { E.chave = null; E.msgGerar = null; orcar(); } else entender(null); }

  async function entender(partes) {
    if (E.entendendo) return;
    const av = $('#aviso-pedido'); av.hidden = true;
    if (baseAtiva()) {
      if (E.base.conferindo) { av.textContent = 'Espere terminar de conferir a foto dela.'; av.hidden = false; return; }
      if (!roupaAtual()) { av.textContent = roupaEsperando() ? 'Espere terminar a roupa.' : 'Anexe a roupa que ela vai vestir.'; av.hidden = false; return; }
      return orcar();
    }
    if (E.roupa && E.roupa.conferindo) { av.textContent = 'Espere terminar de conferir a roupa.'; av.hidden = false; return; }
    if (roupaMexendo()) { av.textContent = 'Espere terminar de separar a roupa.'; av.hidden = false; return; }
    const texto = campoTexto.value.trim();
    const roupaId = roupaAtual();
    const usar = partes !== undefined ? partes : (pedidoDesatualizado() || !E.pedido.cena ? null : E.pedido.partes);
    E.entendendo = true;
    const b = $('#btn-entender'); b.disabled = true; b.textContent = 'Entendendo…';
    mostrarAndamento($('#pedido-andamento'), 'entender', Date.now());
    try {
      const r = await api('POST', '/api/entender', { texto, partes: usar, roupaId });
      if (!r.ok) {
        av.textContent = r.mensagem; av.hidden = false;
        if (r.motivo !== 'vazio') limparEntendido();
        return;
      }
      E.pedido = { texto, partes: r.partes, cena: r.cena, entendidoDe: texto, roupaId, completei: r.completei || (roupaId && E.roupa.completei) || '' };
      E.chave = null; E.msgGerar = null;
      lembrarUsadas(r.partes);
      desenharEntendido();
      orcar();
    } catch (e) {
      av.textContent = e.message; av.hidden = false;
    } finally {
      E.entendendo = false; b.disabled = false; b.textContent = 'Entender pedido';
      esconderAndamento($('#pedido-andamento'));
      atualizarEstado().catch(() => {});
    }
  }

  function limparEntendido() {
    E.pedido = { texto: campoTexto.value, partes: null, cena: null, entendidoDe: null };
    E.orc = null; E.orcErro = null;
    desenharEntendido(); desenharPagar();
  }

  function desenharEntendido() {
    const caixa = $('#entendido'), et = $('#etiquetas');
    et.textContent = '';
    const p = E.pedido.partes;
    $('#etiquetas-inicio').hidden = !!p;
    caixa.hidden = !p;
    const nota = $('#completei');
    nota.hidden = !(p && E.pedido.completei);
    nota.textContent = p && E.pedido.completei ? 'Ajustei: ' + E.pedido.completei + (E.pedido.roupaId ? ' (a foto só tinha uma peça).' : '. Toque em roupa para trocar.') : '';
    if (!p) return;
    for (const k of ['roupa', 'lugar', 'pose', 'extras']) {
      if (!p[k] && k === 'extras') { et.append(h('button', { type: 'button', class: 'etiqueta etiqueta-vazia', onclick: () => folhaParte(k) }, icone('mais'), 'detalhe')); continue; }
      et.append(h('button', { type: 'button', class: 'etiqueta' + (p[k] ? '' : ' etiqueta-vazia'), 'aria-label': 'Trocar ' + NOME_PARTE[k], onclick: () => folhaParte(k) },
        h('b', { texto: NOME_PARTE[k] }), p[k] || 'escolher'));
    }
  }

  function prepararSugestoesIniciais() {
    const c = $('#etiquetas-inicio');
    $$('.etiqueta', c).forEach((x) => x.remove());
    for (const k of ['roupa', 'lugar', 'pose']) c.append(h('button', { type: 'button', class: 'etiqueta etiqueta-vazia', onclick: () => folhaParte(k) }, icone('mais'), NOME_PARTE[k]));
  }

  // Sugestões já usadas, guardadas só neste aparelho.
  function usadas(k) { try { return JSON.parse(localStorage.getItem('nicole-usadas-' + k) || '[]'); } catch (e) { return []; } }
  function lembrarUsadas(partes) {
    for (const k of ['roupa', 'lugar', 'pose']) {
      if (!partes || !partes[k]) continue;
      const l = [partes[k]].concat(usadas(k).filter((x) => x !== partes[k])).slice(0, 6);
      try { localStorage.setItem('nicole-usadas-' + k, JSON.stringify(l)); } catch (e) { /* sem espaço */ }
    }
  }

  function trocarParte(k, valor) {
    const partes = Object.assign({}, E.pedido.cena && !pedidoDesatualizado() ? E.pedido.partes : {});
    if (valor) partes[k] = valor; else delete partes[k];
    fecharFolha();
    entender(partes);
  }

  // ---------- Folha de baixo ----------
  const folha = $('#folha');
  function abrirFolha(titulo, ...conteudo) {
    $('#folha-titulo').textContent = titulo;
    const corpo = $('#folha-corpo'); corpo.textContent = ''; corpo.append(...conteudo);
    if (!folha.open) folha.showModal();
    corpo.scrollTop = 0;
  }
  function fecharFolha() { if (folha.open) folha.close(); }
  folha.addEventListener('click', (ev) => { if (ev.target === folha) fecharFolha(); });
  $('[data-fechar-folha]').addEventListener('click', fecharFolha);

  function folhaParte(k) {
    if (k === 'roupa' && roupaAtual()) {
      return abrirFolha('Roupa',
        h('p', { class: 'confirmar-texto', texto: 'A roupa vem da foto anexada. Para escrever outra roupa, remova a foto.' }),
        h('div', { class: 'folha-rodape' },
          h('button', { type: 'button', class: 'btn btn-fantasma', onclick: fecharFolha }, 'Manter'),
          h('button', { type: 'button', class: 'btn btn-claro', onclick: () => { fecharFolha(); tirarRoupa(); } }, 'Remover a foto')));
    }
    const atual = E.pedido.partes && E.pedido.partes[k];
    const grupo = (titulo, lista) => lista.length ? h('div', { class: 'folha-grupo' }, h('h3', { texto: titulo }),
      h('div', { class: 'etiquetas' }, lista.map((v) => h('button', { type: 'button', class: 'etiqueta', onclick: () => trocarParte(k, v) }, v)))) : null;
    const campo = h('input', { class: 'campo', type: 'text', maxlength: '160', placeholder: 'Escreva do seu jeito', value: atual || '', 'aria-label': 'Escrever ' + NOME_PARTE[k] });
    const form = h('form', { class: 'folha-campo', onsubmit: (ev) => { ev.preventDefault(); const v = campo.value.trim(); if (v) trocarParte(k, v); } },
      campo, h('button', { type: 'submit', class: 'btn btn-claro' }, 'Usar'));
    abrirFolha(TITULO_PARTE[k],
      k !== 'extras' ? grupo('Usadas por você', usadas(k)) : null,
      k !== 'extras' ? grupo('Sugestões', (E.estado.sugestoes[k] || [])) : h('p', { class: 'sutil', texto: 'Algo a mais na foto: quem tira a foto, enquadramento, um objeto na mão…' }),
      form,
      atual && k === 'extras' ? h('div', { class: 'folha-rodape' }, h('button', { type: 'button', class: 'btn btn-fantasma', onclick: () => trocarParte(k, null) }, 'Tirar detalhe')) : null);
  }

  // ---------- Roupa anexada (a foto da peça vira a 5ª imagem do motor) ----------
  const arquivoRoupa = $('#arquivo-roupa');
  $('#btn-anexar-roupa').addEventListener('click', () => arquivoRoupa.click());
  arquivoRoupa.addEventListener('change', () => { const f = arquivoRoupa.files && arquivoRoupa.files[0]; arquivoRoupa.value = ''; if (f) anexarRoupa(f); });
  $('#btn-tirar-roupa').addEventListener('click', () => tirarRoupa());
  // No PC: arrastar a foto para cima do pedido ou colar (Ctrl+V) um print da loja.
  const caixaPedido = $('#form-pedido .cartao');
  caixaPedido.addEventListener('dragover', (ev) => { if (ev.dataTransfer && Array.from(ev.dataTransfer.types || []).includes('Files')) { ev.preventDefault(); caixaPedido.classList.add('soltar'); } });
  caixaPedido.addEventListener('dragleave', (ev) => { if (!caixaPedido.contains(ev.relatedTarget)) caixaPedido.classList.remove('soltar'); });
  caixaPedido.addEventListener('drop', (ev) => {
    caixaPedido.classList.remove('soltar');
    const f = ev.dataTransfer && Array.from(ev.dataTransfer.files || []).find((x) => /^image\//.test(x.type));
    if (f) { ev.preventDefault(); anexarRoupa(f); }
  });
  campoTexto.addEventListener('paste', (ev) => {
    const item = ev.clipboardData && Array.from(ev.clipboardData.items || []).find((x) => x.kind === 'file' && /^image\//.test(x.type));
    if (item) { ev.preventDefault(); anexarRoupa(item.getAsFile()); }
  });

  // Diminui no próprio aparelho (no máximo 1280 px, JPEG): envio rápido pelo celular e formato que o app aceita.
  async function reduzirFoto(arquivo, MAX = 1280, qualidade = 0.88) {
    let img;
    try { img = await createImageBitmap(arquivo); } catch (e) {
      img = await new Promise((ok, falha) => {
        const u = URL.createObjectURL(arquivo); const i = new Image();
        i.onload = () => { URL.revokeObjectURL(u); ok(i); };
        i.onerror = () => { URL.revokeObjectURL(u); falha(new Error('foto')); };
        i.src = u;
      });
    }
    const esc = Math.min(1, MAX / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.width * esc)); c.height = Math.max(1, Math.round(img.height * esc));
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); // PNG com fundo transparente vira fundo branco
    ctx.drawImage(img, 0, 0, c.width, c.height);
    if (img.close) img.close();
    return c.toDataURL('image/jpeg', qualidade);
  }

  // ---------- Andamento: o que está acontecendo agora (barra, etapas e tempo) ----------
  // As etapas seguem a ordem do que o servidor faz; o tempo de cada uma é a média (estimativa, não medição).
  const ANDAMENTO = {
    roupa: { tipico: 9, etapas: [['Preparando a foto', 0], ['Olhando a roupa: peças, tecido e cor', 1.2], ['Conferindo se a roupa pode ser usada', 5]] },
    separar: { tipico: 40, etapas: [['Enviando a foto ao WaveSpeed', 0], ['Tirando a pessoa e deixando só a roupa', 4], ['Conferindo o resultado', 30]] },
    base: { tipico: 9, etapas: [['Preparando a foto', 0], ['Comparando com o rosto oficial da Nicole', 1.5], ['Conferindo se ela está sozinha e vestida', 5]] },
    baseGaleria: { tipico: 2, etapas: [['Preparando a foto dela', 0]] },
    entender: { tipico: 7, etapas: [['Lendo o seu pedido', 0], ['Montando roupa, lugar e pose', 2.5], ['Conferindo o pedido', 5.5]] },
    gerar: { tipico: 6, etapas: [['Conferindo preço e saldo', 0], ['Enviando as fotos de referência', 1], ['Pedindo a foto ao WaveSpeed', 3.5]] },
  };
  let andamentoTimer = null;

  // Mostra o andamento num lugar da tela; se já é a mesma espera, só deixa seguir (não reinicia).
  function mostrarAndamento(lugar, tipo, inicio) {
    if (!lugar) return;
    const atual = lugar.firstElementChild;
    if (atual && atual.dataset.tipo === tipo && Number(atual.dataset.inicio) === inicio) return;
    lugar.textContent = '';
    lugar.append(h('div', { class: 'andamento', role: 'status', 'data-tipo': tipo, 'data-inicio': String(inicio) },
      h('div', { class: 'andamento-barra', 'aria-hidden': 'true' }, h('i')),
      h('ol', { class: 'andamento-etapas' }, ...ANDAMENTO[tipo].etapas.map(([t]) => h('li', { texto: t }))),
      h('p', { class: 'andamento-tempo', 'aria-hidden': 'true' })));
    ligarTique();
  }
  function esconderAndamento(lugar) { if (lugar && lugar.firstChild) lugar.textContent = ''; }
  function ligarTique() { tiqueAndamento(); if (!andamentoTimer) andamentoTimer = setInterval(tiqueAndamento, 250); }

  function tiqueAndamento() {
    const els = document.querySelectorAll('.andamento[data-inicio]'), relogios = document.querySelectorAll('[data-desde]');
    if (!els.length && !relogios.length) { clearInterval(andamentoTimer); andamentoTimer = null; return; }
    const agora = Date.now();
    for (const el of els) {
      const cfg = ANDAMENTO[el.dataset.tipo], s = (agora - Number(el.dataset.inicio)) / 1000;
      // A barra anda rápido no começo e vai freando: nunca chega ao fim antes de terminar de verdade.
      el.querySelector('.andamento-barra i').style.transform = 'scaleX(' + Math.min(0.94, 1 - Math.exp(-s / (cfg.tipico * 0.6))).toFixed(3) + ')';
      let i = 0; cfg.etapas.forEach(([, desde], k) => { if (s >= desde) i = k; });
      el.querySelectorAll('.andamento-etapas li').forEach((li, k) => { li.className = k < i ? 'feita' : k === i ? 'agora' : ''; });
      const seg = Math.floor(Math.max(0, s));
      el.querySelector('.andamento-tempo').textContent = s > cfg.tipico * 2 ? seg + ' s · demorando mais que o normal, ainda trabalhando' : seg + ' s · costuma levar uns ' + cfg.tipico + ' s';
    }
    for (const r of relogios) r.textContent = Math.floor(Math.max(0, agora - Number(r.dataset.desde)) / 1000) + ' s';
  }

  // Resposta do servidor → roupa na tela (a foto com pessoa já vale; separar é opcional).
  function roupaDaResposta(r, previa) {
    return { id: r.id, descricao: r.descricao, completei: r.completei || '', pessoa: !!r.pessoa, separada: !!r.separada, temOriginal: !!r.temOriginal,
      podeSeparar: !!r.podeSeparar, precoSeparar: r.precoSeparar || (E.roupa && E.roupa.precoSeparar) || null, previa: r.separada ? r.url : (previa || r.url) };
  }

  let roupaSeq = 0;
  async function anexarRoupa(arquivo) {
    const seq = ++roupaSeq;
    E.roupa = { conferindo: true, previa: null, inicio: Date.now() };
    desenharRoupa();
    let previa;
    try { previa = await reduzirFoto(arquivo); } catch (e) {
      if (seq !== roupaSeq) return;
      E.roupa = { erro: 'Não consegui abrir esta foto. Tente outra (print ou foto em JPG ou PNG).', previa: null };
      return desenharRoupa();
    }
    if (seq !== roupaSeq) return;
    E.roupa.previa = previa; desenharRoupa(); desenharPagar();
    try {
      const r = await api('POST', '/api/roupas', { imagem: previa });
      if (seq !== roupaSeq) return;
      E.roupa = !r.ok ? { erro: r.mensagem, previa } : roupaDaResposta(r, previa);
    } catch (e) {
      if (seq !== roupaSeq) return;
      E.roupa = { erro: e.message, previa };
    }
    desenharRoupa();
    atualizarEstado().catch(() => {});
    if (E.roupa.id) seguirComRoupa(); // já entende o pedido com a roupa (ou, na foto dela, já pega o preço)
    else desenharPagar();
  }

  function tirarRoupa() {
    roupaSeq++;
    const tinha = E.pedido.roupaId;
    E.roupa = null;
    desenharRoupa();
    if (baseAtiva()) { E.orcSeq++; E.orc = null; E.orcando = false; E.chave = null; desenharPagar(); return; }
    if (tinha && campoTexto.value.trim()) entender(null);
    else if (tinha) limparEntendido();
    else desenharPagar();
  }

  function desenharRoupa() {
    const r = E.roupa, cartao = $('#roupa-cartao'), mini = $('#roupa-miniatura');
    $('#btn-anexar-roupa').hidden = !!r;
    cartao.hidden = !r;
    desenharModo();
    if (!r) return esconderAndamento($('#roupa-andamento'));
    mini.textContent = '';
    if (r.previa) mini.append(h('img', { src: r.previa, alt: '' }));
    const ocupada = !!(r.conferindo || r.separando || r.voltando);
    cartao.classList.toggle('conferindo', ocupada);
    cartao.classList.toggle('erro', !!r.erro);
    $('.roupa-titulo', cartao).textContent = r.erro ? 'Não deu para usar' : r.separada ? 'Roupa separada' : r.pessoa ? 'Roupa da foto com pessoa' : 'Roupa da foto';
    $('#roupa-texto').textContent = r.conferindo ? 'Conferindo a roupa'
      : r.separando ? 'Separando a roupa da pessoa'
        : r.voltando ? 'Voltando à foto original'
          : r.erro ? r.erro
            : r.descricao + (r.separada ? '. Se não ficou igual, volte à foto original.' : r.pessoa ? '. Uso só a roupa: rosto e corpo da pessoa não vão para a Nicole.' : '')
              + (r.erroSeparar ? ' ' + r.erroSeparar : '');
    if (r.conferindo) mostrarAndamento($('#roupa-andamento'), 'roupa', r.inicio);
    else if (r.separando) mostrarAndamento($('#roupa-andamento'), 'separar', r.inicioSeparar);
    else esconderAndamento($('#roupa-andamento'));
    const sep = $('#btn-separar-roupa'), orig = $('#btn-original-roupa');
    sep.hidden = !r.podeSeparar || ocupada;
    sep.textContent = 'Separar só a roupa (opcional)' + (r.precoSeparar ? ' · ' + usd(r.precoSeparar) : '');
    orig.hidden = !r.separada || !r.temOriginal || ocupada;
  }

  // Depois de separar ou voltar: a roupa é a mesma (mesmo id), só muda a foto. Preço e pedido continuam valendo.
  function roupaTrocouFoto() {
    desenharRoupa();
    atualizarEstado().catch(() => {});
    if (modoBase() && !E.orc) orcar(); else desenharPagar();
  }

  // Opcional: 1 imagem paga para tirar a pessoa. O preço está no botão; tocar é a confirmação.
  $('#btn-separar-roupa').addEventListener('click', async () => {
    const r = E.roupa;
    if (!r || !r.podeSeparar || r.separando || r.voltando) return;
    const seq = roupaSeq;
    r.separando = true; r.inicioSeparar = Date.now(); r.erroSeparar = ''; desenharRoupa(); desenharPagar();
    try {
      const s = await api('POST', '/api/roupas/' + r.id + '/separar', { precoMostrado: r.precoSeparar || 0 });
      if (seq !== roupaSeq) return;
      E.roupa = roupaDaResposta(s, r.previa);
    } catch (e) {
      if (seq !== roupaSeq) return;
      r.separando = false;
      r.erroSeparar = 'Não separou: ' + e.message + ' A foto anexada continua valendo.';
      // Preço mudou: o botão passa a mostrar o novo valor e o próximo toque confirma.
      const m = /US\$ ([\d,]+)/.exec(e.message || '');
      if (e.tipo === 'preco' && m) { r.precoSeparar = Number(m[1].replace(',', '.')); r.erroSeparar = 'O preço de separar mudou (está no botão). Toque de novo para confirmar.'; }
    }
    roupaTrocouFoto();
  });

  // A separada saiu diferente: volta à foto original, sem custo.
  $('#btn-original-roupa').addEventListener('click', async () => {
    const r = E.roupa;
    if (!r || !r.separada || r.separando || r.voltando) return;
    const seq = roupaSeq;
    r.voltando = true; r.erroSeparar = ''; desenharRoupa(); desenharPagar();
    try {
      const s = await api('POST', '/api/roupas/' + r.id + '/original', {});
      if (seq !== roupaSeq) return;
      E.roupa = roupaDaResposta(s, null);
    } catch (e) {
      if (seq !== roupaSeq) return;
      r.voltando = false; r.erroSeparar = e.message;
    }
    roupaTrocouFoto();
  });

  // ---------- Foto dela (troca só a roupa; rosto, pose, lugar e luz ficam iguais) ----------
  const arquivoBase = $('#arquivo-base');
  $('#btn-foto-dela').addEventListener('click', () => folhaFotoDela());
  arquivoBase.addEventListener('change', () => { const f = arquivoBase.files && arquivoBase.files[0]; arquivoBase.value = ''; if (f) baseDoCelular(f); });
  $('#btn-tirar-base').addEventListener('click', () => tirarBase());

  async function folhaFotoDela() {
    const grade = h('div', { class: 'grade-bases', 'aria-busy': 'true' });
    const nota = h('p', { class: 'sutil', texto: 'Carregando as fotos…' });
    abrirFolha('Foto dela',
      h('div', { class: 'base-escolher' },
        h('p', { class: 'confirmar-texto', texto: 'Escolha uma foto da Nicole. Só a roupa muda: rosto, pose, lugar e luz ficam iguais.' }),
        h('button', { type: 'button', class: 'btn btn-claro', onclick: () => { fecharFolha(); arquivoBase.click(); } }, 'Mandar do celular'),
        h('div', { class: 'folha-grupo' }, h('h3', { texto: 'Da Galeria e do Conferir' }), nota, grade)));
    let lista = [];
    try {
      const [aprov, conf] = await Promise.all([api('GET', '/api/fotos?estado=aprovada'), api('GET', '/api/fotos?estado=conferir')]);
      lista = aprov.concat(conf.filter((f) => f.estado === 'conferir')).filter((f) => f.url);
    } catch (e) { nota.textContent = e.message; return; }
    grade.removeAttribute('aria-busy');
    if (!lista.length) { nota.textContent = 'Ainda não há fotos prontas no app. Mande uma do celular.'; return; }
    nota.remove();
    for (const f of lista) {
      grade.append(h('button', { type: 'button', 'aria-label': 'Usar a foto nº ' + f.quadro, onclick: () => { fecharFolha(); baseDaGaleria(f); } },
        h('img', { src: f.url, alt: '', loading: 'lazy' }), h('span', { class: 'num', texto: 'nº ' + f.quadro })));
    }
  }

  let baseSeq = 0;
  async function baseDaGaleria(f) {
    const seq = ++baseSeq;
    E.base = { conferindo: true, previa: f.url, inicio: Date.now(), andamento: 'baseGaleria' };
    entrarNaBase();
    try {
      const r = await api('POST', '/api/bases/da-foto', { fotoId: f.id });
      if (seq !== baseSeq) return;
      E.base = { id: r.id, previa: r.url, formato: r.formato, origem: 'galeria', quadro: f.quadro };
    } catch (e) {
      if (seq !== baseSeq) return;
      E.base = { erro: e.message, previa: f.url };
    }
    baseDefinida();
  }

  async function baseDoCelular(arquivo) {
    const seq = ++baseSeq;
    E.base = { conferindo: true, previa: null, inicio: Date.now(), andamento: 'base' };
    entrarNaBase();
    let previa;
    try { previa = await reduzirFoto(arquivo, 2048, 0.92); } catch (e) {
      if (seq !== baseSeq) return;
      E.base = { erro: 'Não consegui abrir esta foto. Tente outra (JPG ou PNG).', previa: null };
      return baseDefinida();
    }
    if (seq !== baseSeq) return;
    E.base.previa = previa; desenharBase();
    try {
      const r = await api('POST', '/api/bases', { imagem: previa });
      if (seq !== baseSeq) return;
      E.base = r.ok ? { id: r.id, previa: r.url, formato: r.formato, origem: 'celular' } : { erro: r.mensagem, previa };
    } catch (e) {
      if (seq !== baseSeq) return;
      E.base = { erro: e.message, previa };
    }
    atualizarEstado().catch(() => {});
    baseDefinida();
  }

  // Ao escolher a foto dela: o preço antigo não vale mais.
  function entrarNaBase() {
    E.orcSeq++; E.orc = null; E.orcErro = null; E.orcando = false; E.chave = null; E.msgGerar = null;
    $('#aviso-pedido').hidden = true;
    desenharBase(); desenharPagar();
  }

  function baseDefinida() {
    desenharBase();
    if (modoBase() && roupaAtual()) orcar(); else desenharPagar();
  }

  function tirarBase() {
    baseSeq++;
    E.base = null;
    E.orcSeq++; E.orc = null; E.orcErro = null; E.orcando = false; E.chave = null; E.msgGerar = null;
    desenharBase();
    // Volta ao pedido normal: se já havia um pedido entendido, mostra o preço dele de novo.
    if (E.pedido.cena && !pedidoDesatualizado()) orcar(); else desenharPagar();
  }

  function desenharBase() {
    const b = E.base, cartao = $('#base-cartao'), mini = $('#base-miniatura');
    $('#btn-foto-dela').hidden = !!b;
    cartao.hidden = !b;
    desenharModo();
    if (!b) return esconderAndamento($('#base-andamento'));
    mini.textContent = '';
    if (b.previa) mini.append(h('img', { src: b.previa, alt: '' }));
    cartao.classList.toggle('conferindo', !!b.conferindo);
    if (b.conferindo) mostrarAndamento($('#base-andamento'), b.andamento, b.inicio); else esconderAndamento($('#base-andamento'));
    cartao.classList.toggle('erro', !!b.erro);
    $('#base-titulo').textContent = b.erro ? 'Não deu para usar' : b.quadro ? 'Foto dela · nº ' + b.quadro : 'Foto dela';
    $('#base-texto').textContent = b.conferindo ? (b.andamento === 'base' ? 'Conferindo se é a Nicole' : 'Preparando a foto dela')
      : b.erro ? b.erro
        : 'Troco só a roupa. Rosto, pose, lugar e luz ficam iguais.';
  }

  // O que muda na tela entre o pedido normal e a troca de roupa na foto dela.
  function desenharModo() {
    const base = baseAtiva(), r = E.roupa;
    $('#anexos').classList.toggle('cheio', !!(E.base || r));
    $('#btn-entender').hidden = base;
    $('#btn-prontos').hidden = base;
    $('#etiquetas-inicio').hidden = base || !!E.pedido.partes;
    $('#entendido').hidden = base || !E.pedido.partes;
    $('#fixo').textContent = base ? 'Só a roupa muda; o rosto segue o rosto oficial da Nicole' : 'Rosto, corpo e cabelo vêm fixos da Nicole';
    $('#formato-linha').hidden = base;
    $('#formato-base').hidden = !base;
    $('#formato-base-valor').textContent = E.base && E.base.formato ? 'da foto dela (' + E.base.formato + ')' : 'igual ao da foto dela';
    campoTexto.placeholder = base ? 'Opcional: algum ajuste na roupa. Ex.: alças mais finas'
      : r && !r.erro ? 'Onde e como? Ex.: provador da loja, selfie no espelho (a roupa vem da foto)' : 'Ex.: biquíni vermelho na praia, de costas, fim de tarde';
  }

  // Botão "Trocar a roupa" no visor: a foto aberta vira a foto dela no Estúdio.
  function trocarRoupaDaFoto(f) {
    fecharVisor();
    irPara('estudio');
    baseDaGaleria(f);
  }

  $('#btn-prontos').addEventListener('click', () => {
    abrirFolha('Pedidos prontos',
      h('p', { class: 'sutil', texto: 'As cenas que passaram no teste do motor. Toque para usar e ajustar.' }),
      h('div', { class: 'lista-prontos' }, E.estado.prontos.map((p) => h('button', { type: 'button', class: 'pronto', onclick: () => { campoTexto.value = p.texto; E.pedido.texto = p.texto; crescerTexto(); fecharFolha(); entender(null); } },
        h('b', { texto: p.titulo }), h('span', { texto: p.texto })))));
  });

  // ---------- Quantidade e preço ----------
  for (const b of $$('.qtd button')) b.addEventListener('click', () => {
    E.qtd = Number(b.dataset.qtd);
    for (const x of $$('.qtd button')) { const on = x === b; x.classList.toggle('ligado', on); x.setAttribute('aria-checked', String(on)); }
    E.chave = null; E.msgGerar = null;
    if (E.pedido.cena || modoBase()) orcar(); else desenharPagar();
  });

  async function orcar() {
    if (!E.estado) return;
    const base = modoBase();
    if (base ? !roupaAtual() : !E.pedido.cena) return;
    const seq = ++E.orcSeq;
    E.orcando = true; E.orcErro = null; desenharPagar();
    try {
      const r = await api('POST', '/api/orcar', base
        ? { baseId: E.base.id, roupaId: roupaAtual(), texto: campoTexto.value.trim(), qtd: E.qtd }
        : { cena: E.pedido.cena, formato: E.estado.ajustes.formato, qtd: E.qtd, roupaId: E.pedido.roupaId || null });
      if (seq !== E.orcSeq) return;
      if (!r.ok) { E.orc = null; E.orcErro = r.motivo; } else E.orc = r;
    } catch (e) {
      if (seq !== E.orcSeq) return;
      E.orc = null; E.orcErro = e.message;
    } finally {
      if (seq === E.orcSeq) { E.orcando = false; desenharPagar(); }
    }
  }

  function desenharPagar() {
    const pr = $('#preco'), valor = $('.preco-valor', pr), teto = $('.preco-teto', pr), rot = $('.preco-rotulo', pr);
    const btn = $('#btn-gerar'), av = $('#aviso-gerar');
    const q = E.qtd;
    btn.textContent = E.enviando ? 'Enviando…' : 'Gerar ' + plural(q, 'foto', 'fotos');
    if (E.enviando) mostrarAndamento($('#gerar-andamento'), 'gerar', E.enviandoDesde); else esconderAndamento($('#gerar-andamento'));
    pr.classList.toggle('carregando', E.orcando);
    av.hidden = true; av.classList.remove('erro'); av.textContent = '';
    let pode = false;
    rot.textContent = q > 1 ? 'preço das ' + q + ' fotos' : 'preço';
    if (!E.estado) { valor.textContent = '—'; teto.textContent = ''; }
    else if (!E.estado.motor.disponivel.ok) { valor.textContent = '—'; teto.textContent = 'motor indisponível'; }
    else if (E.base && E.base.conferindo) { valor.textContent = '—'; teto.textContent = 'conferindo a foto dela…'; }
    else if (modoBase() && !roupaAtual()) { valor.textContent = '—'; teto.textContent = (E.roupa && E.roupa.conferindo) ? 'conferindo a roupa…' : roupaMexendo() ? 'separando a roupa…' : 'anexe a roupa que ela vai vestir'; }
    else if (!modoBase() && !E.pedido.cena) { valor.textContent = '—'; teto.textContent = 'entenda o pedido primeiro'; }
    else if (!modoBase() && pedidoDesatualizado()) { valor.textContent = '—'; teto.textContent = (E.roupa && E.roupa.conferindo) ? 'conferindo a roupa…' : roupaMexendo() ? 'separando a roupa…' : 'o pedido mudou: toque em Entender pedido'; }
    else if (E.orcando) { valor.textContent = 'conferindo…'; teto.textContent = 'consultando o WaveSpeed'; }
    else if (E.orcErro || !E.orc) { valor.textContent = '—'; teto.textContent = 'sem preço'; av.textContent = (E.orcErro || 'Não consegui o preço.') + ' '; av.append(h('button', { type: 'button', class: 'btn btn-fantasma', onclick: orcar }, 'Tentar de novo')); av.classList.add('erro'); av.hidden = false; }
    else {
      const o = E.orc;
      valor.textContent = usd(o.total);
      if (o.simulado) teto.textContent = 'simulado: não cobra';
      else teto.textContent = (q > 1 ? usd(o.precoUnit) + ' cada · ' : '') + 'no máximo ' + usd(o.totalTeto);
      if (o.faltaSaldo) { av.textContent = 'Saldo insuficiente no WaveSpeed (' + usd(o.saldo, 2) + '): recarregue para gerar.'; av.classList.add('erro'); av.hidden = false; }
      else {
        pode = true;
        if (o.passaOrcamento) { av.textContent = 'Passa do orçamento do mês em até ' + usd(o.passaPor, 2) + '. O app vai pedir confirmação.'; av.hidden = false; }
      }
    }
    if (av.hidden && E.msgGerar) { av.textContent = E.msgGerar.texto; av.classList.toggle('erro', !!E.msgGerar.erro); av.hidden = false; av.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
    btn.disabled = !pode || E.enviando;
  }

  $('#btn-gerar').addEventListener('click', () => {
    if (!E.orc || E.enviando) return;
    if (E.orc.passaOrcamento) return confirmarOrcamento(E.orc, (ok) => { if (ok) gerar(true); });
    gerar(false);
  });

  function confirmarOrcamento(o, decidir) {
    abrirFolha('Passa do orçamento',
      h('p', { class: 'confirmar-texto' }, 'Esta geração passa do orçamento do mês (', h('b', { texto: usd(o.orcamento, 2) }), ') em até ', h('b', { texto: usd(o.passaPor, 2) }), '. Gerar mesmo assim?'),
      h('div', { class: 'folha-rodape' },
        h('button', { type: 'button', class: 'btn btn-fantasma', onclick: () => { fecharFolha(); decidir(false); } }, 'Não gerar'),
        h('button', { type: 'button', class: 'btn btn-acao', onclick: () => { fecharFolha(); decidir(true); } }, 'Gerar assim mesmo')));
  }

  async function gerar(confirmou) {
    if (E.enviando) return;
    E.enviando = true; E.enviandoDesde = Date.now();
    if (!E.chave) E.chave = novaChave();
    desenharPagar();
    E.msgGerar = null;
    const caixa = $('#gerar-andamento');
    if (caixa && caixa.scrollIntoView) caixa.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    try {
      const comum = { chaveEnvio: E.chave, qtd: E.qtd, precoMostrado: E.orc.precoUnit, confirmouOrcamento: confirmou === true };
      const r = await api('POST', '/api/gerar', modoBase()
        ? Object.assign(comum, { texto: campoTexto.value.trim(), baseId: E.base.id, roupaId: roupaAtual() })
        : Object.assign(comum, { texto: E.pedido.texto, partes: E.pedido.partes, cena: E.pedido.cena, roupaId: E.pedido.roupaId || null, formato: E.estado.ajustes.formato }));
      E.chave = null;
      const falhas = r.fotos.filter((f) => f.estado === 'falhou');
      const nums = r.quadros.map((n) => 'nº ' + n).join(', ');
      await atualizarEstado();
      E.enviando = false;
      if (falhas.length === r.fotos.length) E.msgGerar = { texto: falhas[0].erro || 'O envio falhou.', erro: true };
      else E.msgGerar = { texto: (r.fotos.length > 1 ? 'Fotos ' : 'Foto ') + nums + ' revelando. Ficam prontas em cerca de 1 minuto e aparecem em Conferir.' + (falhas.length ? ' ' + plural(falhas.length, 'falhou', 'falharam') + ': ' + falhas[0].erro : '') };
      desenharPagar();
      agendarAtualizacao();
      orcar();
    } catch (e) {
      E.enviando = false;
      if (e.tipo === 'orcamento') { desenharPagar(); return orcar().then(() => E.orc && confirmarOrcamento(E.orc, (ok) => { if (ok) gerar(true); })); }
      if (e.tipo === 'preco') { E.chave = null; await orcar(); }
      else if (e.status >= 400 && e.status < 500) E.chave = null; // recusado antes de criar: pode trocar a chave
      E.msgGerar = { texto: e.message, erro: true };
      desenharPagar();
    }
  }

  // ---------- Conferir ----------
  async function carregarConferir() {
    try { E.conferir = await api('GET', '/api/fotos?estado=conferir'); } catch (e) { return aviso(e.message); }
    desenharConferir();
  }

  function listaConferir() {
    const ids = new Set(E.conferir.map((f) => f.id));
    const extras = Array.from(E.decididasAgora.values()).filter((f) => !ids.has(f.id));
    return E.conferir.map((f) => E.decididasAgora.get(f.id) || f).concat(extras).sort((a, b) => b.quadro - a.quadro);
  }

  function desenharConferir() {
    const folhaC = $('#folha-conferir'); folhaC.textContent = '';
    const lista = listaConferir();
    if (!lista.length) {
      folhaC.append(h('div', { class: 'vazio' }, h('p', { texto: 'Nenhuma foto esperando. Quando você gerar, elas aparecem aqui para aprovar ou reprovar.' }),
        h('button', { type: 'button', class: 'btn btn-claro', onclick: () => irPara('estudio') }, 'Ir para o Estúdio')));
      return;
    }
    const abriveis = lista.filter((f) => f.url && f.estado !== 'revelando' && f.estado !== 'enviando');
    for (const f of lista) folhaC.append(cartaoFoto(f, abriveis));
  }

  function cartaoFoto(f, abriveis) {
    const pronta = f.url && f.estado !== 'revelando' && f.estado !== 'enviando';
    const moldura = h('div', { class: 'foto-moldura' });
    if (pronta) moldura.append(h('img', { src: f.url, alt: 'Foto nº ' + f.quadro, loading: 'lazy', decoding: 'async', class: E.chegaram.has(f.id) ? 'foto-chega' : null }));
    else moldura.append(rotuloRevelando(f));
    const caixa = h('div', { class: 'moldura-caixa' }, moldura);
    if (f.estado === 'aprovada' || f.estado === 'reprovada') caixa.append(marcaLapis(f.estado, f._animar));
    f._animar = false;
    const abrir = h('button', { type: 'button', class: 'foto-abrir', 'aria-label': 'Ver de perto a foto nº ' + f.quadro, disabled: !pronta, onclick: () => abrirVisor(abriveis, f.id) }, caixa);
    const num = h('p', { class: 'foto-num' }, h('span', { texto: 'nº ' + f.quadro }), h('span', { class: 'est', texto: f.estado === 'reprovada' && f.motivoNome ? f.motivoNome.toLowerCase() : NOME_ESTADO[f.estado] }));
    const acoes = h('div', { class: 'foto-acoes' });
    if (f.estado === 'conferir') {
      acoes.append(
        h('button', { type: 'button', class: 'btn btn-aprovar', onclick: () => decidir(f, 'aprovar') }, 'Aprovar'),
        h('button', { type: 'button', class: 'btn btn-reprovar', onclick: () => folhaReprovar(f) }, 'Reprovar'));
    }
    if (pronta) acoes.append(h('button', { type: 'button', class: 'btn btn-fantasma largo', onclick: () => outraVersao(f) }, icone('repetir'), 'Outra versão'));
    return h('article', { class: 'foto ' + f.estado }, abrir, num, h('p', { class: 'foto-pedido', texto: f.pedido.texto }), acoes);
  }

  async function decidir(f, decisao, motivo, texto) {
    try {
      const nova = await api('POST', '/api/fotos/' + f.id + '/decidir', { decisao, motivo, texto });
      nova._animar = decisao !== 'desfazer';
      if (decisao === 'desfazer') E.decididasAgora.delete(f.id); else E.decididasAgora.set(f.id, nova);
      const i = E.conferir.findIndex((x) => x.id === f.id);
      if (i >= 0) E.conferir[i] = nova; else E.conferir.push(nova);
      if (E.parte === 'conferir') desenharConferir();
      if (decisao !== 'desfazer') mostrarDesfazer(nova);
      atualizarEstado().catch(() => {});
      return nova;
    } catch (e) { aviso(e.message); return null; }
  }

  function mostrarDesfazer(f) {
    const caixa = $('#aviso-desfazer');
    $('#desfazer-texto').textContent = 'Foto nº ' + f.quadro + (f.estado === 'aprovada' ? ' aprovada' : ' reprovada');
    caixa.hidden = false;
    $('#btn-desfazer').onclick = async () => {
      caixa.hidden = true;
      const v = await decidir(f, 'desfazer');
      if (v && $('#visor').open) atualizarVisorFoto(v);
    };
    clearTimeout(mostrarDesfazer.t);
    mostrarDesfazer.t = setTimeout(() => { caixa.hidden = true; }, 7000);
  }

  function folhaReprovar(f, depois) {
    let escolhido = null;
    const botoes = Object.entries(E.estado.motivos).map(([k, nome]) => h('button', { type: 'button', 'aria-pressed': 'false', 'data-motivo': k, onclick: (ev) => {
      escolhido = k;
      for (const b of $$('.motivos button')) b.setAttribute('aria-pressed', String(b === ev.currentTarget));
      confirmar.disabled = false;
      if (k === 'outro') campo.focus();
    } }, nome));
    const campo = h('input', { class: 'campo', type: 'text', maxlength: '300', placeholder: 'Detalhe (opcional): ex. colar a mais', 'aria-label': 'Detalhe do motivo' });
    const confirmar = h('button', { type: 'button', class: 'btn btn-acao', disabled: true, onclick: async () => {
      confirmar.disabled = true;
      fecharFolha();
      const v = await decidir(f, 'reprovar', escolhido, campo.value.trim());
      if (v && depois) depois(v);
    } }, 'Reprovar foto');
    abrirFolha('Por que reprovar a nº ' + f.quadro + '?',
      h('div', { class: 'motivos' }, botoes),
      h('div', { class: 'folha-campo' }, campo),
      h('div', { class: 'folha-rodape' }, h('button', { type: 'button', class: 'btn btn-fantasma', onclick: fecharFolha }, 'Cancelar'), confirmar));
  }

  // Outra versão (ou tentar de novo): o mesmo pedido, com preço novo e um toque de confirmação.
  async function outraVersao(f, rotulo) {
    let o;
    try { o = await api('POST', '/api/fotos/' + f.id + '/orcar-outra'); } catch (e) { return aviso(e.message); }
    if (!o.ok) return aviso(o.motivo);
    const chave = novaChave();
    const linhas = [h('p', { class: 'confirmar-texto' }, 'O mesmo pedido da nº ' + f.quadro + ' de novo. Sai uma foto diferente.'),
      h('p', { class: 'confirmar-texto' }, 'Preço: ', h('b', { texto: usd(o.precoUnit) }), o.simulado ? ' (simulado, não cobra)' : ' (no máximo ' + usd(o.teto) + ')')];
    if (o.faltaSaldo) linhas.push(h('p', { class: 'aviso-erro', texto: 'Saldo insuficiente no WaveSpeed (' + usd(o.saldo, 2) + '): recarregue para gerar.' }));
    if (o.passaOrcamento) linhas.push(h('p', { class: 'confirmar-texto' }, 'Passa do orçamento do mês em até ', h('b', { texto: usd(o.passaPor, 2) }), '.'));
    const gerarB = h('button', { type: 'button', class: 'btn btn-acao', disabled: o.faltaSaldo, onclick: async () => {
      gerarB.disabled = true; gerarB.textContent = 'Enviando…';
      try {
        const r = await api('POST', '/api/fotos/' + f.id + '/outra', { chaveEnvio: chave, precoMostrado: o.precoUnit, confirmouOrcamento: !!o.passaOrcamento });
        fecharFolha();
        const nf = r.fotos[0];
        aviso(nf.estado === 'falhou' ? nf.erro : 'Foto nº ' + nf.quadro + ' revelando. Aparece em Conferir em cerca de 1 minuto.', nf.estado !== 'falhou');
        await atualizarEstado(); agendarAtualizacao();
        if (E.parte === 'conferir') carregarConferir();
      } catch (e) { gerarB.disabled = false; gerarB.textContent = 'Gerar 1 foto'; fecharFolha(); aviso(e.message); }
    } }, 'Gerar 1 foto');
    abrirFolha(rotulo || 'Outra versão', ...linhas, h('div', { class: 'folha-rodape' }, h('button', { type: 'button', class: 'btn btn-fantasma', onclick: fecharFolha }, 'Cancelar'), gerarB));
  }

  function folhaFalhou(f) {
    abrirFolha('Foto nº ' + f.quadro + ' falhou',
      h('p', { class: 'confirmar-texto', texto: f.erro || 'A geração não deu certo.' }),
      h('p', { class: 'sutil', texto: 'Pedido: ' + f.pedido.texto }),
      h('p', { class: 'sutil', texto: 'Cobrança: ' + cobranca(f) + '. O app nunca tenta de novo sozinho.' }),
      h('div', { class: 'folha-rodape' },
        h('button', { type: 'button', class: 'btn btn-fantasma', onclick: fecharFolha }, 'Fechar'),
        h('button', { type: 'button', class: 'btn btn-claro', onclick: () => outraVersao(f, 'Tentar de novo') }, 'Tentar de novo')));
  }

  // ---------- Galeria ----------
  async function carregarGaleria() {
    try { E.galeria = await api('GET', '/api/fotos?estado=aprovada'); } catch (e) { return aviso(e.message); }
    const g = $('#folha-galeria'); g.textContent = '';
    $('#galeria-conta').textContent = E.galeria.length ? plural(E.galeria.length, 'foto aprovada', 'fotos aprovadas') + ', da mais nova para a mais antiga.' : '';
    if (!E.galeria.length) {
      g.append(h('div', { class: 'vazio' }, h('p', { texto: 'As fotos que você aprovar ficam aqui, no tamanho original, prontas para salvar no celular.' })));
      return;
    }
    for (const f of E.galeria) g.append(quadroGaleria(f));
  }
  function quadroGaleria(f) {
    const caixa = h('div', { class: 'moldura-caixa' }, h('div', { class: 'foto-moldura' }, h('img', { src: f.url, alt: 'Foto nº ' + f.quadro, loading: 'lazy', decoding: 'async' })));
    return h('article', { class: 'foto aprovada' },
      h('button', { type: 'button', class: 'foto-abrir', 'aria-label': 'Ver a foto nº ' + f.quadro, onclick: () => abrirVisor(E.galeria, f.id) }, caixa),
      h('p', { class: 'foto-num' }, h('span', { texto: 'nº ' + f.quadro }), h('span', { class: 'est', texto: f.decididoEm ? new Date(f.decididoEm).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }) : '' })));
  }

  // ---------- Histórico ----------
  for (const b of $$('.filtros button')) b.addEventListener('click', () => {
    E.filtro = b.dataset.filtro;
    for (const x of $$('.filtros button')) x.setAttribute('aria-selected', String(x === b));
    carregarHistorico();
  });

  async function carregarHistorico() {
    const lista = $('#lista-historico');
    let r;
    try { r = await api('GET', '/api/historico?filtro=' + encodeURIComponent(E.filtro)); } catch (e) { return aviso(e.message); }
    lista.textContent = '';
    lista.append(h('p', { class: 'sutil historico-mes', texto: 'Mês: ' + usd(r.gasto.mes, 2) + (r.gasto.aConferir ? ' (parte a conferir)' : '') + ' · hoje: ' + usd(r.gasto.hoje, 2) }));
    if (!r.dias.length) {
      lista.append(h('div', { class: 'vazio', texto: E.filtro === 'todas' ? 'Nada ainda. Cada pedido aparece aqui com o texto, o preço e o resultado de cada foto.' : 'Nenhum pedido com esse filtro.' }));
      return;
    }
    for (const d of r.dias) {
      const sec = h('section', { class: 'dia' }, h('div', { class: 'dia-cabeca' }, h('h3', { texto: nomeDia(d.dia) }), h('span', { texto: usd(d.total, 2) + (d.aConferir ? ' · a conferir' : '') })));
      for (const p of d.pedidos) {
        const contagem = {};
        for (const f of p.fotos) contagem[f.estado] = (contagem[f.estado] || 0) + 1;
        const resumo = Object.entries(contagem).map(([e, n]) => n + ' ' + (n === 1 ? NOME_ESTADO[e] : ({ aprovada: 'aprovadas', reprovada: 'reprovadas', falhou: 'falharam', conferir: 'a conferir', revelando: 'revelando', enviando: 'enviando' })[e])).join(', ');
        const motivos = p.fotos.filter((f) => f.estado === 'reprovada' && f.motivoNome).map((f) => 'nº ' + f.quadro + ': ' + f.motivoNome.toLowerCase() + (f.motivoTexto ? ' (' + f.motivoTexto + ')' : ''));
        const abriveis = p.fotos.filter((f) => f.url && !['revelando', 'enviando', 'falhou'].includes(f.estado));
        sec.append(h('article', { class: 'registro' },
          h('div', { class: 'registro-topo' }, h('span', { texto: hora(p.criadoEm) + ' · ' + plural(p.qtd, 'foto', 'fotos') + ' · ' + p.formato }), h('span', { texto: p.motor })),
          h('p', { class: 'registro-texto', texto: p.texto || Object.values(p.partes).join(', ') }),
          h('div', { class: 'registro-fotos' }, p.fotos.map((f) => quadroFoto(f, { mini: true, lista: abriveis }))),
          h('p', { class: 'registro-rodape', texto: usd(p.gasto) + (p.qtd > 1 ? ' (' + usd(p.precoUnit) + ' cada, estimado)' : '') + ' · ' + resumo + (motivos.length ? ' · ' + motivos.join('; ') : '') })));
      }
      lista.append(sec);
    }
  }

  // ---------- Ajustes ----------
  $('#btn-ajustes').addEventListener('click', () => irPara('ajustes'));
  $('#btn-ir-ajustes').addEventListener('click', () => irPara('ajustes'));
  const OUSADIAS = [
    ['comportada', 'Comportada', 'Roupa do dia a dia; biquíni e lingerie só se você pedir.'],
    ['sensual', 'Sensual', 'Roupa justa e curta, biquíni e lingerie clássicos, poses de influencer.'],
    ['ousada', 'Ousada', 'Fio dental, microbiquíni, lingerie de renda, body cavado, poses provocantes.'],
  ];
  $('#btn-sair-ajustes').addEventListener('click', () => irPara('historico'));

  function desenharAjustes() {
    const s = E.estado;
    const motores = $('#lista-motores'); motores.textContent = '';
    for (const m of s.motores) {
      const on = m.id === s.motor.id;
      motores.append(h('button', { type: 'button', role: 'radio', class: 'opcao', 'aria-checked': String(on), disabled: m.reserva, onclick: () => salvarAjuste({ motor: m.id }) },
        h('b', { texto: m.nome + (m.reserva ? ' · reserva, desligado' : '') }), h('span', { texto: m.descricao })));
    }
    $('#campo-orcamento').value = s.ajustes.orcamento;
    const lo = $('#lista-ousadia'); lo.textContent = '';
    for (const [id, nome, desc] of OUSADIAS) {
      lo.append(h('button', { type: 'button', role: 'radio', class: 'opcao', 'aria-checked': String(s.ajustes.ousadia === id), onclick: () => salvarAjuste({ ousadia: id }) },
        h('b', { texto: nome }), h('span', { texto: desc })));
    }
    const fs = $('#lista-formatos'); fs.textContent = '';
    const NOMES = { '9:16': 'Em pé, tela cheia (9:16)', '4:5': 'Em pé, feed (4:5)', '3:4': 'Em pé, clássico (3:4)', '1:1': 'Quadrado (1:1)' };
    for (const f of ['9:16', '4:5', '3:4', '1:1']) {
      const testado = s.ajustes.formatosTestados.includes(f);
      fs.append(h('button', { type: 'button', role: 'radio', class: 'opcao', 'aria-checked': String(s.ajustes.formato === f), onclick: () => salvarAjuste({ formato: f }) },
        h('b', { texto: NOMES[f] }), h('span', { texto: testado ? 'testado' : 'ainda não testado' })));
    }
    const sit = $('#pin-situacao'), linha = $('#linha-novo-pin');
    if (!s.local) { sit.textContent = 'O PIN só pode ser criado ou trocado no próprio notebook.'; linha.hidden = true; }
    else { linha.hidden = false; sit.textContent = s.temPin ? 'PIN criado. Trocar o PIN desconecta os celulares lembrados.' : 'Sem PIN: o celular entra direto pelo Tailscale. Crie um se quiser uma trava extra.'; }
    carregarSaldo();
  }

  async function salvarAjuste(corpo) {
    try {
      await api('POST', '/api/ajustes', corpo);
      // Mudou a ousadia: o pedido já entendido precisa ser entendido de novo.
      if (corpo.ousadia !== undefined && E.pedido.cena) limparEntendido();
      await atualizarEstado();
      desenharAjustes();
      aviso('Ajuste salvo.', true);
    } catch (e) { aviso(e.message); }
  }
  $('#form-orcamento').addEventListener('submit', (ev) => { ev.preventDefault(); salvarAjuste({ orcamento: Number(String($('#campo-orcamento').value).replace(',', '.')) }); });
  $('#form-novo-pin').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const pin = $('#campo-novo-pin').value.trim();
    if (!/^\d{6}$/.test(pin)) return aviso('O PIN precisa ter exatamente 6 números.');
    try { await api('POST', '/api/pin', { pin }); $('#campo-novo-pin').value = ''; await atualizarEstado(); desenharAjustes(); aviso('PIN salvo. Use-o para entrar pelo celular.', true); }
    catch (e) { aviso(e.message); }
  });
  async function carregarSaldo() {
    const el = $('#saldo'); el.textContent = 'consultando…';
    try {
      const r = await api('GET', '/api/saldo');
      el.textContent = r.simulado ? 'Modo de teste: não consultado' : usd(r.saldo, 2);
    } catch (e) { el.textContent = '—'; aviso(e.message); }
  }
  $('#btn-saldo').addEventListener('click', carregarSaldo);

  // ---------- Visor: tela cheia, zoom e comparação ----------
  const visor = $('#visor');
  const V = { lista: [], i: 0, modo: 'so', aprovadas: null, aprovI: 0, corpoRef: null, z: { s: 1, x: 0, y: 0 } };
  const REF_CORPO = { frente: '2-frente.jpg', costas: '3-costas-sala.jpg', tres: '8-tres-quartos.jpg' };
  function refPorPose(f) {
    const t = ((f.pedido.partes && f.pedido.partes.pose) || '') + ' ' + f.pedido.texto;
    const n = t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    if (/costas|por cima do ombro/.test(n)) return 'costas';
    if (/lado|tres quartos|perfil|3\/4/.test(n)) return 'tres';
    return 'frente';
  }

  async function abrirVisor(lista, id) {
    if (!lista.length) return;
    V.lista = lista; V.i = Math.max(0, lista.findIndex((f) => f.id === id)); V.modo = 'so';
    if (!visor.open) visor.showModal();
    try { V.aprovadas = await api('GET', '/api/fotos?estado=aprovada'); } catch (e) { V.aprovadas = []; }
    desenharVisor();
  }
  function fecharVisor() { if (visor.open) visor.close(); }
  $('[data-fechar-visor]').addEventListener('click', fecharVisor);
  visor.addEventListener('close', () => { if (E.parte === 'conferir') desenharConferir(); if (E.parte === 'galeria') carregarGaleria(); });
  for (const b of $$('.visor-modos button')) b.addEventListener('click', () => { V.modo = b.dataset.modo; desenharVisor(); });
  visor.addEventListener('keydown', (ev) => {
    if (ev.key === 'ArrowRight') { ev.preventDefault(); navegar(1); }
    if (ev.key === 'ArrowLeft') { ev.preventDefault(); navegar(-1); }
  });
  function navegar(d) {
    const n = V.i + d;
    if (n < 0 || n >= V.lista.length) return;
    V.i = n; V.corpoRef = null; desenharVisor();
  }
  function atualizarVisorFoto(f) { const i = V.lista.findIndex((x) => x.id === f.id); if (i >= 0) { V.lista[i] = f; desenharVisor(); } }

  function painel(src, legenda, extra) {
    return h('div', { class: 'visor-painel' }, h('figure', null, h('img', { src, alt: legenda, draggable: 'false' }), h('figcaption', null, legenda, extra || null)));
  }

  function desenharVisor() {
    const f = V.lista[V.i];
    if (!f) return fecharVisor();
    V.z = { s: 1, x: 0, y: 0 };
    $('#visor-num').textContent = 'nº ' + f.quadro + ' · ' + NOME_ESTADO[f.estado] + (V.lista.length > 1 ? '  (' + (V.i + 1) + ' de ' + V.lista.length + ')' : '');
    const temAprov = V.aprovadas && V.aprovadas.some((a) => a.id !== f.id);
    const bAprov = $('.visor-modos [data-modo="aprovadas"]');
    bAprov.hidden = !temAprov;
    if (!temAprov && V.modo === 'aprovadas') V.modo = 'so';
    for (const b of $$('.visor-modos button')) b.setAttribute('aria-selected', String(b.dataset.modo === V.modo));

    const palco = $('#visor-palco'); palco.textContent = '';
    palco.append(painel(f.url, 'nº ' + f.quadro));
    if (V.modo === 'nicole') {
      const ref = V.corpoRef || refPorPose(f);
      const troca = h('span', { class: 'troca-ref' }, ...['frente', 'costas', 'tres'].map((k, i) => [i ? ' / ' : '', h('button', { type: 'button', class: 'link-ref', 'aria-pressed': String(k === ref), onclick: () => { V.corpoRef = k; desenharVisor(); } }, k === 'tres' ? 'lado' : k)]).flat());
      palco.append(h('div', { class: 'visor-painel visor-coluna' },
        painel('/referencias/1-rosto.jpg', 'rosto da Nicole'),
        painel('/referencias/' + REF_CORPO[ref], 'corpo', troca)));
    } else if (V.modo === 'aprovadas') {
      const outras = V.aprovadas.filter((a) => a.id !== f.id);
      V.aprovI = Math.min(V.aprovI, outras.length - 1);
      const a = outras[V.aprovI];
      const nav = h('span', null, ' ', h('button', { type: 'button', class: 'link-ref', 'aria-label': 'Aprovada anterior', disabled: V.aprovI === 0, onclick: () => { V.aprovI--; desenharVisor(); } }, '‹'), ' ', h('button', { type: 'button', class: 'link-ref', 'aria-label': 'Próxima aprovada', disabled: V.aprovI >= outras.length - 1, onclick: () => { V.aprovI++; desenharVisor(); } }, '›'));
      palco.append(painel(a.url, 'aprovada nº ' + a.quadro, nav));
    } else {
      if (V.lista.length > 1) {
        if (V.i > 0) palco.append(h('button', { type: 'button', class: 'visor-nav ant', 'aria-label': 'Foto anterior', onclick: () => navegar(-1) }, icone('voltar')));
        if (V.i < V.lista.length - 1) palco.append(h('button', { type: 'button', class: 'visor-nav prox', 'aria-label': 'Próxima foto', onclick: () => navegar(1) }, icone('avancar')));
      }
      palco.append(h('p', { class: 'visor-dica', texto: matchMedia('(pointer: coarse)').matches ? 'pinça ou toque duplo para aproximar' : 'roda do mouse ou clique duplo para aproximar' }));
    }

    const baixo = $('#visor-baixo'); baixo.textContent = '';
    const info = f.pedido.texto + ' · ' + f.pedido.formato + ' · ' + f.pedido.motor + (f.pedido.simulado ? '' : ' · ' + (f.custo === null ? 'conferindo cobrança' : usd(f.custo)));
    baixo.append(h('p', { class: 'visor-info', texto: f.estado === 'reprovada' && f.motivoNome ? 'Reprovada: ' + f.motivoNome + (f.motivoTexto ? ' (' + f.motivoTexto + ')' : '') + ' · ' + info : info }));
    const linha = h('div', { class: 'linha' + (f.estado === 'reprovada' ? ' dois' : '') });
    if (f.estado === 'conferir') {
      linha.append(
        h('button', { type: 'button', class: 'btn btn-acao', onclick: async () => { const v = await decidir(f, 'aprovar'); if (v) atualizarVisorFoto(v); } }, 'Aprovar'),
        h('button', { type: 'button', class: 'btn btn-fantasma', onclick: () => folhaReprovar(f, (v) => atualizarVisorFoto(v)) }, 'Reprovar'));
    } else if (f.estado === 'aprovada') {
      linha.append(
        h('a', { class: 'btn btn-claro', href: f.url, download: 'nicole-' + String(f.quadro).padStart(4, '0') + '.jpg' }, icone('baixar'), 'Salvar no celular'),
        h('button', { type: 'button', class: 'btn btn-fantasma', onclick: async () => { const v = await decidir(f, 'desfazer'); if (v) atualizarVisorFoto(v); } }, 'Desaprovar'));
    } else if (f.estado === 'reprovada') {
      linha.append(h('button', { type: 'button', class: 'btn btn-fantasma', onclick: async () => { const v = await decidir(f, 'desfazer'); if (v) atualizarVisorFoto(v); } }, 'Desfazer reprovação'));
    }
    linha.append(h('button', { type: 'button', class: 'btn btn-fantasma btn-icone-q', 'aria-label': 'Outra versão', title: 'Outra versão', onclick: () => outraVersao(f) }, icone('repetir')));
    linha.append(h('button', { type: 'button', class: 'btn btn-fantasma btn-icone-q', 'aria-label': 'Trocar a roupa desta foto', title: 'Trocar a roupa desta foto', onclick: () => trocarRoupaDaFoto(f) }, icone('cabide')));
    baixo.append(linha);
    aplicarZoom();
  }

  // Zoom igual em todas as fotos do palco (para comparar na mesma escala).
  function imgsPalco() { return $$('#visor-palco img'); }
  function limitarZoom() {
    const img = imgsPalco()[0]; if (!img) return;
    const w = img.offsetWidth, hh = img.offsetHeight, z = V.z;
    z.s = Math.min(6, Math.max(1, z.s));
    z.x = Math.min(0, Math.max(w - w * z.s, z.x));
    z.y = Math.min(0, Math.max(hh - hh * z.s, z.y));
  }
  function aplicarZoom() {
    limitarZoom();
    const t = 'translate(' + V.z.x + 'px,' + V.z.y + 'px) scale(' + V.z.s + ')';
    for (const img of imgsPalco()) img.style.transform = t;
    const dica = $('.visor-dica'); if (dica && V.z.s > 1) dica.hidden = true;
  }
  function pontoNaImg(ev) {
    const img = ev.target.closest('figure') && ev.target.closest('figure').querySelector('img') || imgsPalco()[0];
    const r = img.getBoundingClientRect();
    // posição relativa à caixa sem transformação
    return { x: ev.clientX - (r.left - V.z.x), y: ev.clientY - (r.top - V.z.y) };
  }
  function zoomEm(p, novo) {
    const s = V.z.s, n = Math.min(6, Math.max(1, novo));
    V.z.x = p.x - (p.x - V.z.x) * (n / s);
    V.z.y = p.y - (p.y - V.z.y) * (n / s);
    V.z.s = n; aplicarZoom();
  }
  const palcoEl = $('#visor-palco');
  const ptrs = new Map();
  let pinca = null, toqueAnt = 0, inicioArraste = null;
  palcoEl.addEventListener('pointerdown', (ev) => {
    if (ev.target.closest('button')) return;
    palcoEl.setPointerCapture(ev.pointerId);
    ptrs.set(ev.pointerId, { x: ev.clientX, y: ev.clientY, alvo: ev.target });
    if (ptrs.size === 2) {
      const [a, b] = Array.from(ptrs.values());
      pinca = { d: Math.hypot(a.x - b.x, a.y - b.y), s: V.z.s, p: pontoNaImg({ clientX: (a.x + b.x) / 2, clientY: (a.y + b.y) / 2, target: a.alvo }) };
    } else inicioArraste = { x: ev.clientX, y: ev.clientY, zx: V.z.x, zy: V.z.y, t: Date.now() };
  });
  palcoEl.addEventListener('pointermove', (ev) => {
    if (!ptrs.has(ev.pointerId)) return;
    ptrs.set(ev.pointerId, Object.assign(ptrs.get(ev.pointerId), { x: ev.clientX, y: ev.clientY }));
    if (pinca && ptrs.size === 2) {
      const [a, b] = Array.from(ptrs.values());
      zoomEm(pinca.p, pinca.s * (Math.hypot(a.x - b.x, a.y - b.y) / pinca.d));
    } else if (inicioArraste && V.z.s > 1) {
      V.z.x = inicioArraste.zx + (ev.clientX - inicioArraste.x);
      V.z.y = inicioArraste.zy + (ev.clientY - inicioArraste.y);
      aplicarZoom();
    }
  });
  function soltar(ev) {
    if (!ptrs.has(ev.pointerId)) return;
    ptrs.delete(ev.pointerId);
    if (ptrs.size < 2) pinca = null;
    if (!ptrs.size && inicioArraste) {
      const dx = ev.clientX - inicioArraste.x, dy = ev.clientY - inicioArraste.y, rapido = Date.now() - inicioArraste.t < 400;
      if (V.z.s === 1 && V.modo === 'so' && rapido && Math.abs(dx) > 60 && Math.abs(dy) < 60) navegar(dx < 0 ? 1 : -1);
      else if (Math.abs(dx) < 8 && Math.abs(dy) < 8) {
        const agora = Date.now();
        if (agora - toqueAnt < 320) { zoomEm(pontoNaImg(ev), V.z.s > 1 ? 1 : 2.5); toqueAnt = 0; } else toqueAnt = agora;
      }
      inicioArraste = null;
    }
  }
  palcoEl.addEventListener('pointerup', soltar);
  palcoEl.addEventListener('pointercancel', soltar);
  palcoEl.addEventListener('wheel', (ev) => { ev.preventDefault(); zoomEm(pontoNaImg(ev), V.z.s * (ev.deltaY < 0 ? 1.18 : 1 / 1.18)); }, { passive: false });
  window.addEventListener('resize', () => { if (visor.open) aplicarZoom(); });

  iniciar();
})();
