// WaveSpeed de mentira para os testes: responde como a API real (formato conferido em 02/12/2026), sem cobrar nada.
'use strict';

const http = require('http');

function jpegFalso(largura = 1536, altura = 2730) {
  const b = Buffer.alloc(40);
  b.writeUInt16BE(0xffd8, 0);
  b.writeUInt16BE(0xffc0, 2); b.writeUInt16BE(17, 4); b[6] = 8;
  b.writeUInt16BE(altura, 7); b.writeUInt16BE(largura, 9);
  b.writeUInt16BE(0xffd9, 38);
  return b;
}

function criarFalso() {
  const estado = {
    chamadas: [], envios: 0, uploads: 0, precoAtual: 0.06365, saldo: 3.64,
    resultado: {},          // id → {status, error}
    cobrancas: [],          // itens de /billings/search
    respostaLLM: null,      // função (mensagens) → {status, corpo}
    falharEnvio: null,      // {status, corpo} para o próximo envio
  };
  let porta = 0;
  const base = () => 'http://127.0.0.1:' + porta;

  const s = http.createServer((req, res) => {
    let dados = '';
    req.on('data', (c) => { dados += c; });
    req.on('end', () => {
      const corpo = dados ? (() => { try { return JSON.parse(dados); } catch (e) { return dados; } })() : null;
      estado.chamadas.push({ metodo: req.method, url: req.url, corpo, auth: req.headers.authorization });
      const json = (status, d) => { res.writeHead(status, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(d)); };
      const u = req.url;
      if (u === '/api/v3/balance') return json(200, { code: 200, message: 'success', data: { balance: estado.saldo } });
      if (u === '/api/v3/model/price') return json(200, { code: 200, message: 'success', data: { model_id: corpo.model_id, price: estado.precoAtual / 0.95, discounted_price: estado.precoAtual, currency: 'USD' } });
      if (u === '/api/v3/media/uploads') {
        const n = ++estado.uploads;
        return json(200, { code: 200, data: { upload: { url: base() + '/upload/' + n, method: 'PUT', headers: {} }, download_url: base() + '/ref/' + n + '.jpg' } });
      }
      if (u.startsWith('/upload/')) { res.writeHead(200); return res.end(); }
      if (u === '/api/v3/bytedance/seedream-v5.5/edit') {
        if (estado.falharEnvio) { const f = estado.falharEnvio; estado.falharEnvio = null; return json(f.status, f.corpo); }
        const id = 'tarefa' + (++estado.envios) + 'abcdef';
        estado.resultado[id] = estado.resultado[id] || { status: 'processing' };
        return json(200, { code: 200, data: { id, status: 'created' } });
      }
      let m = /^\/api\/v3\/predictions\/([\w-]+)\/result$/.exec(u);
      if (m) {
        const r = estado.resultado[m[1]] || { status: 'processing' };
        return json(200, { code: 200, data: { id: m[1], status: r.status, outputs: r.status === 'completed' ? [base() + '/saida/' + m[1] + '.jpg'] : [], error: r.error || '' } });
      }
      if (/^\/saida\//.test(u)) { res.writeHead(200, { 'Content-Type': 'image/jpeg' }); return res.end(jpegFalso()); }
      if (u === '/api/v3/billings/search') return json(200, { code: 200, data: { page: 1, has_more: false, items: estado.cobrancas } });
      if (u === '/v1/chat/completions') {
        const r = estado.respostaLLM ? estado.respostaLLM(corpo.messages) : { status: 200, corpo: { choices: [{ message: { content: '{}' } }] } };
        if (r.atraso) return setTimeout(() => json(r.status, r.corpo), r.atraso);
        return json(r.status, r.corpo);
      }
      json(404, { code: 404, message: 'not found' });
    });
  });

  return {
    estado,
    jpegFalso,
    iniciar: () => new Promise((ok) => s.listen(0, '127.0.0.1', () => { porta = s.address().port; ok(base()); })),
    parar: () => new Promise((ok) => { s.closeAllConnections?.(); s.close(() => ok()); }),
    completar(id) { estado.resultado[id] = { status: 'completed' }; },
    falhar(id, erroTexto) { estado.resultado[id] = { status: 'failed', error: erroTexto }; },
    envios() { return estado.chamadas.filter((c) => c.url === '/api/v3/bytedance/seedream-v5.5/edit' && c.metodo === 'POST'); },
  };
}

module.exports = { criarFalso, jpegFalso };
