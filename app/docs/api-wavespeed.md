# API do WaveSpeed usada pelo app (conferida em 02/12/2026, chamadas grátis)

Base: `https://api.wavespeed.ai/api/v3`, cabeçalho `Authorization: Bearer <chave>`. Respostas vêm como `{code, message, data}`; `code >= 400` dentro de um 200 também é erro.

| Para quê | Rota | Resposta (`data`) |
|---|---|---|
| Saldo | `GET /balance` | `{balance: 3.643708}` |
| Preço | `POST /model/price` `{model_id, input}` | `{price: 0.067, discounted_price: 0.06365, discount_rate: 95, currency: "USD"}` — vale o `discounted_price` |
| Gerar | `POST /bytedance/seedream-v5.5/edit` `{prompt, images[4], aspect_ratio, resolution:"2k", output_format:"jpeg"}` | `{id, ...}` |
| Acompanhar | `GET /predictions/{id}/result` | `{status: created/processing/completed/failed, outputs:[url], error}` |
| Enviar referência | `POST /media/uploads` `{filename, size, content_type}` → `PUT upload.url` com `upload.headers` | `{upload:{url, method, headers}, download_url}` |
| Cobranças | `POST /billings/search` `{start_time:"<ms>", end_time:"<ms>", sort:"created_at DESC", page, page_size}` | `{items:[{billing_type:"deduct"/"refund", price, prediction:{uuid, model_uuid, status}, created_at}], has_more}` |

- O preço da receita (4 imagens, 2k, 9:16) deu US$ 0,06365. O preço não depende das imagens em si, só da quantidade.
- Cobrança de uma foto: procurar em `/billings/search` o item cujo `prediction.uuid` é o id da tarefa. `deduct` soma; `refund` desconta.
- Texto (intérprete): `https://llm.wavespeed.ai/v1/chat/completions`, formato OpenAI, mesma chave. `GET /v1/models` lista 140 modelos; o app usa `qwen/qwen3-vl-235b-a22b-instruct` (o mesmo do app antigo).
