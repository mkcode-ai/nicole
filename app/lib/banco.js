// Banco SQLite embutido no Node: pedidos, fotos, gastos, ajustes, sessões e tentativas de PIN.
'use strict';

const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

const ESQUEMA = `
CREATE TABLE IF NOT EXISTS pedidos (
  id INTEGER PRIMARY KEY,
  criado_em INTEGER NOT NULL,
  texto TEXT NOT NULL,
  partes_json TEXT NOT NULL,
  cena TEXT NOT NULL,
  formato TEXT NOT NULL,
  motor TEXT NOT NULL,
  qtd INTEGER NOT NULL CHECK (qtd IN (1,2,4)),
  preco_unit REAL NOT NULL,
  preco_teto REAL NOT NULL,
  chave_envio TEXT NOT NULL UNIQUE
);
CREATE TABLE IF NOT EXISTS fotos (
  id INTEGER PRIMARY KEY,
  quadro INTEGER NOT NULL UNIQUE,
  pedido_id INTEGER NOT NULL REFERENCES pedidos(id),
  estado TEXT NOT NULL CHECK (estado IN ('enviando','revelando','conferir','aprovada','reprovada','falhou')),
  tarefa_id TEXT,
  arquivo TEXT,
  largura INTEGER,
  altura INTEGER,
  motivo TEXT,
  motivo_texto TEXT,
  custo REAL,
  preco REAL NOT NULL,
  receita_versao TEXT,
  prompt TEXT,
  erro TEXT,
  criado_em INTEGER NOT NULL,
  pronta_em INTEGER,
  decidido_em INTEGER,
  apagado_em INTEGER
);
CREATE INDEX IF NOT EXISTS fotos_estado ON fotos(estado);
CREATE INDEX IF NOT EXISTS fotos_pedido ON fotos(pedido_id);
CREATE TABLE IF NOT EXISTS custos_texto (id INTEGER PRIMARY KEY, criado_em INTEGER NOT NULL, valor REAL NOT NULL);
CREATE TABLE IF NOT EXISTS ajustes (chave TEXT PRIMARY KEY, valor TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sessoes (hash TEXT PRIMARY KEY, expira_em INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS tentativas_pin (ip TEXT PRIMARY KEY, falhas INTEGER NOT NULL, travado_ate INTEGER NOT NULL);
`;

const AJUSTES_PADRAO = { motor: 'referencias', orcamento: '10', formato: '9:16', ousadia: 'sensual' };

function inicioDoDia(agora) { const d = new Date(agora); d.setHours(0, 0, 0, 0); return d.getTime(); }
function inicioDoMes(agora) { const d = new Date(agora); d.setDate(1); d.setHours(0, 0, 0, 0); return d.getTime(); }

function abrirBanco(caminho) {
  fs.mkdirSync(path.dirname(caminho), { recursive: true });
  const db = new DatabaseSync(caminho);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
  db.exec(ESQUEMA);
  // Versões antigas do banco não tinham a roupa anexada: acrescenta a coluna sem mexer no resto.
  const colunas = db.prepare('PRAGMA table_info(pedidos)').all().map((c) => c.name);
  if (!colunas.includes('roupa_id')) db.exec('ALTER TABLE pedidos ADD COLUMN roupa_id TEXT');
  // Troca de roupa numa foto dela: guarda qual foto foi a base.
  if (!colunas.includes('base_id')) db.exec('ALTER TABLE pedidos ADD COLUMN base_id TEXT');

  const q = {
    maxQuadro: db.prepare('SELECT COALESCE(MAX(quadro), 0) AS m FROM fotos'),
    pedidoPorChave: db.prepare('SELECT * FROM pedidos WHERE chave_envio = ?'),
    inserirPedido: db.prepare(`INSERT INTO pedidos (criado_em, texto, partes_json, cena, formato, motor, qtd, preco_unit, preco_teto, chave_envio, roupa_id, base_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`),
    inserirFoto: db.prepare(`INSERT INTO fotos (quadro, pedido_id, estado, preco, criado_em) VALUES (?, ?, 'enviando', ?, ?)`),
    fotosDoPedido: db.prepare('SELECT * FROM fotos WHERE pedido_id = ? ORDER BY quadro'),
    foto: db.prepare('SELECT * FROM fotos WHERE id = ?'),
    pedido: db.prepare('SELECT * FROM pedidos WHERE id = ?'),
    porEstado: db.prepare('SELECT * FROM fotos WHERE estado = ? AND apagado_em IS NULL ORDER BY quadro'),
    ajuste: db.prepare('SELECT valor FROM ajustes WHERE chave = ?'),
    gravarAjuste: db.prepare('INSERT INTO ajustes (chave, valor) VALUES (?, ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor'),
    custoTexto: db.prepare('INSERT INTO custos_texto (criado_em, valor) VALUES (?, ?)'),
    somaFotos: db.prepare(`SELECT COALESCE(SUM(COALESCE(custo, preco)), 0) AS s, COALESCE(SUM(CASE WHEN custo IS NULL THEN 1 ELSE 0 END), 0) AS n
      FROM fotos WHERE tarefa_id IS NOT NULL AND criado_em >= ?`),
    somaTexto: db.prepare('SELECT COALESCE(SUM(valor), 0) AS s FROM custos_texto WHERE criado_em >= ?'),
  };

  function transacao(fn) {
    db.exec('BEGIN IMMEDIATE');
    try { const r = fn(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; }
  }

  const banco = {
    db,
    transacao,
    fechar() { db.close(); },

    proximoQuadro() { return q.maxQuadro.get().m + 1; },

    // Cria o pedido e as fotos numeradas de uma vez. Se a chave de envio já existe, devolve o que já foi criado (sem duplicar).
    criarPedido(p, agora = Date.now()) {
      return transacao(() => {
        const existente = q.pedidoPorChave.get(p.chaveEnvio);
        if (existente) return { pedido: existente, fotos: q.fotosDoPedido.all(existente.id), repetido: true };
        const r = q.inserirPedido.run(agora, p.texto, JSON.stringify(p.partes || {}), p.cena, p.formato, p.motor, p.qtd, p.precoUnit, p.teto, p.chaveEnvio, p.roupaId || null, p.baseId || null);
        const pedidoId = Number(r.lastInsertRowid);
        let quadro = q.maxQuadro.get().m;
        for (let i = 0; i < p.qtd; i++) q.inserirFoto.run(++quadro, pedidoId, p.precoUnit, agora);
        return { pedido: q.pedido.get(pedidoId), fotos: q.fotosDoPedido.all(pedidoId), repetido: false };
      });
    },

    foto(id) { return q.foto.get(id) || null; },
    pedido(id) { return q.pedido.get(id) || null; },
    fotosPorEstado(estado) { return q.porEstado.all(estado); },

    atualizarFoto(id, campos) {
      const chaves = Object.keys(campos);
      if (!chaves.length) return;
      const permitidas = ['estado', 'tarefa_id', 'arquivo', 'largura', 'altura', 'motivo', 'motivo_texto', 'custo', 'receita_versao', 'prompt', 'erro', 'pronta_em', 'decidido_em', 'apagado_em'];
      for (const k of chaves) if (!permitidas.includes(k)) throw new Error('campo não permitido: ' + k);
      db.prepare('UPDATE fotos SET ' + chaves.map((k) => k + ' = ?').join(', ') + ' WHERE id = ?').run(...chaves.map((k) => campos[k]), id);
    },

    ajuste(chave) {
      const r = q.ajuste.get(chave);
      return r ? r.valor : (AJUSTES_PADRAO[chave] !== undefined ? AJUSTES_PADRAO[chave] : null);
    },
    gravarAjuste(chave, valor) { q.gravarAjuste.run(chave, String(valor)); },

    registrarCustoTexto(valor, agora = Date.now()) { if (valor > 0) q.custoTexto.run(agora, valor); },

    // Gasto do dia e do mês: valor cobrado conferido; enquanto não confere, o preço consultado (marcado "a conferir").
    gasto(agora = Date.now()) {
      const dia = inicioDoDia(agora), mes = inicioDoMes(agora);
      const fd = q.somaFotos.get(dia), fm = q.somaFotos.get(mes);
      return {
        hoje: arred(fd.s + q.somaTexto.get(dia).s),
        mes: arred(fm.s + q.somaTexto.get(mes).s),
        aConferir: fm.n > 0,
      };
    },
  };
  return banco;
}

function arred(v) { return Math.round(v * 100000) / 100000; }

module.exports = { abrirBanco, inicioDoDia, inicioDoMes, AJUSTES_PADRAO };
