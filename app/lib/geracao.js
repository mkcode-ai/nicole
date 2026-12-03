// Geração: preço com teto, um toque = um envio (sem duplicar), acompanhamento, retomada e conferência da cobrança.
// Regra de ouro: nunca reenviar sozinho. Falhou fica "falhou" e o dono decide.
'use strict';

const fs = require('fs');
const path = require('path');
const { lerConfig } = require('./config');
const ws = require('./wavespeed');
const { conferirTexto } = require('./bloqueio');
const { motorAtivo, motorPorId } = require('./motores');
const { tamanhoJpeg } = require('./jpeg');
const { roupaValida } = require('./roupas');
const { baseValida } = require('./bases');

const FORMATOS = ['9:16', '4:5', '3:4', '1:1'];
const TETO = 1.3;
const LIMITE_REVELANDO = 20 * 60 * 1000;
const SEM_COBRANCA_APOS = 15 * 60 * 1000;
const LIXEIRA = 30 * 24 * 60 * 60 * 1000;

const r5 = (v) => Math.round(v * 100000) / 100000;
const Aviso = ws.Aviso;


function nomeDoArquivo(quadro, quando) {
  const d = new Date(quando), z = (n) => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()) + '-q' + String(quadro).padStart(4, '0') + '.jpg';
}

function validarPedido({ cena, formato, qtd }) {
  if (typeof cena !== 'string' || cena.trim().length < 10) throw new Aviso('Falta entender o pedido antes do preço.', 400);
  if (!FORMATOS.includes(formato)) throw new Aviso('Formato inválido.', 400);
  if (![1, 2, 4].includes(qtd)) throw new Aviso('Quantidade inválida: escolha 1, 2 ou 4 fotos.', 400);
}

// Dois jeitos de pedir:
// - normal: a cena que o leitor montou + o formato dos ajustes;
// - "foto dela": troca só a roupa numa foto da Nicole. Precisa da roupa; o formato é o da foto dela;
//   o texto do dono (opcional) vira um ajuste extra.
function prepararPedido(p) {
  const qtd = Number(p.qtd);
  const base = baseValida(p.baseId);
  const roupa = roupaValida(p.roupaId);
  if (base) {
    if (!roupa) throw new Aviso('Anexe a roupa que ela vai vestir.', 400, 'roupa');
    if (![1, 2, 4].includes(qtd)) throw new Aviso('Quantidade inválida: escolha 1, 2 ou 4 fotos.', 400);
    const extra = String(p.texto || '').trim().replace(/\s+/g, ' ').slice(0, 300);
    const c = conferirTexto(extra);
    if (!c.ok) throw new Aviso(c.mensagem, 422, 'bloqueio');
    return { qtd, formato: base.formato, cena: extra ? 'Extra request from the owner (in Portuguese), only about the clothes or small details: ' + extra : '', texto: extra, roupa, base };
  }
  const formato = String(p.formato || ''), cena = String(p.cena || '').trim();
  validarPedido({ cena, formato, qtd });
  return { qtd, formato, cena, texto: String(p.texto || '').slice(0, 600), roupa, base: null };
}

function criarGeracao(banco) {
  const emAndamento = new Map();
  let timerAcompanhar = null, timerCobranca = null, acompanhando = false, conferindo = false;
  const pastaFotos = () => path.join(lerConfig().dados, 'fotos');

  async function orcar(p) {
    const { cena, formato, qtd, roupa, base } = prepararPedido(p);
    const motor = motorAtivo(banco);
    const d = motor.disponivel();
    if (!d.ok) return { ok: false, motivo: d.motivo };
    const montado = await motor.montar({ cena, formato, roupa, base });
    const precoUnit = r5(await motor.preco(montado));
    const teto = r5(precoUnit * TETO);
    const total = r5(precoUnit * qtd), totalTeto = r5(teto * qtd);
    let saldo = null, faltaSaldo = false;
    if (!motor.simulado) { saldo = await ws.saldo(); faltaSaldo = saldo < totalTeto; }
    const orcamento = Number(banco.ajuste('orcamento')) || 0;
    const gastoMes = banco.gasto().mes;
    const passaPor = r5(gastoMes + totalTeto - orcamento);
    return {
      ok: true, motor: motor.nome, simulado: !!motor.simulado, formato, fotoDela: !!base, precoUnit, teto, total, totalTeto, saldo, faltaSaldo,
      orcamento, gastoMes, passaOrcamento: orcamento > 0 && passaPor > 0, passaPor: passaPor > 0 ? passaPor : 0,
    };
  }

  async function gerar(p) {
    const chave = String(p.chaveEnvio || '');
    if (!/^[A-Za-z0-9-]{16,64}$/.test(chave)) throw new Aviso('Pedido sem identificação. Recarregue a tela e tente de novo.', 400);
    if (emAndamento.has(chave)) return emAndamento.get(chave);
    const tarefa = gerarDeVerdade(p, chave).finally(() => emAndamento.delete(chave));
    emAndamento.set(chave, tarefa);
    return tarefa;
  }

  async function gerarDeVerdade(p, chave) {
    const ja = banco.db.prepare('SELECT id FROM pedidos WHERE chave_envio = ?').get(chave);
    if (ja) return resumo(banco.db.prepare('SELECT * FROM fotos WHERE pedido_id = ? ORDER BY quadro').all(ja.id), true);

    const { qtd, formato, cena, texto, roupa, base } = prepararPedido(p);
    for (const t of [p.texto, cena]) { const c = conferirTexto(t); if (!c.ok) throw new Aviso(c.mensagem, 422, 'bloqueio'); }

    const motor = motorAtivo(banco);
    const d = motor.disponivel();
    if (!d.ok) throw new Aviso(d.motivo, 503, 'motor');
    const montado = await motor.montar({ cena, formato, roupa, base });
    const precoUnit = r5(await motor.preco(montado));
    const mostrado = Number(p.precoMostrado);
    if (!isFinite(mostrado) || precoUnit > mostrado + 1e-6) {
      throw new Aviso('O preço mudou para US$ ' + precoUnit.toFixed(3).replace('.', ',') + ' por foto. Confira e toque de novo.', 409, 'preco');
    }
    const teto = r5(precoUnit * TETO), totalTeto = r5(teto * qtd);
    if (!motor.simulado) {
      const saldo = await ws.saldo();
      if (saldo < totalTeto) throw new Aviso('Saldo insuficiente no WaveSpeed (US$ ' + saldo.toFixed(2).replace('.', ',') + '). Recarregue e tente de novo.', 402, 'saldo');
    }
    const orcamento = Number(banco.ajuste('orcamento')) || 0;
    const passa = r5(banco.gasto().mes + totalTeto - orcamento);
    if (orcamento > 0 && passa > 0 && p.confirmouOrcamento !== true) {
      throw new Aviso('Passa do orçamento do mês em até US$ ' + passa.toFixed(2).replace('.', ',') + '. Toque de novo para confirmar.', 409, 'orcamento');
    }

    const criado = banco.criarPedido({ chaveEnvio: chave, texto, partes: base ? {} : (p.partes || {}), cena, formato, motor: motor.id, qtd, precoUnit, teto, roupaId: roupa ? roupa.id : null, baseId: base ? base.id : null });
    if (criado.repetido) return resumo(criado.fotos, true);

    let parar = null;
    for (const f of criado.fotos) {
      banco.atualizarFoto(f.id, { prompt: montado.prompt, receita_versao: montado.versao });
      if (parar) { banco.atualizarFoto(f.id, { estado: 'falhou', erro: parar, custo: 0 }); continue; }
      try {
        const tarefaId = await motor.enviar(montado);
        banco.atualizarFoto(f.id, Object.assign({ tarefa_id: tarefaId, estado: 'revelando' }, motor.simulado ? { custo: 0 } : {}));
      } catch (e) {
        const tipo = e && e.tipo;
        const msg = e instanceof Aviso ? e.message : 'O envio falhou. Tente de novo.';
        // Sem resposta da internet não dá para saber se o WaveSpeed recebeu: fica "a conferir" (custo nulo).
        banco.atualizarFoto(f.id, { estado: 'falhou', erro: tipo === 'internet' ? msg + ' Não sei se chegou a ser cobrada; confira o saldo antes de tentar de novo.' : msg, custo: tipo === 'internet' ? null : 0 });
        if (['saldo', 'chave', 'pressa'].includes(tipo)) parar = 'Não enviada: ' + msg;
      }
    }
    acompanharLogo();
    return resumo(banco.db.prepare('SELECT * FROM fotos WHERE pedido_id = ? ORDER BY quadro').all(criado.pedido.id), false);
  }

  function resumo(fotos, repetido) {
    return { repetido, quadros: fotos.map((f) => f.quadro), fotos: fotos.map((f) => ({ id: f.id, quadro: f.quadro, estado: f.estado, erro: f.erro })) };
  }

  async function outraVersao(fotoId, p) {
    const f = banco.foto(Number(fotoId));
    if (!f) throw new Aviso('Foto não encontrada.', 404);
    const ped = banco.pedido(f.pedido_id);
    return gerar({ chaveEnvio: p.chaveEnvio, texto: ped.texto, partes: JSON.parse(ped.partes_json || '{}'), cena: ped.cena, formato: ped.formato, qtd: 1, roupaId: ped.roupa_id || null, baseId: ped.base_id || null, precoMostrado: p.precoMostrado, confirmouOrcamento: p.confirmouOrcamento });
  }

  function orcarOutra(fotoId) {
    const f = banco.foto(Number(fotoId));
    if (!f) throw new Aviso('Foto não encontrada.', 404);
    const ped = banco.pedido(f.pedido_id);
    return orcar({ cena: ped.cena, formato: ped.formato, qtd: 1, texto: ped.texto, roupaId: ped.roupa_id || null, baseId: ped.base_id || null });
  }

  async function guardarFoto(f, bytes) {
    const quando = Date.now();
    const nome = nomeDoArquivo(f.quadro, quando);
    fs.mkdirSync(pastaFotos(), { recursive: true });
    fs.writeFileSync(path.join(pastaFotos(), nome), bytes);
    const t = tamanhoJpeg(bytes) || {};
    return { arquivo: nome, largura: t.largura || null, altura: t.altura || null, pronta_em: quando };
  }

  async function acompanharUma(f) {
    const ped = banco.pedido(f.pedido_id);
    const motor = motorPorId(ped.motor);
    if (!motor || !motor.acompanhar) { banco.atualizarFoto(f.id, { estado: 'falhou', erro: 'O motor desta foto não está mais disponível.' }); return; }
    let r;
    try { r = await motor.acompanhar(f.tarefa_id); } catch (e) { return; } // sem internet: tenta no próximo giro
    if (r.estado === 'revelando') {
      if (Date.now() - f.criado_em > LIMITE_REVELANDO) {
        banco.atualizarFoto(f.id, { estado: 'falhou', erro: 'O WaveSpeed não entregou a foto em 20 minutos. Pode ter sido cobrada; o app confere sozinho.', custo: motor.confereCobranca ? null : 0 });
      }
      return;
    }
    if (r.estado === 'falhou') {
      banco.atualizarFoto(f.id, { estado: 'falhou', erro: r.erro, custo: motor.confereCobranca ? null : 0 });
      return;
    }
    let bytes;
    try { bytes = r.caminho ? fs.readFileSync(r.caminho) : await ws.baixar(r.url); } catch (e) { return; } // baixa no próximo giro
    const g = await guardarFoto(f, bytes);
    banco.atualizarFoto(f.id, Object.assign({ estado: 'conferir' }, g, motor.confereCobranca ? {} : { custo: 0 }));
  }

  async function acompanharTodas() {
    if (acompanhando) return;
    acompanhando = true;
    try { for (const f of banco.fotosPorEstado('revelando')) await acompanharUma(f); }
    finally { acompanhando = false; }
  }

  function acompanharLogo() { setTimeout(() => { acompanharTodas().catch(() => {}); }, 50).unref?.(); }

  // Confere no histórico de cobranças do WaveSpeed quanto cada foto custou de verdade.
  async function conferirCobrancas(agora = Date.now()) {
    if (conferindo) return;
    conferindo = true;
    try {
      const pend = banco.db.prepare(`SELECT f.* FROM fotos f JOIN pedidos p ON p.id = f.pedido_id
        WHERE f.tarefa_id IS NOT NULL AND f.custo IS NULL AND p.motor = 'referencias' AND f.criado_em > ?`).all(agora - LIXEIRA);
      if (!pend.length) return;
      const inicio = Math.min(...pend.map((f) => f.criado_em)) - 60000;
      const itens = await ws.cobrancas(inicio, agora);
      const valor = new Map();
      for (const it of itens) {
        const id = it && it.prediction && it.prediction.uuid;
        if (!id) continue;
        const v = Number(it.price) || 0;
        valor.set(id, r5((valor.get(id) || 0) + (it.billing_type === 'refund' ? -v : v)));
      }
      for (const f of pend) {
        if (valor.has(f.tarefa_id)) banco.atualizarFoto(f.id, { custo: Math.max(0, valor.get(f.tarefa_id)) });
        else if (f.estado === 'falhou' && agora - f.criado_em > SEM_COBRANCA_APOS) banco.atualizarFoto(f.id, { custo: 0 });
      }
    } catch (e) { /* sem internet: tenta de novo depois */ }
    finally { conferindo = false; }
  }

  // Ao abrir o app: o que ficou no meio do caminho.
  function retomar() {
    for (const f of banco.fotosPorEstado('enviando')) {
      banco.atualizarFoto(f.id, { estado: 'falhou', erro: 'Envio interrompido (o app fechou no meio). Não sei se foi cobrada; confira o saldo antes de tentar de novo.' });
    }
    limparLixeira();
  }

  function limparLixeira(agora = Date.now()) {
    const velhas = banco.db.prepare('SELECT * FROM fotos WHERE apagado_em IS NOT NULL AND apagado_em < ? AND arquivo IS NOT NULL').all(agora - LIXEIRA);
    for (const f of velhas) {
      try { fs.unlinkSync(path.join(pastaFotos(), f.arquivo)); } catch (e) { /* já não existe */ }
      banco.atualizarFoto(f.id, { arquivo: null });
    }
  }

  function iniciar() {
    retomar();
    const cfg = lerConfig();
    timerAcompanhar = setInterval(() => acompanharTodas().catch(() => {}), cfg.intervaloAcompanhar);
    timerCobranca = setInterval(() => conferirCobrancas().catch(() => {}), 60000);
    acompanharLogo();
    conferirCobrancas().catch(() => {});
  }

  function parar() { clearInterval(timerAcompanhar); clearInterval(timerCobranca); }

  return { orcar, gerar, outraVersao, orcarOutra, acompanharTodas, acompanharUma, conferirCobrancas, retomar, limparLixeira, iniciar, parar, pastaFotos };
}

module.exports = { criarGeracao, tamanhoJpeg, nomeDoArquivo, TETO, FORMATOS };
