// Quem pode entrar: no próprio notebook abre direto; pelo Tailscale entra direto enquanto não houver PIN;
// com PIN criado, só com ele (celular lembrado por 30 dias).
// Toda ação que muda algo exige o cabeçalho do app e a mesma origem (outro site aberto no celular não consegue gastar).
'use strict';

const crypto = require('crypto');

const COOKIE = 'nicole_sessao';
const TRINTA_DIAS = 30 * 24 * 60 * 60 * 1000;
const TRAVA = 15 * 60 * 1000;
const MAX_ERROS = 5;

const LOCAIS = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);

function hostsPermitidos(porta, extras) {
  return new Set(['127.0.0.1:' + porta, 'localhost:' + porta].concat((extras || []).map((h) => h + ':' + porta)));
}

function criarAcesso(banco, opcoes) {
  const porta = opcoes.porta;
  let extras = [];

  function definirHostsExtras(lista) { extras = lista.filter(Boolean); }
  function hosts() { return hostsPermitidos(porta, extras); }

  function hostValido(req) { return hosts().has(String(req.headers.host || '').toLowerCase()); }

  function ehLocal(req) {
    const host = String(req.headers.host || '').toLowerCase();
    return LOCAIS.has(req.socket.remoteAddress) && (host === '127.0.0.1:' + porta || host === 'localhost:' + porta);
  }

  function temPin() { return !!banco.ajuste('pin_hash'); }

  function hashPin(pin, sal) { return crypto.scryptSync(String(pin), sal, 32).toString('hex'); }

  function pinValido(pin) { return typeof pin === 'string' && /^\d{6}$/.test(pin); }

  function criarPin(pin) {
    if (!pinValido(pin)) return { ok: false, mensagem: 'O PIN precisa ter 6 números.' };
    const sal = crypto.randomBytes(16).toString('hex');
    banco.gravarAjuste('pin_sal', sal);
    banco.gravarAjuste('pin_hash', hashPin(pin, sal));
    // Trocar o PIN desconecta os celulares lembrados.
    banco.db.prepare('DELETE FROM sessoes').run();
    banco.db.prepare('DELETE FROM tentativas_pin').run();
    return { ok: true };
  }

  function conferirPin(pin, ip, agora = Date.now()) {
    if (!temPin()) return { ok: false, mensagem: 'O PIN ainda não foi criado. Abra o app no notebook para criar.' };
    const t = banco.db.prepare('SELECT * FROM tentativas_pin WHERE ip = ?').get(ip);
    if (t && t.travado_ate > agora) return { ok: false, travadoAte: t.travado_ate, mensagem: 'Muitos erros. Tente de novo em ' + Math.ceil((t.travado_ate - agora) / 60000) + ' minutos.' };
    const certo = pinValido(pin) && crypto.timingSafeEqual(Buffer.from(hashPin(pin, banco.ajuste('pin_sal')), 'hex'), Buffer.from(banco.ajuste('pin_hash'), 'hex'));
    if (certo) {
      banco.db.prepare('DELETE FROM tentativas_pin WHERE ip = ?').run(ip);
      return { ok: true, token: novaSessao(agora) };
    }
    const falhas = (t && t.travado_ate <= agora && t.falhas >= MAX_ERROS ? 0 : (t ? t.falhas : 0)) + 1;
    const travadoAte = falhas >= MAX_ERROS ? agora + TRAVA : 0;
    banco.db.prepare('INSERT INTO tentativas_pin (ip, falhas, travado_ate) VALUES (?, ?, ?) ON CONFLICT(ip) DO UPDATE SET falhas = excluded.falhas, travado_ate = excluded.travado_ate').run(ip, falhas, travadoAte);
    if (travadoAte) return { ok: false, travadoAte, mensagem: 'PIN errado 5 vezes. Bloqueado por 15 minutos.' };
    return { ok: false, mensagem: 'PIN errado. Restam ' + (MAX_ERROS - falhas) + ' tentativas.' };
  }

  function hashToken(token) { return crypto.createHash('sha256').update(String(token)).digest('hex'); }

  function novaSessao(agora = Date.now()) {
    const token = crypto.randomBytes(32).toString('base64url');
    banco.db.prepare('DELETE FROM sessoes WHERE expira_em < ?').run(agora);
    banco.db.prepare('INSERT INTO sessoes (hash, expira_em) VALUES (?, ?)').run(hashToken(token), agora + TRINTA_DIAS);
    return token;
  }

  function lerCookie(req) {
    const c = String(req.headers.cookie || '');
    const m = c.split(/;\s*/).find((p) => p.startsWith(COOKIE + '='));
    return m ? m.slice(COOKIE.length + 1) : '';
  }

  function sessaoValida(req, agora = Date.now()) {
    const token = lerCookie(req);
    if (!token || token.length > 100) return false;
    const s = banco.db.prepare('SELECT expira_em FROM sessoes WHERE hash = ?').get(hashToken(token));
    return !!s && s.expira_em > agora;
  }

  function cookieDaSessao(token) {
    return COOKIE + '=' + token + '; Max-Age=' + Math.floor(TRINTA_DIAS / 1000) + '; Path=/; HttpOnly; SameSite=Strict';
  }

  // Sem PIN criado, o Tailscale basta (pedido do dono: abrir direto no celular). Com PIN, ele vale.
  function liberado(req) { return ehLocal(req) || !temPin() || sessaoValida(req); }

  // Ação que muda algo: cabeçalho próprio + mesma origem.
  function origemValida(req) {
    if (req.headers['x-nicole'] !== '1') return false;
    const site = req.headers['sec-fetch-site'];
    if (site && site !== 'same-origin' && site !== 'none') return false;
    const origem = req.headers.origin;
    if (origem && origem !== 'http://' + String(req.headers.host || '').toLowerCase()) return false;
    return true;
  }

  return { definirHostsExtras, hostValido, ehLocal, temPin, criarPin, conferirPin, sessaoValida, cookieDaSessao, liberado, origemValida, pinValido };
}

module.exports = { criarAcesso, COOKIE };
