// Configuração do app. A chave do WaveSpeed vem só de config.local.json (fora do git) ou de variável de ambiente nos testes.
'use strict';

const fs = require('fs');
const path = require('path');

const RAIZ = path.join(__dirname, '..');
const PROJETO = path.join(RAIZ, '..');

function lerArquivo(arquivo) {
  try { return JSON.parse(fs.readFileSync(arquivo, 'utf8')); } catch (e) { return {}; }
}

function semBarraFinal(u) { return String(u).replace(/\/+$/, ''); }

function lerConfig() {
  const env = process.env;
  const modoTeste = env.NICOLE_MODO === 'teste';
  const arq = env.NICOLE_CONFIG || path.join(RAIZ, 'config.local.json');
  const c = lerArquivo(arq);
  return {
    raiz: RAIZ,
    publico: path.join(RAIZ, 'publico'),
    chave: typeof env.NICOLE_CHAVE === 'string' ? env.NICOLE_CHAVE : (typeof c.chave === 'string' ? c.chave.trim() : ''),
    porta: Number(env.NICOLE_PORTA || c.porta || 17870),
    dados: env.NICOLE_DADOS || path.join(RAIZ, modoTeste ? 'dados-teste' : 'dados'),
    api: semBarraFinal(env.NICOLE_API || 'https://api.wavespeed.ai/api/v3'),
    llm: semBarraFinal(env.NICOLE_LLM || 'https://llm.wavespeed.ai/v1'),
    modeloTexto: env.NICOLE_MODELO_TEXTO || 'qwen/qwen3-vl-235b-a22b-instruct',
    referencias: env.NICOLE_REFS || path.join(PROJETO, 'referencias', 'aprovadas'),
    exemplos: env.NICOLE_EXEMPLOS || path.join(PROJETO, 'referencias', 'testes-etapa-3'),
    modoTeste,
    // Intervalos (os testes encurtam).
    intervaloAcompanhar: Number(env.NICOLE_INTERVALO || 5000),
    esperaMentira: Number(env.NICOLE_ESPERA_MENTIRA || 4000),
    semTailscale: env.NICOLE_SEM_TAILSCALE === '1',
  };
}

module.exports = { lerConfig, RAIZ, PROJETO };
