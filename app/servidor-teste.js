// Abre o app em MODO DE TESTE: motor de mentira (fotos de exemplo), nada é cobrado, dados em dados-teste/, porta 17871.
'use strict';
process.env.NICOLE_MODO = 'teste';
process.env.NICOLE_PORTA = process.env.NICOLE_PORTA || '17871';
require('./servidor').rodar();
