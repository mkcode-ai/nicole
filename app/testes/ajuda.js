// Ajuda dos testes: pasta temporária, referências falsas, WaveSpeed de mentira e o app rodando numa porta livre.
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const net = require('net');
const { criarFalso, jpegFalso } = require('./wavespeed-falso');

const CHAVE = 'chave-de-teste-secreta-9f8e7d6c5b4a';

function portaLivre() {
  return new Promise((ok) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); }); });
}

function pastaTemporaria() { return fs.mkdtempSync(path.join(os.tmpdir(), 'nicole-teste-')); }

function referenciasFalsas(pasta) {
  const refs = path.join(pasta, 'refs');
  fs.mkdirSync(refs, { recursive: true });
  ['1-rosto.jpg', '2-frente.jpg', '3-costas-sala.jpg', '4-costas-quarto.jpg', '5-lateral-espelho.jpg', '6-busto.jpg', '7-perfil.jpg', '8-tres-quartos.jpg']
    .forEach((n, i) => fs.writeFileSync(path.join(refs, n), Buffer.concat([jpegFalso(800 + i, 1200), Buffer.from(n)])));
  return refs;
}

// Prepara o ambiente. modo: 'teste' (motor de mentira) ou 'real' (motor de referências contra o WaveSpeed falso).
async function preparar({ modo = 'real', interprete = 'mentira' } = {}) {
  const pasta = pastaTemporaria();
  const falso = criarFalso();
  const base = await falso.iniciar();
  const porta = await portaLivre();
  Object.assign(process.env, {
    NICOLE_DADOS: path.join(pasta, 'dados'),
    NICOLE_CONFIG: path.join(pasta, 'nao-existe.json'),
    NICOLE_CHAVE: CHAVE,
    NICOLE_API: base + '/api/v3',
    NICOLE_LLM: base + '/v1',
    NICOLE_REFS: referenciasFalsas(pasta),
    NICOLE_PORTA: String(porta),
    NICOLE_SEM_TAILSCALE: '1',
    NICOLE_INTERVALO: '40',
    NICOLE_ESPERA_MENTIRA: '80',
    NICOLE_INTERPRETE: interprete,
    NICOLE_MODO: modo === 'teste' ? 'teste' : '',
  });
  return { pasta, falso, base, porta, limpar: async () => { await falso.parar(); try { fs.rmSync(pasta, { recursive: true, force: true }); } catch (e) { /* Windows segura arquivo às vezes */ } } };
}

async function subirApp(ctx) {
  delete require.cache[require.resolve('../servidor')];
  const { criarApp } = require('../servidor');
  const app = criarApp();
  await app.iniciar();
  const url = 'http://127.0.0.1:' + ctx.porta;
  async function api(metodo, caminho, corpo, extras = {}) {
    const headers = Object.assign({ 'Content-Type': 'application/json', 'X-Nicole': '1', Origin: url }, extras.headers || {});
    for (const k of Object.keys(headers)) if (headers[k] === null) delete headers[k];
    const r = await fetch(url + caminho, { method: metodo, headers, body: corpo ? JSON.stringify(corpo) : undefined });
    const texto = await r.text();
    let json = null; try { json = JSON.parse(texto); } catch (e) { json = null; }
    return { status: r.status, json, texto, headers: r.headers };
  }
  return { app, url, api };
}

const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
async function esperarAte(fn, limite = 3000) {
  const ini = Date.now();
  while (Date.now() - ini < limite) { if (await fn()) return true; await espera(30); }
  return false;
}

module.exports = { preparar, subirApp, espera, esperarAte, CHAVE, jpegFalso };
