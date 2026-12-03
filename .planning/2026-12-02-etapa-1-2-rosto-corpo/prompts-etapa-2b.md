# Etapa 2 — método novo: editar as fotos do dono (só o fundo)

Pedido do dono (02/12): "tudo [corpo e rosto ficaram longe], use as que eu mandei como referência pra gerar".
Então: nada de recriar o corpo. Cada foto dele entra sozinha e só o fundo muda. Rosto, corpo, pose e roupa ficam os dele.
Consequência: o rosto do pacote passa a ser o das fotos dele (mais fino e maquiado), não o `1-rosto.jpg`. O `1-rosto.jpg` não é trocado (troca só com aprovação e backup).

Modelo: `bytedance/seedream-v5.5/edit` · 1 imagem por pedido · 2k · jpeg · proporção igual à da foto original (não esticar o corpo).
Preço conferido na API em 02/12: US$ 0,04085 por foto (1 imagem anexada, 2k). 5 fotos ≈ US$ 0,20; com margem de 30% ≈ US$ 0,27.

| # | Ângulo | Foto do dono | Proporção |
|---|---|---|---|
| 1 | Frente | frente-cinza.webp | 1:1 |
| 2 | Costas (sala) | costas-lilas-sala.webp | 2:3 |
| 3 | Costas (quarto) | costas-rosa-quarto.webp | 2:3 |
| 4 | Lateral (espelho) | costas-lilas-espelho.webp | 9:16 |
| 5 | Busto | rosto-regata-preta.webp | 9:16 |

## Texto (igual nas 5)
Edit this photo. Keep the woman exactly as she is in the photo: the same face, expression, makeup, hair, body shape and proportions, pose, outfit, jewelry, hands and skin texture. Change only the background: replace the whole room with a plain smooth off-white wall and a light neutral floor, with soft even daylight. Keep the same camera angle, framing and casual amateur smartphone photo look.

## Só na 4 (espelho), acrescentar
She keeps holding the same phone in the same mirror-selfie pose; the reflection behind her shows only the plain off-white wall.
