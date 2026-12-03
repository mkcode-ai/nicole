# Task Plan: Etapa 3 da Nicole — escolher o motor

## Goal
Comparar lado a lado, com pouco gasto, (a) Seedream 5.5 Edit com referências anexadas x (b) modelo treinado só da Nicole (LoRA) no WaveSpeed, nos mesmos 5 pedidos; o dono escolhe o vencedor e ESTADO/ROTEIRO ficam atualizados.

## Next Step
Etapa concluída. Próximo: etapa 4 liga o motor A (conversa própria).

## Current Phase
Phase 5 (concluída)

## Phases

### Phase 1: Leitura e preços
- [x] CLAUDE.md, ESTADO, ROTEIRO, findings das etapas 1 e 2, pacote aprovado
- [x] Treinadores e preços conferidos na API (findings.md)
- **Status:** complete

### Phase 2: Preparar teste e pedir o "pode"
- [x] 5 pedidos escritos (prompts.md)
- [x] Pacote de treino montado (só vestidas) em referencias/treino-lora-etapa-3/ — 14 fotos
- [x] Mensagem ao dono com quantidade e preço
- **Status:** complete

### Phase 3: Gerar
- [x] Treinar LoRA (Z-Image, 1000 passos)
- [x] 5 fotos LoRA (Z-Image Turbo LoRA, semente fixa)
- [x] 5 fotos Seedream 5.5 Edit com 4 referências
- **Status:** complete

### Phase 4: Conferir e montar folha
- [x] Zoom em rosto, corpo e mãos de cada foto; notas em findings.md
- [x] Folha lado a lado (referencias/testes-etapa-3/comparacao-motor.jpg)
- **Status:** complete

### Phase 5: Escolha do dono e documentos
- [x] Dono escolhe
- [x] Atualizar docs/ESTADO.md e docs/ROTEIRO.md; nota na pasta compartilhada
- **Status:** complete

## Decisions Made
| Decision | Rationale |
|----------|-----------|
| LoRA no Z-Image (treino z-image-lora-trainer + geração z-image/turbo-lora) | Foto realista, geração US$ 0,01 e tem semente (repetível). Treino US$ 1,25 |
| Seedream com 4 referências: 1-rosto, 2-frente, 3-costas-sala, 8-tres-quartos | Rosto + frente + costas + busto; guia de 3 a 5 refs |
| 1 foto por pedido nos dois | Comparação justa e barata |
| LoRA refeito sem frase de corpo (+US$ 0,05) | Com a frase o corpo exagerou; dentro do teto aprovado |
| VENCEDOR: A (Seedream + 4 refs) | Dono quer consistência fiel; A foi mais fiel no rosto, maior resolução |
| Legendas do treino descrevem roupa, pose e fundo, não o corpo/rosto | Para o modelo aprender só a Nicole, não as roupas e a parede lisa |

## Errors Encountered
| Error | Resolution |
|-------|------------|
| get_price do Seedream recusou "size" | O campo é "resolution" |
