# Roteiro da Nicole

Cada etapa tem a sua própria conversa no Claude Code. Ao abrir a conversa, dizer só: "Etapa X da Nicole" — o Claude lê o ESTADO.md e o roteiro sozinho.

## Por que o Nicole Studio antigo falhou (resumo do documento técnico de 14/11)
- O programa foi feito antes de a aparência estar fechada. As 7 referências mostravam corpos diferentes, então cada foto saía com um corpo diferente.
- O cômodo das referências vazava para as fotos novas.
- "Copiar uma foto" decalcava o corpo da outra pessoa.
- Tudo dependia de anexar 7 fotos + um texto longo a cada pedido; nunca se testou um modelo treinado só da Nicole.
- Tudo foi feito numa conversa só e muito longa, então decisões e erros se perdiam.

## Etapa 1 — Rosto fixo (PRONTA em 02/12/2026)
Rosto oficial: o fino, das fotos do dono (recorte da `6-busto.jpg`) = `referencias/aprovadas/1-rosto.jpg`. O redondo antigo foi rejeitado e está em `referencias/antigas/`.

## Etapa 2 — Corpo fixo e pacote de referências (PRONTA em 02/12/2026)
Pacote de 7 fotos vestidas, fundo liso, mesmo corpo e mesmo rosto, aprovado pelo dono: `referencias/aprovadas/2-frente`, `3-costas-sala`, `4-costas-quarto`, `5-lateral-espelho`, `6-busto`, `7-perfil`, `8-tres-quartos` (folha: `referencias/pacote-aprovado-2026-12-02.jpg`).
Método que funciona: editar as fotos do dono (trocar só fundo e/ou rosto). Recriar o corpo do zero falhou.
Roupas ainda são de cores diferentes (cinza, lilás, rosa, branco, preto); se vazar roupa na etapa 3, uniformizar.

## Etapa 3 — Escolher o motor (PRONTA em 02/12/2026)
Teste lado a lado nos mesmos 5 pedidos: (a) anexar referências no Seedream 5.5 Edit contra (b) modelo treinado só da Nicole (LoRA Z-Image).
**Venceu o A**, escolhido pelo dono pela consistência fiel do rosto e do corpo. Motor: Seedream 5.5 Edit com 4 referências (1-rosto, 2-frente, 3-costas-sala, 8-tres-quartos), US$ 0,064 por foto. Detalhes em `docs/ESTADO.md`. O LoRA ficou guardado como reserva.

## Etapa 4 — App novo, recriado do zero (EM USO desde 02/12/2026)
App construído em `app/` e em uso pelo celular; falta o critério de pronto abaixo. Como usar: `docs/COMO-USAR.md`.
Pode começar junto com a etapa 1 (desenho e tela). Motor definido na etapa 3: Seedream 5.5 Edit com as referências aprovadas.
O que ele precisa fazer: escolher roupa, lugar e pose em português; mostrar o preço antes; gerar; galeria com aprovar/reprovar; guardar o histórico. Celular primeiro.
Pronto quando: o dono gera 10 fotos seguidas pelo app sem precisar de ajuda e o corpo se mantém.

## Etapa 5 — Vídeo
Fazer a Nicole se mexer a partir das fotos aprovadas.
