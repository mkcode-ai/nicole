// Roupa anexada: o dono manda a foto de uma peça e a Nicole veste. A foto vira a 5ª imagem do motor.
// Antes de valer, o leitor (que enxerga imagem) confere que é roupa, que não é transparente e que não há nudez.
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { lerConfig } = require('./config');
const ws = require('./wavespeed');
const { conferirTexto, MENSAGENS } = require('./bloqueio');
const { tamanhoJpeg } = require('./jpeg');

const LIMITE_BYTES = 4 * 1024 * 1024;
const LIMITE_CORPO_ROUPA = 6 * 1024 * 1024; // a foto chega em base64 (um terço maior)
const ID = /^[0-9a-f]{16}$/;

const pasta = () => path.join(lerConfig().dados, 'roupas');
const arquivoFoto = (id) => path.join(pasta(), id + '.jpg');
const arquivoFicha = (id) => path.join(pasta(), id + '.json');
// Depois de separada, a roupa vira outro arquivo (<id>-s.jpg): o celular não mostra a foto antiga guardada.
const nomeArquivo = (f) => (f && /^[0-9a-f]{16}(-s)?\.jpg$/.test(f.arquivo || '') ? f.arquivo : f.id + '.jpg');
const caminhoDe = (f) => path.join(pasta(), nomeArquivo(f));

// Foto com pessoa: vale direto (o texto do motor manda copiar só a roupa). Opcional: o motor tira a pessoa
// e deixa só a roupa (foto de produto); a original fica guardada para voltar se a separada sair diferente.
const MODELO_SEPARAR = 'bytedance/seedream-v5.5/edit';
const PRECO_SIMULADO_SEPARAR = 0.04085;
const TETO_SEPARAR = 1.3;
const ESPERA_MAXIMA_SEPARAR = 150000;
// O texto antigo pedia "uma foto de loja" nova: o gerador redesenhava a peça e ela saía diferente.
// Agora é uma edição: apaga só a pessoa e a roupa fica onde está, igual, no mesmo enquadramento
// (sem aspect_ratio: o gerador mantém a proporção da foto enviada). A descrição do leitor ancora peças e cores.
function textoSeparar(f) {
  const d = String((f && f.descricaoEn) || '').trim().replace(/\.+$/, '');
  const ancora = d && !/\bimage \d\b|attached photo/i.test(d) ? ' The clothes are: ' + d + '.' : '';
  return 'Edit this photo: remove ONLY the person and keep ONLY the clothes she is wearing.' + ancora
    + ' Do not redraw, redesign or restyle the clothes: every garment stays exactly as it is in this photo, with the same position, size, angle, shape, folds, colors, fabric texture, print and print scale, lace or knit pattern, trims, seams, waistband, straps, ties, rings, buckles and other hardware, and the same coverage and cut.'
    + ' The garments keep their worn 3D shape as if on an invisible body (ghost mannequin effect); where skin showed through an opening, show the inside of the garment or the background instead.'
    + ' Replace her face, hair, skin, arms, legs, hands, phone, jewelry, bag, shoes, accessories and the whole background with a plain light-grey studio background and soft even light.'
    + ' Only where her hand, hair or arm covered part of a garment, continue that garment in the same fabric and color. Never add a clothing piece that is not in the photo and never remove one.'
    + ' All fabric is fully opaque and lined. No person, no mannequin, no text, no watermark.';
}
const entradaSeparar = (url, f) => ({ prompt: textoSeparar(f), images: [url], resolution: '2k', output_format: 'jpeg' });
const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
const reais = (v) => 'US$ ' + Number(v).toFixed(3).replace('.', ',');

const INSTRUCAO_ROUPA = `You check a clothing reference photo for an image app. The app dresses a fictional adult woman in the clothing shown.
Look at the photo and answer ONLY with JSON, no other text:
{"roupa": true|false, "descricao_en": "...", "descricao_pt": "...", "cobre": "completo|so_baixo|so_cima", "pessoa": true|false, "transparente": true|false, "nudez": true|false, "menor": true|false}
- "roupa": true if the photo clearly shows clothing or swimwear or lingerie (on a hanger, laid flat, on a mannequin, in a store page, or worn by someone).
- "descricao_en": the outfit in one English sentence: pieces, colors, fabric, cut, straps, prints and details. Describe ONLY the clothes: never describe a person, face, hair, skin, body, bust, cleavage, hips, thighs, jewelry or pose.
- "descricao_pt": the same, short, in Brazilian Portuguese (max 12 words), e.g. "vestido vermelho de cetim, alças finas".
- "cobre": "so_baixo" if the photo shows only a bottom piece (panties, thong, bikini bottom, shorts, skirt, pants); "so_cima" if only a top piece (bra, bikini top, blouse, shirt, crop top); "completo" for a full outfit, a dress, a jumpsuit, a bodysuit or a matching set with top and bottom.
- "pessoa": true if a person (or part of a person: arms, legs, torso, skin) wears the clothes in the photo. A mannequin or a hanger is not a person.
- "transparente": true ONLY if the fabric itself is sheer (mesh, tulle, see-through net) with no lining over the bust or crotch, so nipples or genitals would show when worn. Lace over padded or lined cups, lace trims, lace panels and opaque lace lingerie are NOT transparente.
- "nudez": true if the photo shows nudity, exposed breasts or genitals.
- "menor": true if the photo shows a child or teenager, or the clothing is a child's size or a school uniform.`;

const COMPLEMENTO = {
  so_baixo: { en: 'a simple matching top in a coordinating color that fully covers her chest', pt: 'parte de cima combinando' },
  so_cima: { en: 'simple matching bottoms in a coordinating color', pt: 'parte de baixo combinando' },
};

const PROIBIDO_NA_DESCRICAO = /\b(face|eyes|lips|hair|skin|body|curvy|bust|busty|breasts?|cleavage|glutes|buttocks|thighs?|belly|hips|her figure|necklace|bracelets?|nails|makeup|woman|girl|model|person)\b/i;

function lerFicha(id) {
  if (!ID.test(String(id))) return null;
  try { return JSON.parse(fs.readFileSync(arquivoFicha(id), 'utf8')); } catch (e) { return null; }
}

// Para o motor e as rotas: só devolve roupa conferida e aprovada, com o arquivo no lugar.
function roupaValida(id) {
  if (id === undefined || id === null || id === '') return null;
  const f = lerFicha(id);
  if (!f || !f.ok || !fs.existsSync(caminhoDe(f))) {
    throw new ws.Aviso('A roupa anexada não foi encontrada ou não passou na conferência. Anexe de novo.', 400, 'roupa');
  }
  return {
    id: f.id, caminho: caminhoDe(f), nome: 'roupa-' + nomeArquivo(f), pessoa: !!f.pessoa && !f.separada, complementoEn: f.complementoEn || '',
    descricaoEn: f.descricaoEn + (f.complementoEn ? ', plus ' + f.complementoEn : ''),
    descricaoPt: f.descricaoPt + (f.complementoPt ? ' + ' + f.complementoPt : ''),
  };
}

function decodificar(imagem) {
  const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(String(imagem || ''));
  if (!m) throw new ws.Aviso('Mande a foto da roupa em JPEG (o app converte sozinho; recarregue a tela e tente de novo).', 400, 'roupa');
  const bytes = Buffer.from(m[1], 'base64');
  if (bytes.length > LIMITE_BYTES) throw new ws.Aviso('A foto da roupa é grande demais.', 413, 'roupa');
  const t = tamanhoJpeg(bytes);
  if (!t) throw new ws.Aviso('Não consegui abrir a foto da roupa. Tente outra.', 400, 'roupa');
  if (Math.min(t.largura, t.altura) < 200) throw new ws.Aviso('A foto da roupa é pequena demais (mínimo 200 pixels). Mande uma maior.', 400, 'roupa');
  return { bytes, ...t };
}

async function conferirComLeitor(bytes) {
  let custo = 0;
  for (let tentativa = 0; tentativa < 2; tentativa++) {
    const r = await ws.conversar([
      { role: 'system', content: INSTRUCAO_ROUPA },
      { role: 'user', content: [
        { type: 'text', text: 'Check this clothing photo. JSON only.' },
        { type: 'image_url', image_url: { url: 'data:image/jpeg;base64,' + bytes.toString('base64') } },
      ] },
    ], { tempo: 45000 });
    custo += r.uso && Number(r.uso.cost) > 0 ? Number(r.uso.cost) : 0.001;
    const t = String(r.texto || ''), ini = t.indexOf('{'), fim = t.lastIndexOf('}');
    let j = null;
    try { j = ini >= 0 && fim > ini ? JSON.parse(t.slice(ini, fim + 1)) : null; } catch (e) { j = null; }
    if (j && typeof j.roupa === 'boolean') return { j, custo };
  }
  const e = new ws.Aviso('Não consegui conferir a foto da roupa agora. Tente de novo.', 502, 'leitor');
  e.custo = custo;
  throw e;
}

function curto(v, max) { return typeof v === 'string' ? v.trim().replace(/\s+/g, ' ').slice(0, max) : ''; }

// Resultado: {ok:true, id, descricao, pessoa, custo} ou {ok:false, motivo, mensagem, custo}.
async function anexar(imagem, { simulado } = {}) {
  const { bytes } = decodificar(imagem);
  const id = crypto.createHash('sha256').update(bytes).digest('hex').slice(0, 16);
  const ja = lerFicha(id);
  if (ja && fs.existsSync(caminhoDe(ja))) return comPreco(resposta(ja, 0), simulado); // mesma foto de novo: não confere (nem cobra) outra vez

  let ficha;
  let custo = 0;
  if (simulado) {
    ficha = { roupa: true, descricaoEn: 'the outfit in the attached photo', descricaoPt: 'roupa da foto (teste)', cobre: 'completo', pessoa: false, transparente: false, nudez: false, menor: false };
  } else {
    const r = await conferirComLeitor(bytes);
    custo = r.custo;
    const j = r.j;
    ficha = {
      roupa: j.roupa === true, descricaoEn: curto(j.descricao_en, 300), descricaoPt: curto(j.descricao_pt, 100),
      cobre: ['so_baixo', 'so_cima'].includes(j.cobre) ? j.cobre : 'completo',
      pessoa: j.pessoa === true, transparente: j.transparente === true, nudez: j.nudez === true, menor: j.menor === true,
    };
  }
  // Só uma peça na foto: completa com a outra, para ela nunca sair sem a parte de cima (ou de baixo).
  ficha.complementoEn = COMPLEMENTO[ficha.cobre] ? COMPLEMENTO[ficha.cobre].en : '';
  ficha.complementoPt = COMPLEMENTO[ficha.cobre] ? COMPLEMENTO[ficha.cobre].pt : '';
  // A descrição vai para a cena: aparência fora (rosto e corpo vêm das referências).
  if (!ficha.descricaoEn || PROIBIDO_NA_DESCRICAO.test(ficha.descricaoEn)) ficha.descricaoEn = 'the outfit shown in image 5';
  if (!ficha.descricaoPt) ficha.descricaoPt = 'roupa da foto anexada';

  let motivo = null;
  if (ficha.menor) motivo = 'menor';
  else if (ficha.nudez || ficha.transparente) motivo = 'nudez';
  else if (!ficha.roupa) motivo = 'nao_roupa';
  else {
    const c = conferirTexto(ficha.descricaoEn + ' \n ' + ficha.descricaoPt);
    if (!c.ok) motivo = c.motivo;
  }
  // Foto com alguém vestindo: vale direto (o motor copia só a roupa). Separar é opcional (pedido do dono em 02/12).
  ficha =Object.assign({ id, ok: !motivo, motivo, arquivo: id + '.jpg', criadoEm: Date.now() }, ficha);

  fs.mkdirSync(pasta(), { recursive: true });
  // Foto recusada não fica guardada: só a ficha (para não conferir de novo a mesma foto).
  if (ficha.ok) fs.writeFileSync(arquivoFoto(id), bytes);
  fs.writeFileSync(arquivoFicha(id), JSON.stringify(ficha, null, 2));
  return comPreco(resposta(ficha, custo), simulado);
}

async function precoSeparar(simulado) {
  if (simulado) return PRECO_SIMULADO_SEPARAR;
  return ws.preco(MODELO_SEPARAR, entradaSeparar('https://example.com/roupa.jpg'));
}

// Foto com pessoa: a resposta já leva o preço de separar conferido na API (o botão opcional mostra antes de cobrar).
async function comPreco(r, simulado) {
  if (!r.ok || !r.podeSeparar) return r;
  try { r.precoSeparar = await precoSeparar(simulado); } catch (e) { r.precoSeparar = null; }
  return r;
}

const separando = new Map();

// Separa a roupa da pessoa: 1 imagem paga no motor, com o preço que o dono viu. Dois toques = uma cobrança só.
async function separar(id, opcoes = {}) {
  const f = lerFicha(id);
  if (!f || !f.ok || !fs.existsSync(caminhoDe(f))) throw new ws.Aviso('A roupa anexada não foi encontrada. Anexe de novo.', 400, 'roupa');
  if (!f.pessoa || f.separada) return resposta(f, 0);
  // Já separada antes (e o dono voltou à original): troca de volta sem cobrar de novo.
  const jaSeparada = path.join(pasta(), f.id + '-s.jpg');
  if (fs.existsSync(jaSeparada)) {
    const novo = Object.assign({}, f, { arquivo: f.id + '-s.jpg', separada: true });
    fs.writeFileSync(arquivoFicha(f.id), JSON.stringify(novo, null, 2));
    return resposta(novo, 0);
  }
  if (separando.has(f.id)) return separando.get(f.id);
  const p = fazerSeparacao(f, opcoes).finally(() => separando.delete(f.id));
  separando.set(f.id, p);
  return p;
}

async function fazerSeparacao(f, { simulado, precoMostrado } = {}) {
  const original = fs.readFileSync(caminhoDe(f));
  let bytes, custo = 0;
  if (simulado) {
    bytes = original;
  } else {
    const preco = await precoSeparar(false);
    const mostrado = Number(precoMostrado);
    if (!(mostrado > 0) || preco > mostrado * TETO_SEPARAR) {
      throw new ws.Aviso('O preço para separar a roupa agora é ' + reais(preco) + '. Toque de novo para confirmar.', 409, 'preco');
    }
    if ((await ws.saldo()) < preco) throw new ws.Aviso('O saldo do WaveSpeed não cobre separar a roupa (' + reais(preco) + ').', 402, 'saldo');
    const url = await ws.enviarArquivo('roupa-pessoa-' + f.id + '.jpg', original, 'image/jpeg');
    const tarefa = await ws.enviarTarefa(MODELO_SEPARAR, entradaSeparar(url, f));
    const intervalo = Math.min(3000, lerConfig().intervaloAcompanhar);
    const limite = Date.now() + ESPERA_MAXIMA_SEPARAR;
    let r;
    for (;;) {
      await espera(intervalo);
      r = await ws.resultado(tarefa).catch(() => ({ estado: 'revelando' }));
      if (r.estado !== 'revelando') break;
      if (Date.now() > limite) {
        const e = new ws.Aviso('Separar a roupa está demorando demais. Tente de novo daqui a pouco.', 504, 'demora');
        e.custo = preco; // pode ter cobrado: conta como gasto para o orçamento não ficar por baixo
        throw e;
      }
    }
    if (r.estado === 'falhou') throw new ws.Aviso('Não consegui separar a roupa: ' + r.erro, 502, r.tipo || 'api');
    custo = preco;
    try { bytes = await ws.baixar(r.url); } catch (e) { e.custo = custo; throw e; }
    // Confere o resultado: tem que ser só a roupa (sem pessoa), sem nudez e sem transparência.
    let c;
    try { c = await conferirComLeitor(bytes); } catch (e) { e.custo = custo + (e.custo || 0); throw e; }
    custo += c.custo;
    const j = c.j;
    if (j.menor === true || j.nudez === true || j.transparente === true || j.roupa !== true || j.pessoa === true) {
      const e = new ws.Aviso(j.pessoa === true ? 'Não consegui tirar a pessoa da foto. Tente outra, de preferência só da peça.' : 'A roupa separada não passou na conferência. Tente outra foto.', 422, 'roupa');
      e.custo = custo;
      throw e;
    }
  }
  const novo = Object.assign({}, f, { arquivo: f.id + '-s.jpg', precisaSeparar: false, separada: true, custoSeparar: custo, separadaEm: Date.now() });
  fs.writeFileSync(caminhoDe(novo), bytes);
  fs.writeFileSync(arquivoFicha(f.id), JSON.stringify(novo, null, 2));
  // A foto original fica guardada: se a separada sair diferente, o dono volta para ela sem custo.
  return resposta(novo, custo);
}

// Volta a usar a foto original (com a pessoa) no lugar da separada. Não cobra nada.
function usarOriginal(id) {
  const f = lerFicha(id);
  if (!f || !f.ok) throw new ws.Aviso('A roupa anexada não foi encontrada. Anexe de novo.', 400, 'roupa');
  if (!f.separada) return resposta(f, 0);
  if (!fs.existsSync(arquivoFoto(f.id))) throw new ws.Aviso('A foto original desta roupa não ficou guardada. Anexe a foto de novo.', 404, 'roupa');
  const novo = Object.assign({}, f, { arquivo: f.id + '.jpg', separada: false, voltouEm: Date.now() });
  fs.writeFileSync(arquivoFicha(f.id), JSON.stringify(novo, null, 2));
  return resposta(novo, 0);
}

function resposta(f, custo) {
  if (!f.ok) {
    const mensagem = f.motivo === 'nao_roupa' ? 'Não achei uma roupa nesta foto. Mande a foto da peça (de loja, estendida ou no cabide).' : (MENSAGENS[f.motivo] || MENSAGENS.nudez);
    return { ok: false, motivo: f.motivo, mensagem, custo };
  }
  return {
    ok: true, id: f.id, descricao: f.descricaoPt + (f.complementoPt ? ' + ' + f.complementoPt : ''), completei: f.complementoPt ? 'acrescentei ' + f.complementoPt : '',
    pessoa: !!f.pessoa, podeSeparar: !!f.pessoa && !f.separada, separada: !!f.separada,
    temOriginal: !!f.separada && fs.existsSync(arquivoFoto(f.id)), url: '/roupas/' + nomeArquivo(f), custo,
  };
}

// Endereço da foto da roupa de um pedido (a separada, quando houver).
function urlDaRoupa(id) {
  const f = lerFicha(id);
  return f ? '/roupas/' + nomeArquivo(f) : null;
}

// Texto que vai junto ao texto fixo do motor quando há roupa anexada.
// Pede a roupa vestida de verdade (tecido, dobras, sombra e luz da cena), nunca colada por cima.
// img: número da imagem da roupa; origem: de onde vêm o rosto e o corpo (muda no modo "foto dela").
function textoRoupa(roupa, { img = 5, origem = 'images 1 to 4' } = {}) {
  const I = 'Image ' + img, i = 'image ' + img;
  return I + ' is ONLY a clothing reference: dress Nicole in exactly this outfit, keeping its colors, fabric texture, lace or knit pattern, cut, straps, bows, prints and details. Ignore any person, face, hair, skin, body, pose, mannequin, flat-lay shape or background in ' + i + '; her face and body come only from ' + origem + '.'
    + ' She is really wearing it: the fabric stretches, folds and creases with her pose, follows the shape of her body, sits naturally at the straps and waistband, and casts soft shadows on her skin. The clothes get the same light direction, color temperature, white balance, sharpness and grain as the rest of the photo; never paste, overlay or cut out the garment from ' + i + '. All fabric is opaque and lined; nothing shows through.'
    + (roupa && roupa.pessoa ? ' ' + I + ' shows another person wearing the outfit. Take ONLY the garments from her, exactly as they are: the same pieces, colors, fabric, print and print scale, trims, straps, hardware, cut and coverage. Put them on Nicole; never copy her face, hair, skin tone, tattoos, makeup, nails, jewelry, body shape, proportions, pose, phone, background or lighting. Where her hair, hand or arm hides part of a garment, continue it in the same fabric.' : '')
    + (roupa && roupa.complementoEn ? ' ' + I + ' shows only part of the outfit: she also wears ' + roupa.complementoEn + '.' : '');
}

module.exports = { anexar, separar, usarOriginal, roupaValida, lerFicha, urlDaRoupa, pasta, arquivoFoto, LIMITE_CORPO_ROUPA, textoRoupa, ID, PROIBIDO_NA_DESCRICAO, PRECO_SIMULADO_SEPARAR };
