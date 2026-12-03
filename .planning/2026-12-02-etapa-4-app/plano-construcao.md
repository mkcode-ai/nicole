# App da Nicole — plano de construção

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans (execução nativa nesta conversa; um revisor independente no fim). Passos com `- [ ]`.

**Goal:** construir em `app/` o estúdio da Nicole do desenho rev. 2: pedido em português → cena → preço com teto → gerar (1 envio por foto, sem duplicar) → conferir/aprovar/reprovar → galeria e histórico, pelo notebook e pelo celular (Tailscale + PIN).

**Architecture:** servidor Node sem bibliotecas (`node:http`, `node:sqlite`, `node:crypto`) que serve uma tela em HTML/CSS/JS puro. Lógica em módulos pequenos em `app/lib/`; motores atrás de um contrato único; banco SQLite em `app/dados/`. A tela consulta o servidor a cada 3 s enquanto houver foto revelando (o estado mora no servidor, nunca só no celular).

**Tech Stack:** Node 24.15 (`node:sqlite`, `node:test`, `fetch`), HTML/CSS/JS sem framework, fontes Archivo e Archivo Narrow servidas localmente.

**Spec:** `.planning/2026-12-02-etapa-4-app/desenho.md` (rev. 2). Receita do motor: `.planning/2026-12-02-etapa-3-motor/prompts.md`. Visual: `app/.impeccable/mocks/decision/b-contato.html`, `app/PRODUCT.md`.

## Global Constraints
- Sem commit e sem trocar de ramo (outra conversa usa a mesma pasta). Mexer só em `app/`, `.planning/2026-12-02-etapa-4-app/` e `docs/ESTADO.md`.
- Nenhuma chamada paga sem o "pode" do dono com quantidade e preço. Todos os testes usam o motor de mentira e um WaveSpeed de mentira local (`NICOLE_API=http://127.0.0.1:<porta>`).
- Chave do WaveSpeed só em `app/config.local.json` (fora do git, copiada uma vez do `config.json` do Nicole Studio antigo). Nunca em resposta da API do app, nunca na tela, nunca em log.
- Só fotos vestidas em qualquer envio; o motor só anexa as 4 imagens da receita: `1-rosto.jpg`, `2-frente.jpg`, `3-costas-sala.jpg`, `8-tres-quartos.jpg`, nessa ordem, de `referencias/aprovadas/`.
- Motor: `bytedance/seedream-v5.5/edit`, `resolution: "2k"`, `output_format: "jpeg"`, `aspect_ratio` do pedido, 1 foto por envio. Texto = parte fixa da etapa 3 + `" New photo: " + cena`.
- Teto de preço = preço da API × 1,30. Orçamento do mês padrão US$ 10. Saldo e orçamento conferidos pelo teto.
- Formatos: `9:16` (padrão), `4:5`, `3:4`, `1:1`. Sem escolha de qualidade.
- Porta 17870. Atende só em `127.0.0.1` e no IP do Tailscale (`tailscale ip -4`, hoje 100.111.52.28); refaz a tentativa no Tailscale a cada 30 s se não estiver no ar.
- PIN: 6 dígitos, guardado com `crypto.scrypt` + sal; celular lembrado 30 dias; 5 erros travam 15 min; no endereço local abre sem PIN e é lá que se cria/troca o PIN.
- Toda rota que muda algo exige o cabeçalho `X-Nicole: 1` e `Origin` igual ao host atendido.
- Todo texto da tela e de erro em português do Brasil, curto: o que aconteceu + o que fazer. Valores em US$ com vírgula (US$ 0,064).
- Visual B: fundo #121212, quadros laranja #f0a63a, vermelho lápis #d7262b, só tema escuro, celular primeiro (390 px), controles padrão.

## Review Focus
1. Toque duplo no Gerar, ou a internet do celular cai no meio do envio e a tela reenvia → o WaveSpeed recebe um envio só (chave de envio única por toque, recusada na segunda vez).
2. O notebook desliga com foto "revelando" → ao voltar, as fotos com número de tarefa retomam sozinhas; as que caíram antes de ganhar número ficam "falhou: envio interrompido, não sei se foi cobrado", sem reenviar.
3. O intérprete devolve texto quebrado, demora ou cai → o pedido para com mensagem clara, nada é enviado ao motor.
4. Pedido com nudez ou menor escrito de jeito torto ("sem nada", "novinha de uniforme escolar") → bloqueado antes do preço.
5. A tela aberta em duas abas/aparelhos → as duas mostram o mesmo estado e uma decisão numa aparece na outra.

---

### Task 0: Conferir a API do WaveSpeed (sem gastar)

**Files:** Create: `app/docs/api-wavespeed.md`

- [ ] Ler a documentação atual (Context7 ou site oficial) e confirmar: `POST /api/v3/model/price` (`{model_id, input}` → `discounted_price`/`price`), `POST /api/v3/bytedance/seedream-v5.5/edit` (campos `prompt, images, aspect_ratio, resolution, output_format`), `GET /api/v3/predictions/{id}/result`, `POST /api/v3/media/uploads`, `GET /api/v3/balance`, rota do histórico de cobranças (se existir) e o LLM `https://llm.wavespeed.ai/v1/chat/completions`.
- [ ] Chamadas grátis de verdade: `balance` e `model/price` com a receita (sem gerar). Anotar o formato exato das respostas no arquivo.
- [ ] Se não houver rota de cobranças: gasto = preço consultado, marcado "estimado", e a conferência por cobrança fica fora (anotar no desenho).

### Task 1: Base — configuração, banco e esqueleto do servidor

**Files:** Create: `app/package.json` (`"type":"commonjs"`, script `test: node --test testes/`), `app/.gitignore` (`dados/`, `config.local.json`), `app/lib/config.js`, `app/lib/banco.js`, `app/servidor.js`, `app/testes/banco.test.js`, `app/testes/ajuda.js` (sobe app e WaveSpeed de mentira em pasta temporária).

**Interfaces — Produces:**
- `lerConfig(): {chave, porta, pinHash, pinSal, dados, api, llm, modoTeste}`; env `NICOLE_DADOS`, `NICOLE_API`, `NICOLE_LLM`, `NICOLE_MODO=teste`.
- `abrirBanco(caminho): Banco` com tabelas:
  - `pedidos(id, criado_em, texto, partes_json, cena, formato, motor, qtd, preco_unit, preco_teto, chave_envio UNIQUE)`
  - `fotos(id, quadro UNIQUE, pedido_id, estado, tarefa_id, arquivo, motivo, motivo_texto, cobrado, preco, receita_versao, prompt, erro, criado_em, decidido_em, apagado_em)`; `estado ∈ enviando|revelando|conferir|aprovada|reprovada|falhou`; `apagado_em` = lixeira.
  - `custos_texto(id, criado_em, valor)`; `ajustes(chave PRIMARY KEY, valor)`; `sessoes(hash PRIMARY KEY, expira_em)`; `tentativas_pin(ip, falhas, travado_ate)`.
- `banco.proximoQuadro(): number` (máximo + 1, começa em 1).
- `banco.gasto(): {hoje, mes}` somando fotos com `cobrado != 0` e custos de texto, no fuso do notebook.

- [ ] Teste `banco cria tabelas e numera quadros 1,2,3 sem repetir`; teste `gasto soma só o dia e o mês atuais`.
- [ ] Rodar `node --test testes/` → falha; implementar; rodar → passa.
- [ ] `servidor.js` sobe, serve `publico/` com tipos certos e `Cache-Control: no-store` no HTML, responde `GET /api/estado` com `{gasto, saldo, contadorConferir, motor}`.

### Task 2: Acesso — endereços, PIN e proteção contra outro site

**Files:** Create: `app/lib/acesso.js`, `app/testes/acesso.test.js`.

**Interfaces — Produces:** `ehLocal(req): boolean` (socket 127.0.0.1 **e** Host `127.0.0.1:17870`/`localhost:17870`); `criarPin(pin)`, `conferirPin(pin, ip): {ok, travadoAte?}`, `novaSessao(): token`, `sessaoValida(cookie): boolean`; `exigirAcesso(req, res): boolean`; `exigirOrigem(req): boolean`.

- [ ] Testes: `local sem PIN entra`; `tailscale sem cookie recebe 401`; `PIN certo dá cookie HttpOnly SameSite=Strict de 30 dias`; `5 erros travam 15 min e o 6º certo é recusado`; `POST sem X-Nicole ou com Origin de outro site recebe 403`; `criar/trocar PIN pelo Tailscale recebe 403`; `PIN que não tem 6 dígitos é recusado`.
- [ ] Implementar; sessão guardada só como hash do token; comparação em tempo constante.
- [ ] `servidor.js` escuta em 127.0.0.1 e no IP do Tailscale (se `tailscale ip -4` responder), tentando de novo a cada 30 s.

### Task 3: Bloqueio de conteúdo

**Files:** Create: `app/lib/bloqueio.js`, `app/testes/bloqueio.test.js`.

**Interfaces — Produces:** `conferirTexto(texto): {ok: true} | {ok: false, motivo: 'nudez'|'menor'}`; mensagens fixas: nudez → "O app só gera fotos vestidas. Biquíni e lingerie podem."; menor → "A Nicole é adulta. Pedidos com qualquer coisa de menor de idade são recusados."

- [ ] Testes com casos que passam ("biquíni vermelho na praia", "lingerie preta no quarto", "pijama", "vestido de festa", "camisola de cetim") e que bloqueiam (nua, pelada, sem roupa, sem nada, topless, seios de fora, nude, naked; menor, criança, adolescente, novinha, colegial, uniforme escolar, 15 anos, teen, schoolgirl, loli). Sem acento e com maiúsculas também.
- [ ] Implementar com normalização (minúsculas, sem acento) e lista de palavras/expressões; na dúvida, bloqueia.

### Task 4: Intérprete (texto em português → partes + cena em inglês)

**Files:** Create: `app/lib/interprete.js`, `app/lib/sugestoes.js`, `app/testes/interprete.test.js`.

**Interfaces:**
- Consumes: `conferirTexto` (Task 3).
- Produces: `interpretar(texto, partesTravadas?): Promise<{partes:{roupa,lugar,pose,extras}, cena, classificacao:'ok'|'nudez'|'menor', custo}>`; `SUGESTOES = {roupa:[], lugar:[], pose:[]}` (até 12 cada, incluindo as 5 cenas da etapa 3 como pedidos prontos).

- [ ] Chamada ao LLM do WaveSpeed (modelo `qwen/qwen3-vl-235b-a22b-instruct`, temperatura 0.2, resposta só JSON) com instrução fixa: escrever só a cena em 1–2 frases em inglês, no estilo das 5 cenas da etapa 3 (roupa com cor e detalhe, pose, lugar, luz, quem tira a foto, enquadramento); nunca descrever rosto, corpo, cabelo, joias; completar o vago com padrões de foto amadora; classificar nudez/menor.
- [ ] Testes (com LLM de mentira): `JSON válido vira partes e cena`; `JSON quebrado → erro "Não entendi o pedido agora. Tente de novo."`; `classificacao nudez → bloqueado mesmo se a lista local passar`; `timeout de 30 s → erro, nada segue`; `cena que mencione body/breasts/face/hair é recusada e pedida de novo uma vez`; `trocar uma parte roda bloqueio e intérprete de novo`.
- [ ] Teste real só no fim (Task 9), com custo de fração de centavo, dentro do "pode".

### Task 5: Motores

**Files:** Create: `app/lib/wavespeed.js`, `app/lib/motores/index.js`, `app/lib/motores/referencias.js`, `app/lib/motores/referencias.json`, `app/lib/motores/mentira.js`, `app/testes/motores.test.js`, `app/testes/wavespeed-falso.js`.

**Interfaces — Produces:**
- `wavespeed.js`: `chamarApi(caminho, {metodo, corpo})`, `enviarArquivo(nome, bytes, tipo): url`, `saldo(): number`, `mensagemDaApi(status, corpo): string` (mesmas regras do app antigo: 401, 403, 429, saldo, filtro).
- Contrato de motor: `{id, nome, disponivel(): {ok, motivo?}, montar({cena, formato}): Promise<{entrada, prompt, versao}>, preco(montado): Promise<number>, enviar(montado): Promise<tarefaId>, acompanhar(tarefaId): Promise<{estado:'revelando'} | {estado:'pronta', url} | {estado:'falhou', erro}>}`.
- `motores/index.js`: `motorAtivo()`, `listarMotores()` (referências; LoRA "reserva, desligado"; mentira só com `NICOLE_MODO=teste`).

- [ ] `referencias.json`: `{modelo, resolucao:"2k", arquivo:"jpeg", imagens:["1-rosto.jpg","2-frente.jpg","3-costas-sala.jpg","8-tres-quartos.jpg"], textoFixo:"<parte fixa (a) da etapa 3, copiada ao pé da letra>"}`.
- [ ] Testes do motor de referências contra o WaveSpeed falso: `anexa exatamente as 4 imagens na ordem`; `prompt = textoFixo + " New photo: " + cena`; `faltando 8-tres-quartos.jpg → disponivel() diz qual falta`; `versao muda quando uma imagem ou o texto muda`; `uploads reaproveitados enquanto o arquivo não muda (12 h)`; `preço lê discounted_price`.
- [ ] Motor de mentira: devolve uma das fotos de `referencias/testes-etapa-3/a*.jpg` após 4 s; com a cena contendo `#erro`, `#filtro` ou `#demora` simula falha, recusa do filtro ou 90 s.

### Task 6: Geração — preço, trava, envio, acompanhamento e retomada

**Files:** Create: `app/lib/geracao.js`, `app/testes/geracao.test.js`.

**Interfaces:**
- Consumes: banco (T1), motores (T5), `saldo()` (T5).
- Produces:
  - `orcar({cena, formato, qtd}): {precoUnit, teto, total, totalTeto, passaOrcamento, faltaSaldo, motivoBloqueio?}`.
  - `gerar({chaveEnvio, texto, partes, cena, formato, qtd, confirmouOrcamento}): {quadros:number[]}`: recusa `chaveEnvio` repetida devolvendo os mesmos quadros; grava fotos `enviando` com número de quadro **antes** de enviar; grava `tarefa_id` e muda para `revelando` logo após o envio; cada foto é um envio separado.
  - `acompanharTodas()`: a cada 5 s, para fotos `revelando`; ao ficar pronta baixa a imagem para `dados/fotos/AAAA-MM-DD-q<quadro>.jpg`, guarda prompt, motor, versão, preço → `conferir`.
  - `retomar()` na partida: `revelando` com tarefa → volta a acompanhar; `enviando` sem tarefa → `falhou` com "Envio interrompido. Não sei se foi cobrado; confira o saldo antes de tentar de novo."
  - `outraVersao(fotoId, chaveEnvio)` = `gerar` com o mesmo pedido, `qtd: 1`.
- [ ] Testes: `mesma chave duas vezes = 1 envio`; `qtd 4 = 4 envios, 4 quadros, total = 4 × preço`; `teto = preço × 1,30`; `passa do orçamento sem confirmar → recusado com quanto passa`; `saldo menor que o teto → recusado "saldo insuficiente"`; `falha nunca reenvia`; `retomada após reinício` (fecha e reabre o banco); `filtro recusou → falhou, cobrado null ("conferindo cobrança")`.

### Task 7: Rotas da API do app

**Files:** Modify: `app/servidor.js`. Create: `app/lib/rotas.js`, `app/testes/rotas.test.js`.

**Interfaces — Produces (todas JSON; mudanças exigem T2):**
`GET /api/estado` · `POST /api/entender {texto, partes?}` · `POST /api/orcar {cena, formato, qtd}` · `POST /api/gerar {...}` · `GET /api/fotos?estado=` · `POST /api/fotos/:id/decidir {decisao:'aprovar'|'reprovar'|'desfazer', motivo?, texto?}` · `POST /api/fotos/:id/outra` · `POST /api/fotos/:id/apagar` (lixeira 30 dias; limpeza na partida) · `GET /api/historico?filtro=` · `GET/POST /api/ajustes` (motor, orçamento, formato padrão) · `POST /api/pin` (só local) · `POST /api/entrar {pin}` · `GET /fotos/:arquivo` (só nomes `^[\w-]+\.jpg$`, com acesso) · `GET /referencias/:nome` (só as 8 aprovadas, para comparar).
- Motivos de reprovação aceitos: `rosto`, `corpo`, `maos`, `joias`, `comodo_roupa`, `cara_ia`, `outro`.
- [ ] Testes ponta a ponta com motor de mentira: pedido → orçar → gerar → conferir → aprovar → aparece na galeria e no histórico; nenhuma resposta contém a chave (procurar a chave em todas as respostas); caminho com `..` recusado.

### Task 8: A tela (celular primeiro)

**Files:** Create: `app/publico/index.html`, `app/publico/estilo.css`, `app/publico/app.js`, `app/publico/fontes/*.woff2`, `app/publico/icone.png`, `app/publico/manifest.json`.

- [ ] Antes de escrever: `impeccable` (contexto + craft-floor) e o esboço `b-contato.html` como fonte de cor, letra e densidade.
- [ ] Telas: entrar com PIN; criar PIN (só no notebook); Estúdio (tira de filme, caixa de texto, etiquetas com folha de sugestões, linha fixa, 1/2/4, preço com "no máximo", botão Gerar com motivo quando desligado, segundo toque do orçamento); Conferir (folha de contato, tela cheia com pinça e toque duplo, comparar com a Nicole e com aprovadas na mesma escala, círculo e X desenhados, motivo, Desfazer por 6 s, Outra versão); Galeria (grade, tela cheia, "Salvar no celular"); Histórico (por dia, totais, filtro, engrenagem → Ajustes: motor, orçamento, formato com "ainda não testado", trocar PIN, saldo).
- [ ] Estados vazios, carregando, erro e "a internet caiu" em todas; o botão Gerar gera a `chaveEnvio` no toque e trava até a resposta; consulta a cada 3 s só enquanto houver foto revelando.
- [ ] Tamanhos de toque ≥ 44 px; campos com 16 px (sem zoom no iPhone); área segura do iPhone; `prefers-reduced-motion` desliga o desenho animado.

### Task 9: Abrir, verificar e entregar

**Files:** Create: `app/iniciar.cmd`, `app/README.md` (seção "Hospedagem" primeiro), `app/config.local.json` (fora do git, chave copiada do antigo).

- [ ] `node --test testes/` tudo passando.
- [ ] Agente `verificador` (testes, sintaxe) e agente `auditor-visual` (390×844 e 1440×900, motor de mentira, dados fictícios), corrigir e repetir até limpo.
- [ ] Revisor independente do diff inteiro (segurança: PIN, origem, chave, caminhos).
- [ ] Atalho "Nicole" na Área de Trabalho apontando para `iniciar.cmd` (abre o servidor e o navegador em http://127.0.0.1:17870).
- [ ] Abrir no PC do dono (ele pediu) com o motor de mentira para ele testar sem gastar.
- [ ] Depois, pedir o "pode" para 1 foto real (≈ US$ 0,064, no máximo US$ 0,08) + o intérprete (fração de centavo). Conferir com zoom antes de mostrar.
- [ ] Atualizar `docs/ESTADO.md`, `task_plan.md`, `progress.md`. Tarefa do Windows para abrir sozinho só com "pode".
