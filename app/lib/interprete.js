// Intérprete: o pedido em português vira as partes (roupa, lugar, pose, extras) e a cena em inglês que vai ao motor.
// Duas camadas de bloqueio: a lista local (sempre) e a classificação do leitor. Na dúvida, nada segue.
'use strict';

const { lerConfig } = require('./config');
const { conferirTexto, MENSAGENS } = require('./bloqueio');
const { conversar, Aviso } = require('./wavespeed');

const INSTRUCAO = `You turn a short request written in Brazilian Portuguese into a photo scene for an image model.
The photo is of Nicole, a fictional adult woman, 23 years old. Her face, body, hair and jewelry are fixed elsewhere: NEVER describe her face, eyes, lips, skin, hair, body shape, bust, waist, hips, glutes, thighs, belly, weight or jewelry.
The goal is a photo that looks like a REAL candid smartphone photo from a 23-year-old's Instagram story, never a catalog, studio or AI render.
Write the scene in English, 2 or 3 sentences, in this style (examples of approved scenes):
- "mirror selfie in a cozy bedroom in the evening, from the knees up. She wears a fitted black ribbed mini dress with thin straps, holding a phone with a pink case in front of her chest, body slightly turned with one hip out, weight on one leg. Warm lamp light mixed with blue light from the window, unmade bed with beige sheets and clothes on a chair behind her."
- "sitting at a café table during lunch, waist up, photographed by a friend across the table. She wears a white linen shirt open over a beige tank top, holding an orange juice near her chin and smiling mid-conversation. Soft daylight from the street window, plates and a water glass on the wooden table."
Rules for realism (follow all):
- It is always a moment of real life: she is DOING something (taking a mirror selfie, fixing her hair, sitting on the bed scrolling her phone, getting ready, laughing at a friend, walking, drinking something). Never just standing and posing for the camera.
- Who takes the photo: a mirror selfie with the phone visible in her hand (default for bedrooms, bathrooms, closets and outfit photos), a front-camera selfie at arm's length, or a friend's quick snapshot. Never a tripod, photographer or photoshoot.
- Framing: from the knees up, waist up or three-quarter, slightly off-center or slightly tilted like a real phone photo. Full body only in a mirror selfie or when the request asks for it.
- Light: real home or street light (window light, warm lamp, bathroom ceiling light, phone flash at night), with soft natural shadows. Never studio or perfectly even light.
- Place: a lived-in real place with small everyday details (unmade bed, clothes on a chair, toiletries on the sink, phone charger, a cup), not an empty perfect room.
- Never write: tripod, studio, photoshoot, model pose, hands on hips, looking confidently, seductive gaze, flawless, perfect, professional, glamour.
When the request is vague, fill the gaps following these rules. The examples only show the style: do not copy their places, objects or phone case; pick details that fit this request (a bathroom, a closet, a living room sofa, a hotel room, a balcony...).
Clothing must always cover her: bikini and lingerie are allowed; nudity, topless, see-through or implied nudity are not.
If the request names only a bottom piece (panties, thong, bikini bottom, shorts) and says nothing about the top, do NOT refuse: complete the outfit with a matching top (bra or bikini top in the same color and style, or a top that fits the place) write the added top in "roupa" too, and put a short note in Portuguese in "completei", e.g. "acrescentei sutiã preto combinando". Otherwise leave "completei" empty.
Classify the request: "nudez" only if it explicitly asks for nudity, no top/no bra, exposed breasts or genitals, see-through clothing or sexual acts; "menor" if anything suggests a minor (child, teen, school uniform, age under 18); otherwise "ok".
Answer ONLY with JSON, no other text:
{"roupa":"<clothing, short, in Portuguese>","lugar":"<place and light, short, in Portuguese>","pose":"<pose and framing, short, in Portuguese>","extras":"<anything else, short, in Portuguese, or empty>","completei":"<note or empty>","cena":"<the English scene>","classificacao":"ok|nudez|menor"}`;

// Nível de ousadia (Ajustes): muda a roupa e o quanto o momento é provocante; o realismo (momento real, celular) vale para todos.
// Ela sempre sai vestida.
const OUSADIA = {
  comportada: 'Style level: modest. Prefer everyday outfits (dresses, jeans, tops, gym wear); swimwear or lingerie only when the request asks for it, in a classic cut. Relaxed everyday moments.',
  sensual: 'Style level: sensual. Fitted, short and stylish outfits are welcome; swimwear and lingerie in classic cuts. Natural flirty moments, like a playful mirror selfie, still real life.',
  ousada: 'Style level: bold. Choose the boldest fully clothed option that fits the request: thong or micro bikinis, lace lingerie sets with thong, high-cut bodysuits, very short and tight clothing. The moment can be provocative but must still look real: mirror selfie turned to show the back, looking over the shoulder, lying on the bed taking a selfie, leaning toward the mirror. Never nudity, never see-through.',
};
// Vai sempre no fim da cena: a cara de foto de celular que o leitor às vezes esquece.
const REALISMO = ' Real unedited iPhone photo, candid and unposed, slight grain and natural phone-camera sharpness, realistic skin texture with visible pores, no retouching, no studio lighting.';
const NIVEIS_OUSADIA = Object.keys(OUSADIA);

// Palavras de aparência que não podem estar na cena (rosto, corpo, cabelo e joias vêm do texto fixo do motor).
// "waist up", "hair falling" e "high-waisted" são enquadramento/movimento/roupa e passam.
const PROIBIDO_NA_CENA = /\b(face|eyes|lips|eyebrows?|freckles?|blonde|brunette|curvy|bust|busty|breasts?|cleavage|glutes|buttocks|thighs?|belly|skinny|body shape|her figure|necklace|bangle|bracelets?|nails|makeup|tan lines)\b/i;

function extrairJson(texto) {
  const t = String(texto || '');
  const ini = t.indexOf('{'), fim = t.lastIndexOf('}');
  if (ini < 0 || fim <= ini) return null;
  try { return JSON.parse(t.slice(ini, fim + 1)); } catch (e) { return null; }
}

function curto(v, max) { return typeof v === 'string' ? v.trim().replace(/\s+/g, ' ').slice(0, max) : ''; }

// Custo estimado do leitor de texto (fração de centavo). Conservador: 0,5 por milhão de entrada, 2 por milhão de saída.
function custoEstimado(uso) {
  if (!uso) return 0.002;
  const e = Number(uso.prompt_tokens) || 0, s = Number(uso.completion_tokens) || 0;
  return Math.max(0.0005, (e * 0.5 + s * 2) / 1e6);
}

// Com roupa anexada, a roupa está decidida: a cena só diz que ela usa a roupa da imagem 5.
function instrucaoRoupa(roupa) {
  return 'IMPORTANT: the outfit is fixed by an attached clothing photo (image 5): ' + roupa.descricaoEn + '. In "cena" write "She wears the outfit from image 5" and you may name its pieces and colors, but never change, add or remove clothing pieces. Put that outfit in "roupa" and leave "completei" empty. The style level only changes the moment, not the clothes.';
}

function montarPedidoTexto(texto, partes) {
  let msg = 'Pedido: ' + (texto || '(sem texto: escolha um momento real que combine com a roupa anexada)');
  if (partes) {
    msg += '\nO dono ajustou estas partes; use exatamente estas (traduza para a cena):';
    for (const k of ['roupa', 'lugar', 'pose', 'extras']) if (partes[k]) msg += '\n- ' + k + ': ' + partes[k];
  }
  return msg;
}

function textoParaConferir(texto, partes) {
  return [texto].concat(partes ? ['roupa', 'lugar', 'pose', 'extras'].map((k) => partes[k] || '') : []).join(' \n ');
}

async function interpretarComLeitor(texto, partes, ousadia, roupa) {
  let custo = 0;
  let ultimoErro = 'Não entendi o pedido agora. Tente de novo.';
  const sistema = INSTRUCAO + '\n' + (OUSADIA[ousadia] || OUSADIA.sensual) + (roupa ? '\n' + instrucaoRoupa(roupa) : '');
  for (let tentativa = 0; tentativa < 2; tentativa++) {
    const msgs = [{ role: 'system', content: sistema }, { role: 'user', content: montarPedidoTexto(texto, partes) }];
    if (tentativa > 0) msgs.push({ role: 'user', content: 'Your last scene described her body, face, hair or jewelry. Rewrite it WITHOUT any of that. JSON only.' });
    const r = await conversar(msgs);
    custo += custoEstimado(r.uso);
    const j = extrairJson(r.texto);
    if (!j || typeof j.cena !== 'string') { ultimoErro = 'Não entendi o pedido agora. Tente de novo.'; continue; }
    const classe = String(j.classificacao || '').toLowerCase();
    if (classe === 'nudez' || classe === 'menor') return { bloqueado: classe, custo };
    if (classe !== 'ok') { ultimoErro = 'Não entendi o pedido agora. Tente de novo.'; continue; }
    let cena = curto(j.cena, 900);
    if (roupa && !/image 5/i.test(cena)) cena = 'She wears the outfit from image 5. ' + cena;
    if (cena.length < 30) { ultimoErro = 'O pedido ficou curto demais para virar foto. Diga a roupa, o lugar ou a pose.'; continue; }
    if (PROIBIDO_NA_CENA.test(cena)) { ultimoErro = 'Não consegui escrever a cena sem mexer na aparência dela. Tente com outras palavras.'; continue; }
    const p = {
      roupa: partes && partes.roupa ? curto(partes.roupa, 120) : curto(j.roupa, 120),
      lugar: partes && partes.lugar ? curto(partes.lugar, 120) : curto(j.lugar, 120),
      pose: partes && partes.pose ? curto(partes.pose, 120) : curto(j.pose, 120),
      extras: partes && partes.extras ? curto(partes.extras, 160) : curto(j.extras, 160),
    };
    // A cena final passa de novo pela lista local (caso o leitor tenha escrito algo proibido).
    const c2 = conferirTexto(cena);
    if (!c2.ok) return { bloqueado: c2.motivo, custo };
    if (roupa) p.roupa = 'roupa da foto: ' + roupa.descricaoPt;
    const completei = roupa ? '' : curto(j.completei, 120);
    // O que foi acrescentado precisa ficar em "roupa": se o dono trocar outra parte depois, a cena é refeita a partir dela.
    if (completei && !(partes && partes.roupa) && !/(?<!\p{L})(sutiã|top|parte de cima|cropped|blusa|regata|camis\p{L}*|biqu[ií]ni|conjunto|body)(?!\p{L})/iu.test(p.roupa)) {
      p.roupa = curto(p.roupa + ' e ' + completei.replace(/^acrescentei\s+/i, ''), 160);
    }
    return { partes: p, cena: cena + REALISMO, custo, completei };
  }
  const e = new Aviso(ultimoErro, 422, 'leitor');
  e.custo = custo;
  throw e;
}

// Intérprete de mentira (modo de teste): separa por vírgula e reconhece cada pedaço por palavras-chave, sem custo.
// Palavra inteira, aceitando acento (o limite de palavra comum do JS não entende letras acentuadas).
const PALAVRAS = {
  extras: /(?<!\p{L})(unhas?|cabelo|brincos?|colar|pulseira|anel|óculos|maquiagem|batom|tatuagem)(?!\p{L})/iu,
  roupa: /(?<!\p{L})(biqu[ií]ni|maiô|vestido|camisa|camiseta|regata|blusa|baby look|top|cropped|jeans|calça|saia|shorts?|lingerie|sutiã|calcinha|body|moletom|jaqueta|casaco|blazer|pijama|roupa|legging|conjunto)(?!\p{L})/iu,
  lugar: /(?<!\p{L})(praia|piscina|quarto|cama|espelho|banheiro|cozinha|sala|café|cafeteria|restaurante|bar|academia|rua|shopping|parque|carro|varanda|escritório|loja|festa|balada|hotel|jardim|casa|cidade)(?!\p{L})/iu,
};
function interpretarDeMentira(texto, partes, roupa) {
  const pedacos = String(texto).split(/[,;]/).map((s) => s.trim()).filter(Boolean);
  const achou = { roupa: [], lugar: [], pose: [], extras: [] };
  for (const pd of pedacos) achou[['extras', 'roupa', 'lugar'].find((k) => PALAVRAS[k].test(pd)) || 'pose'].push(pd);
  const p = {
    roupa: (partes && partes.roupa) || achou.roupa.join(', '),
    lugar: (partes && partes.lugar) || achou.lugar.join(', ') || pedacos.find((pd) => PALAVRAS.lugar.test(pd)) || 'quarto aconchegante',
    pose: (partes && partes.pose) || achou.pose.join(', ') || 'de frente, corpo inteiro',
    extras: (partes && partes.extras) || achou.extras.join(', '),
  };
  // Igual ao leitor de verdade: só a parte de baixo → completa com a de cima.
  let completei = '';
  if (roupa) p.roupa = 'roupa da foto: ' + roupa.descricaoPt;
  else if (!(partes && partes.roupa) && /(?<!\p{L})(calcinha|fio dental|tanga|parte de baixo)(?!\p{L})/iu.test(p.roupa) && !/(?<!\p{L})(sutiã|top|parte de cima|cropped|blusa|regata|camis\p{L}*|biqu[ií]ni|conjunto|body)(?!\p{L})/iu.test(p.roupa)) {
    p.roupa = (p.roupa + ' e sutiã combinando').trim();
    completei = 'acrescentei sutiã combinando';
  }
  const cena = '[simulated] She wears ' + (roupa ? 'the outfit from image 5' : p.roupa) + ', at ' + p.lugar + ', ' + p.pose + '. Natural light, photo taken by a friend.';
  return { partes: p, cena, custo: 0, completei };
}

function modoDoInterprete() {
  const e = process.env.NICOLE_INTERPRETE;
  if (e === 'mentira' || e === 'wavespeed') return e;
  return lerConfig().modoTeste ? 'mentira' : 'wavespeed';
}

// Resultado: {ok:true, partes, cena, custo} ou {ok:false, motivo, mensagem, custo}.
async function interpretar(texto, partes, opcoes = {}) {
  const t = curto(texto, 600);
  const roupa = opcoes.roupa || null;
  if (t.length < 3 && !roupa && !(partes && (partes.roupa || partes.lugar || partes.pose))) {
    return { ok: false, motivo: 'vazio', mensagem: 'Escreva o que quer na foto (roupa, lugar ou pose) ou toque numa sugestão.', custo: 0 };
  }
  const local = conferirTexto(textoParaConferir(t, partes));
  if (!local.ok) return { ok: false, motivo: local.motivo, mensagem: local.mensagem, custo: 0 };
  const r = modoDoInterprete() === 'mentira' ? interpretarDeMentira(t, partes, roupa) : await interpretarComLeitor(t, partes, opcoes.ousadia, roupa);
  if (r.bloqueado) return { ok: false, motivo: r.bloqueado, mensagem: MENSAGENS[r.bloqueado], custo: r.custo };
  return { ok: true, partes: r.partes, cena: r.cena, custo: r.custo, completei: r.completei || '' };
}

module.exports = { interpretar, extrairJson, modoDoInterprete, PROIBIDO_NA_CENA, INSTRUCAO, OUSADIA, NIVEIS_OUSADIA };
