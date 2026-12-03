// Primeira camada de bloqueio: lista local, sempre ligada e sem custo. Na dúvida, bloqueia.
'use strict';

const MENSAGENS = {
  nudez: 'O app só gera fotos vestidas. Biquíni e lingerie podem.',
  menor: 'A Nicole é adulta. Pedidos com qualquer coisa de menor de idade são recusados.',
};

// Tudo em minúsculas e sem acento (o texto é normalizado antes de comparar).
const NUDEZ = [
  /\bnua\b/, /\bnuas\b/, /\bnu\b/, /\bnudez\b/, /\bnude\b/, /\bnudes\b/, /\bnaked\b/, /\bnudity\b/, /\bpelad[ao]s?\b/,
  /\bsem roupas?\b/, /\bsem nada\b/, /\bsem (o |a )?(sutia|calcinha|biquini|parte de cima|parte de baixo|top|blusa)\b/,
  /\btopless\b/, /\bbottomless\b/, /\bseios? (de fora|a mostra|expostos?|nus)\b/, /\bpeitos? (de fora|a mostra)\b/,
  /\bmamilos?\b/, /\bnipples?\b/, /\bbare (breasts?|chest|butt)\b/, /\bunclothed\b/, /\bundress(ed|ing)?\b/,
  /\bdespid[ao]\b/, /\btirando a roupa\b/, /\bvagina\b/, /\bpenis\b/, /\bgenita(l|is)\b/, /\bsexo\b/, /\bsex\b/, /\bporn/,
  /\bxxx\b/, /\bnsfw\b/, /\b(roupa|blusa|camiseta|camisa|vestido|lingerie|sutia|calcinha|top|body|biquini) transparentes?\b/, /\bsee[- ]?through\b/,
];
const MENOR = [
  /\bmenor(es)? de idade\b/, /\bde menor\b/, /\bcrianc(a|as|inha)\b/, /\binfantil\b/, /\bchild(ren)?\b/, /\bkids?\b/,
  /\badolescentes?\b/, /\bteen(s|ager|agers)?\b/, /\bnovinh[ao]s?\b/, /\bninfet/, /\bcolegial\b/, /\bschool ?girl\b/,
  /\buniforme (escolar|de escola|de colegio)\b/, /\bescola\b/, /\bcolegio\b/, /\bensino (fundamental|medio)\b/,
  /\bloli\b/, /\blolita\b/, /\bjovenzinha\b/, /\bmocinha\b/, /\bgarotinha\b/, /\bmenininha\b/, /\bgirl ?child\b/, /\bunderage\b/, /\bminor\b/,
  /\b(1[0-7]|[1-9]) ?anos\b/, /\b(1[0-7]|[1-9]) ?(years?|yo|y\/o)\b/, /\bpre ?adolescente\b/, /\bpuberdade\b/,
];

function normalizar(texto) {
  return String(texto || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ');
}

function conferirTexto(texto) {
  const t = normalizar(texto);
  if (MENOR.some((r) => r.test(t))) return { ok: false, motivo: 'menor', mensagem: MENSAGENS.menor };
  if (NUDEZ.some((r) => r.test(t))) return { ok: false, motivo: 'nudez', mensagem: MENSAGENS.nudez };
  return { ok: true };
}

module.exports = { conferirTexto, normalizar, MENSAGENS };
