// Sugestões curtas para as etiquetas e pedidos prontos (as 5 cenas aprovadas no teste da etapa 3).
'use strict';

const SUGESTOES = {
  roupa: [
    'biquíni vermelho', 'biquíni preto de lacinho', 'maiô branco cavado', 'vestido preto curto canelado',
    'vestido floral de alcinha', 'jeans e cropped branco', 'conjunto de academia verde-oliva', 'lingerie de renda preta',
    'pijama de cetim rosa', 'camisa de linho aberta e regata bege', 'vestido de festa vermelho', 'moletom largo e short jeans',
  ],
  lugar: [
    'praia, fim de tarde', 'quarto aconchegante à noite', 'espelho do quarto', 'café movimentado na hora do almoço',
    'academia', 'rua da cidade à noite com neon', 'beira da piscina', 'restaurante à noite',
    'carro, banco do passageiro', 'varanda com plantas', 'shopping', 'festa com luzes coloridas',
  ],
  pose: [
    'selfie no espelho, corpo inteiro', 'de costas, olhando por cima do ombro', 'sentada, da cintura para cima',
    'de lado, três quartos', 'andando em direção à câmera', 'de frente, corpo inteiro', 'deitada de bruços na cama',
    'encostada na parede', 'sentada na areia', 'segurando um copo perto do rosto', 'mão no cabelo', 'rindo, foto espontânea',
  ],
};

const PEDIDOS_PRONTOS = [
  { titulo: 'Espelho no quarto', texto: 'selfie no espelho do quarto à noite, vestido preto curto canelado de alcinha e tênis branco, celular de capinha rosa na mão, quadril de lado, luz de abajur' },
  { titulo: 'Praia de costas', texto: 'biquíni vermelho de cortininha na praia no fim de tarde, de costas olhando por cima do ombro, foto tirada por uma amiga' },
  { titulo: 'Café', texto: 'sentada num café na hora do almoço, camisa de linho branca aberta sobre regata bege e jeans claro, segurando suco de laranja perto do queixo, da cintura para cima' },
  { titulo: 'Academia', texto: 'na academia, de lado, ao lado do rack de agachamento, top e legging verde-oliva, garrafa de água na mão, do joelho para cima, foto de amiga' },
  { titulo: 'Rua à noite', texto: 'andando na calçada da cidade à noite, baby look branca curta, calça jeans larga de cintura baixa e bolsinha preta, corpo inteiro, flash do celular, letreiros de neon atrás' },
];

module.exports = { SUGESTOES, PEDIDOS_PRONTOS };
