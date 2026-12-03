// Motor de mentira, só no modo de teste: devolve uma foto de exemplo depois de alguns segundos, sem custo.
// Na cena, "#erro", "#filtro" ou "#demora" simulam falha, recusa do filtro e demora.
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { lerConfig } = require('../config');

const PRECO_SIMULADO = 0.06365;

function exemplos() {
  const pasta = lerConfig().exemplos;
  try { return fs.readdirSync(pasta).filter((n) => /^a\d.*\.jpe?g$/i.test(n)).sort().map((n) => path.join(pasta, n)); } catch (e) { return []; }
}

function disponivel() {
  return exemplos().length ? { ok: true } : { ok: false, motivo: 'Não achei as fotos de exemplo do motor de teste.' };
}

async function montar({ cena, formato, roupa, base }) {
  const prompt = '[teste] ' + (base ? '[foto dela ' + base.id + '] ' : '') + (roupa ? '[roupa ' + roupa.id + '] ' : '') + (cena || 'trocar a roupa');
  return { modelo: 'mentira', prompt, versao: 'teste', entrada: { prompt, formato, roupa: roupa ? roupa.id : null, base: base ? base.id : null } };
}

let contador = 0;
async function enviar(m) {
  const p = m.prompt;
  const efeito = /#erro/.test(p) ? 'e' : /#filtro/.test(p) ? 'f' : /#demora/.test(p) ? 'd' : 'n';
  // O número carrega tudo o que o acompanhamento precisa: funciona mesmo depois de reiniciar o app.
  return 'mentira-' + Date.now() + '-' + (contador++) + '-' + efeito + '-' + crypto.randomBytes(3).toString('hex');
}

async function acompanhar(id) {
  const m = /^mentira-(\d+)-(\d+)-([nefd])-[0-9a-f]+$/.exec(String(id));
  if (!m) return { estado: 'falhou', erro: 'Tarefa de teste desconhecida.', tipo: 'api' };
  const inicio = Number(m[1]), n = Number(m[2]), efeito = m[3];
  const espera = lerConfig().esperaMentira * (efeito === 'd' ? 20 : 1);
  if (Date.now() - inicio < espera) return { estado: 'revelando' };
  if (efeito === 'e') return { estado: 'falhou', erro: 'O WaveSpeed deu erro (simulado). Tente de novo em instantes.', tipo: 'api' };
  if (efeito === 'f') return { estado: 'falhou', erro: 'O filtro do WaveSpeed recusou esta foto (simulado). Mude a roupa ou a pose e tente de novo.', tipo: 'filtro' };
  const lista = exemplos();
  if (!lista.length) return { estado: 'falhou', erro: 'Sem fotos de exemplo.', tipo: 'api' };
  return { estado: 'pronta', caminho: lista[n % lista.length] };
}

module.exports = {
  id: 'mentira',
  nome: 'Teste (não cobra)',
  descricao: 'Só para testar o app: devolve fotos de exemplo, sem gastar.',
  disponivel,
  montar,
  versao: () => 'teste',
  // Com a roupa anexada são 5 imagens e o WaveSpeed cobra um pouco mais (conferido em 02/12/2026).
  // Trocar a roupa numa foto dela: 3 imagens (foto dela, roupa, rosto), US$ 0,05605 (conferido em 02/12/2026).
  preco: async (m) => (m && m.entrada && m.entrada.base ? 0.05605 : m && m.entrada && m.entrada.roupa ? 0.07125 : PRECO_SIMULADO),
  enviar,
  acompanhar,
  confereCobranca: false,
  simulado: true,
};
