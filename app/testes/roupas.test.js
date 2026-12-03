// Roupa anexada: o dono manda a foto da peça, o leitor confere e a foto vira a 5ª imagem do motor.
// Roda contra o WaveSpeed de mentira (nada é cobrado).
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const http = require('http');
const path = require('path');
const { preparar, subirApp, esperarAte, jpegFalso } = require('./ajuda');

let ctx, s;
test.before(async () => {
  ctx = await preparar({ modo: 'real', interprete: 'wavespeed' });
  s = await subirApp(ctx);
});
test.after(async () => { await s.app.parar(); await ctx.limpar(); });

let seq = 0;
const chave = () => 'roupa-' + Date.now() + '-' + (seq++) + '-abcdef';
// Cada foto diferente (bytes a mais no fim) para não cair na ficha guardada.
const foto = (extra, largura = 900, altura = 1200) => 'data:image/jpeg;base64,' + Buffer.concat([jpegFalso(largura, altura), Buffer.from(String(extra))]).toString('base64');
const resposta = (obj) => ({ status: 200, corpo: { choices: [{ message: { content: JSON.stringify(obj) } }], usage: { prompt_tokens: 400, completion_tokens: 60, cost: 0.0002 } } });
const temImagem = (msgs) => msgs.some((m) => Array.isArray(m.content) && m.content.some((c) => c.type === 'image_url'));
const CENA = { roupa: 'x', lugar: 'provador', pose: 'selfie no espelho', extras: '', completei: '', cena: 'mirror selfie in a store fitting room, from the knees up. She wears the outfit from image 5, holding her phone. Bright ceiling light.', classificacao: 'ok' };
const FICHA_OK = { roupa: true, descricao_en: 'a red satin slip dress with thin straps', descricao_pt: 'vestido vermelho de cetim, alças finas', cobre: 'completo', pessoa: false, transparente: false, nudez: false, menor: false };
let ficha = FICHA_OK;
const chamadasVisao = () => ctx.falso.estado.chamadas.filter((c) => c.url === '/v1/chat/completions' && temImagem(c.corpo.messages)).length;

test.beforeEach(() => {
  ficha = FICHA_OK;
  ctx.falso.estado.respostaLLM = (msgs) => resposta(temImagem(msgs) ? ficha : CENA);
});

test('roupa boa: conferida, guardada e servida; mesma foto de novo não confere outra vez', async () => {
  const img = foto('boa');
  const antes = chamadasVisao();
  const r = await s.api('POST', '/api/roupas', { imagem: img });
  assert.equal(r.status, 200, r.texto);
  assert.equal(r.json.ok, true);
  assert.match(r.json.id, /^[0-9a-f]{16}$/);
  assert.equal(r.json.descricao, 'vestido vermelho de cetim, alças finas');
  assert.equal(r.json.podeSeparar, false);
  assert.equal((await fetch(s.url + r.json.url)).status, 200);
  const de_novo = await s.api('POST', '/api/roupas', { imagem: img });
  assert.equal(de_novo.json.id, r.json.id);
  assert.equal(chamadasVisao(), antes + 1, 'o leitor olhou a foto uma vez só');
  const ch = ctx.falso.estado.chamadas.filter((c) => c.url === '/v1/chat/completions').pop();
  assert.ok(!JSON.stringify(ch.corpo).includes('wsk_'), 'nada de chave no conteúdo');
});

test('roupa transparente, nudez, de criança ou que não é roupa: recusada e a foto não fica guardada', async () => {
  const casos = [
    [{ transparente: true }, 'nudez'], [{ nudez: true }, 'nudez'], [{ menor: true }, 'menor'], [{ roupa: false }, 'nao_roupa'],
    [{ descricao_en: 'a see-through mesh top' }, 'nudez'],
  ];
  for (const [mudar, motivo] of casos) {
    ficha = Object.assign({}, FICHA_OK, mudar);
    const r = await s.api('POST', '/api/roupas', { imagem: foto(JSON.stringify(mudar)) });
    assert.equal(r.json.ok, false, JSON.stringify(mudar));
    assert.equal(r.json.motivo, motivo, JSON.stringify(mudar));
    assert.ok(r.json.mensagem.length > 10);
  }
  const pasta = path.join(process.env.NICOLE_DADOS, 'roupas');
  const jpgs = fs.readdirSync(pasta).filter((n) => n.endsWith('.jpg'));
  assert.equal(jpgs.length, 1, 'só a roupa aprovada do teste anterior');
});

test('foto inválida, pequena demais, grande demais ou sem o cabeçalho do app: recusada', async () => {
  assert.equal((await s.api('POST', '/api/roupas', { imagem: 'data:image/png;base64,AAAA' })).status, 400);
  assert.equal((await s.api('POST', '/api/roupas', { imagem: 'data:image/jpeg;base64,' + Buffer.from('nao e jpeg').toString('base64') })).status, 400);
  const pequena = await s.api('POST', '/api/roupas', { imagem: foto('p', 120, 150) });
  assert.equal(pequena.status, 400);
  assert.match(pequena.json.erro, /pequena/);
  // O servidor responde 413 antes de o envio acabar; a conexão pode cair do lado de cá, então lê só o status.
  const enorme = await new Promise((ok, falha) => {
    const corpo = JSON.stringify({ imagem: 'data:image/jpeg;base64,' + 'A'.repeat(7 * 1024 * 1024) });
    const r = http.request(s.url + '/api/roupas', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Nicole': '1', Origin: s.url, 'Content-Length': Buffer.byteLength(corpo) } }, (res) => { res.resume(); ok(res.statusCode); });
    r.on('error', (e) => { if (!r.res) falha(e); });
    r.end(corpo);
  });
  assert.equal(enorme, 413);
  assert.equal((await s.api('POST', '/api/roupas', { imagem: foto('h') }, { headers: { 'X-Nicole': null } })).status, 403);
  assert.equal((await fetch(s.url + '/roupas/..%2fnicole.db')).status, 404);
  // o limite maior vale só para a roupa: o resto continua em 64 KB
  assert.equal((await s.api('POST', '/api/entender', { texto: 'x'.repeat(70000) })).status, 413);
});

test('descrição da roupa que fala do corpo é trocada por uma neutra (o corpo vem das referências)', async () => {
  ficha = Object.assign({}, FICHA_OK, { descricao_en: 'a tight dress that shows her cleavage and thighs' });
  const r = await s.api('POST', '/api/roupas', { imagem: foto('corpo') });
  assert.equal(r.json.ok, true);
  const f = JSON.parse(fs.readFileSync(path.join(process.env.NICOLE_DADOS, 'roupas', r.json.id + '.json'), 'utf8'));
  assert.equal(f.descricaoEn, 'the outfit shown in image 5');
});

test('caminho completo: anexar → entender → preço com 5 imagens → gerar manda a roupa como 5ª imagem', async () => {
  const anexo = await s.api('POST', '/api/roupas', { imagem: foto('caminho') });
  const roupaId = anexo.json.id;
  const ent = await s.api('POST', '/api/entender', { texto: '', roupaId });
  assert.equal(ent.json.ok, true, ent.texto);
  assert.match(ent.json.partes.roupa, /^roupa da foto: vestido vermelho/);
  assert.match(ent.json.cena, /image 5/);
  const sistema = ctx.falso.estado.chamadas.filter((c) => c.url === '/v1/chat/completions').pop().corpo.messages[0].content;
  assert.match(sistema, /red satin slip dress/);
  ctx.falso.estado.precoAtual = 0.07125;
  const orc = await s.api('POST', '/api/orcar', { cena: ent.json.cena, formato: '9:16', qtd: 1, roupaId });
  assert.equal(orc.json.precoUnit, 0.07125);
  const precoPedido = ctx.falso.estado.chamadas.filter((c) => c.url === '/api/v3/model/price').pop();
  assert.equal(precoPedido.corpo.input.images.length, 5, 'preço consultado com as 5 imagens');
  const g = await s.api('POST', '/api/gerar', { chaveEnvio: chave(), texto: '', partes: ent.json.partes, cena: ent.json.cena, formato: '9:16', qtd: 1, roupaId, precoMostrado: orc.json.precoUnit });
  assert.equal(g.status, 200, g.texto);
  const envio = ctx.falso.envios().pop().corpo;
  assert.equal(envio.images.length, 5);
  assert.match(envio.prompt, /Image 5 is ONLY a clothing reference/);
  assert.ok(envio.prompt.indexOf('Image 5 is ONLY') < envio.prompt.indexOf('New photo:'));
  const nomes = ctx.falso.estado.chamadas.filter((c) => c.url === '/api/v3/media/uploads').map((c) => c.corpo.filename);
  assert.ok(nomes.includes('roupa-' + roupaId + '.jpg'));
  // a foto do pedido lembra a roupa: "outra versão" manda de novo com ela
  const id = g.json.fotos[0].id;
  const conf = (await s.api('GET', '/api/fotos?estado=conferir')).json.find((f) => f.id === id);
  assert.equal(conf.pedido.roupa, '/roupas/' + roupaId + '.jpg');
  const o = await s.api('POST', '/api/fotos/' + id + '/orcar-outra');
  assert.equal(o.json.precoUnit, 0.07125);
  const outra = await s.api('POST', '/api/fotos/' + id + '/outra', { chaveEnvio: chave(), precoMostrado: o.json.precoUnit });
  assert.equal(outra.status, 200, outra.texto);
  assert.equal(ctx.falso.envios().pop().corpo.images.length, 5);
  ctx.falso.estado.precoAtual = 0.06365;
});

test('só a parte de baixo na foto: o motor recebe a ordem de pôr uma parte de cima combinando', async () => {
  ficha = Object.assign({}, FICHA_OK, { descricao_en: 'black string thong bottoms', descricao_pt: 'calcinha fio dental preta', cobre: 'so_baixo', pessoa: false });
  const anexo = await s.api('POST', '/api/roupas', { imagem: foto('baixo') });
  assert.equal(anexo.json.ok, true);
  assert.match(anexo.json.descricao, /\+ parte de cima combinando$/);
  assert.match(anexo.json.completei, /parte de cima/);
  const ent = await s.api('POST', '/api/entender', { texto: 'selfie no espelho do banheiro', roupaId: anexo.json.id });
  assert.equal(ent.json.ok, true);
  const sistema = ctx.falso.estado.chamadas.filter((c) => c.url === '/v1/chat/completions').pop().corpo.messages[0].content;
  assert.match(sistema, /matching top/);
  const orc = await s.api('POST', '/api/orcar', { cena: ent.json.cena, formato: '9:16', qtd: 1, roupaId: anexo.json.id });
  await s.api('POST', '/api/gerar', { chaveEnvio: chave(), texto: 'x', partes: ent.json.partes, cena: ent.json.cena, formato: '9:16', qtd: 1, roupaId: anexo.json.id, precoMostrado: orc.json.precoUnit });
  assert.match(ctx.falso.envios().pop().corpo.prompt, /she also wears a simple matching top/);
});

test('roupa recusada ou inexistente não passa em entender, orçar nem gerar', async () => {
  ficha = Object.assign({}, FICHA_OK, { transparente: true });
  await s.api('POST', '/api/roupas', { imagem: foto('ruim') });
  for (const roupaId of ['0123456789abcdef', '../../nicole', 'x']) {
    assert.equal((await s.api('POST', '/api/entender', { texto: 'praia', roupaId })).status, 400, roupaId);
    assert.equal((await s.api('POST', '/api/orcar', { cena: 'beach at sunset, she wears the outfit', formato: '9:16', qtd: 1, roupaId })).status, 400, roupaId);
    const g = await s.api('POST', '/api/gerar', { chaveEnvio: chave(), texto: 'x', cena: 'beach at sunset, she wears the outfit', formato: '9:16', qtd: 1, roupaId, precoMostrado: 0.1 });
    assert.equal(g.status, 400, roupaId);
  }
  // a ficha recusada existe, mas não vale como roupa
  const recusada = fs.readdirSync(path.join(process.env.NICOLE_DADOS, 'roupas')).map((n) => n.replace(/\.json$/, '')).find((id) => {
    try { return JSON.parse(fs.readFileSync(path.join(process.env.NICOLE_DADOS, 'roupas', id + '.json'), 'utf8')).motivo === 'nudez'; } catch (e) { return false; }
  });
  assert.ok(recusada);
  assert.equal((await s.api('POST', '/api/entender', { texto: 'praia', roupaId: recusada })).status, 400);
  assert.ok(await esperarAte(() => true));
});

test('sem roupa anexada nada muda: 4 imagens e o texto de sempre', async () => {
  const ent = await s.api('POST', '/api/entender', { texto: 'vestido azul no parque' });
  const orc = await s.api('POST', '/api/orcar', { cena: ent.json.cena, formato: '9:16', qtd: 1 });
  await s.api('POST', '/api/gerar', { chaveEnvio: chave(), texto: 'vestido azul no parque', partes: ent.json.partes, cena: ent.json.cena, formato: '9:16', qtd: 1, precoMostrado: orc.json.precoUnit });
  const envio = ctx.falso.envios().pop().corpo;
  assert.equal(envio.images.length, 4);
  assert.doesNotMatch(envio.prompt, /Image 5/);
});

test('modo de teste: a roupa passa sem leitor e sem custo, e o preço simulado é o de 5 imagens', async () => {
  const envAntes = Object.assign({}, process.env);
  const c2 = await preparar({ modo: 'teste' });
  const s2 = await subirApp(c2);
  try {
    const r = await s2.api('POST', '/api/roupas', { imagem: foto('simulada') });
    assert.equal(r.json.ok, true, r.texto);
    assert.equal(r.json.custo, 0);
    const ent = await s2.api('POST', '/api/entender', { texto: '', roupaId: r.json.id });
    assert.equal(ent.json.ok, true, ent.texto);
    assert.match(ent.json.cena, /image 5/);
    const orc = await s2.api('POST', '/api/orcar', { cena: ent.json.cena, formato: '9:16', qtd: 1, roupaId: r.json.id });
    assert.equal(orc.json.precoUnit, 0.07125);
    assert.equal(c2.falso.estado.chamadas.filter((c) => c.url === '/v1/chat/completions').length, 0);
  } finally { await s2.app.parar(); await c2.limpar(); for (const k of Object.keys(process.env)) if (k.startsWith('NICOLE_')) delete process.env[k]; Object.assign(process.env, envAntes); }
});

// ---------- Foto com pessoa: vale direto; separar só a roupa é opcional e dá para voltar à original ----------
async function separarComResultado(id, precoMostrado, fichaDoResultado) {
  const antes = ctx.falso.envios().length;
  const pedido = s.api('POST', '/api/roupas/' + id + '/separar', { precoMostrado });
  assert.ok(await esperarAte(() => ctx.falso.envios().length > antes), 'mandou separar');
  ficha = fichaDoResultado;
  ctx.falso.completar('tarefa' + ctx.falso.estado.envios + 'abcdef');
  return pedido;
}

test('foto com pessoa: vale direto (só a roupa); separar é opcional, guarda a original e volta sem custo', async () => {
  ficha = Object.assign({}, FICHA_OK, { descricao_en: 'lilac seamless gym shorts and a cropped t-shirt', descricao_pt: 'conjunto lilás de academia', pessoa: true });
  const anexo = await s.api('POST', '/api/roupas', { imagem: foto('pessoa') });
  assert.equal(anexo.json.ok, true, anexo.texto);
  assert.equal(anexo.json.pessoa, true);
  assert.equal(anexo.json.podeSeparar, true);
  assert.equal(anexo.json.precoSeparar, 0.06365); // preço vindo da API, para o botão opcional
  const precoPedido = ctx.falso.estado.chamadas.filter((c) => c.url === '/api/v3/model/price').pop();
  assert.equal(precoPedido.corpo.input.images.length, 1);
  const id = anexo.json.id;
  const pasta = path.join(process.env.NICOLE_DADOS, 'roupas');
  const nomesEnviados = () => ctx.falso.estado.chamadas.filter((c) => c.url === '/api/v3/media/uploads').map((c) => c.corpo.filename);

  // sem separar: já vale para entender, orçar e gerar; o motor recebe a foto com a pessoa e a ordem de copiar só a roupa
  const ent = await s.api('POST', '/api/entender', { texto: 'selfie no espelho da academia', roupaId: id });
  assert.equal(ent.json.ok, true, ent.texto);
  const orc = await s.api('POST', '/api/orcar', { cena: ent.json.cena, formato: '9:16', qtd: 1, roupaId: id });
  assert.equal(orc.status, 200, orc.texto);
  const g1 = await s.api('POST', '/api/gerar', { chaveEnvio: chave(), texto: 'x', partes: ent.json.partes, cena: ent.json.cena, formato: '9:16', qtd: 1, roupaId: id, precoMostrado: orc.json.precoUnit });
  assert.equal(g1.status, 200, g1.texto);
  const direto = ctx.falso.envios().pop().corpo;
  assert.equal(direto.images.length, 5);
  assert.match(direto.prompt, /shows another person wearing the outfit\. Take ONLY the garments/);
  assert.match(direto.prompt, /print scale/);
  assert.match(direto.prompt, /never copy her face, hair, skin tone/);
  assert.ok(nomesEnviados().includes('roupa-' + id + '.jpg'));

  // separar (opcional): sem o preço mostrado (ou com preço velho demais) não cobra
  const envios0 = ctx.falso.envios().length;
  assert.equal((await s.api('POST', '/api/roupas/' + id + '/separar', {})).status, 409);
  assert.equal((await s.api('POST', '/api/roupas/' + id + '/separar', { precoMostrado: 0.03 })).status, 409);
  assert.equal(ctx.falso.envios().length, envios0, 'nada enviado ao motor');
  const sep = await separarComResultado(id, 0.06365, Object.assign({}, FICHA_OK, { pessoa: false }));
  assert.equal(sep.status, 200, sep.texto);
  assert.equal(sep.json.separada, true);
  assert.equal(sep.json.podeSeparar, false);
  assert.equal(sep.json.temOriginal, true);
  assert.equal(sep.json.url, '/roupas/' + id + '-s.jpg');
  const envio = ctx.falso.envios().pop().corpo;
  assert.equal(envio.images.length, 1);
  // separar = apagar só a pessoa; a roupa fica onde está, sem redesenhar, e a descrição do leitor vai junto
  assert.match(envio.prompt, /^Edit this photo: remove ONLY the person/);
  assert.match(envio.prompt, /Do not redraw, redesign or restyle/);
  assert.match(envio.prompt, /The clothes are: lilac seamless gym shorts and a cropped t-shirt\./);
  assert.doesNotMatch(envio.prompt, /e-commerce product photo/);
  assert.equal(envio.aspect_ratio, undefined, 'mesmo enquadramento da foto original');
  assert.ok(fs.existsSync(path.join(pasta, id + '.jpg')), 'a original fica guardada para voltar');
  assert.equal((await fetch(s.url + sep.json.url)).status, 200);

  // de novo: não cobra outra vez
  const envios1 = ctx.falso.envios().length;
  assert.equal((await s.api('POST', '/api/roupas/' + id + '/separar', { precoMostrado: 0.06365 })).json.separada, true);
  assert.equal(ctx.falso.envios().length, envios1);

  // gera com a separada: a 5ª imagem é a separada e o texto não fala de outra pessoa
  const g2 = await s.api('POST', '/api/gerar', { chaveEnvio: chave(), texto: 'x', partes: ent.json.partes, cena: ent.json.cena, formato: '9:16', qtd: 1, roupaId: id, precoMostrado: orc.json.precoUnit });
  assert.equal(g2.status, 200, g2.texto);
  const comSeparada = ctx.falso.envios().pop().corpo;
  assert.doesNotMatch(comSeparada.prompt, /another person/);
  assert.ok(nomesEnviados().includes('roupa-' + id + '-s.jpg'));
  const conf = (await s.api('GET', '/api/fotos?estado=conferir')).json.find((f) => f.id === g2.json.fotos[0].id);
  assert.equal(conf.pedido.roupa, '/roupas/' + id + '-s.jpg');

  // a separada saiu diferente: volta para a original, sem custo e sem envio
  const envios2 = ctx.falso.envios().length;
  const volta = await s.api('POST', '/api/roupas/' + id + '/original', {});
  assert.equal(volta.status, 200, volta.texto);
  assert.equal(volta.json.separada, false);
  assert.equal(volta.json.podeSeparar, true);
  assert.equal(volta.json.url, '/roupas/' + id + '.jpg');
  assert.equal(volta.json.custo, 0);
  // e pode trocar de novo para a separada sem cobrar
  const outraVez = await s.api('POST', '/api/roupas/' + id + '/separar', { precoMostrado: 0.06365 });
  assert.equal(outraVez.json.separada, true);
  assert.equal(outraVez.json.custo, 0);
  assert.equal(ctx.falso.envios().length, envios2, 'voltar e trocar de novo não manda nada ao motor');
  assert.equal((await s.api('POST', '/api/roupas/0123456789abcdef/original', {})).status, 400);
});

test('separar: dois toques ao mesmo tempo = uma cobrança; resultado ainda com pessoa é recusado e dá para tentar de novo', async () => {
  ficha = Object.assign({}, FICHA_OK, { pessoa: true });
  const id = (await s.api('POST', '/api/roupas', { imagem: foto('dois-toques') })).json.id;
  const antes = ctx.falso.envios().length;
  const a = s.api('POST', '/api/roupas/' + id + '/separar', { precoMostrado: 0.06365 });
  const b = s.api('POST', '/api/roupas/' + id + '/separar', { precoMostrado: 0.06365 });
  assert.ok(await esperarAte(() => ctx.falso.envios().length > antes));
  ficha = Object.assign({}, FICHA_OK, { pessoa: true }); // o motor deixou a pessoa
  ctx.falso.completar('tarefa' + ctx.falso.estado.envios + 'abcdef');
  const [ra, rb] = await Promise.all([a, b]);
  assert.equal(ctx.falso.envios().length, antes + 1, 'um envio só');
  assert.equal(ra.status, 422);
  assert.equal(rb.status, 422);
  assert.match(ra.json.erro, /pessoa/);
  assert.ok(!fs.existsSync(path.join(process.env.NICOLE_DADOS, 'roupas', id + '-s.jpg')));
  // tenta de novo e agora sai só a roupa
  const ok = await separarComResultado(id, 0.06365, Object.assign({}, FICHA_OK, { pessoa: false }));
  assert.equal(ok.json.separada, true);
});

test('lingerie de renda forrada passa; tecido transparente continua barrado (regra do leitor)', async () => {
  const { anexar } = require('../lib/roupas');
  assert.equal(typeof anexar, 'function');
  const sistemas = ctx.falso.estado.chamadas.filter((c) => c.url === '/v1/chat/completions' && temImagem(c.corpo.messages)).map((c) => c.corpo.messages[0].content);
  assert.match(sistemas.pop(), /Lace over padded or lined cups.*NOT transparente/);
});
