# Findings & Decisions

## Requirements
- Mesmos 5 pedidos nos dois motores; zoom em rosto, corpo e mãos; folha lado a lado; dono escolhe.
- Nada pago sem "pode" com quantidade e preço. Só fotos vestidas em qualquer envio, inclusive treino.
- Mexer só em referencias/, nesta pasta de .planning/ e docs/. Sem commit, sem trocar de ramo (etapa 4 trabalha em app/).

## Research Findings
### Preços conferidos na API em 02/12/2026 (saldo US$ 5,31)
- Treinadores de LoRA para foto: z-image-lora-trainer US$ 1,25 · qwen-image-2512-lora-trainer US$ 1,00 · flux-dev-lora-trainer US$ 1,00 · z-image/base-lora-trainer US$ 1,25 · wan-2.2-image US$ 3. (1000 passos; preço não mudou com as opções.)
- Gerar com LoRA: z-image/turbo-lora US$ 0,01 por foto (864*1536, aceita semente) · qwen-image 2512-lora US$ 0,025.
- Seedream 5.5 Edit, 4 imagens, 2k, 9:16: estimativa US$ 0,06365 (já cobrou 28% acima uma vez → teto ~US$ 0,08).
- Treinador Z-Image: zip com imagens + legendas .txt de mesmo nome; trigger_word é colocada na frente da legenda.

### Origem das fotos do pacote
As candidatas têm tamanhos típicos de gerador de IA (941×1672 como as do ChatGPT no documento de 14/11; 1248×1872; 1536×1536; 2000×2000) e não têm dados de câmera. Rostos variavam entre elas, como acontece com gerações. Tratadas como geradas por IA.

## Technical Decisions
| Decision | Rationale |
|----------|-----------|

## Issues Encountered
| Issue | Resolution |
|-------|------------|

## Resources
-

## Resultado (a) Seedream 5.5 Edit, 4 refs (02/12/2026, 5 fotos 1536×2730, prontas em ~1 min)
Arquivos: referencias/testes-etapa-3/a1-espelho … a5-rua.jpg. Visão geral (antes do zoom):
- Rosto igual ao oficial nas 5. Cabelo loiro com raiz escura certo.
- Corpo curvilíneo nas 5; praia e academia mostram glúteo grande e redondo como nas refs. Rua: corpo um pouco mais magro (cintura/quadril).
- Joias: bracelete + pulseira vermelha em todas.
- Nada da parede lisa vazou; cenários variados e naturais.
Zoom (a):
- Rosto: mesmo rosto fino do oficial nas 5 (sobrancelha, olhos castanhos, nariz, boca, sardas leves). Rua: um pouco mais sorridente/cheio, ainda ela.
- Mãos: certas nas 5 (espelho segurando celular, café com as duas mãos no copo, garrafa na academia, rua soltas). Unhas nude curtas-médias. Bracelete dourado com parafusos e pulseira vermelha.
- Cobrado: ver saldo depois do treino.

## Resultado (b) LoRA Z-Image, com frase de corpo no texto (b1..b5, 864×1536, 4-8 s cada)
- Treino levou ~5 min. Modelo guardado em referencias/modelo-lora-etapa-3/nicole-zimage-v1.safetensors (85 MB).
- Gasto real até aqui: saldo 5,312 → 3,694 = US$ 1,618 (treino 1,25 + Seedream ~0,32 + LoRA 0,05), igual à estimativa.
- CORPO EXAGERADO: busto bem maior que nas refs, coxas e barriga mais cheias (café e rua parecem outra pessoa mais pesada). Causa provável: frase de corpo somada ao que o LoRA já aprendeu.
- Rosto: parecido (sobrancelha, olhos castanhos, boca cheia), mas varia mais que o Seedream (academia: sobrancelha mais arqueada; rua: rosto mais largo). Espelho: cabeça cortada no topo.
- Mãos: certas nas 5. Joias: às vezes 2 braceletes, pulseira vermelha falta em algumas.
- Resolução menor (864×1536 contra 1536×2730 do Seedream).
- Refeito sem a frase de corpo (c1..c5), mesma semente 777, US$ 0,05 (total 1,67, dentro do teto 1,85 aprovado).

## Resultado (b) LoRA sem frase de corpo (c1..c5) e comparação final
- Corpo: agora perto das refs (curvilíneo, glúteo redondo, busto cheio); café com busto um pouco menor.
- Rosto: reconhecível como a Nicole, mas varia mais que o A (academia: sobrancelha mais arqueada; rua: rosto mais largo e simétrico, quase outra moça).
- Mãos: certas nas 5. Joias: bracelete fino/duplo em vez do largo; pulseira vermelha só em 2.
- Conclusão (minha leitura): A vence em rosto (mais fiel e constante), resolução (1536×2730 x 864×1536) e cenário. B empata no corpo e mãos, custa 6× menos por foto e repete com semente. Recomendação: A como motor principal; guardar o LoRA como reserva/rascunho barato.
- Atenção: 1 foto por caso; o Seedream não tem semente, então parte disso pode ser acaso.
- Folhas: referencias/testes-etapa-3/comparacao-motor.jpg e comparacao-rostos.jpg.
- Gasto total da etapa 3: ~US$ 1,67 (confirmar saldo ~3,64).
