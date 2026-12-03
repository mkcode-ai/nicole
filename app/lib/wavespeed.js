// Conversa com a API do WaveSpeed. A chave nunca sai daqui para a tela nem para outro endereço.
'use strict';

const { lerConfig } = require('./config');

class Aviso extends Error {
  constructor(mensagem, status, tipo) { super(mensagem); this.status = status || 400; this.tipo = tipo || 'aviso'; }
}

function mensagemDaApi(status, corpo) {
  const erro = corpo && corpo.error;
  const detalhe = (corpo && corpo.message) || (erro && (typeof erro === 'string' ? erro : erro.message)) || '';
  const d = String(detalhe);
  if (status === 401) return { tipo: 'chave', texto: 'O WaveSpeed não aceitou a chave. Confira a chave em config.local.json no notebook.' };
  if (status === 403) return { tipo: 'chave', texto: 'O WaveSpeed recusou o acesso desta chave.' };
  if (status === 429) return { tipo: 'pressa', texto: 'Muitos pedidos seguidos. Espere um minuto e tente de novo.' };
  if (/insufficient|credit|balance/i.test(d)) return { tipo: 'saldo', texto: 'Saldo insuficiente no WaveSpeed. Recarregue e tente de novo.' };
  if (/content|moderat|sensitive|policy|nsfw|safety|inappropriate/i.test(d)) return { tipo: 'filtro', texto: 'O filtro do WaveSpeed recusou esta foto. Mude a roupa ou a pose e tente de novo.' };
  if (/timeout|timed out/i.test(d)) return { tipo: 'tempo', texto: 'O WaveSpeed demorou demais e desistiu. Tente de novo.' };
  return { tipo: 'api', texto: 'O WaveSpeed deu erro' + (d ? ': ' + d.slice(0, 160) : '.') + ' Tente de novo em instantes.' };
}

function chave() {
  const c = lerConfig().chave;
  if (!c) throw new Aviso('Falta a chave do WaveSpeed no notebook (config.local.json).', 503, 'chave');
  return c;
}

async function chamarApi(caminho, opcoes = {}) {
  const cfg = lerConfig();
  let resposta;
  try {
    resposta = await fetch(cfg.api + caminho, {
      method: opcoes.metodo || 'GET',
      headers: Object.assign({ Authorization: 'Bearer ' + chave() }, opcoes.corpo ? { 'Content-Type': 'application/json' } : {}),
      body: opcoes.corpo ? JSON.stringify(opcoes.corpo) : undefined,
      signal: AbortSignal.timeout(opcoes.tempo || 60000),
    });
  } catch (e) {
    if (e instanceof Aviso) throw e;
    throw new Aviso('Não consegui falar com o WaveSpeed. Confira a internet do notebook e tente de novo.', 502, 'internet');
  }
  let corpo = null;
  try { corpo = await resposta.json(); } catch (e) { corpo = null; }
  const codigo = corpo && typeof corpo.code === 'number' ? corpo.code : resposta.status;
  if (!resposta.ok || codigo >= 400) {
    const m = mensagemDaApi(resposta.ok ? codigo : resposta.status, corpo);
    throw new Aviso(m.texto, 502, m.tipo);
  }
  return corpo && corpo.data !== undefined ? corpo.data : corpo;
}

async function enviarArquivo(nome, bytes, tipo) {
  const bilhete = await chamarApi('/media/uploads', { metodo: 'POST', corpo: { filename: nome, size: bytes.length, content_type: tipo } });
  if (!bilhete || !bilhete.upload || !bilhete.upload.url || !bilhete.download_url) throw new Aviso('O WaveSpeed não devolveu o endereço de envio da foto de referência.', 502, 'api');
  let r;
  try {
    // Vai direto ao armazenamento, só com os cabeçalhos que o WaveSpeed mandou (sem a chave).
    r = await fetch(bilhete.upload.url, { method: bilhete.upload.method || 'PUT', headers: bilhete.upload.headers || {}, body: bytes, signal: AbortSignal.timeout(180000) });
  } catch (e) {
    throw new Aviso('O envio da foto de referência "' + nome + '" falhou. Confira a internet e tente de novo.', 502, 'internet');
  }
  if (!r.ok) throw new Aviso('O envio da foto de referência "' + nome + '" foi recusado (' + r.status + ').', 502, 'api');
  return bilhete.download_url;
}

async function saldo() {
  const d = await chamarApi('/balance', { tempo: 15000 });
  const v = Number(d && d.balance);
  if (!isFinite(v)) throw new Aviso('O WaveSpeed não informou o saldo.', 502, 'api');
  return v;
}

async function preco(modelo, entrada) {
  const d = await chamarApi('/model/price', { metodo: 'POST', corpo: { model_id: modelo, input: entrada }, tempo: 20000 });
  const v = Number(d && (d.discounted_price !== undefined ? d.discounted_price : d.price));
  if (!isFinite(v) || v < 0) throw new Aviso('O WaveSpeed não informou o preço deste pedido.', 502, 'api');
  return v;
}

async function enviarTarefa(modelo, entrada) {
  const d = await chamarApi('/' + modelo, { metodo: 'POST', corpo: entrada, tempo: 60000 });
  if (!d || !d.id) throw new Aviso('O WaveSpeed não devolveu o número da tarefa.', 502, 'api');
  return String(d.id);
}

async function resultado(tarefaId) {
  if (!/^[A-Za-z0-9_-]{6,80}$/.test(String(tarefaId))) throw new Aviso('Número de tarefa inválido.', 400);
  const d = await chamarApi('/predictions/' + tarefaId + '/result', { tempo: 20000 });
  const st = d && d.status;
  if (st === 'completed') {
    const url = d.outputs && d.outputs[0];
    if (typeof url !== 'string' || !urlConfiavel(url)) return { estado: 'falhou', erro: 'A foto ficou pronta, mas o WaveSpeed não devolveu o arquivo.', tipo: 'api' };
    return { estado: 'pronta', url };
  }
  if (['failed', 'cancelled', 'timeout', 'deleted'].includes(st)) {
    const m = mensagemDaApi(0, { message: (d && d.error) || st });
    return { estado: 'falhou', erro: m.texto, tipo: m.tipo };
  }
  return { estado: 'revelando' };
}

function urlConfiavel(url) {
  if (/^https:\/\//i.test(url)) return true;
  const api = lerConfig().api;
  return /^http:\/\/127\.0\.0\.1[:/]/.test(api) && /^http:\/\/127\.0\.0\.1[:/]/.test(url);
}

async function baixar(url) {
  if (!urlConfiavel(url)) throw new Aviso('Endereço de foto não confiável.', 502, 'api');
  let r;
  try { r = await fetch(url, { signal: AbortSignal.timeout(180000) }); } catch (e) { throw new Aviso('A foto ficou pronta, mas não consegui baixar. Vou tentar de novo sozinho.', 502, 'internet'); }
  if (!r.ok) throw new Aviso('A foto ficou pronta, mas o download foi recusado (' + r.status + ').', 502, 'api');
  return Buffer.from(await r.arrayBuffer());
}

// Cobranças de um período (para conferir quanto cada foto custou de verdade).
async function cobrancas(inicio, fim) {
  const itens = [];
  for (let pagina = 1; pagina <= 10; pagina++) {
    const d = await chamarApi('/billings/search', { metodo: 'POST', corpo: { start_time: String(inicio), end_time: String(fim), sort: 'created_at DESC', page: pagina, page_size: 100 }, tempo: 20000 });
    const lista = (d && Array.isArray(d.items)) ? d.items : [];
    itens.push(...lista);
    if (!d || !d.has_more) break;
  }
  return itens;
}

// Modelo de texto do WaveSpeed (formato OpenAI). Devolve o texto e o uso de tokens.
async function conversar(mensagens, opcoes = {}) {
  const cfg = lerConfig();
  let r;
  try {
    r = await fetch(cfg.llm + '/chat/completions', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + chave(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: cfg.modeloTexto, messages: mensagens, temperature: 0.2, max_tokens: 700 }),
      signal: AbortSignal.timeout(opcoes.tempo || 30000),
    });
  } catch (e) {
    if (e instanceof Aviso) throw e;
    throw new Aviso('Não entendi o pedido agora (o leitor de texto não respondeu). Tente de novo.', 502, 'internet');
  }
  let corpo = null;
  try { corpo = await r.json(); } catch (e) { corpo = null; }
  if (!r.ok || !corpo || !corpo.choices || !corpo.choices[0]) {
    throw new Aviso('Não entendi o pedido agora (o leitor de texto deu erro). Tente de novo.', 502, 'api');
  }
  return { texto: String(corpo.choices[0].message && corpo.choices[0].message.content || ''), uso: corpo.usage || null };
}

module.exports = { Aviso, mensagemDaApi, chamarApi, enviarArquivo, saldo, preco, enviarTarefa, resultado, baixar, cobrancas, conversar, urlConfiavel };
