# Descobertas — Etapas 1 e 2 (rosto e corpo)

## Regras que valem aqui (CLAUDE.md + documento técnico de 14/11)
- Nenhuma geração sem dizer quantas imagens e o preço conferido na API, e esperar o "pode".
- Só fotos vestidas em envio (biquíni e lingerie podem).
- Backup antes de trocar referência aprovada (`referencias/antigas/`).
- Conferir com zoom (rosto, mãos, corpo) antes de mostrar.
- Seedream não tem semente: 1 foto por caso pode ser acaso.

## O que já deu errado (seção 8 do documento técnico)
- Corpo variava porque as referências tinham corpos diferentes; a foto de frente antiga era mais magra.
- Objeto marcante do cômodo da referência vaza (batente rosa). Cômodo simples e sem objeto marcante.
- Gerar referência só com texto, sem foto de frente servindo de guia: quadril deformado, cintura apertada demais.
- Texto com negações deixava o corpo magro/atlético; usar frases afirmativas.
- GPT Image 2.6 pela API: pele oleosa, barriga definida, cara de catálogo; recusa biquíni. Ficar no Seedream 5.5.
- Nano Banana deixou o rosto menos parecido.
- Rosto se mantém bem no Seedream 5.5 Edit (o que funcionou).
- Guias: 3 a 5 referências; mesma roupa simples, fundo neutro e luz uniforme; uma referência por ângulo pedido.
- Texto abaixo de 600 palavras.

## As fotos (vistas em 02/12/2026)
### 1-rosto.jpg (FIXO, manda sobre todas)
Loira com raiz castanha escura, cabelo liso e longo, repartido no meio. Rosto oval e cheio, bochechas arredondadas, queixo suave. Olhos castanhos médios, cílios marcados. Sobrancelhas castanhas médias, bem desenhadas. Nariz reto, ponta levemente arredondada. Lábios cheios, rosa, sorriso leve de boca fechada. Sardas bem leves no nariz e bochechas. Pele clara-bronzeada, blush natural. Fundo parede clara. 760×760.

### Candidatas
| Arquivo | Rosto vs 1-rosto | Corpo | Cômodo / risco de vazar |
|---|---|---|---|
| rosto-regata-preta | Parecido, mas mais fino e "modelo" (maçãs altas, nariz mais fino) | Só busto | Sala cinza com TV |
| frente-cinza | Bem parecido (redondo, mesmo sorriso) | Busto grande, cintura fina, quadril largo, coxas grossas. Três quartos, quase de frente | Sala: janela, porta de madeira, sofá bege, manta preta (marcante) |
| costas-cinza | Bem parecido | Glúteo grande redondo, mesmo corpo da frente-cinza | Mesmo cômodo |
| frente-conjunto-rosa | Bem parecido | Mesmo corpo da cinza, decote em V (bom para busto) | Mesmo cômodo |
| perfil-short-rosa | Diferente (perfil fino, brinco de argola) | Glúteo mais projetado; busto parece menor | Porta de madeira de banheiro, azulejo |
| frente-paete-espelho | Diferente (mais fino, olhar de lado) | Busto grande, decote, cintura fina | Quarto escuro com pelúcias; celular na mão |
| costas-paete-espelho | Médio | Glúteo marcado, costas | Quarto claro com pelúcias; espelho de moldura laranja |

Conclusão: o conjunto **cinza + rosa** (mesmo cômodo) é o mais coerente com o rosto fixo e entre si. É o melhor guia de corpo. Perfil e espelho mostram corpos/rostos um pouco diferentes: usar só como apoio, se preciso.

Corpo em comum (para o texto, sempre afirmativo): mulher curvilínea, busto grande e cheio, cintura fina, quadril largo, glúteo grande e redondo, coxas grossas e macias, barriga lisa e macia (não definida), braços macios.

Joias de sempre: colar dourado fino com medalhinha (às vezes duplo), bracelete dourado largo + pulseira vermelha de fio no mesmo pulso, pulseira dourada fina no outro, anel fino dourado. Unhas curtas nude/rosadas.

## Preços (conferidos na API em 02/12/2026, com desconto da conta)
- Seedream 5.5 Edit, 2k, 2 imagens: estimativa US$ 0,04845, COBRADO US$ 0,062 · 4 imagens: US$ 0,06365 · 4 imagens 1.5k: US$ 0,0494.
- Saldo antes da etapa 1: US$ 5,98.

## Resultado da etapa 1 (02/12/2026, 3 fotos, ~US$ 0,15)
Arquivos: `referencias/testes-etapa-1/1-cafe.jpg`, `2-praia.jpg`, `3-rua-noite.jpg`, folha `comparacao-rosto.jpg`. 1536×2730. Prontas em ~1 min.
- Rosto: o mesmo nas 3 (olhos, sobrancelhas, nariz, boca, sardas, sorriso fechado, cabelo loiro com raiz escura). Diferença pequena: nas 3 o rosto saiu um pouco mais cheio nas bochechas e com mais blush que o fixo.
- Mãos: certas nas 3 (café: 4 dedos visíveis de cada lado, polegares atrás do copo, natural). Unhas saíram médias amendoadas, não curtas.
- Corpo: curvilíneo, busto grande, cintura fina (praia mostra bem). Nada do cômodo da frente-cinza vazou.
- Joias: colar com medalhinha, bracelete largo e pulseira vermelha em todas. O bracelete veio com parafusinhos (estilo de marca famosa); se incomodar, pedir "plain smooth gold bangle".

## Retorno do dono sobre a etapa 1 (02/12/2026)
- Mandou 4 fotos com "corpo precisa ser assim": lilás no espelho, lilás de costas na sala (novas), rosto-regata-preta e frente-cinza (já tínhamos).
- Leitura: o rosto passou; o corpo das fotos da etapa 1 saiu magro demais (praia: barriga definida, quadril estreito). O corpo certo é o das fotos dele: bem curvilíneo, glúteo grande e redondo bem projetado, quadril largo, coxas grossas, busto grande, barriga macia sem músculo aparente.
- Novas candidatas: `costas-lilas-sala.webp` (sala, sofá bege; corpo bate com frente-cinza) e `costas-lilas-espelho.webp` (espelho com BATENTE ROSA: é o objeto que vazou em 14/11 — não usar como referência de envio; só para conferir a olho).
- Ainda não vieram: rosa de costas (quarto, porta rosa) e preto no espelho. Não são necessárias para começar.

## Guia de corpo da etapa 2
Refs da foto-base: 1 rosto · 2 frente-cinza (frente) · 3 costas-lilas-sala (costas) · 4 costas-cinza (costas). 4 imagens.
Preço: estimativa da API US$ 0,064 por foto; real esperado ~US$ 0,08 (a etapa 1 cobrou 28% acima da estimativa).

## Foto-base de frente (02/12/2026, 2 versões, cobrado US$ 0,127 = US$ 0,064 cada, igual à estimativa)
Obs.: na etapa 1 o saldo caiu US$ 0,187 para 3 fotos (estimativa 0,145). Aqui bateu com a estimativa. Seguir a estimativa da API + margem de 30%.
Arquivos: `referencias/testes-etapa-2/frente-base-A.jpg`, `frente-base-B.jpg`, folha `comparacao-frente.jpg` (frente-cinza | A | B).
- Rosto: igual ao fixo nas duas (um pouco mais cheio, como na etapa 1).
- Mãos e pés: certos nas duas (5 dedos, unhas nude).
- Fundo e roupa: lisos, nada vazou da sala da referência.
- Corpo: quadril largo, coxas grossas, cintura fina nas duas. Busto MENOR que o da frente-cinza nas duas; A tem busto e quadril um pouco maiores que B → A está mais perto da referência.

## Retorno do dono sobre a foto-base (02/12/2026)
- "tudo": corpo E rosto longe. O rosto que ele quer é o das fotos dele (mais fino, maquiado), não o redondo do 1-rosto.
- Novas: costas-rosa-quarto.webp (quarto, porta rosa, corpo igual à lilás), lateral-lilas-espelho-2.webp (espelho, olhando o celular), frente-pijama-coracao.webp (pijama de coração, frente, corpo igual à cinza).
- Preço Seedream 5.5 Edit, 1 imagem, 2k: US$ 0,04085 (estimativa).

## Pacote por edição das fotos do dono (02/12/2026, 5 fotos, cobrado US$ 0,204 = 0,041 cada, igual à estimativa)
Arquivos em `referencias/testes-etapa-2/`: 1-frente, 2-costas-sala, 3-costas-quarto, 4-lateral-espelho, 5-busto (`*-fundo-liso.jpg`) e folha `comparacao-fundo-liso.jpg` (em cima original, embaixo editada).
- Corpo, pose, roupa e joias: iguais às originais nas 5 (o método segura o corpo, ao contrário da foto-base A/B).
- Rosto: o mesmo de cada original. Atenção: as originais não têm o mesmo rosto entre si — a frente cinza é mais redonda; costas, espelho e busto são mais finos e maquiados.
- Mãos: certas (5 dedos, unhas nude), pulseira vermelha e bracelete no lugar.
- Fundo: parede clara lisa; porta rosa, sofá, cama, manta e espelho sumiram. Na 4 o celular ficou (selfie de espelho).
- Saída 2k na mesma proporção (1:1, 2:3, 9:16), sem esticar.
- Falta no pacote: perfil puro e três quartos de frente; roupas ainda de cores diferentes.

## Rosto oficial no pacote (02/12/2026, 3 fotos, cobrado US$ 0,145 = 0,048 cada, igual à estimativa)
Arquivos em `referencias/testes-etapa-2/`: 6-frente-rosto-oficial, 7-perfil, 8-tres-quartos; folha `comparacao-rosto-oficial.jpg` (rosto oficial | em cima originais, embaixo editadas).
- Frente: só o rosto mudou, agora fino como o oficial (sobrancelha, boca, sardas). Corpo, roupa, joias e mãos iguais.
- Perfil: fundo liso (porta e azulejo saíram), rosto de perfil coerente com o oficial (nariz reto, lábios cheios, sardas). Ficou a argola dourada na orelha da foto original. Corpo igual (glúteo projetado, busto menor que nas outras).
- Três quartos (pijama de coração): rosto mais fino que o original, fundo liso (janela, porta, sofá e manta saíram). Corpo e mãos iguais.
