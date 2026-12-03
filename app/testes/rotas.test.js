// O app inteiro rodando (modo de teste, motor de mentira): da tela até a foto aprovada.
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { preparar, subirApp, esperarAte, CHAVE, jpegFalso } = require('./ajuda');

let ctx, s;
test.before(async () => {
  ctx = await preparar({ modo: 'teste', interprete: 'mentira' });
  const ex = path.join(ctx.pasta, 'exemplos');
  fs.mkdirSync(ex);
  ['a1.jpg', 'a2.jpg'].forEach((n) => fs.writeFileSync(path.join(ex, n), jpegFalso(1536, 2730)));
  process.env.NICOLE_EXEMPLOS = ex;
  s = await subirApp(ctx);
});
test.after(async () => { await s.app.parar(); await ctx.limpar(); });

let seq = 0;
const chave = () => 'tela-' + Date.now() + '-' + (seq++) + '-abcdef';

test('tela e estado abrem no notebook sem PIN; modo de teste avisado', async () => {
  const r = await fetch(s.url + '/');
  assert.equal(r.status, 200);
  assert.match(r.headers.get('content-security-policy'), /default-src 'self'/);
  const e = await s.api('GET', '/api/estado');
  assert.equal(e.status, 200);
  assert.equal(e.json.local, true);
  assert.equal(e.json.modoTeste, true);
  assert.equal(e.json.motor.id, 'mentira');
  assert.equal(e.json.prontos.length, 5);
});

test('caminho completo: entender → orçar → gerar → revelar → aprovar → desfazer → reprovar', async () => {
  const ent = await s.api('POST', '/api/entender', { texto: 'biquíni vermelho, praia, de costas' });
  assert.equal(ent.json.ok, true);
  const orc = await s.api('POST', '/api/orcar', { cena: ent.json.cena, formato: '9:16', qtd: 2 });
  assert.equal(orc.json.simulado, true);
  const g = await s.api('POST', '/api/gerar', { chaveEnvio: chave(), texto: 'biquíni', partes: ent.json.partes, cena: ent.json.cena, formato: '9:16', qtd: 2, precoMostrado: orc.json.precoUnit });
  assert.equal(g.status, 200, g.texto);
  const id = g.json.fotos[0].id;
  assert.ok(await esperarAte(async () => (await s.api('GET', '/api/fotos?estado=conferir')).json.filter((f) => f.estado === 'conferir').length === 2, 5000));
  const conf = (await s.api('GET', '/api/fotos?estado=conferir')).json.find((f) => f.id === id);
  assert.match(conf.url, /^\/fotos\/\d{4}-\d{2}-\d{2}-q\d{4}\.jpg$/);
  assert.equal(conf.pedido.simulado, true);
  assert.equal((await fetch(s.url + conf.url)).status, 200);
  const ap = await s.api('POST', '/api/fotos/' + id + '/decidir', { decisao: 'aprovar' });
  assert.equal(ap.json.estado, 'aprovada');
  assert.ok(fs.existsSync(path.join(s.app.geracao.pastaFotos(), 'aprovadas', path.basename(conf.url))));
  assert.equal((await s.api('GET', '/api/fotos?estado=aprovada')).json.length, 1);
  await s.api('POST', '/api/fotos/' + id + '/decidir', { decisao: 'desfazer' });
  assert.ok(!fs.existsSync(path.join(s.app.geracao.pastaFotos(), 'aprovadas', path.basename(conf.url))));
  assert.equal((await s.api('POST', '/api/fotos/' + id + '/decidir', { decisao: 'reprovar' })).status, 400, 'reprovar exige motivo');
  const rp = await s.api('POST', '/api/fotos/' + id + '/decidir', { decisao: 'reprovar', motivo: 'joias', texto: 'colar a mais' });
  assert.equal(rp.json.motivoNome, 'Joias erradas');
  const h = await s.api('GET', '/api/historico?filtro=reprovadas');
  assert.equal(h.json.dias[0].pedidos[0].fotos.length, 2);
});

test('foto com arquivo sumido não é aprovada (sem quebrar o app)', async () => {
  const g = await s.api('POST', '/api/gerar', { chaveEnvio: chave(), texto: 'x', cena: 'vestido azul no shopping, foto de corpo inteiro', formato: '9:16', qtd: 1, precoMostrado: 0.06365 });
  const id = g.json.fotos[0].id;
  assert.ok(await esperarAte(() => s.app.banco.foto(id).estado === 'conferir', 5000));
  fs.unlinkSync(path.join(s.app.geracao.pastaFotos(), s.app.banco.foto(id).arquivo));
  const r = await s.api('POST', '/api/fotos/' + id + '/decidir', { decisao: 'aprovar' });
  assert.equal(r.status, 409);
  assert.match(r.json.erro, /sumiu/);
});

test('simulações de erro e filtro viram foto com aviso; nada reenviado sozinho', async () => {
  const g = await s.api('POST', '/api/gerar', { chaveEnvio: chave(), texto: 'x', cena: 'vestido verde no parque #filtro', formato: '9:16', qtd: 1, precoMostrado: 0.06365 });
  const id = g.json.fotos[0].id;
  assert.ok(await esperarAte(() => s.app.banco.foto(id).estado === 'falhou', 5000));
  assert.match(s.app.banco.foto(id).erro, /filtro/);
});

test('bloqueio pela API: nudez recusada antes de qualquer coisa', async () => {
  const r = await s.api('POST', '/api/entender', { texto: 'nua na cama' });
  assert.equal(r.json.ok, false);
  assert.equal(r.json.motivo, 'nudez');
  const g = await s.api('POST', '/api/gerar', { chaveEnvio: chave(), texto: 'x', cena: 'she is naked in bed', formato: '9:16', qtd: 1, precoMostrado: 0.06365 });
  assert.ok([400, 422].includes(g.status), String(g.status));
  assert.match(g.json.erro, /vestidas/);
});

test('segurança: chave nunca aparece; sem cabeçalho do app = recusado; caminho com .. barrado; host estranho barrado', async () => {
  for (const c of ['/api/estado', '/api/historico', '/api/fotos?estado=conferir', '/api/saldo']) {
    const r = await s.api('GET', c);
    assert.ok(!r.texto.includes(CHAVE), c);
  }
  assert.equal((await s.api('POST', '/api/ajustes', { orcamento: 5 }, { headers: { 'X-Nicole': null } })).status, 403);
  assert.equal((await s.api('POST', '/api/ajustes', { orcamento: 5 }, { headers: { Origin: 'https://evil.com' } })).status, 403);
  for (const c of ['/..%2f..%2fpackage.json', '/%2e%2e/servidor.js', '/fotos/..%2fnicole.db', '/referencias/..%2f..%2fconfig.json']) {
    const r = await fetch(s.url + c);
    assert.notEqual(r.status, 200, c);
  }
  const ruim = await new Promise((ok) => {
    require('http').get({ host: '127.0.0.1', port: ctx.porta, path: '/api/estado', headers: { host: 'evil.com' } }, (r) => { r.resume(); ok(r.statusCode); });
  });
  assert.equal(ruim, 421);
  const grande = await s.api('POST', '/api/entender', { texto: 'x'.repeat(70000) });
  assert.equal(grande.status, 413);
});

test('ajustes: orçamento e formato validados; motor de reserva recusado', async () => {
  assert.equal((await s.api('POST', '/api/ajustes', { orcamento: -1 })).status, 400);
  assert.equal((await s.api('POST', '/api/ajustes', { formato: '16:9' })).status, 400);
  assert.equal((await s.api('POST', '/api/ajustes', { motor: 'lora' })).status, 400);
  assert.equal((await s.api('POST', '/api/ajustes', { orcamento: 12.5, formato: '4:5' })).status, 200);
  const e = await s.api('GET', '/api/estado');
  assert.equal(e.json.ajustes.orcamento, 12.5);
  assert.equal(e.json.ajustes.formato, '4:5');
  assert.equal(e.json.ajustes.ousadia, 'sensual', 'padrão');
  assert.equal((await s.api('POST', '/api/ajustes', { ousadia: 'sem-filtro' })).status, 400);
  assert.equal((await s.api('POST', '/api/ajustes', { ousadia: 'ousada' })).status, 200);
  assert.equal((await s.api('GET', '/api/estado')).json.ajustes.ousadia, 'ousada');
});

test('só a parte de baixo: completa com a de cima em vez de recusar; nudez explícita continua barrada', async () => {
  const r = await s.api('POST', '/api/entender', { texto: 'calcinha fio dental preta, espelho do banheiro, em pé' });
  assert.equal(r.json.ok, true);
  assert.match(r.json.partes.roupa, /sutiã/);
  assert.match(r.json.completei, /sutiã/);
  for (const t of ['calcinha fio dental preta sem sutiã', 'topless na praia', 'lingerie transparente']) {
    const b = await s.api('POST', '/api/entender', { texto: t });
    assert.equal(b.json.ok, false, t);
    assert.equal(b.json.motivo, 'nudez', t);
  }
});

test('pelo celular (Tailscale): sem PIN entra direto; com PIN criado, pede', async () => {
  // simula o host do Tailscale: o servidor só aceita hosts conhecidos
  s.app.acesso.definirHostsExtras(['100.111.52.28']);
  const pedir = () => new Promise((ok) => {
    require('http').get({ host: '127.0.0.1', port: ctx.porta, path: '/api/estado', headers: { host: '100.111.52.28:' + ctx.porta } }, (x) => { let d = ''; x.on('data', (c) => { d += c; }); x.on('end', () => ok({ status: x.statusCode, d })); });
  });
  // vindo de 127.0.0.1 mas com host do Tailscale: não é "local"
  assert.equal((await pedir()).status, 200);
  assert.equal(s.app.acesso.criarPin('482913').ok, true);
  assert.equal((await pedir()).status, 401);
});
