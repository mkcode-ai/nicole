// Motor principal (escolhido na etapa 3): Seedream 5.5 Edit com as 4 referências aprovadas e o texto fixo.
// A receita fica em referencias.json; trocar referência ou texto é mudar só aquele arquivo.
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { lerConfig } = require('../config');
const ws = require('../wavespeed');
const { textoRoupa } = require('../roupas');

const FORMATOS = ['9:16', '4:5', '3:4', '1:1'];
const VALIDADE_ENVIO = 12 * 60 * 60 * 1000;

function receita() {
  return JSON.parse(fs.readFileSync(path.join(__dirname, 'referencias.json'), 'utf8'));
}

function caminhos() {
  const pasta = lerConfig().referencias;
  return receita().imagens.map((nome) => ({ nome, caminho: path.join(pasta, nome) }));
}

function disponivel() {
  const faltam = caminhos().filter((i) => !fs.existsSync(i.caminho)).map((i) => i.nome);
  if (faltam.length) return { ok: false, motivo: 'Falta a foto de referência ' + faltam.join(', ') + ' em referencias/aprovadas. Sem ela o motor não gera.' };
  if (!lerConfig().chave) return { ok: false, motivo: 'Falta a chave do WaveSpeed no notebook (config.local.json).' };
  return { ok: true };
}

// Impressão digital da receita: muda sozinha quando uma imagem, o texto ou o modelo mudam.
function versao() {
  const r = receita();
  const h = crypto.createHash('sha256').update(r.modelo + '|' + r.resolucao + '|' + r.textoFixo);
  for (const i of caminhos()) h.update(fs.readFileSync(i.caminho));
  return h.digest('hex').slice(0, 12);
}

function arquivoEnvios() { return path.join(lerConfig().dados, 'envios-referencias.json'); }

const daRoupa = (roupa) => ({ nome: roupa.nome || ('roupa-' + roupa.id + '.jpg'), caminho: roupa.caminho });

// Imagens de cada jeito de gerar:
// - pedido normal: as 4 referências e, se houver, a roupa como 5ª;
// - trocar a roupa numa foto dela: 1 = a foto dela, 2 = a roupa, 3 = o rosto oficial.
function imagensDoPedido(roupa, base) {
  if (base) return [{ nome: base.nome || ('base-' + base.id + '.jpg'), caminho: base.caminho }, daRoupa(roupa), caminhos()[0]];
  return caminhos().concat(roupa ? [daRoupa(roupa)] : []);
}

// As imagens sobem uma vez e o endereço é reaproveitado enquanto o arquivo não muda (até 12 h).
async function enderecos(todas) {
  let cache = {};
  try { cache = JSON.parse(fs.readFileSync(arquivoEnvios(), 'utf8')) || {}; } catch (e) { cache = {}; }
  const agora = Date.now();
  const lista = [];
  let mudou = false;
  for (const i of todas) {
    const bytes = fs.readFileSync(i.caminho);
    const marca = crypto.createHash('sha1').update(bytes).digest('hex');
    const g = cache[i.nome];
    if (g && g.marca === marca && agora - g.quando < VALIDADE_ENVIO && typeof g.url === 'string') { lista.push(g.url); continue; }
    const url = await ws.enviarArquivo(i.nome, bytes, 'image/jpeg');
    cache[i.nome] = { url, marca, quando: agora };
    mudou = true;
    lista.push(url);
  }
  if (mudou) {
    fs.mkdirSync(path.dirname(arquivoEnvios()), { recursive: true });
    fs.writeFileSync(arquivoEnvios(), JSON.stringify(cache, null, 2));
  }
  return lista;
}

function montarPrompt(cena, roupa) {
  return receita().textoFixo + (roupa ? ' ' + textoRoupa(roupa) : '') + ' New photo: ' + String(cena).trim();
}

// Trocar a roupa numa foto dela: tudo fica igual (rosto, pose, lugar, luz, enquadramento); só a roupa muda.
const TEXTO_BASE = 'Image 1 is a real smartphone photo of Nicole, a 23-year-old adult woman. Edit image 1 and change ONLY her clothes. Keep everything else exactly as in image 1: her face, expression, hair, skin, body shape and proportions, pose, hands and fingers, phone, jewelry, background, objects, lighting, shadows, camera angle, framing, crop, colors and photo quality. Image 3 is a close-up of her face: her face stays identical to images 1 and 3.';

function montarPromptBase(cena, roupa) {
  return TEXTO_BASE + ' ' + textoRoupa(roupa, { img: 2, origem: 'images 1 and 3' })
    + (roupa.descricaoEn ? ' The new outfit: ' + roupa.descricaoEn + '.' : '')
    + (String(cena || '').trim() ? ' ' + String(cena).trim() : '');
}

const PROPORCOES_BASE = ['9:16', '2:3', '3:4', '4:5', '1:1', '5:4', '4:3', '3:2', '16:9'];

async function montar({ cena, formato, roupa, base }) {
  const d = disponivel();
  if (!d.ok) throw new ws.Aviso(d.motivo, 503, 'motor');
  if (base && !roupa) throw new ws.Aviso('Anexe a roupa que ela vai vestir.', 400, 'roupa');
  const r = receita();
  const prompt = base ? montarPromptBase(cena, roupa) : montarPrompt(cena, roupa);
  const imagens = await enderecos(imagensDoPedido(roupa, base));
  const proporcao = base ? (PROPORCOES_BASE.includes(formato) ? formato : base.formato) : (FORMATOS.includes(formato) ? formato : '9:16');
  return {
    modelo: r.modelo,
    prompt,
    versao: versao(),
    entrada: { prompt, images: imagens, aspect_ratio: proporcao, resolution: r.resolucao, output_format: r.arquivo },
  };
}

module.exports = {
  id: 'referencias',
  nome: 'Referências (Seedream 5.5)',
  descricao: 'Rosto e corpo vêm das 4 fotos aprovadas. Cerca de 1 minuto por foto.',
  disponivel,
  montar,
  montarPrompt,
  montarPromptBase,
  versao,
  preco: (m) => ws.preco(m.modelo, m.entrada),
  enviar: (m) => ws.enviarTarefa(m.modelo, m.entrada),
  acompanhar: (id) => ws.resultado(id),
  confereCobranca: true,
  FORMATOS,
};
