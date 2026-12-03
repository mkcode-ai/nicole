// Lista de motores. A tela só conhece o nome; trocar de motor é um ajuste.
'use strict';

const { lerConfig } = require('../config');
const referencias = require('./referencias');
const mentira = require('./mentira');

// LoRA: reserva da etapa 3, desligado. Receita guardada para quando for ligado:
// wavespeed-ai/z-image/turbo-lora, palavra "nclvr", sem descrever o corpo no texto, US$ 0,01 por foto.
const lora = {
  id: 'lora',
  nome: 'Modelo treinado (reserva)',
  descricao: 'Desligado. Mais barato, mas o rosto varia mais e a foto sai menor.',
  disponivel: () => ({ ok: false, motivo: 'O modelo treinado está de reserva e ainda não foi ligado no app.' }),
  reserva: true,
};

function listarMotores() {
  const lista = [referencias, lora];
  if (lerConfig().modoTeste) lista.unshift(mentira);
  return lista;
}

function motorPorId(id) {
  return listarMotores().find((m) => m.id === id) || null;
}

// O motor ativo vem dos ajustes; no modo de teste o padrão é o de mentira.
function motorAtivo(banco) {
  const cfg = lerConfig();
  const salvo = banco.ajuste('motor_' + (cfg.modoTeste ? 'teste' : 'real'));
  const m = motorPorId(salvo || (cfg.modoTeste ? 'mentira' : 'referencias'));
  return m && !m.reserva ? m : (cfg.modoTeste ? mentira : referencias);
}

module.exports = { listarMotores, motorPorId, motorAtivo };
