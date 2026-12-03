// Rotas da API do app (todas em JSON). O servidor já conferiu acesso e origem antes de chegar aqui.
'use strict';

const fs = require('fs');
const path = require('path');
const { lerConfig } = require('./config');
const ws = require('./wavespeed');
const { interpretar, modoDoInterprete, NIVEIS_OUSADIA } = require('./interprete');
const roupas = require('./roupas');
const bases = require('./bases');
const { listarMotores, motorPorId, motorAtivo } = require('./motores');
const { SUGESTOES, PEDIDOS_PRONTOS } = require('./sugestoes');
const { inicioDoDia } = require('./banco');

const MOTIVOS = { rosto: 'Rosto diferente', corpo: 'Corpo diferente', maos: 'Mãos ou dedos errados', joias: 'Joias erradas', comodo_roupa: 'Cômodo ou roupa errados', cara_ia: 'Pele ou cara de IA', outro: 'Outro' };
const REFERENCIAS_VISIVEIS = ['1-rosto.jpg', '2-frente.jpg', '3-costas-sala.jpg', '4-costas-quarto.jpg', '5-lateral-espelho.jpg', '6-busto.jpg', '7-perfil.jpg', '8-tres-quartos.jpg'];
const Aviso = ws.Aviso;

function criarRotas({ banco, geracao, acesso }) {
  const pastaFotos = () => geracao.pastaFotos();
  const pastaAprovadas = () => path.join(pastaFotos(), 'aprovadas');

  // Troca de roupa numa foto dela: o texto guardado é só o ajuste extra (pode ser vazio).
  const textoDoPedido = (ped) => (ped.base_id ? 'Troca de roupa na foto dela' + (ped.texto ? ' · ' + ped.texto : '') : ped.texto);

  function fotoParaTela(f, pedido) {
    const ped = pedido || banco.pedido(f.pedido_id);
    let partes = {};
    try { partes = JSON.parse(ped.partes_json || '{}'); } catch (e) { partes = {}; }
    return {
      id: f.id, quadro: f.quadro, estado: f.estado,
      url: f.arquivo && !f.apagado_em ? '/fotos/' + f.arquivo : null,
      largura: f.largura, altura: f.altura, erro: f.erro, motivo: f.motivo, motivoNome: f.motivo ? MOTIVOS[f.motivo] : null, motivoTexto: f.motivo_texto,
      preco: f.preco, custo: f.custo, cobrado: f.custo === null ? null : f.custo > 0, enviada: !!f.tarefa_id,
      criadoEm: f.criado_em, prontaEm: f.pronta_em, decididoEm: f.decidido_em, apagada: !!f.apagado_em,
      pedido: { id: ped.id, texto: textoDoPedido(ped), partes, formato: ped.formato, roupa: ped.roupa_id ? roupas.urlDaRoupa(ped.roupa_id) : null, base: ped.base_id ? bases.urlDaBase(ped.base_id) : null, motor: (motorPorId(ped.motor) || { nome: ped.motor }).nome, simulado: ped.motor === 'mentira' },
    };
  }

  function lista(sql, ...args) { return banco.db.prepare(sql).all(...args).map((f) => fotoParaTela(f)); }

  function estado(req) {
    const motor = motorAtivo(banco);
    const cfg = lerConfig();
    const conta = (e) => banco.db.prepare('SELECT COUNT(*) AS n FROM fotos WHERE estado = ? AND apagado_em IS NULL').get(e).n;
    return {
      local: acesso.ehLocal(req), temPin: acesso.temPin(), modoTeste: cfg.modoTeste,
      motor: { id: motor.id, nome: motor.nome, simulado: !!motor.simulado, disponivel: motor.disponivel() },
      motores: listarMotores().map((m) => ({ id: m.id, nome: m.nome, descricao: m.descricao, reserva: !!m.reserva })),
      gasto: banco.gasto(),
      conferir: conta('conferir'), revelando: conta('revelando') + conta('enviando'),
      ajustes: { orcamento: Number(banco.ajuste('orcamento')), formato: banco.ajuste('formato'), ousadia: banco.ajuste('ousadia'), formatosTestados: formatosTestados() },
      tira: lista('SELECT * FROM fotos WHERE apagado_em IS NULL ORDER BY quadro DESC LIMIT 14'),
      sugestoes: SUGESTOES, prontos: PEDIDOS_PRONTOS, motivos: MOTIVOS,
    };
  }

  // Formatos com ao menos uma foto aprovada (9:16 foi provado na etapa 3).
  function formatosTestados() {
    const r = banco.db.prepare(`SELECT DISTINCT p.formato FROM fotos f JOIN pedidos p ON p.id = f.pedido_id WHERE f.estado = 'aprovada' AND p.motor <> 'mentira'`).all().map((x) => x.formato);
    return Array.from(new Set(['9:16'].concat(r)));
  }

  async function entender(corpo) {
    const texto = typeof corpo.texto === 'string' ? corpo.texto : '';
    const partes = corpo.partes && typeof corpo.partes === 'object' ? limparPartes(corpo.partes) : null;
    try {
      const roupa = roupas.roupaValida(corpo.roupaId);
      const r = await interpretar(texto, partes, { ousadia: banco.ajuste('ousadia'), roupa });
      banco.registrarCustoTexto(r.custo || 0);
      return r;
    } catch (e) {
      if (e && e.custo) banco.registrarCustoTexto(e.custo);
      throw e;
    }
  }

  // Foto da roupa: guarda e confere (o leitor olha a foto). A mesma foto de novo não é conferida outra vez.
  async function anexarRoupa(corpo) {
    try {
      const r = await roupas.anexar(corpo.imagem, { simulado: modoDoInterprete() === 'mentira' });
      banco.registrarCustoTexto(r.custo || 0);
      return r;
    } catch (e) {
      if (e && e.custo) banco.registrarCustoTexto(e.custo);
      throw e;
    }
  }

  // Foto dela mandada do celular: o leitor confere que é a Nicole, sozinha, adulta e vestida.
  async function anexarBase(corpo) {
    try {
      const r = await bases.anexar(corpo.imagem, { simulado: modoDoInterprete() === 'mentira' });
      banco.registrarCustoTexto(r.custo || 0);
      return r;
    } catch (e) {
      if (e && e.custo) banco.registrarCustoTexto(e.custo);
      throw e;
    }
  }

  // Foto dela vinda do próprio app (Galeria ou Conferir): já é a Nicole, não passa pelo leitor.
  function baseDaFoto(corpo) {
    const f = banco.foto(Number(corpo.fotoId));
    if (!f || f.apagado_em || !f.arquivo || !['conferir', 'aprovada', 'reprovada'].includes(f.estado)) throw new Aviso('Foto não encontrada.', 404);
    return bases.deFoto(path.join(pastaFotos(), f.arquivo), f.id);
  }

  // Foto com pessoa: separa só a roupa (1 imagem paga, preço confirmado pelo dono no botão).
  // O custo entra no gasto do mês (mesma conta dos custos fora das fotos).
  async function separarRoupa(id, corpo) {
    try {
      const r = await roupas.separar(id, { simulado: modoDoInterprete() === 'mentira', precoMostrado: corpo.precoMostrado });
      banco.registrarCustoTexto(r.custo || 0);
      return r;
    } catch (e) {
      if (e && e.custo) banco.registrarCustoTexto(e.custo);
      throw e;
    }
  }

  function limparPartes(p) {
    const o = {};
    for (const k of ['roupa', 'lugar', 'pose', 'extras']) if (typeof p[k] === 'string' && p[k].trim()) o[k] = p[k].trim().slice(0, 160);
    return Object.keys(o).length ? o : null;
  }

  function decidir(id, corpo) {
    const f = banco.foto(id);
    if (!f || f.apagado_em) throw new Aviso('Foto não encontrada.', 404);
    const d = corpo.decisao;
    const copia = f.arquivo ? path.join(pastaAprovadas(), f.arquivo) : null;
    const tirarCopia = () => { if (copia) { try { fs.unlinkSync(copia); } catch (e) { /* não havia */ } } };
    if (d === 'desfazer') {
      if (!['aprovada', 'reprovada'].includes(f.estado)) throw new Aviso('Esta foto não tem decisão para desfazer.', 409);
      tirarCopia();
      banco.atualizarFoto(id, { estado: 'conferir', motivo: null, motivo_texto: null, decidido_em: null });
    } else if (d === 'aprovar' || d === 'reprovar') {
      if (!['conferir', 'aprovada', 'reprovada'].includes(f.estado)) throw new Aviso('Esta foto ainda não pode ser conferida.', 409);
      if (d === 'aprovar') {
        if (!f.arquivo || !fs.existsSync(path.join(pastaFotos(), f.arquivo))) throw new Aviso('O arquivo desta foto sumiu; não dá para aprovar.', 409);
        fs.mkdirSync(pastaAprovadas(), { recursive: true });
        fs.copyFileSync(path.join(pastaFotos(), f.arquivo), copia);
        banco.atualizarFoto(id, { estado: 'aprovada', motivo: null, motivo_texto: null, decidido_em: Date.now() });
      } else {
        if (!MOTIVOS[corpo.motivo]) throw new Aviso('Escolha o motivo da reprovação.', 400);
        tirarCopia();
        banco.atualizarFoto(id, { estado: 'reprovada', motivo: corpo.motivo, motivo_texto: typeof corpo.texto === 'string' ? corpo.texto.trim().slice(0, 300) : null, decidido_em: Date.now() });
      }
    } else throw new Aviso('Decisão inválida.', 400);
    return fotoParaTela(banco.foto(id));
  }

  function apagar(id) {
    const f = banco.foto(id);
    if (!f || f.apagado_em) throw new Aviso('Foto não encontrada.', 404);
    if (['enviando', 'revelando'].includes(f.estado)) throw new Aviso('Espere a foto ficar pronta para apagar.', 409);
    if (f.arquivo) { try { fs.unlinkSync(path.join(pastaAprovadas(), f.arquivo)); } catch (e) { /* não havia */ } }
    banco.atualizarFoto(id, { apagado_em: Date.now() });
    return { ok: true };
  }

  function historico(filtro) {
    const pedidos = banco.db.prepare('SELECT * FROM pedidos ORDER BY criado_em DESC LIMIT 300').all();
    const dias = new Map();
    for (const p of pedidos) {
      const fotos = banco.db.prepare('SELECT * FROM fotos WHERE pedido_id = ? ORDER BY quadro').all(p.id).map((f) => fotoParaTela(f, p));
      const passa = filtro === 'aprovadas' ? fotos.some((f) => f.estado === 'aprovada')
        : filtro === 'reprovadas' ? fotos.some((f) => f.estado === 'reprovada')
        : filtro === 'erro' ? fotos.some((f) => f.estado === 'falhou') : true;
      if (!passa) continue;
      const dia = inicioDoDia(p.criado_em);
      if (!dias.has(dia)) dias.set(dia, { dia, total: 0, aConferir: false, pedidos: [] });
      const g = dias.get(dia);
      let partes = {};
      try { partes = JSON.parse(p.partes_json); } catch (e) { partes = {}; }
      const gasto = fotos.filter((f) => f.enviada).reduce((s, f) => s + (f.custo === null ? f.preco : f.custo), 0);
      if (fotos.some((f) => f.enviada && f.custo === null)) g.aConferir = true;
      g.total = Math.round((g.total + gasto) * 100000) / 100000;
      g.pedidos.push({ id: p.id, criadoEm: p.criado_em, texto: textoDoPedido(p), partes, formato: p.formato, motor: (motorPorId(p.motor) || { nome: p.motor }).nome, qtd: p.qtd, precoUnit: p.preco_unit, gasto, fotos });
    }
    return { gasto: banco.gasto(), dias: Array.from(dias.values()) };
  }

  function ajustes(corpo) {
    if (corpo.motor !== undefined) {
      const m = motorPorId(String(corpo.motor));
      if (!m || m.reserva) throw new Aviso('Este motor não está disponível.', 400);
      banco.gravarAjuste('motor_' + (lerConfig().modoTeste ? 'teste' : 'real'), m.id);
    }
    if (corpo.orcamento !== undefined) {
      const v = Number(corpo.orcamento);
      if (!isFinite(v) || v < 0 || v > 1000) throw new Aviso('Orçamento inválido (de 0 a 1000 dólares; 0 desliga o aviso).', 400);
      banco.gravarAjuste('orcamento', Math.round(v * 100) / 100);
    }
    if (corpo.formato !== undefined) {
      if (!['9:16', '4:5', '3:4', '1:1'].includes(corpo.formato)) throw new Aviso('Formato inválido.', 400);
      banco.gravarAjuste('formato', corpo.formato);
    }
    if (corpo.ousadia !== undefined) {
      if (!NIVEIS_OUSADIA.includes(corpo.ousadia)) throw new Aviso('Nível de ousadia inválido.', 400);
      banco.gravarAjuste('ousadia', corpo.ousadia);
    }
    return { ok: true };
  }

  // Tabela de rotas: [método, padrão, precisa de acesso, função(req, corpo, params), limite do corpo (opcional)].
  const tabela = [
    ['GET', /^\/api\/acesso$/, false, (req) => ({ local: acesso.ehLocal(req), temPin: acesso.temPin(), entrou: acesso.liberado(req) })],
    ['POST', /^\/api\/entrar$/, false, (req, corpo) => ({ __entrar: acesso.conferirPin(String(corpo.pin || ''), req.socket.remoteAddress) })],
    ['POST', /^\/api\/pin$/, false, (req, corpo) => {
      if (!acesso.ehLocal(req)) throw new Aviso('O PIN só pode ser criado ou trocado no próprio notebook.', 403);
      const r = acesso.criarPin(String(corpo.pin || ''));
      if (!r.ok) throw new Aviso(r.mensagem, 400);
      return r;
    }],
    ['GET', /^\/api\/estado$/, true, (req) => estado(req)],
    ['GET', /^\/api\/saldo$/, true, async () => {
      if (motorAtivo(banco).simulado) return { saldo: null, simulado: true };
      return { saldo: await ws.saldo() };
    }],
    ['POST', /^\/api\/entender$/, true, (req, corpo) => entender(corpo)],
    ['POST', /^\/api\/roupas$/, true, (req, corpo) => anexarRoupa(corpo), roupas.LIMITE_CORPO_ROUPA],
    ['POST', /^\/api\/roupas\/([0-9a-f]{16})\/separar$/, true, (req, corpo, m) => separarRoupa(m[1], corpo)],
    ['POST', /^\/api\/roupas\/([0-9a-f]{16})\/original$/, true, (req, corpo, m) => roupas.usarOriginal(m[1])],
    ['POST', /^\/api\/bases$/, true, (req, corpo) => anexarBase(corpo), bases.LIMITE_CORPO_BASE],
    ['POST', /^\/api\/bases\/da-foto$/, true, (req, corpo) => baseDaFoto(corpo)],
    ['POST', /^\/api\/orcar$/, true, (req, corpo) => geracao.orcar({ cena: corpo.cena, formato: corpo.formato, qtd: Number(corpo.qtd), texto: corpo.texto, roupaId: corpo.roupaId, baseId: corpo.baseId })],
    ['POST', /^\/api\/gerar$/, true, (req, corpo) => geracao.gerar(corpo)],
    ['GET', /^\/api\/fotos$/, true, (req, corpo, p, url) => {
      const e = url.searchParams.get('estado');
      if (e === 'conferir') return lista(`SELECT * FROM fotos WHERE estado IN ('conferir','revelando','enviando') AND apagado_em IS NULL ORDER BY quadro DESC`);
      if (e === 'aprovada') return lista(`SELECT * FROM fotos WHERE estado = 'aprovada' AND apagado_em IS NULL ORDER BY quadro DESC`);
      throw new Aviso('Filtro inválido.', 400);
    }],
    ['POST', /^\/api\/fotos\/(\d+)\/decidir$/, true, (req, corpo, p) => decidir(Number(p[1]), corpo)],
    ['POST', /^\/api\/fotos\/(\d+)\/outra$/, true, (req, corpo, p) => geracao.outraVersao(Number(p[1]), corpo)],
    ['POST', /^\/api\/fotos\/(\d+)\/orcar-outra$/, true, (req, corpo, p) => geracao.orcarOutra(Number(p[1]))],
    ['POST', /^\/api\/fotos\/(\d+)\/apagar$/, true, (req, corpo, p) => apagar(Number(p[1]))],
    ['GET', /^\/api\/historico$/, true, (req, corpo, p, url) => historico(url.searchParams.get('filtro') || 'todas')],
    ['POST', /^\/api\/ajustes$/, true, (req, corpo) => ajustes(corpo)],
  ];

  return { tabela, REFERENCIAS_VISIVEIS, MOTIVOS };
}

module.exports = { criarRotas, MOTIVOS, REFERENCIAS_VISIVEIS };
