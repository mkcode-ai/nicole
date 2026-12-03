# Estado da Nicole

Atualizado em 03/12/2026.

## Resumo de agora
| Etapa | Situação |
|---|---|
| 1. Rosto fixo | PRONTA (02/12) — `referencias/aprovadas/1-rosto.jpg` |
| 2. Corpo e pacote de referências | PRONTA (02/12) — 7 fotos em `referencias/aprovadas/` |
| 3. Motor | PRONTA (02/12) — Seedream 5.5 Edit com 4 referências (LoRA de reserva) |
| 4. App (Estúdio) | EM USO, falta o critério de pronto (10 fotos pelo celular sem ajuda) |
| 5. Vídeo | Não começou |

- **App:** atalho "Nicole" · no celular http://100.111.52.28:17870 (Tailscale, Wi-Fi ou 4G). Guia: [COMO-USAR.md](COMO-USAR.md).
- **Funções do app:** pedido em português, preço antes, gerar 1/2/4, conferir (aprovar/reprovar com motivo), galeria, histórico, ousadia, anexar roupa (foto com pessoa vale direto; separar opcional com volta grátis), foto dela (troca só a roupa), andamento visível em toda espera.
- **GitHub (privado):** https://github.com/mkcode-ai/nicole — só código e documentos (fotos, dados e chave ficam no notebook).
- **Documentação:** índice no [README da raiz](../README.md); por dentro em [ARQUITETURA.md](ARQUITETURA.md); rotas em [API.md](API.md).

## Próximo passo
1. Dono testa pelo celular com as roupas: foto só da peça ≈ US$ 0,071; foto com pessoa vale direto (≈ US$ 0,071; separar é opcional, + 0,041). Comparar se a roupa ficou fiel e sem cara de colada; testar o texto novo de separar com a foto do conjunto lilás.
2. Dono faz 10 fotos pelo celular → etapa 4 pronta. Etapa 5 (vídeo) parte das fotos aprovadas.

---

# Histórico

## Onde estávamos em 02/12/2026
- Projeto reorganizado: pasta própria, roteiro em etapas, uma conversa por etapa.
- O Nicole Studio antigo foi considerado um fracasso pelo dono. Decisão: recriar o app do zero (etapa 4), sem reaproveitar a tela antiga.
- **Etapas 1 e 2 (rosto e corpo) PRONTAS em 02/12/2026.** Pacote de 7 fotos aprovado em `referencias/aprovadas/`. Plano: `.planning/2026-12-02-etapa-1-2-rosto-corpo/`.
- **Etapa 3 (motor) PRONTA em 02/12/2026: venceu o A, anexar as referências no Seedream 5.5 Edit.** Plano: `.planning/2026-12-02-etapa-3-motor/`.

## Etapa 3 — motor escolhido (02/12/2026)
- Teste com os mesmos 5 pedidos (espelho, praia de costas, café, academia, rua à noite) nos dois jeitos. Folhas: `referencias/testes-etapa-3/comparacao-motor.jpg` e `comparacao-rostos.jpg`.
- **Vencedor: A.** O dono quer "consistência FIEL" agora em imagens (ela em outros cenários) e depois em vídeo. O A deixou o rosto igual ao oficial nas 5 fotos e o corpo igual às referências, com mãos certas e foto grande (1536×2730).
- Como usar o motor (é o que o app da etapa 4 deve chamar):
  - Modelo `bytedance/seedream-v5.5/edit`, `resolution: 2k`, `aspect_ratio` do pedido (9:16 no teste), jpeg.
  - 4 imagens anexadas, nesta ordem: `aprovadas/1-rosto.jpg`, `2-frente.jpg`, `3-costas-sala.jpg`, `8-tres-quartos.jpg`.
  - Texto fixo + "New photo: <cena>", em `.planning/2026-12-02-etapa-3-motor/prompts.md`.
  - Preço: US$ 0,064 por foto (cobrado igual à estimativa). Pronta em ~1 min.
- B (modelo treinado, LoRA Z-Image): corpo e mãos bons, US$ 0,01 por foto, mas o rosto variou mais e a foto sai menor. Ficou guardado como reserva/rascunho barato: `referencias/modelo-lora-etapa-3/nicole-zimage-v1.safetensors` (palavra-chave `nclvr`, usar em `wavespeed-ai/z-image/turbo-lora`). Lição: com o modelo treinado NÃO descrever o corpo no texto (exagera tudo).
- Pacote do treino (só vestidas): `referencias/treino-lora-etapa-3/` (14 fotos com legendas).
- Ressalva: 1 foto por pedido; o Seedream não tem semente.
- Gasto da etapa 3: US$ 1,67. Saldo: US$ 3,64.

## Etapas 1 e 2 — o que aconteceu em 02/12/2026
- Teste do `1-rosto.jpg` em 3 fotos novas (café, praia, rua): o rosto se manteve, mas o corpo saiu magro. Arquivos em `referencias/testes-etapa-1/`.
- Foto-base de frente gerada do zero (A e B): o dono reprovou tudo ("nada a ver"). O programa puxa para um corpo médio e o rosto redondo do `1-rosto.jpg` também não é o que ele quer. NÃO repetir "gerar o corpo do zero".
- Método que funcionou: pegar as fotos do dono e trocar só o fundo por parede lisa (Seedream 5.5 Edit, 1 foto por pedido, mesma proporção, US$ 0,041 cada). Corpo e rosto ficam idênticos. **Aprovado pelo dono em 02/12/2026** ("sim, ficaram").
- Pacote aprovado em `referencias/aprovadas/`: `2-frente.jpg`, `3-costas-sala.jpg`, `4-costas-quarto.jpg`, `5-lateral-espelho.jpg`, `6-busto.jpg` (vestidas, fundo liso).
- O rosto que o dono quer é o das fotos dele (mais fino e maquiado), não o redondo do `1-rosto.jpg`.
- Rosto oficial escolhido pelo dono em 02/12: o fino, da `6-busto.jpg`. `referencias/aprovadas/1-rosto.jpg` agora é o recorte dele; o redondo antigo está em `referencias/antigas/1-rosto-redondo-2026-12-02.jpg`.
- Fechamento: a `2-frente.jpg` ganhou o rosto oficial (a antiga está em `referencias/antigas/2-frente-rosto-redondo-2026-12-02.jpg`) e entraram `7-perfil.jpg` e `8-tres-quartos.jpg`. Pacote aprovado pelo dono ("aprovo"). Folha: `referencias/pacote-aprovado-2026-12-02.jpg`.
- Gasto total no WaveSpeed nas etapas 1 e 2: cerca de US$ 0,67. Saldo: US$ 5,31.

## Fotos candidatas da aparência nova
Em `referencias/candidatas-2026-12-02/` (só as vestidas). Chegaram também em 02/12: `costas-lilas-sala`, `costas-lilas-espelho`, `costas-rosa-quarto`, `lateral-lilas-espelho-2`, `frente-pijama-coracao`:
- `rosto-regata-preta.webp` — candidata a foto do rosto
- `frente-cinza.webp`, `costas-cinza.webp` — mesmo cômodo e roupa, frente e costas
- `frente-conjunto-rosa.webp` — frente, mesmo cômodo
- `perfil-short-rosa.webp` — perfil
- `frente-paete-espelho.webp`, `costas-paete-espelho.webp` — selfies no espelho

Observação: as fotos não têm todas o mesmo rosto e corpo; isso é o trabalho das etapas 1 e 2.

## Etapa 4 — app novo (conversa própria, em andamento desde 02/12/2026)
- O que incomodava no antigo, nas palavras do dono: "não funciona direito" e "fotos saíam erradas". Vai usar pelo celular em qualquer lugar (Tailscale). Pedido: escrever e tocar em opções.
- Tela escolhida pelo dono: **B, Folha de contato** (fundo de filme, fotos numeradas, aprovar circula em vermelho, reprovar marca X). Página das 3 opções: https://claude.ai/artifact/9AYJ7dyQAUZ4iFcH8ZYfCd
- Desenho escrito, esperando aprovação do dono: `.planning/2026-12-02-etapa-4-app/desenho.md`. Produto: `app/PRODUCT.md`.
- Revisão 2 do desenho (02/12): ajustado ao fim das etapas 1 a 3. O app usa a receita exata do motor (4 referências, texto fixo da etapa 3), preço com teto de +30%, confere o saldo antes de gerar, compara cada foto com o rosto e o corpo de referência, ganhou "outra versão" e o motivo "joias erradas". LoRA de reserva, sem construir. Pronto da etapa 4 em três passos: construir com motor de mentira → 1 foto real com "pode" → o dono faz 10 pelo celular.
- **App construído em 02/12/2026** em `app/` (ler `app/README.md`). Node 24 sem bibliotecas; tela B; 26 testes passando com motor de mentira. Atalhos na Área de Trabalho: "Nicole (teste)" (porta 17871, não cobra) e "Nicole" (porta 17870, de verdade). Pelo iPhone: http://100.111.52.28:17870 com Tailscale e PIN (criar o PIN no notebook em Histórico → Ajustes). Chave em `app/config.local.json` (fora do git).
- 02/12: chave nova do dono posta em `app/config.local.json` (testada no saldo). 1ª foto real pelo app, com "pode" do dono: pedido pronto "Café", US$ 0,0637 cobrado, pronta em 31 s, conferida com zoom (rosto, mãos e corpo ok; joias a mais que o pedido). Está em Conferir esperando o dono aprovar ou reprovar. Nada commitado.
- 02/12: ajuste novo "Ousadia" (Ajustes; padrão sensual): comportada / sensual / ousada mudam roupa e pose, sempre vestida. Pedido só com a parte de baixo agora é completado com a de cima (aviso "Ajustei: …") em vez de recusado. Nudez explícita (sem sutiã, topless, transparente) continua bloqueada: o dono pediu para tirar o filtro e deixar só o do Seedream; recusado porque as referências de corpo vêm de fotos reais editadas. 27/27 testes.
- 02/12: o dono achou as fotos de pijama e lingerie (q0002, q0003) "horríveis, nada realistas" (pose de catálogo, tripé, corpo inteiro de frente, luz de estúdio). Regras do leitor reescritas em `app/lib/interprete.js`: sempre um momento real (selfie no espelho com o celular, amiga tirando), dos joelhos para cima, luz de casa, quarto bagunçado, proibido tripé/estúdio/mão na cintura; frase fixa de foto de iPhone sem retoque no fim de toda cena. Os mesmos 2 pedidos refeitos (q0004, q0005; US$ 0,127): bem mais reais, rosto e mãos conferidos com zoom. Folha antes/agora mandada ao dono. Ressalva: o leitor ainda repete o mesmo quarto do exemplo; vigiar variedade. 27/27 testes. Saldo ≈ US$ 3,38.
- 02/12: **"Anexar roupa" construído** (dono aprovou: "Pode construir"). Botão abaixo do pedido (também arrastar ou colar a foto). A foto da peça é reduzida no celular, o leitor olha antes (é roupa? transparente? nudez? criança?) e só a aprovada fica em `app/dados/roupas/`; a mesma foto não é conferida nem cobrada duas vezes. Ela vira a 5ª imagem do Seedream, com a ordem "usar só a roupa; ignorar pessoa, rosto e corpo da foto". Foto só com uma peça (ex.: só a calcinha) ganha a outra parte combinando, nunca sem roupa. Preço conferido na API: US$ 0,07125 por foto com roupa (sem roupa continua 0,06365). "Outra versão" mantém a roupa. Arquivos: `app/lib/roupas.js`, `app/lib/jpeg.js`, coluna `roupa_id` nos pedidos (o banco se ajusta sozinho). 36/36 testes (9 novos em `app/testes/roupas.test.js`). Falta: 1 foto real com roupa, só com "pode" do dono; app de verdade reaberto com o código novo em 02/12, com "pode" do dono (banco ajustado sozinho, 6 pedidos intactos, botão "Anexar roupa" na tela real no celular e no PC). Backup do banco antes da mudança: `app/dados/backup-antes-roupa-2026-12-02/`.
- 02/12: **foto de pessoa vestindo a roupa** (pedido do dono: "reconhecer se é foto da pessoa com a roupa ou só da roupa, encaixar real, sem parecer colado"). O leitor marca "foto com pessoa"; o cartão mostra o botão "Separar a roupa · US$ 0,041" (Seedream, 1 imagem 2k, preço da API, teto +30%, dois toques = uma cobrança). O motor tira a pessoa e devolve só a roupa (manequim invisível); o leitor confere de novo que não sobrou pessoa; a foto com a pessoa é apagada e a separada (`<id>-s.jpg`) vira a 5ª imagem. Assim nada do corpo de pessoa real vai para a Nicole. Texto do motor reforçado: roupa vestida de verdade (estica, dobra, sombra, mesma luz, cor e granulado da cena; nunca colada) e tecido sempre forrado. Leitor: renda forrada/bojo não conta como transparente. Leitor real conferido nas 3 fotos do dono (2 conjuntos de lingerie de renda: aceitos; conjunto lilás com pessoa: pede separar). 39/39 testes; tela conferida no celular e PC.
- 02/12: **"Foto dela" (trocar só a roupa)**, pedido do dono: "EU anexar a foto dela". Botão ao lado de "Anexar roupa": escolhe uma foto da Galeria/Conferir (ou o botão de cabide no visor) ou manda do celular. Foto do celular passa pelo leitor contra o rosto oficial (é a Nicole? só ela? adulta? vestida?) e só a aprovada fica em `app/dados/bases/`. O motor recebe 3 imagens: a foto dela, a roupa e o `1-rosto.jpg`, e muda SÓ a roupa (rosto, pose, lugar, luz e enquadramento iguais; formato da própria foto). Texto opcional só para ajuste na roupa. Preço conferido na API: US$ 0,05605 por foto. Arquivos: `app/lib/bases.js`, coluna `base_id` nos pedidos. 44/44 testes (5 novos em `app/testes/bases.test.js`); tela conferida no celular e PC no modo teste. Backup do banco: `app/dados/backup-antes-foto-dela-2026-12-02/`. App de verdade reaberto com o código novo em 02/12, com "pode" do dono (banco ajustado sozinho com `base_id`, 6 pedidos e 6 fotos intactos, botão "Foto dela" na tela real, também pelo Tailscale). Falta: 1 foto real (só com "pode").
- 02/12: o dono se irritou com a tela "PIN não criado" no celular ("deixa funcionando normal"). Agora, sem PIN criado, o celular entra direto pelo Tailscale; se um PIN for criado em Ajustes, volta a ser pedido. 44/44 testes; app real reaberto e entrada pelo endereço do Tailscale conferida (200).
- 02/12: **separar a roupa virou opcional** (o dono: a roupa separada saiu "totalmente diferente" da referência). A foto com pessoa vale direto: o motor recebe o aviso para copiar só a roupa (nunca rosto, cabelo, pele, tatuagem, corpo ou pose da pessoa). "Separar só a roupa (opcional) · US$ 0,041" continua no cartão; a foto original agora fica guardada e "Voltar à foto original" é grátis (separar de novo também, sem cobrar). Rota nova `POST /api/roupas/<id>/original`.
- 02/12: **texto de separar reescrito** a pedido do dono ("o texto tem que ser inteligente para remover apenas a roupa"). Causa achada: o texto antigo pedia "uma foto de loja nova" num formato fixo 3:4, então o gerador redesenhava a peça (as 3 separadas de hoje saíram num manequim de acrílico, em outra pose). Agora é uma edição: apaga só a pessoa, a roupa fica no mesmo lugar, tamanho, estampa e detalhes, no mesmo enquadramento da foto (sem formato fixo), com a descrição do leitor junto para ancorar peças e cores; só completa o que a mão/cabelo cobria; não inventa nem tira peça. O texto da foto com pessoa usada direto também ficou mais preciso (mesma estampa e escala, alças, ferragens, corte; nada da pessoa: rosto, cabelo, pele, tatuagem, maquiagem, unhas, joias, corpo, pose, fundo, luz). Backup do texto antigo em `.planning/2026-12-02-etapa-4-app/backup/roupas.antes-texto-separar.js`. 44/44 testes. AINDA NÃO comparado em foto: as originais das 3 separadas de hoje foram apagadas pelo código antigo, então a comparação é o dono anexar de novo a foto do conjunto lilás e separar (≈ US$ 0,041, só com "pode").
- 02/12: **toda espera mostra o andamento** (pedido do dono): conferir roupa, separar, conferir/preparar foto dela, entender pedido e enviar mostram uma barra, as etapas com ✓ e "N s · costuma levar uns X s" (depois do dobro do tempo: "demorando mais que o normal, ainda trabalhando"); a foto "revelando…" mostra há quanto tempo. 44/44 testes; tela conferida no celular (375) e PC (1366) no modo teste, sem erros. Backup do banco: `app/dados/backup-antes-andamento-2026-12-02/`. App de verdade reaberto com o código novo em 02/12, com "pode" do dono (PC e Tailscale respondem; 8 pedidos e 8 fotos intactos).
- 03/12: **documentação organizada e GitHub privado criado.** README da raiz como índice (hospedagem, como abrir, mapa das pastas, regras, o que fica fora do GitHub), `docs/COMO-USAR.md` (guia do dono), `docs/ARQUITETURA.md` (por dentro e onde mudar cada coisa), `docs/API.md` (todas as rotas), `app/README.md` atualizado (44 testes, celular por 4G). `.gitignore` na raiz deixa fora chave, `app/dados*`, `referencias/` (fotos e LoRA), `Studio/`, `.playwright-mcp/` e as prévias com fotos. Conferido antes de enviar: nenhuma chave nem email nos arquivos enviados.
