// Foto dela: o dono escolhe uma foto da Nicole (Galeria ou celular), anexa a roupa e só a roupa muda.
// Roda contra o WaveSpeed de mentira (nada é cobrado).
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { preparar, subirApp, esperarAte, jpegFalso } = require('./ajuda');

let ctx, s;
test.before(async () => {
  ctx = await preparar({ modo: 'real', interprete: 'wavespeed' });
  s = await subirApp(ctx);
});
test.after(async () => { await s.app.parar(); await ctx.limpar(); });

let seq = 0;
const chave = () => 'base-' + Date.now() + '-' + (seq++) + '-abcdef';
const foto = (extra, largura = 900, altura = 1200) => 'data:image/jpeg;base64,' + Buffer.concat([jpegFalso(largura, altura), Buffer.from(String(extra))]).toString('base64');
const resposta = (obj) => ({ status: 200, corpo: { choices: [{ message: { content: JSON.stringify(obj) } }], usage: { prompt_tokens: 400, completion_tokens: 60, cost: 0.0002 } } });
const imagensNa = (msgs) => msgs.reduce((n, m) => n + (Array.isArray(m.content) ? m.content.filter((c) => c.type === 'image_url').length : 0), 0);
const ROUPA = { roupa: true, descricao_en: 'a red satin slip dress with thin straps', descricao_pt: 'vestido vermelho de cetim, alças finas', cobre: 'completo', pessoa: false, transparente: false, nudez: false, menor: false };
const BASE_OK = { mesma_pessoa: true, pessoas: 1, adulta: true, vestida: true, nudez: false, menor: false };
let leitorBase = BASE_OK;
const CENA = { roupa: 'biquíni', lugar: 'praia', pose: 'de costas', extras: '', completei: '', cena: 'beach at sunset, from behind, red bikini, holding her phone', classificacao: 'ok' };

test.beforeEach(() => {
  leitorBase = BASE_OK;
  ctx.falso.estado.precoAtual = 0.06365;
  // 2 imagens = conferência da foto dela (rosto oficial + foto); 1 imagem = roupa; sem imagem = pedido em texto.
  ctx.falso.estado.respostaLLM = (msgs) => resposta(imagensNa(msgs) === 2 ? leitorBase : imagensNa(msgs) === 1 ? ROUPA : CENA);
});

async function roupaBoa(extra) {
  const r = await s.api('POST', '/api/roupas', { imagem: foto('roupa-' + extra) });
  assert.equal(r.json.ok, true, r.texto);
  return r.json.id;
}

// Gera uma foto normal e espera ficar pronta (para ter uma foto na Galeria/Conferir).
async function fotoPronta() {
  const orc = await s.api('POST', '/api/orcar', { cena: CENA.cena, formato: '9:16', qtd: 1 });
  const g = await s.api('POST', '/api/gerar', { chaveEnvio: chave(), texto: 'praia', partes: {}, cena: CENA.cena, formato: '9:16', qtd: 1, precoMostrado: orc.json.precoUnit });
  assert.equal(g.status, 200, g.texto);
  const id = g.json.fotos[0].id;
  ctx.falso.completar('tarefa' + ctx.falso.envios().length + 'abcdef');
  assert.ok(await esperarAte(async () => (await s.api('GET', '/api/fotos?estado=conferir')).json.some((f) => f.id === id && f.estado === 'conferir'), 5000));
  return id;
}

test('foto dela do celular: o leitor compara com o rosto oficial; mesma foto de novo não confere outra vez', async () => {
  const img = foto('celular-ok', 1200, 1600);
  const r = await s.api('POST', '/api/bases', { imagem: img });
  assert.equal(r.status, 200, r.texto);
  assert.equal(r.json.ok, true);
  assert.equal(r.json.formato, '3:4');
  assert.equal((await fetch(s.url + r.json.url)).status, 200, 'a foto dela é servida para a tela');
  const ch = ctx.falso.estado.chamadas.filter((c) => c.url === '/v1/chat/completions').pop();
  assert.equal(imagensNa(ch.corpo.messages), 2, 'rosto oficial + foto dela');
  assert.match(ch.corpo.messages[0].content, /same woman/);
  const antes = ctx.falso.estado.chamadas.length;
  const de_novo = await s.api('POST', '/api/bases', { imagem: img });
  assert.equal(de_novo.json.id, r.json.id);
  assert.equal(ctx.falso.estado.chamadas.filter((c, i) => i >= antes && c.url === '/v1/chat/completions').length, 0);
});

test('foto que não é a Nicole, com outra pessoa, sem roupa ou de menor: recusada e não fica guardada', async () => {
  const casos = [
    [{ mesma_pessoa: false }, 'nao_nicole'], [{ pessoas: 2 }, 'pessoas'], [{ nudez: true }, 'nudez'],
    [{ vestida: false }, 'nudez'], [{ menor: true }, 'menor'], [{ adulta: false }, 'menor'],
  ];
  for (const [mudar, motivo] of casos) {
    leitorBase = Object.assign({}, BASE_OK, mudar);
    const r = await s.api('POST', '/api/bases', { imagem: foto(JSON.stringify(mudar)) });
    assert.equal(r.json.ok, false, JSON.stringify(mudar));
    assert.equal(r.json.motivo, motivo, JSON.stringify(mudar));
    assert.ok(r.json.mensagem.length > 10);
    // recusada não vale para orçar
    assert.equal((await s.api('POST', '/api/orcar', { baseId: r.json.id, roupaId: await roupaBoa(motivo + JSON.stringify(mudar)), qtd: 1 })).status, 400);
  }
  const jpgs = fs.readdirSync(path.join(process.env.NICOLE_DADOS, 'bases')).filter((n) => n.endsWith('.jpg'));
  assert.equal(jpgs.length, 1, 'só a foto aprovada do teste anterior');
  // foto pequena demais ou que não é JPEG
  assert.equal((await s.api('POST', '/api/bases', { imagem: foto('pequena', 300, 380) })).status, 400);
  assert.equal((await s.api('POST', '/api/bases', { imagem: 'data:image/png;base64,AAAA' })).status, 400);
  assert.equal((await fetch(s.url + '/bases/..%2fnicole.db')).status, 404);
});

test('caminho completo: foto da Galeria + roupa → preço com 3 imagens → gerar troca só a roupa, no formato da foto dela', async () => {
  const fotoId = await fotoPronta();
  const usosLeitor = ctx.falso.estado.chamadas.filter((c) => c.url === '/v1/chat/completions').length;
  const b = await s.api('POST', '/api/bases/da-foto', { fotoId });
  assert.equal(b.status, 200, b.texto);
  assert.equal(b.json.ok, true);
  assert.equal(b.json.formato, '9:16');
  assert.equal(ctx.falso.estado.chamadas.filter((c) => c.url === '/v1/chat/completions').length, usosLeitor, 'foto do próprio app não passa pelo leitor');
  const roupaId = await roupaBoa('caminho');

  // sem roupa não dá preço
  const semRoupa = await s.api('POST', '/api/orcar', { baseId: b.json.id, qtd: 1 });
  assert.equal(semRoupa.status, 400);
  assert.match(semRoupa.json.erro, /roupa/);

  ctx.falso.estado.precoAtual = 0.05605;
  const orc = await s.api('POST', '/api/orcar', { baseId: b.json.id, roupaId, qtd: 1, formato: '1:1', texto: 'alças mais finas' });
  assert.equal(orc.status, 200, orc.texto);
  assert.equal(orc.json.precoUnit, 0.05605);
  assert.equal(orc.json.formato, '9:16', 'o formato é o da foto dela, não o dos ajustes');
  const precoPedido = ctx.falso.estado.chamadas.filter((c) => c.url === '/api/v3/model/price').pop();
  assert.equal(precoPedido.corpo.input.images.length, 3, 'preço consultado com as 3 imagens');

  const g = await s.api('POST', '/api/gerar', { chaveEnvio: chave(), texto: 'alças mais finas', baseId: b.json.id, roupaId, qtd: 1, precoMostrado: orc.json.precoUnit });
  assert.equal(g.status, 200, g.texto);
  const envio = ctx.falso.envios().pop().corpo;
  assert.equal(envio.images.length, 3);
  assert.equal(envio.aspect_ratio, '9:16');
  assert.match(envio.prompt, /^Image 1 is a real smartphone photo of Nicole/);
  assert.match(envio.prompt, /change ONLY her clothes/);
  assert.match(envio.prompt, /Image 2 is ONLY a clothing reference/);
  assert.match(envio.prompt, /red satin slip dress/);
  assert.match(envio.prompt, /alças mais finas/);
  assert.doesNotMatch(envio.prompt, /Images 1 to 4|image 5|New photo:/, 'nada do texto do pedido normal');
  // ordem das imagens: foto dela, roupa, rosto oficial
  const subidas = ctx.falso.estado.chamadas.filter((c) => c.url === '/api/v3/media/uploads');
  const nomeDe = (u) => subidas[Number(/\/ref\/(\d+)\.jpg$/.exec(u)[1]) - 1].corpo.filename;
  assert.deepEqual(envio.images.map(nomeDe), ['base-' + b.json.id + '.jpg', 'roupa-' + roupaId + '.jpg', '1-rosto.jpg']);

  // a foto lembra a foto dela: "outra versão" repete a troca de roupa
  const id = g.json.fotos[0].id;
  const conf = (await s.api('GET', '/api/fotos?estado=conferir')).json.find((f) => f.id === id);
  assert.equal(conf.pedido.base, '/bases/' + b.json.id + '.jpg');
  assert.equal(conf.pedido.texto, 'Troca de roupa na foto dela · alças mais finas');
  assert.equal(conf.pedido.formato, '9:16');
  const o = await s.api('POST', '/api/fotos/' + id + '/orcar-outra');
  assert.equal(o.status, 200, o.texto);
  assert.equal(o.json.precoUnit, 0.05605);
  const outra = await s.api('POST', '/api/fotos/' + id + '/outra', { chaveEnvio: chave(), precoMostrado: o.json.precoUnit });
  assert.equal(outra.status, 200, outra.texto);
  const envio2 = ctx.falso.envios().pop().corpo;
  assert.equal(envio2.images.length, 3);
  assert.equal(envio2.prompt, envio.prompt);
});

test('foto dela com texto proibido ou foto inexistente: recusado antes de cobrar; roupa com pessoa vale sem separar', async () => {
  const b = await s.api('POST', '/api/bases', { imagem: foto('regras') });
  const roupaId = await roupaBoa('regras');
  const enviosAntes = ctx.falso.envios().length;
  const nua = await s.api('POST', '/api/gerar', { chaveEnvio: chave(), texto: 'sem sutiã', baseId: b.json.id, roupaId, qtd: 1, precoMostrado: 0.1 });
  assert.equal(nua.status, 422);
  assert.equal((await s.api('POST', '/api/orcar', { baseId: b.json.id, roupaId, qtd: 1, texto: 'topless' })).status, 422);
  for (const baseId of ['0123456789abcdef', '../../nicole', 'x']) {
    assert.equal((await s.api('POST', '/api/orcar', { baseId, roupaId, qtd: 1 })).status, 400, baseId);
  }
  // roupa com pessoa sem separar: vale direto (separar é opcional, pedido do dono em 02/12)
  ctx.falso.estado.respostaLLM = (msgs) => resposta(Object.assign({}, ROUPA, { pessoa: true }));
  const comPessoa = await s.api('POST', '/api/roupas', { imagem: foto('com-pessoa') });
  assert.equal(comPessoa.json.podeSeparar, true);
  assert.equal((await s.api('POST', '/api/orcar', { baseId: b.json.id, roupaId: comPessoa.json.id, qtd: 1 })).status, 200);
  // quantidade inválida e foto do app apagada ou inexistente
  assert.equal((await s.api('POST', '/api/orcar', { baseId: b.json.id, roupaId, qtd: 3 })).status, 400);
  assert.equal((await s.api('POST', '/api/bases/da-foto', { fotoId: 99999 })).status, 404);
  assert.equal(ctx.falso.envios().length, enviosAntes, 'nada foi enviado ao motor');
});

test('preço mudou depois de mostrado: pede para confirmar de novo (409), sem enviar', async () => {
  const b = await s.api('POST', '/api/bases', { imagem: foto('preco') });
  const roupaId = await roupaBoa('preco');
  ctx.falso.estado.precoAtual = 0.05605;
  const orc = await s.api('POST', '/api/orcar', { baseId: b.json.id, roupaId, qtd: 2 });
  assert.equal(orc.json.total, 0.1121);
  ctx.falso.estado.precoAtual = 0.07;
  const antes = ctx.falso.envios().length;
  const g = await s.api('POST', '/api/gerar', { chaveEnvio: chave(), texto: '', baseId: b.json.id, roupaId, qtd: 2, precoMostrado: orc.json.precoUnit });
  assert.equal(g.status, 409);
  assert.equal(ctx.falso.envios().length, antes);
});
