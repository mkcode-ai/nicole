# Arquitetura do Estúdio da Nicole

Como o app funciona por dentro e onde mudar cada coisa. Atualizado em 03/12/2026.

## Em uma frase
Um servidor Node 24 **sem nenhuma biblioteca** (`node:http`, `node:sqlite`, `node:test`) que serve uma tela de celular, transforma o pedido em português numa cena em inglês, manda ao WaveSpeed junto com as fotos de referência da Nicole e guarda tudo num banco SQLite local.

## Peças
| Arquivo | Papel |
|---|---|
| `app/servidor.js` | Sobe o HTTP (127.0.0.1 e o IP do Tailscale), confere acesso e origem, serve a tela e as fotos, limita o tamanho do pedido (64 KB; 6 MB só nas rotas de foto) e manda cabeçalhos de segurança (CSP, sem iframe). |
| `app/servidor-teste.js` | O mesmo servidor em **modo de teste**: porta 17871, motor de mentira, dados em `dados-teste/`. |
| `app/lib/config.js` | Lê `config.local.json` e variáveis `NICOLE_*` (ver "Configuração"). |
| `app/lib/acesso.js` | Quem entra: no notebook, direto; pelo Tailscale, direto se não houver PIN; com PIN, sessão de 30 dias e trava de 15 min após 5 erros. Toda ação exige o cabeçalho do app e a mesma origem. |
| `app/lib/rotas.js` | As rotas da API (ver [API.md](API.md)). |
| `app/lib/interprete.js` | O **leitor de pedido**: um modelo de texto (Qwen3-VL no WaveSpeed) divide o pedido em roupa, lugar, pose e extras e escreve a cena em inglês, aplicando a ousadia e o estilo "foto real de iPhone". |
| `app/lib/bloqueio.js` | Primeira barreira, local e sem custo: lista de palavras proibidas (nudez, menor etc.). Na dúvida, bloqueia. |
| `app/lib/geracao.js` | Preço com teto, envio único (chave de envio), acompanhamento das fotos, retomada depois de reiniciar, conferência da cobrança real e limpeza da lixeira. |
| `app/lib/roupas.js` | **Anexar roupa**: o leitor de imagem confere a foto (é roupa? transparente? nudez? pessoa?); separar a roupa (opcional); voltar à original; texto da roupa para o gerador. |
| `app/lib/bases.js` | **Foto dela**: foto da Nicole como base para trocar só a roupa; foto do celular é conferida contra o rosto oficial. |
| `app/lib/motores/` | Os motores. `referencias.js` (principal) + `referencias.json` (a receita); `mentira.js` (teste); `index.js` (lista; o LoRA fica como reserva, desligado). |
| `app/lib/wavespeed.js` | Conversa com a API do WaveSpeed (enviar arquivo, tarefa, resultado, preço, saldo). A chave nunca sai daqui. |
| `app/lib/banco.js` | SQLite: tabelas `pedidos`, `fotos`, `custos_texto`, `ajustes`, `sessoes`, `tentativas_pin`. Colunas novas entram sozinhas ao abrir. |
| `app/lib/jpeg.js` | Lê largura e altura de um JPEG sem biblioteca. |
| `app/lib/sugestoes.js` | Sugestões e pedidos prontos da tela. |
| `app/publico/` | A tela: `index.html`, `app.js` (tudo da interface), `estilo.css`, ícones, fontes e manifesto (vira app na tela de início). |

## Caminho de um pedido
```
pedido em português
   │  POST /api/entender
   ▼
bloqueio local ──► leitor de pedido (Qwen3-VL) ──► partes + cena em inglês
   │  POST /api/orcar
   ▼
preço da API × quantidade, "no máximo" (+30%), saldo e orçamento do mês
   │  POST /api/gerar  (chave de envio: tocar duas vezes = um envio só)
   ▼
envia as referências + roupa/foto dela ao WaveSpeed ──► foto "revelando"
   │  acompanhamento a cada 5 s (sobrevive a reinício)
   ▼
foto pronta em dados/fotos/ ──► "conferir" ──► aprovada (cópia em dados/fotos/aprovadas/) ou reprovada (com motivo)
```

## O motor principal (escolhido na etapa 3)
- Modelo `bytedance/seedream-v5.5/edit`, resolução 2k, JPEG, proporção do pedido.
- A receita está em `app/lib/motores/referencias.json`: as 4 referências (`1-rosto`, `2-frente`, `3-costas-sala`, `8-tres-quartos`, de `referencias/aprovadas/`) e o **texto fixo** que descreve rosto, corpo, cabelo e joias.
- Prompt final = texto fixo + texto da roupa (se houver) + `New photo: <cena>`.
- Com **roupa anexada**: a foto da roupa é a 5ª imagem e entra o texto de `textoRoupa()` (vestir de verdade, mesma luz; se a foto tem outra pessoa, copiar só as peças).
- **Foto dela**: 3 imagens (a foto dela, a roupa e `1-rosto`) e um texto que manda mudar só a roupa; a proporção é a da própria foto.
- **Separar a roupa**: edição de 1 imagem que apaga só a pessoa e mantém a roupa igual, no mesmo enquadramento (`textoSeparar()` em `roupas.js`). A original fica guardada.

### Onde mudar cada coisa
| Quero mudar… | Onde |
|---|---|
| Referências ou texto fixo do gerador | `app/lib/motores/referencias.json` (backup antes; comparar em fotos antes de virar padrão) |
| Como o pedido vira cena, ousadia, estilo de foto real | `app/lib/interprete.js` (`INSTRUCAO`, `OUSADIA`, `REALISMO`) |
| O que conta como roupa válida | `app/lib/roupas.js` (`INSTRUCAO_ROUPA`) |
| Texto de separar ou de vestir a roupa | `app/lib/roupas.js` (`textoSeparar`, `textoRoupa`) |
| Palavras bloqueadas | `app/lib/bloqueio.js` |
| Margem do "no máximo", tempos | `app/lib/geracao.js` (`TETO`, `LIMITE_REVELANDO` de 20 min, `SEM_COBRANCA_APOS` de 15 min, `LIXEIRA`) |
| Formatos (proporções) | estão repetidos em 3 lugares: `app/lib/motores/referencias.js`, `app/lib/rotas.js` (função `ajustes`) e `app/publico/app.js`; mudar nos três |
| Motivos de reprovação | `app/lib/rotas.js` (`MOTIVOS`) |
| Ligar outro motor | `app/lib/motores/index.js` e depois Ajustes → Motor |

## Garantias de dinheiro
- Preço sempre consultado na API antes. O servidor recusa o envio (409, `tipo: preco`) se o preço real for **qualquer valor** acima do mostrado.
- O +30% (`TETO`) é só margem de segurança: vale para o "no máximo", a conferência de saldo, o orçamento do mês e o separar.
- Cada envio tem uma chave única: repetir o toque não gera de novo.
- Falhou fica "falhou": **nunca reenvia sozinho** (o botão "Tentar de novo" mostra o preço antes).
- Se o envio falha por saldo, chave ou excesso de pedidos, as outras fotos do mesmo pedido viram "Não enviada".
- Foto "revelando" por mais de 20 min vira falha; envio interrompido por fechar o app também.
- Falha de internet deixa o custo "a conferir". A cobrança real é conferida no WaveSpeed a cada 60 s; o gasto do dia e do mês somam fotos + leitor + separar.
- Orçamento do mês (padrão US$ 10) pede confirmação antes de passar.

## Segurança e regras
- Chave só em `app/config.local.json` (fora do git) e só usada em `wavespeed.js`.
- Escuta só em 127.0.0.1 e no IP do Tailscale (detectado sozinho, nova tentativa a cada 30 s), nunca na internet aberta. Endereço (Host) desconhecido é recusado (421).
- A tela em si é servida sem PIN; as rotas `/api` é que pedem acesso.
- Duas camadas contra nudez e menores: lista local + leitor de imagem/texto. As fotos enviadas ao gerador são sempre vestidas.
- Fotos de roupa com pessoa: o texto manda copiar só as peças, nunca rosto, corpo ou pose da pessoa.

## Dados (só no notebook)
```
app/dados/
├── nicole.db            banco
├── fotos/               fotos geradas (aaaa-mm-dd-qNNNN.jpg)
│   └── aprovadas/       cópia das aprovadas
├── roupas/              <id>.jpg (original), <id>-s.jpg (separada), <id>.json (ficha)
├── bases/               fotos dela anexadas (foto + ficha)
├── envios-referencias.json  endereços das referências já enviadas ao WaveSpeed (reaproveitados por 12 h)
└── backup-*/            cópias do banco antes de cada mudança grande
```
Fotos apagadas vão para a lixeira e somem de vez depois de 30 dias (a limpeza roda quando o app abre). O Histórico mostra os últimos 300 pedidos. Cada foto enviada tem no máximo 4 MB.

## Configuração
`app/config.local.json` (fora do git):
```json
{ "chave": "<chave do WaveSpeed>" }
```
Opcional: `"porta"`. Variáveis usadas pelos testes e pelo modo de teste: `NICOLE_MODO=teste`, `NICOLE_CONFIG`, `NICOLE_INTERPRETE`, `NICOLE_PORTA`, `NICOLE_DADOS`, `NICOLE_CHAVE`, `NICOLE_API`, `NICOLE_LLM`, `NICOLE_MODELO_TEXTO`, `NICOLE_REFS`, `NICOLE_EXEMPLOS`, `NICOLE_INTERVALO`, `NICOLE_ESPERA_MENTIRA`, `NICOLE_SEM_TAILSCALE=1`.

## Testes
```
cd app
npm test
```
44 testes (`app/testes/*.test.js`) com um WaveSpeed falso: nunca cobram. Cobrem acesso e PIN, rotas, motor, preço e teto, envio único, roupas (inclusive separar e voltar à original), foto dela e bloqueios.
