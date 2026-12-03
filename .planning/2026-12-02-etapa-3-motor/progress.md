# Progress Log

## Session: 2026-12-02

### Current Status
- **Phase:** 2 - Preparar teste e pedir o "pode"
- **Started:** 2026-12-02

### Actions Taken
- Lidos CLAUDE.md, ESTADO, ROTEIRO, findings das etapas 1-2, pacote aprovado. Pasta de notas compartilhada sem notas irmãs desta família.
- Preços conferidos na API (findings.md). Saldo US$ 5,31.
- 5 pedidos escritos em prompts.md.
- Pacote de treino em referencias/treino-lora-etapa-3/: 14 fotos (8 aprovadas + 6 recortes de busto/rosto), todas vestidas, conferidas a olho; legendas .txt com "nclvr" + roupa/pose/fundo. Script: scratchpad montar_treino.py.
- Nada enviado ao WaveSpeed, nada gerado. Esperando "pode".

### Test Results
| Test | Expected | Actual | Status |
|------|----------|--------|--------|

### Errors
| Error | Resolution |
|-------|------------|
- "Pode" do dono (US$ ~1,62, teto 1,85). Enviados: zip do treino + 1-rosto, 2-frente, 3-costas-sala, 8-tres-quartos.
- Treino LoRA: id 78b9601ca8114fe29426f861ac36bfa0 (trigger nclvr, 1000 passos, lr 1e-4, rank 16).
- Seedream ids: 1 espelho 9acde91c23184f478e64e994ab6ae695 · 2 praia 3308616261ac461c9553a88386f5c751 · 3 café 05df362a3e5d4f3bbd9dfc24bbea56f9 · 4 academia 222f02e6934440b1bb87b8b1bc7adfea · 5 rua d74dee3b10844789b7dba7d8559123a7
- Seedream (a1-a5) e LoRA (b1-b5, com frase de corpo → exagerado) gerados. LoRA refeito sem a frase (c1-c5), US$ 0,05, dentro do teto aprovado. Zoom feito em rosto e mãos de todos.
- Folhas comparacao-motor.jpg e comparacao-rostos.jpg prontas. Esperando o dono escolher A ou B.
- Dono: "quero manter a consistência FIEL… agora pra imagens, colocar ela em outro cenário" → fechado com A. ESTADO.md e ROTEIRO.md atualizados (etapa 3 PRONTA). Saldo US$ 3,64.
