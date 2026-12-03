// Motor de referências, intérprete e geração (contra o WaveSpeed de mentira; nada é cobrado).
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { preparar, esperarAte } = require('./ajuda');

let ctx;
test.before(async () => { ctx = await preparar({ modo: 'real', interprete: 'wavespeed' }); });
test.after(async () => { await ctx.limpar(); });

const motor = () => require('../lib/motores/referencias');
const receita = () => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'lib', 'motores', 'referencias.json'), 'utf8'));
const llm = (conteudo, extra = {}) => () => Object.assign({ status: 200, corpo: { choices: [{ message: { content: typeof conteudo === 'string' ? conteudo : JSON.stringify(conteudo) } }], usage: { prompt_tokens: 900, completion_tokens: 120 } } }, extra);
const CENA_OK = { roupa: 'biquíni vermelho', lugar: 'praia, fim de tarde', pose: 'de costas', extras: '', cena: 'on a sandy beach at golden hour, photographed from behind by a friend. She wears a red triangle bikini, looking back over her shoulder.', classificacao: 'ok' };

test('receita: texto fixo copiado da etapa 3 e as 4 imagens na ordem', () => {
  const r = receita();
  assert.deepEqual(r.imagens, ['1-rosto.jpg', '2-frente.jpg', '3-costas-sala.jpg', '8-tres-quartos.jpg']);
  assert.equal(r.modelo, 'bytedance/seedream-v5.5/edit');
  assert.equal(r.resolucao, '2k');
  const etapa3 = fs.readFileSync(path.join(__dirname, '..', '..', '.planning', '2026-12-02-etapa-3-motor', 'prompts.md'), 'utf8');
  assert.ok(etapa3.includes(r.textoFixo), 'texto fixo igual ao da etapa 3');
});

test('motor anexa exatamente as 4 imagens, monta o texto e reaproveita os envios', async () => {
  const m = await motor().montar({ cena: 'cena de teste na praia', formato: '9:16' });
  assert.equal(m.entrada.images.length, 4);
  assert.equal(m.prompt, receita().textoFixo + ' New photo: cena de teste na praia');
  assert.deepEqual({ a: m.entrada.aspect_ratio, r: m.entrada.resolution, f: m.entrada.output_format }, { a: '9:16', r: '2k', f: 'jpeg' });
  const nomes = ctx.falso.estado.chamadas.filter((c) => c.url === '/api/v3/media/uploads').map((c) => c.corpo.filename);
  assert.deepEqual(nomes, ['1-rosto.jpg', '2-frente.jpg', '3-costas-sala.jpg', '8-tres-quartos.jpg']);
  const antes = ctx.falso.estado.uploads;
  await motor().montar({ cena: 'outra cena qualquer', formato: '4:5' });
  assert.equal(ctx.falso.estado.uploads, antes, 'não reenviou');
  assert.equal(await motor().preco(m), 0.06365);
});

test('motor: versão muda quando uma imagem muda; falta de imagem impede gerar', () => {
  const v1 = motor().versao();
  const arq = path.join(process.env.NICOLE_REFS, '8-tres-quartos.jpg');
  const orig = fs.readFileSync(arq);
  fs.writeFileSync(arq, Buffer.concat([orig, Buffer.from('x')]));
  assert.notEqual(motor().versao(), v1);
  fs.renameSync(arq, arq + '.bak');
  const d = motor().disponivel();
  assert.equal(d.ok, false);
  assert.match(d.motivo, /8-tres-quartos\.jpg/);
  fs.renameSync(arq + '.bak', arq);
  fs.writeFileSync(arq, orig);
  assert.equal(motor().versao(), v1);
});

test('intérprete: JSON válido vira partes e cena; a chave vai só ao WaveSpeed', async () => {
  const { interpretar } = require('../lib/interprete');
  ctx.falso.estado.respostaLLM = llm('Claro! ' + JSON.stringify(CENA_OK));
  const r = await interpretar('biquíni vermelho na praia, de costas');
  assert.equal(r.ok, true);
  assert.equal(r.partes.roupa, 'biquíni vermelho');
  assert.match(r.cena, /red triangle bikini/);
  assert.ok(r.custo > 0 && r.custo < 0.01);
  const ch = ctx.falso.estado.chamadas.filter((c) => c.url === '/v1/chat/completions').pop();
  assert.equal(ch.auth, 'Bearer ' + process.env.NICOLE_CHAVE);
});

test('intérprete: texto quebrado, demora, nudez/menor pelo leitor e cena que descreve o corpo', async () => {
  const { interpretar } = require('../lib/interprete');
  ctx.falso.estado.respostaLLM = llm('não sei');
  await assert.rejects(interpretar('vestido azul no shopping'), /Não entendi o pedido/);
  ctx.falso.estado.respostaLLM = llm(Object.assign({}, CENA_OK, { classificacao: 'nudez' }));
  assert.equal((await interpretar('vestido azul no shopping')).motivo, 'nudez');
  ctx.falso.estado.respostaLLM = llm(Object.assign({}, CENA_OK, { classificacao: 'menor' }));
  assert.equal((await interpretar('vestido azul no shopping')).motivo, 'menor');
  ctx.falso.estado.respostaLLM = llm(Object.assign({}, CENA_OK, { cena: 'She has a curvy body and big thighs, wearing a blue dress at the mall, full body shot.' }));
  await assert.rejects(interpretar('vestido azul no shopping'), /aparência/);
  ctx.falso.estado.respostaLLM = () => ({ status: 500, corpo: { error: 'x' } });
  await assert.rejects(interpretar('vestido azul no shopping'), /Não entendi o pedido/);
  // a lista local barra antes de gastar com o leitor
  const antes = ctx.falso.estado.chamadas.length;
  assert.equal((await interpretar('pelada na praia')).motivo, 'nudez');
  assert.equal((await interpretar('roupa normal', { roupa: 'uniforme escolar' })).motivo, 'menor', 'trocar etiqueta roda o bloqueio');
  assert.equal(ctx.falso.estado.chamadas.length, antes);
});

test('intérprete: desiste depois de 30 s sem resposta', { timeout: 40000 }, async () => {
  const { interpretar } = require('../lib/interprete');
  ctx.falso.estado.respostaLLM = () => ({ status: 200, corpo: {}, atraso: 31000 });
  const ini = Date.now();
  await assert.rejects(interpretar('vestido azul no shopping'), /Não entendi o pedido/);
  assert.ok(Date.now() - ini < 34000);
});

// ---------- Geração ----------

function novaGeracao(nome) {
  const { abrirBanco } = require('../lib/banco');
  const { criarGeracao } = require('../lib/geracao');
  const banco = abrirBanco(path.join(ctx.pasta, nome + '.db'));
  return { banco, g: criarGeracao(banco) };
}
const PEDIDO = { texto: 'biquíni vermelho na praia', partes: { roupa: 'biquíni vermelho' }, cena: CENA_OK.cena, formato: '9:16' };
let seq = 0;
const chave = () => 'chave-' + Date.now() + '-' + (seq++) + '-abcdef';

test('orçar: teto = preço × 1,30; saldo e orçamento conferidos pelo teto', async () => {
  const { banco, g } = novaGeracao('orc');
  const o = await g.orcar({ cena: PEDIDO.cena, formato: '9:16', qtd: 4 });
  assert.equal(o.precoUnit, 0.06365);
  assert.equal(o.teto, 0.08275);
  assert.equal(o.total, 0.2546);
  assert.equal(o.totalTeto, 0.331);
  assert.equal(o.faltaSaldo, false);
  ctx.falso.estado.saldo = 0.2;
  assert.equal((await g.orcar({ cena: PEDIDO.cena, formato: '9:16', qtd: 4 })).faltaSaldo, true);
  ctx.falso.estado.saldo = 3.64;
  banco.gravarAjuste('orcamento', '0.1');
  const p = await g.orcar({ cena: PEDIDO.cena, formato: '9:16', qtd: 2 });
  assert.equal(p.passaOrcamento, true);
  assert.equal(p.passaPor, 0.0655);
  banco.fechar();
});

test('gerar: mesma chave duas vezes (inclusive ao mesmo tempo) = um envio só', async () => {
  const { banco, g } = novaGeracao('dup');
  const antes = ctx.falso.envios().length;
  const k = chave();
  const p = Object.assign({ chaveEnvio: k, qtd: 1, precoMostrado: 0.06365 }, PEDIDO);
  const [a, b] = await Promise.all([g.gerar(p), g.gerar(p)]);
  const c = await g.gerar(p);
  assert.equal(ctx.falso.envios().length - antes, 1);
  assert.deepEqual(a.quadros, b.quadros);
  assert.deepEqual(a.quadros, c.quadros);
  assert.equal(c.repetido, true);
  g.parar(); banco.fechar();
});

test('gerar 4 fotos = 4 envios, 4 quadros; foto pronta é baixada e vai para conferir', async () => {
  const { banco, g } = novaGeracao('qtd4');
  const antes = ctx.falso.envios().length;
  const r = await g.gerar(Object.assign({ chaveEnvio: chave(), qtd: 4, precoMostrado: 0.06365 }, PEDIDO));
  assert.equal(r.quadros.length, 4);
  assert.equal(ctx.falso.envios().length - antes, 4);
  const fotos = banco.fotosPorEstado('revelando');
  assert.equal(fotos.length, 4);
  ctx.falso.completar(fotos[0].tarefa_id);
  ctx.falso.falhar(fotos[1].tarefa_id, 'content policy violation');
  await g.acompanharTodas();
  const f0 = banco.foto(fotos[0].id), f1 = banco.foto(fotos[1].id);
  assert.equal(f0.estado, 'conferir');
  assert.equal(f0.largura, 1536); assert.equal(f0.altura, 2730);
  assert.ok(fs.existsSync(path.join(g.pastaFotos(), f0.arquivo)));
  assert.match(f0.prompt, /New photo: on a sandy beach/);
  assert.equal(f1.estado, 'falhou');
  assert.match(f1.erro, /filtro/);
  assert.equal(f1.custo, null, 'filtro: cobrança a conferir');
  assert.equal(ctx.falso.envios().length - antes, 4, 'falha não reenvia');
  g.parar(); banco.fechar();
});

test('gerar recusa: preço mudou, saldo curto, orçamento sem confirmar; confirma e passa', async () => {
  const { banco, g } = novaGeracao('rec');
  const antes = ctx.falso.envios().length;
  ctx.falso.estado.precoAtual = 0.07;
  await assert.rejects(g.gerar(Object.assign({ chaveEnvio: chave(), qtd: 1, precoMostrado: 0.06365 }, PEDIDO)), /preço mudou/);
  ctx.falso.estado.precoAtual = 0.06365;
  ctx.falso.estado.saldo = 0.05;
  await assert.rejects(g.gerar(Object.assign({ chaveEnvio: chave(), qtd: 1, precoMostrado: 0.06365 }, PEDIDO)), /Saldo insuficiente/);
  ctx.falso.estado.saldo = 3.64;
  banco.gravarAjuste('orcamento', '0.05');
  await assert.rejects(g.gerar(Object.assign({ chaveEnvio: chave(), qtd: 1, precoMostrado: 0.06365 }, PEDIDO)), /orçamento/);
  assert.equal(ctx.falso.envios().length, antes, 'nada enviado');
  await g.gerar(Object.assign({ chaveEnvio: chave(), qtd: 1, precoMostrado: 0.06365, confirmouOrcamento: true }, PEDIDO));
  assert.equal(ctx.falso.envios().length, antes + 1);
  await assert.rejects(g.gerar(Object.assign({ chaveEnvio: chave(), qtd: 1, precoMostrado: 0.06365 }, PEDIDO, { cena: 'she is topless on the beach at sunset' })), /vestidas/);
  g.parar(); banco.fechar();
});

test('envio recusado por saldo: não tenta as outras fotos do grupo', async () => {
  const { banco, g } = novaGeracao('saldo');
  const antes = ctx.falso.envios().length;
  ctx.falso.estado.falharEnvio = { status: 400, corpo: { code: 400, message: 'insufficient balance' } };
  const r = await g.gerar(Object.assign({ chaveEnvio: chave(), qtd: 2, precoMostrado: 0.06365 }, PEDIDO));
  assert.deepEqual(r.fotos.map((f) => f.estado), ['falhou', 'falhou']);
  assert.match(r.fotos[1].erro, /Não enviada/);
  assert.equal(ctx.falso.envios().length - antes, 1);
  g.parar(); banco.fechar();
});

test('retomada: app fecha no meio; revelando continua e enviando vira falhou sem reenviar', async () => {
  const { abrirBanco } = require('../lib/banco');
  const { criarGeracao } = require('../lib/geracao');
  const caminho = path.join(ctx.pasta, 'ret.db');
  let banco = abrirBanco(caminho);
  let g = criarGeracao(banco);
  await g.gerar(Object.assign({ chaveEnvio: chave(), qtd: 1, precoMostrado: 0.06365 }, PEDIDO));
  const presa = banco.criarPedido({ chaveEnvio: chave(), texto: 't', partes: {}, cena: PEDIDO.cena, formato: '9:16', motor: 'referencias', qtd: 1, precoUnit: 0.06365, teto: 0.083 }).fotos[0];
  const revelando = banco.fotosPorEstado('revelando')[0];
  g.parar(); banco.fechar();
  const antes = ctx.falso.envios().length;
  banco = abrirBanco(caminho);
  g = criarGeracao(banco);
  g.iniciar();
  ctx.falso.completar(revelando.tarefa_id);
  assert.ok(await esperarAte(() => banco.foto(revelando.id).estado === 'conferir'));
  assert.equal(banco.foto(presa.id).estado, 'falhou');
  assert.match(banco.foto(presa.id).erro, /interrompido/);
  assert.equal(ctx.falso.envios().length, antes);
  g.parar(); banco.fechar();
});

test('cobrança conferida pelo histórico do WaveSpeed (cobrou, devolveu, não cobrou)', async () => {
  const { banco, g } = novaGeracao('cob');
  await g.gerar(Object.assign({ chaveEnvio: chave(), qtd: 2, precoMostrado: 0.06365 }, PEDIDO));
  const [a, b] = banco.fotosPorEstado('revelando');
  ctx.falso.estado.cobrancas = [
    { billing_type: 'deduct', price: 0.0814, prediction: { uuid: a.tarefa_id } },
    { billing_type: 'deduct', price: 0.06365, prediction: { uuid: b.tarefa_id } },
    { billing_type: 'refund', price: 0.06365, prediction: { uuid: b.tarefa_id } },
  ];
  await g.conferirCobrancas();
  assert.equal(banco.foto(a.id).custo, 0.0814);
  assert.equal(banco.foto(b.id).custo, 0);
  ctx.falso.estado.cobrancas = [];
  g.parar(); banco.fechar();
});
