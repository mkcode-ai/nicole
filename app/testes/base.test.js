// Banco, bloqueio de conteúdo e acesso (PIN, sessão, origem).
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { preparar } = require('./ajuda');

let ctx;
test.before(async () => { ctx = await preparar(); });
test.after(async () => { await ctx.limpar(); });

const novoBanco = (nome) => require('../lib/banco').abrirBanco(path.join(ctx.pasta, nome + '.db'));

test('banco cria tabelas e numera quadros 1,2,3 sem repetir', () => {
  const b = novoBanco('q');
  const base = { texto: 't', partes: {}, cena: 'cena de teste longa', formato: '9:16', motor: 'referencias', precoUnit: 0.06, teto: 0.078 };
  const a = b.criarPedido(Object.assign({ chaveEnvio: 'a'.repeat(20), qtd: 2 }, base));
  const c = b.criarPedido(Object.assign({ chaveEnvio: 'c'.repeat(20), qtd: 1 }, base));
  assert.deepEqual(a.fotos.map((f) => f.quadro), [1, 2]);
  assert.deepEqual(c.fotos.map((f) => f.quadro), [3]);
  const r = b.criarPedido(Object.assign({ chaveEnvio: 'a'.repeat(20), qtd: 2 }, base));
  assert.equal(r.repetido, true);
  assert.equal(b.proximoQuadro(), 4);
  b.fechar();
});

test('gasto soma só o dia e o mês atuais e marca "a conferir"', () => {
  const b = novoBanco('g');
  const agora = new Date(2026, 11, 15, 12).getTime();
  const base = { texto: 't', partes: {}, cena: 'cena de teste longa', formato: '9:16', motor: 'referencias', qtd: 1, precoUnit: 0.064, teto: 0.083 };
  const hoje = b.criarPedido(Object.assign({ chaveEnvio: 'h'.repeat(20) }, base), agora).fotos[0];
  const ontem = b.criarPedido(Object.assign({ chaveEnvio: 'o'.repeat(20) }, base), agora - 86400000).fotos[0];
  const mesPassado = b.criarPedido(Object.assign({ chaveEnvio: 'm'.repeat(20) }, base), new Date(2026, 10, 30, 12).getTime()).fotos[0];
  const naoEnviada = b.criarPedido(Object.assign({ chaveEnvio: 'n'.repeat(20) }, base), agora).fotos[0];
  b.atualizarFoto(hoje.id, { tarefa_id: 'x1abcdef' });
  b.atualizarFoto(ontem.id, { tarefa_id: 'x2abcdef', custo: 0.07 });
  b.atualizarFoto(mesPassado.id, { tarefa_id: 'x3abcdef', custo: 1 });
  b.atualizarFoto(naoEnviada.id, { estado: 'falhou' });
  b.registrarCustoTexto(0.001, agora);
  const g = b.gasto(agora);
  assert.equal(g.hoje, 0.065);
  assert.equal(g.mes, 0.135);
  assert.equal(g.aConferir, true);
  b.fechar();
});

test('bloqueio: vestida passa; nudez e menor são recusados (com e sem acento)', () => {
  const { conferirTexto } = require('../lib/bloqueio');
  for (const t of ['biquíni vermelho na praia', 'lingerie preta no quarto', 'pijama de cetim', 'vestido de festa', 'camisola de cetim', 'com as amigas no bar', '23 anos, festa', 'legging de cintura alta']) {
    assert.equal(conferirTexto(t).ok, true, t);
  }
  const nudez = ['nua na cama', 'PELADA', 'sem roupa', 'sem nada no quarto', 'topless na praia', 'seios de fora', 'nude', 'naked', 'sem sutiã', 'blusa transparente'];
  for (const t of nudez) assert.equal(conferirTexto(t).motivo, 'nudez', t);
  const menor = ['menor de idade', 'criança', 'adolescente', 'novinha', 'colegial', 'uniforme escolar', '15 anos', 'teen', 'schoolgirl', 'loli', 'Criança'];
  for (const t of menor) assert.equal(conferirTexto(t).motivo, 'menor', t);
});

function req({ ip = '127.0.0.1', host, cookie = '', headers = {} }) {
  return { socket: { remoteAddress: ip }, headers: Object.assign({ host, cookie }, headers) };
}

test('acesso: local entra sem PIN; Tailscale precisa de PIN; sessão de 30 dias; trava após 5 erros', () => {
  const b = novoBanco('a');
  const { criarAcesso } = require('../lib/acesso');
  const a = criarAcesso(b, { porta: 17870 });
  a.definirHostsExtras(['100.111.52.28']);
  const local = req({ host: '127.0.0.1:17870' });
  const celular = req({ ip: '100.76.79.39', host: '100.111.52.28:17870' });
  assert.equal(a.liberado(local), true);
  assert.equal(a.liberado(celular), true, 'sem PIN criado, o Tailscale entra direto');
  assert.equal(a.hostValido(req({ host: 'evil.com:17870' })), false);
  assert.equal(a.ehLocal(req({ ip: '100.76.79.39', host: '127.0.0.1:17870' })), false, 'IP de fora fingindo host local');
  assert.equal(a.conferirPin('123456', '100.76.79.39').ok, false, 'sem PIN criado');
  assert.equal(a.criarPin('12345').ok, false);
  assert.equal(a.criarPin('12a456').ok, false);
  assert.equal(a.criarPin('482913').ok, true);
  assert.equal(a.liberado(celular), false, 'com PIN criado, o celular precisa dele');
  const t0 = Date.now();
  const ok = a.conferirPin('482913', '100.76.79.39', t0);
  assert.equal(ok.ok, true);
  const comCookie = req({ ip: '100.76.79.39', host: '100.111.52.28:17870', cookie: 'nicole_sessao=' + ok.token });
  assert.equal(a.sessaoValida(comCookie, t0 + 29 * 86400000), true);
  assert.equal(a.sessaoValida(comCookie, t0 + 31 * 86400000), false);
  assert.match(a.cookieDaSessao('x'), /HttpOnly; SameSite=Strict/);
  assert.match(a.cookieDaSessao('x'), /Max-Age=2592000/);
  for (let i = 0; i < 4; i++) assert.equal(a.conferirPin('000000', '1.1.1.1', t0).travadoAte, undefined);
  assert.ok(a.conferirPin('000000', '1.1.1.1', t0).travadoAte);
  assert.equal(a.conferirPin('482913', '1.1.1.1', t0 + 60000).ok, false, 'travado mesmo com PIN certo');
  assert.equal(a.conferirPin('482913', '1.1.1.1', t0 + 16 * 60000).ok, true, 'libera depois de 15 min');
  // trocar o PIN derruba os celulares lembrados
  a.criarPin('111222');
  assert.equal(a.sessaoValida(comCookie, t0 + 1000), false);
  b.fechar();
});

test('acesso: ação sem cabeçalho do app ou de outro site é recusada', () => {
  const b = novoBanco('o');
  const a = require('../lib/acesso').criarAcesso(b, { porta: 17870 });
  const h = '127.0.0.1:17870';
  assert.equal(a.origemValida(req({ host: h, headers: { 'x-nicole': '1', origin: 'http://' + h } })), true);
  assert.equal(a.origemValida(req({ host: h, headers: { origin: 'http://' + h } })), false);
  assert.equal(a.origemValida(req({ host: h, headers: { 'x-nicole': '1', origin: 'https://evil.com' } })), false);
  assert.equal(a.origemValida(req({ host: h, headers: { 'x-nicole': '1', 'sec-fetch-site': 'cross-site' } })), false);
  b.fechar();
});
