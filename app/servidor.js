// Estúdio da Nicole: o programa que roda no notebook. Serve a tela e fala com o WaveSpeed.
// Sem bibliotecas: só o Node 24. Iniciar: node servidor.js (ou o atalho "Nicole").
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');
const { lerConfig } = require('./lib/config');
const { abrirBanco } = require('./lib/banco');
const { criarAcesso } = require('./lib/acesso');
const { criarGeracao } = require('./lib/geracao');
const { criarRotas } = require('./lib/rotas');
const { Aviso } = require('./lib/wavespeed');
const roupas = require('./lib/roupas');
const bases = require('./lib/bases');

const TIPOS = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };
const LIMITE_CORPO = 64 * 1024;
const SEGURANCA = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
  'Content-Security-Policy': "default-src 'self'; img-src 'self' blob: data:; style-src 'self'; font-src 'self'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

function enviarJson(res, status, dados, extras) {
  res.writeHead(status, Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, SEGURANCA, extras || {}));
  res.end(JSON.stringify(dados));
}

function erro(res, status, mensagem, tipo) { enviarJson(res, status, { erro: mensagem, tipo: tipo || 'aviso' }); }

function lerCorpo(req, limite = LIMITE_CORPO) {
  return new Promise((ok, falha) => {
    let tam = 0, estourou = false; const partes = [];
    // Passou do limite: descarta o resto (sem guardar) e responde com aviso, em vez de derrubar a conexão.
    req.on('data', (c) => {
      if (estourou) return;
      tam += c.length;
      if (tam > limite) { estourou = true; partes.length = 0; falha(new Aviso('Pedido grande demais.', 413)); } else partes.push(c);
    });
    req.on('end', () => {
      if (estourou) return;
      if (!partes.length) return ok({});
      try { const j = JSON.parse(Buffer.concat(partes).toString('utf8')); ok(j && typeof j === 'object' && !Array.isArray(j) ? j : {}); }
      catch (e) { falha(new Aviso('Pedido mal formado.', 400)); }
    });
    req.on('error', falha);
  });
}

function servirArquivo(res, arquivo, cache) {
  fs.stat(arquivo, (e, st) => {
    if (e || !st.isFile()) return erro(res, 404, 'Não encontrado.');
    res.writeHead(200, Object.assign({ 'Content-Type': TIPOS[path.extname(arquivo).toLowerCase()] || 'application/octet-stream', 'Content-Length': st.size, 'Cache-Control': cache }, SEGURANCA));
    fs.createReadStream(arquivo).pipe(res);
  });
}

function criarApp() {
  const cfg = lerConfig();
  const banco = abrirBanco(path.join(cfg.dados, 'nicole.db'));
  const acesso = criarAcesso(banco, { porta: cfg.porta });
  const geracao = criarGeracao(banco);
  const { tabela, REFERENCIAS_VISIVEIS } = criarRotas({ banco, geracao, acesso });

  async function tratar(req, res) {
    if (!acesso.hostValido(req)) return erro(res, 421, 'Endereço não reconhecido.');
    const url = new URL(req.url, 'http://x');
    const caminho = decodeURIComponent(url.pathname);

    if (caminho.startsWith('/api/')) {
      const rota = tabela.find((r) => r[0] === req.method && r[1].test(caminho));
      if (!rota) return erro(res, 404, 'Não encontrado.');
      if (req.method !== 'GET' && !acesso.origemValida(req)) return erro(res, 403, 'Pedido recusado (origem desconhecida).', 'origem');
      if (rota[2] && !acesso.liberado(req)) return erro(res, 401, 'Digite o PIN para entrar.', 'pin');
      try {
        const corpo = req.method === 'POST' ? await lerCorpo(req, rota[4]) : {};
        const r = await rota[3](req, corpo, rota[1].exec(caminho), url);
        if (r && r.__entrar) {
          const e = r.__entrar;
          if (!e.ok) return erro(res, e.travadoAte ? 429 : 401, e.mensagem, 'pin');
          return enviarJson(res, 200, { ok: true }, { 'Set-Cookie': acesso.cookieDaSessao(e.token) });
        }
        return enviarJson(res, 200, r === undefined ? { ok: true } : r);
      } catch (e) {
        if (e instanceof Aviso) return erro(res, e.status, e.message, e.tipo);
        console.error('[erro]', e && e.stack || e);
        return erro(res, 500, 'Algo deu errado no app. Tente de novo; se repetir, feche e abra o app.');
      }
    }

    if (req.method !== 'GET' && req.method !== 'HEAD') return erro(res, 405, 'Método não permitido.');

    let m = /^\/fotos\/([\w-]+\.jpg)$/.exec(caminho);
    if (m) {
      if (!acesso.liberado(req)) return erro(res, 401, 'Digite o PIN para entrar.', 'pin');
      return servirArquivo(res, path.join(geracao.pastaFotos(), m[1]), 'private, max-age=31536000, immutable');
    }
    m = /^\/roupas\/([0-9a-f]{16}(?:-s)?\.jpg)$/.exec(caminho);
    if (m) {
      if (!acesso.liberado(req)) return erro(res, 401, 'Digite o PIN para entrar.', 'pin');
      return servirArquivo(res, path.join(roupas.pasta(), m[1]), 'private, max-age=31536000, immutable');
    }
    m = /^\/bases\/([0-9a-f]{16}\.jpg)$/.exec(caminho);
    if (m) {
      if (!acesso.liberado(req)) return erro(res, 401, 'Digite o PIN para entrar.', 'pin');
      return servirArquivo(res, path.join(bases.pasta(), m[1]), 'private, max-age=31536000, immutable');
    }
    m = /^\/referencias\/([\w-]+\.jpg)$/.exec(caminho);
    if (m) {
      if (!acesso.liberado(req)) return erro(res, 401, 'Digite o PIN para entrar.', 'pin');
      if (!REFERENCIAS_VISIVEIS.includes(m[1])) return erro(res, 404, 'Não encontrado.');
      return servirArquivo(res, path.join(cfg.referencias, m[1]), 'private, max-age=3600');
    }

    // A tela (sem dados dentro): serve sem PIN; os dados só vêm pela API.
    const rel = caminho === '/' ? 'index.html' : caminho.slice(1);
    if (!/^[\w./-]+$/.test(rel) || rel.split('/').some((p) => p === '..' || p.startsWith('.'))) return erro(res, 404, 'Não encontrado.');
    const arquivo = path.join(cfg.publico, rel);
    if (!arquivo.startsWith(cfg.publico + path.sep)) return erro(res, 404, 'Não encontrado.');
    return servirArquivo(res, arquivo, rel.endsWith('.html') || rel === 'sw.js' ? 'no-store' : 'public, max-age=300');
  }

  const servidores = [];

  function escutar(host) {
    return new Promise((ok, falha) => {
      const s = http.createServer((req, res) => { tratar(req, res).catch((e) => { console.error(e); try { erro(res, 500, 'Erro interno.'); } catch (x) { /* já respondeu */ } }); });
      s.requestTimeout = 120000;
      s.once('error', falha);
      s.listen(cfg.porta, host, () => { s.off('error', falha); servidores.push({ host, s }); ok(s); });
    });
  }

  function ipTailscale() {
    return new Promise((ok) => {
      const exe = process.platform === 'win32' ? 'C:\\Program Files\\Tailscale\\tailscale.exe' : 'tailscale';
      execFile(exe, ['ip', '-4'], { timeout: 8000, windowsHide: true }, (e, out) => {
        const ip = !e && String(out).trim().split(/\s+/)[0];
        ok(ip && /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.\d{1,3}\.\d{1,3}$/.test(ip) ? ip : null);
      });
    });
  }

  let timerTs = null, ipTs = null;
  async function tentarTailscale() {
    if (cfg.semTailscale || ipTs) return;
    const ip = await ipTailscale();
    if (!ip) return;
    try {
      await escutar(ip);
      ipTs = ip;
      acesso.definirHostsExtras([ip]);
      console.log('Celular (Tailscale): http://' + ip + ':' + cfg.porta);
    } catch (e) { /* tenta de novo em 30 s */ }
  }

  async function iniciar() {
    await escutar('127.0.0.1');
    geracao.iniciar();
    console.log('Estúdio da Nicole' + (cfg.modoTeste ? ' (MODO DE TESTE, não cobra)' : '') + ': http://127.0.0.1:' + cfg.porta);
    await tentarTailscale();
    timerTs = setInterval(() => { tentarTailscale().catch(() => {}); }, 30000);
  }

  async function parar() {
    clearInterval(timerTs);
    geracao.parar();
    await Promise.all(servidores.map(({ s }) => new Promise((ok) => { s.closeAllConnections?.(); s.close(() => ok()); })));
    banco.fechar();
  }

  return { iniciar, parar, banco, geracao, acesso, cfg };
}

// Abre o app e fica rodando até fechar a janela.
function rodar() {
  const app = criarApp();
  app.iniciar().catch((e) => {
    if (e && e.code === 'EADDRINUSE') console.log('O Estúdio da Nicole já está aberto em http://127.0.0.1:' + app.cfg.porta);
    else console.error('Não consegui abrir o app:', e && e.message);
    process.exit(1);
  });
  const sair = () => { app.parar().finally(() => process.exit(0)); };
  process.on('SIGINT', sair);
  process.on('SIGTERM', sair);
}

if (require.main === module) rodar();

module.exports = { criarApp, rodar };
