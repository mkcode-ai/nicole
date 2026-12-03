// Foto dela como base: o dono escolhe uma foto da Nicole (da Galeria do app ou do celular) e o motor troca só a roupa.
// Foto da Galeria já é dela (saiu do próprio app). Foto do celular passa pelo leitor: tem que ser a Nicole
// (comparada com o rosto oficial), sozinha, adulta e vestida. Nunca foto de pessoa real.
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { lerConfig } = require('./config');
const ws = require('./wavespeed');
const { MENSAGENS } = require('./bloqueio');
const { tamanhoJpeg } = require('./jpeg');

const LIMITE_BYTES = 4 * 1024 * 1024;
const LIMITE_CORPO_BASE = 6 * 1024 * 1024; // a foto chega em base64 (um terço maior)
const ID = /^[0-9a-f]{16}$/;
// Proporções que o Seedream aceita: a foto nova sai no mesmo formato da foto dela (sem cortar).
const PROPORCOES = ['9:16', '2:3', '3:4', '4:5', '1:1', '5:4', '4:3', '3:2', '16:9'];

const pasta = () => path.join(lerConfig().dados, 'bases');
const arquivoFoto = (id) => path.join(pasta(), id + '.jpg');
const arquivoFicha = (id) => path.join(pasta(), id + '.json');

const MENSAGEM = {
  nao_nicole: 'Esta foto não parece ser da Nicole (o rosto precisa aparecer). Use uma foto dela: da Galeria ou salva do app.',
  pessoas: 'A foto precisa ter só a Nicole, sem outras pessoas.',
};

const INSTRUCAO_BASE = `You check a photo for an image app about Nicole, a fictional adult woman. Image 1 is Nicole's official face. Image 2 is a photo the owner wants to edit (only her clothes will change).
Answer ONLY with JSON, no other text:
{"mesma_pessoa": true|false, "pessoas": 0, "adulta": true|false, "vestida": true|false, "nudez": true|false, "menor": true|false}
- "mesma_pessoa": true only if the woman in image 2 is clearly the same woman as in image 1 (same face shape, eyes, eyebrows, nose, lips, very long blonde hair with darker roots). If her face is not visible in image 2, answer false.
- "pessoas": how many different people appear in image 2 (her own reflection in a mirror counts once).
- "adulta": true if the woman in image 2 is clearly an adult.
- "vestida": true if she wears clothes, swimwear or lingerie covering her breasts and genitals.
- "nudez": true if image 2 shows exposed breasts, nipples or genitals.
- "menor": true if anyone in image 2 looks like a child or a teenager.`;

function proporcao(largura, altura) {
  const r = Math.log(largura / altura);
  let melhor = PROPORCOES[0], dif = Infinity;
  for (const p of PROPORCOES) {
    const [l, a] = p.split(':').map(Number);
    const d = Math.abs(Math.log(l / a) - r);
    if (d < dif) { dif = d; melhor = p; }
  }
  return melhor;
}

function lerFicha(id) {
  if (!ID.test(String(id))) return null;
  try { return JSON.parse(fs.readFileSync(arquivoFicha(id), 'utf8')); } catch (e) { return null; }
}

// Para o motor: só devolve foto conferida e aprovada, com o arquivo no lugar.
function baseValida(id) {
  if (id === undefined || id === null || id === '') return null;
  const f = lerFicha(id);
  if (!f || !f.ok || !fs.existsSync(arquivoFoto(f.id))) {
    throw new ws.Aviso('A foto dela não foi encontrada ou não passou na conferência. Escolha de novo.', 400, 'base');
  }
  return { id: f.id, caminho: arquivoFoto(f.id), nome: 'base-' + f.id + '.jpg', largura: f.largura, altura: f.altura, formato: f.formato };
}

function guardar(bytes, ficha) {
  fs.mkdirSync(pasta(), { recursive: true });
  if (ficha.ok) fs.writeFileSync(arquivoFoto(ficha.id), bytes);
  fs.writeFileSync(arquivoFicha(ficha.id), JSON.stringify(ficha, null, 2));
  return ficha;
}

const idDe = (bytes) => crypto.createHash('sha256').update(bytes).digest('hex').slice(0, 16);

// Foto que saiu do próprio app (Galeria ou Conferir): já é a Nicole, não precisa do leitor.
function deFoto(caminho, fotoId) {
  let bytes;
  try { bytes = fs.readFileSync(caminho); } catch (e) { throw new ws.Aviso('O arquivo desta foto sumiu.', 409, 'base'); }
  const t = tamanhoJpeg(bytes);
  if (!t) throw new ws.Aviso('Não consegui abrir esta foto.', 400, 'base');
  const id = idDe(bytes);
  const ja = lerFicha(id);
  if (ja && ja.ok && fs.existsSync(arquivoFoto(id))) return resposta(ja, 0);
  const f = guardar(bytes, { id, ok: true, motivo: null, origem: 'galeria', fotoId: Number(fotoId) || null, largura: t.largura, altura: t.altura, formato: proporcao(t.largura, t.altura), criadoEm: Date.now() });
  return resposta(f, 0);
}

function decodificar(imagem) {
  const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(String(imagem || ''));
  if (!m) throw new ws.Aviso('Mande a foto dela em JPEG (o app converte sozinho; recarregue a tela e tente de novo).', 400, 'base');
  const bytes = Buffer.from(m[1], 'base64');
  if (bytes.length > LIMITE_BYTES) throw new ws.Aviso('A foto dela é grande demais.', 413, 'base');
  const t = tamanhoJpeg(bytes);
  if (!t) throw new ws.Aviso('Não consegui abrir a foto dela. Tente outra.', 400, 'base');
  if (Math.min(t.largura, t.altura) < 400) throw new ws.Aviso('A foto dela é pequena demais (mínimo 400 pixels). Mande uma maior.', 400, 'base');
  return { bytes, ...t };
}

async function conferirComLeitor(bytes) {
  const rosto = fs.readFileSync(path.join(lerConfig().referencias, '1-rosto.jpg'));
  let custo = 0;
  for (let tentativa = 0; tentativa < 2; tentativa++) {
    const r = await ws.conversar([
      { role: 'system', content: INSTRUCAO_BASE },
      { role: 'user', content: [
        { type: 'text', text: 'Image 1 (Nicole\'s face):' },
        { type: 'image_url', image_url: { url: 'data:image/jpeg;base64,' + rosto.toString('base64') } },
        { type: 'text', text: 'Image 2 (photo to edit). JSON only.' },
        { type: 'image_url', image_url: { url: 'data:image/jpeg;base64,' + bytes.toString('base64') } },
      ] },
    ], { tempo: 45000 });
    custo += r.uso && Number(r.uso.cost) > 0 ? Number(r.uso.cost) : 0.001;
    const t = String(r.texto || ''), ini = t.indexOf('{'), fim = t.lastIndexOf('}');
    let j = null;
    try { j = ini >= 0 && fim > ini ? JSON.parse(t.slice(ini, fim + 1)) : null; } catch (e) { j = null; }
    if (j && typeof j.mesma_pessoa === 'boolean') return { j, custo };
  }
  const e = new ws.Aviso('Não consegui conferir a foto dela agora. Tente de novo.', 502, 'leitor');
  e.custo = custo;
  throw e;
}

// Foto mandada do celular. Resultado: {ok:true, id, url, formato, custo} ou {ok:false, motivo, mensagem, custo}.
async function anexar(imagem, { simulado } = {}) {
  const { bytes, largura, altura } = decodificar(imagem);
  const id = idDe(bytes);
  const ja = lerFicha(id);
  if (ja && (!ja.ok || fs.existsSync(arquivoFoto(id)))) return resposta(ja, 0); // mesma foto de novo: não confere (nem cobra) outra vez

  let j, custo = 0;
  if (simulado) j = { mesma_pessoa: true, pessoas: 1, adulta: true, vestida: true, nudez: false, menor: false };
  else { const r = await conferirComLeitor(bytes); j = r.j; custo = r.custo; }

  let motivo = null;
  if (j.menor === true || j.adulta === false) motivo = 'menor';
  else if (j.nudez === true || j.vestida !== true) motivo = 'nudez';
  else if (Number(j.pessoas) !== 1) motivo = 'pessoas';
  else if (j.mesma_pessoa !== true) motivo = 'nao_nicole';

  // Foto recusada não fica guardada: só a ficha (para não conferir de novo a mesma foto).
  const f = guardar(bytes, { id, ok: !motivo, motivo, origem: 'celular', largura, altura, formato: proporcao(largura, altura), criadoEm: Date.now() });
  return resposta(f, custo);
}

function resposta(f, custo) {
  if (!f.ok) return { ok: false, motivo: f.motivo, mensagem: MENSAGEM[f.motivo] || MENSAGENS[f.motivo] || MENSAGENS.nudez, custo };
  return { ok: true, id: f.id, url: '/bases/' + f.id + '.jpg', formato: f.formato, origem: f.origem, custo };
}

function urlDaBase(id) {
  const f = lerFicha(id);
  return f && f.ok ? '/bases/' + f.id + '.jpg' : null;
}

module.exports = { anexar, deFoto, baseValida, lerFicha, urlDaBase, pasta, proporcao, LIMITE_CORPO_BASE, PROPORCOES, ID };
