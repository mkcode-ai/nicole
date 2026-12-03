# API do Estúdio da Nicole

Todas as rotas respondem em JSON. Erros vêm como `{ "erro": "mensagem em português", "tipo": "..." }` com o código HTTP certo:

| Código | Quando |
|---|---|
| 400 | pedido inválido |
| 401 | sem acesso (precisa do PIN) |
| 402 | sem saldo no WaveSpeed |
| 403 | proibido (PIN pelo celular) ou origem desconhecida (falta `X-Nicole: 1` ou veio de outro site) |
| 404 | não achado |
| 405 | método errado |
| 409 | conflito: preço subiu (`tipo: preco`, qualquer alta), orçamento (`tipo: orcamento`), foto ainda enviando/revelando |
| 413 | grande demais (corpo acima de 6 MB) |
| 421 | endereço (Host) não reconhecido |
| 422 | resultado do separar recusado pela conferência, pedido bloqueado em `/api/gerar`, ou o leitor não conseguiu entender o pedido |
| 429 | PIN errado 5 vezes (travado 15 min) |
| 500 | erro interno |
| 502/504 | falha ou demora do WaveSpeed (inclui excesso de pedidos a ele) |
| 503 | motor indisponível |

**Recusas que voltam com HTTP 200:** pedido recusado em `/api/entender`, foto recusada em `/api/roupas` e `/api/bases`, e `/api/orcar` com motor indisponível respondem `{ ok: false, motivo?, mensagem }`.

**Acesso:** no notebook (127.0.0.1) entra direto. Pelo Tailscale entra direto se não houver PIN; com PIN, precisa da sessão criada em `/api/entrar`. Toda ação (POST) exige o cabeçalho `X-Nicole: 1` e a mesma origem (outro site aberto no celular não consegue gastar).

## Entrada
| Método | Rota | Precisa de acesso | O que faz |
|---|---|---|---|
| GET | `/api/acesso` | não | `{ local, temPin, entrou }` |
| POST | `/api/entrar` | não | `{ pin }` → cria a sessão do celular (30 dias). 5 erros travam 15 min. |
| POST | `/api/pin` | não, mas só funciona no notebook (pelo celular: 403) | Cria ou troca o PIN de 6 números. |

## Estúdio
| Método | Rota | O que faz |
|---|---|---|
| GET | `/api/estado` | Tudo para a tela: motor, gasto, contagens, ajustes, últimas 14 fotos, sugestões, pedidos prontos, motivos (e outros campos internos da tela). |
| GET | `/api/saldo` | Saldo do WaveSpeed. |
| POST | `/api/entender` | `{ texto, partes?, roupaId? }` → `{ partes, cena, ... }`. Passa pelo bloqueio local e pelo leitor. |
| POST | `/api/orcar` | `{ cena, formato, qtd, texto?, roupaId?, baseId? }` → preço por foto, "no máximo" (+30%), total, saldo, aviso de orçamento. |
| POST | `/api/gerar` | `{ chaveEnvio, qtd, precoMostrado, confirmouOrcamento, ...pedido }` → cria o pedido e envia. `chaveEnvio`: 16 a 64 caracteres `A-Za-z0-9-`; a mesma chave nunca envia duas vezes. `precoMostrado` é o preço unitário: se o real for maior, 409 e nada é enviado. |

## Roupa anexada
| Método | Rota | O que faz |
|---|---|---|
| POST | `/api/roupas` | `{ imagem }` (data URL `data:image/jpeg;base64,...`; imagem até 4 MB, mínimo 200 px) → confere e guarda. Resposta: `id`, `descricao`, `pessoa`, `podeSeparar`, `precoSeparar`, `separada`, `temOriginal`, `url`. |
| POST | `/api/roupas/<id>/separar` | `{ precoMostrado }` → tira a pessoa e deixa só a roupa (pago, 1 imagem). Sem preço mostrado ou com preço velho: 409, nada cobrado. Já separada: devolve sem cobrar. |
| POST | `/api/roupas/<id>/original` | Volta a usar a foto original. Grátis. |

## Foto dela
| Método | Rota | O que faz |
|---|---|---|
| POST | `/api/bases` | `{ imagem }` (data URL JPEG, até 4 MB, mínimo 400 px) → foto do celular; o leitor confere que é a Nicole, sozinha, adulta e vestida. |
| POST | `/api/bases/da-foto` | `{ fotoId }` → usa uma foto do próprio app como base (sem conferência). |

## Fotos
| Método | Rota | O que faz |
|---|---|---|
| GET | `/api/fotos?estado=conferir\|aprovada` | `conferir`: as que esperam decisão e as revelando (aba Conferir). `aprovada`: a Galeria. |
| POST | `/api/fotos/<id>/decidir` | `{ decisao: "aprovar" \| "reprovar" \| "desfazer", motivo?, texto? }`. Reprovar exige motivo: `rosto`, `corpo`, `maos`, `joias`, `comodo_roupa`, `cara_ia`, `outro`. |
| POST | `/api/fotos/<id>/orcar-outra` | Preço de "Outra versão". |
| POST | `/api/fotos/<id>/outra` | `{ chaveEnvio, precoMostrado, confirmouOrcamento }` → gera outra versão do mesmo pedido. |
| POST | `/api/fotos/<id>/apagar` | Manda para a lixeira (some de vez em 30 dias). 409 se a foto ainda está enviando ou revelando. Ainda sem botão na tela. |

## Histórico e ajustes
| Método | Rota | O que faz |
|---|---|---|
| GET | `/api/historico?filtro=todas\|aprovadas\|reprovadas\|erro` | Pedidos por dia, com fotos e gasto. |
| POST | `/api/ajustes` | Qualquer um de: `motor`, `orcamento` (0 a 1000), `formato` (`9:16`, `4:5`, `3:4`, `1:1`), `ousadia` (`comportada`, `sensual`, `ousada`). |

## Arquivos servidos (com o mesmo acesso)
`/fotos/<arquivo>.jpg` · `/roupas/<id>.jpg` e `/roupas/<id>-s.jpg` · `/bases/<id>.jpg` · `/referencias/<nome>.jpg` (só as 8 aprovadas, para comparar no visor).
