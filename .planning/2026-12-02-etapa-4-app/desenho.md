# Desenho do app novo da Nicole (etapa 4)

Data: 02/12/2026. Estado: revisão 2, para aprovação do dono.
Produto (fatos confirmados): `app/PRODUCT.md`. Descobertas e respostas do dono: `findings.md` (nesta pasta).
Revisão 2 (02/12, fim do dia): alinhado com o fim das etapas 1, 2 e 3. Rosto oficial trocado pelo fino, pacote de 7 fotos aprovado e motor escolhido (Seedream 5.5 Edit com 4 referências, receita em `.planning/2026-12-02-etapa-3-motor/prompts.md`). O que mudou está marcado com "(rev. 2)".

## 1. Por que existe

O dono quer gerar fotos novas da Nicole (personagem fictícia, adulta, 23 anos) pelo celular, em qualquer lugar, sem ajuda e sem gastar à toa. O Nicole Studio antigo foi abandonado: nas palavras do dono, "não funciona direito" e "as fotos saíam erradas". O app novo é feito do zero, sem reaproveitar a tela antiga.

**Pronto da etapa 4 (do roteiro):** o dono gera 10 fotos seguidas pelo app sem precisar de ajuda e o corpo se mantém.
(rev. 2) Como o motor já está escolhido, esta conversa pode entregar o pronto inteiro, em três passos:
1. Construir e testar tudo com o motor de mentira (sem gastar).
2. Com o "pode" do dono, 1 foto real pelo app (≈ US$ 0,064, no máximo US$ 0,08), conferida com zoom.
3. O próprio dono faz as 10 fotos pelo celular (≈ US$ 0,64, no máximo US$ 0,80). O saldo hoje é US$ 3,64, então dá.

## 2. Objetivos, fora do escopo e o que seria fracasso

Objetivos
- Pedir em português, escrevendo e tocando em atalhos; o app mostra o que entendeu (roupa, lugar, pose) antes do preço.
- Preço conferido na API antes de cada geração; nada é cobrado sem um toque em "Gerar".
- Conferir cada foto com zoom e aprovar ou reprovar, guardando o motivo da reprovação.
- Galeria das aprovadas e histórico de tudo, com gasto do dia e do mês.
- Motor de geração trocável sem mexer na tela.
- Usar pelo celular de qualquer lugar (Tailscale), com proteção para só o dono entrar.

Fora do escopo (agora)
- Vídeo (etapa 5). "Copiar uma foto" de outra pessoa (decalcava o corpo; fica fora). "Roupa por foto de produto" (pode voltar depois, como motor extra).
- Escolher ou trocar referências pela tela (é trabalho das etapas 1 e 2, feito por conversa).
- Postar em rede social.

Seria fracasso, mesmo funcionando
- Qualquer cobrança sem o dono ver o preço e tocar em Gerar, ou cobrança em dobro.
- Erro mudo: botão que não responde, foto que some, estado "gerando" eterno sem explicação.
- Tela cheia de opções como o antigo (6 abas, 21 grupos, 46 looks).
- Chave do WaveSpeed aparecendo na tela, no celular ou em arquivo versionado.
- O app aberto para qualquer um da internet ou da rede.

## 3. Jeitos de construir que considerei

O dono falou de resultado, não de tecnologia; estas escolhas são minhas.

1. **Um programa só no notebook, com motores como peças trocáveis (escolhido).** Um servidor pequeno em Node no notebook serve a tela e fala com o WaveSpeed. Cada motor é um arquivo que segue o mesmo contrato (montar pedido, consultar preço, gerar, acompanhar). Trocar de motor é escolher outro na tela de ajustes. Simples, sem nuvem, mesmo jeito dos outros apps locais do dono.
2. **Tela na nuvem e notebook só como gerador.** Abre sem Tailscale, mas põe a chave e as fotos fora do notebook e exige hospedagem. Descartado: mais risco e custo sem ganho para um usuário só.
3. **Pedir as fotos ao Claude por conversa, sem app.** Zero construção, mas não cumpre "o dono gera sozinho" nem guarda galeria e histórico. Descartado.

## 4. Como funciona (decidido)

### 4.1 Telas
Barra fixa embaixo com quatro partes: **Estúdio**, **Conferir** (com contador de fotos esperando), **Galeria**, **Histórico**. No topo de todas: gasto de hoje e do mês. Ajustes ficam numa engrenagem dentro do Histórico.

**Estúdio** (tela de abertura)
1. Tira de filme no topo com as últimas fotos, numeradas como no rolo (nº 12, 13, 14…). Cada quadro mostra o estado: revelando, conferir, aprovada (círculo vermelho), reprovada (X vermelho), falhou.
2. Caixa de texto: o dono escreve do jeito dele ("biquíni vermelho na praia, de costas, fim de tarde").
3. Abaixo, o que o app entendeu, em etiquetas: **roupa**, **lugar**, **pose** (e, quando o pedido disser, quem tira a foto e enquadramento). Tocar numa etiqueta abre uma folha de baixo com sugestões prontas e as usadas recentemente; escolher troca só aquela parte. Também dá para começar só tocando, sem escrever.
4. Linha fixa: "Rosto, corpo e cabelo vêm fixos da Nicole".
5. Quantidade: 1, 2 ou 4 fotos.
6. Preço conferido agora (em US$, como o WaveSpeed cobra; sem conversão para reais) e o botão vermelho "Gerar 1 foto".

**Conferir** (o coração do app)
- Folha de contato com as fotos que esperam decisão, maiores, numeradas.
- Tocar abre a foto em tela cheia, com pinça e toque duplo para zoom, e dois atalhos: **comparar com a Nicole** (lado a lado com o rosto `1-rosto.jpg` e com a foto de corpo de mesma posição: de frente, de costas ou três quartos) e **comparar com aprovadas** (lado a lado, sempre na mesma escala, para ver se o corpo mudou). (rev. 2) A comparação com as referências funciona desde a primeira foto, antes de existir qualquer aprovada.
- **Aprovar**: um círculo de lápis vermelho é desenhado em volta da foto (o gesto marcante do app). **Reprovar**: um X vermelho e uma escolha rápida do motivo (rosto diferente, corpo diferente, mãos ou dedos errados, joias erradas, cômodo ou roupa errados, pele ou cara de IA, outro + texto livre opcional). (rev. 2) "Joias erradas" entrou porque foi o erro mais comum no teste da etapa 3.
- Decisão pode ser desfeita por alguns segundos (aviso "Desfazer").
- (rev. 2) **Outra versão**: ao lado de cada foto, um botão faz o mesmo pedido de novo. Como o modelo não tem semente, sai uma foto diferente. Mostra o preço e pede um toque, como o Gerar.

**Galeria**
- Aprovadas em grade de quadros numerados, mais novas primeiro. Tocar abre em tela cheia; botão "Salvar no celular" baixa o arquivo original.

**Histórico**
- Por dia: cada pedido com texto, nº de fotos, preço pago, motor usado, resultado de cada foto. Totais do dia e do mês. Filtro simples: todas, aprovadas, reprovadas, com erro.
- Engrenagem (Ajustes): motor ativo, orçamento do mês, formato (9:16 padrão; 4:5, 3:4, 1:1), trocar PIN, saldo atual do WaveSpeed. (rev. 2) Saiu a escolha de qualidade: a etapa 3 só provou o 2k, e menos opção é menos erro. Os formatos fora do 9:16 aparecem com o aviso "ainda não testado" até a primeira foto aprovada nele.

### 4.2 Pedido, preço e geração
- **Entender o pedido**: um intérprete transforma o texto em português nas partes (roupa, lugar, pose, extras) e no texto em inglês que o motor usa. O intérprete também é trocável. Padrão: modelo de texto do WaveSpeed (custo de fração de centavo por pedido, somado ao gasto do dia; o app antigo já usava esse caminho, então ele existe e funciona com a mesma chave); alternativa: a IA local do notebook, quando estiver ligada.
- (rev. 2) **Como a cena é escrita**: o intérprete escreve só a cena, em uma ou duas frases em inglês, no mesmo jeito das 5 cenas que passaram no teste da etapa 3: roupa com cor e detalhe, pose, lugar, luz, quem tira a foto e enquadramento. Ele nunca descreve rosto, corpo, cabelo nem joias: isso vem do texto fixo do motor. Pedido vago ganha o que falta com padrões de foto amadora (luz natural, foto tirada por amiga, corpo inteiro).
- **Bloqueios antes do preço**: pedido sem roupa ou de nudez é recusado ("o app só gera fotos vestidas; biquíni e lingerie podem"); qualquer menção a alguém que pareça menor de idade é recusada. O texto enviado ao modelo sempre afirma personagem fictícia, adulta, 23 anos.
- **Preço**: consultado na API com o pedido exato (modelo, quantidade de imagens anexadas, resolução, nº de fotos), de novo sempre que o pedido muda. Sem preço conferido, o botão Gerar fica desligado com o motivo escrito.
- (rev. 2) **Preço com teto**: na etapa 3 o Seedream já cobrou uma vez 28% acima da estimativa. A tela mostra o preço da API e, ao lado, "no máximo" com 30% a mais (US$ 0,064, no máximo US$ 0,08). O orçamento e o saldo são conferidos pelo valor máximo.
- **Orçamento**: se a geração passar do orçamento do mês, aparece um segundo toque de confirmação dizendo quanto passa.
- (rev. 2) **Saldo**: o app consulta o saldo do WaveSpeed antes de liberar o Gerar. Se o saldo não cobrir o valor máximo, o botão fica desligado com "saldo insuficiente: recarregue no WaveSpeed".
- **Gerar**: um toque, um envio. O botão trava na hora; o servidor recusa um segundo envio do mesmo pedido. Cada foto ganha número antes de sair, e o número da tarefa do WaveSpeed é gravado antes de esperar o resultado, para retomar o acompanhamento se o notebook reiniciar.
- **Nunca repetir sozinho.** Se falhar, a foto fica "falhou" com o motivo em português (saldo, filtro recusou, internet, tempo esgotado) e um botão "tentar de novo", que consulta preço novo e pede outro toque. Recusa do filtro mostra se foi cobrada.
- **Resultado**: a imagem é baixada para o notebook junto com tudo que a gerou (texto enviado, motor, referências usadas, preço, horário). A foto só some do disco se o dono apagar pela tela, e apagar vai para uma lixeira de 30 dias.

### 4.3 Motores trocáveis
Todo motor segue o mesmo contrato: recebe o pedido entendido e devolve (1) o pedido pronto para a API, (2) o preço, (3) a geração e (4) o acompanhamento até a foto. A tela não sabe qual motor está ativo além do nome.
- **Referências** (o motor principal, escolhido na etapa 3; rev. 2): segue a receita testada, sem improviso:
  - modelo `bytedance/seedream-v5.5/edit`, resolução 2k, jpeg, 1 foto por envio, formato do pedido;
  - exatamente 4 imagens anexadas, nesta ordem: `1-rosto.jpg`, `2-frente.jpg`, `3-costas-sala.jpg`, `8-tres-quartos.jpg` (todas vestidas, de `referencias/aprovadas/`);
  - texto = a parte fixa da etapa 3 (rosto, cabelo, corpo, joias, estilo amador) + "New photo: <cena do intérprete>".
  A receita fica num arquivo de configuração do motor (lista de imagens, ordem e texto fixo), não espalhada no código: se uma etapa futura trocar uma referência ou o texto, muda só esse arquivo. Se faltar uma das 4 imagens, o motor não gera e diz qual falta.
  As 4 imagens são enviadas ao WaveSpeed uma vez e os endereços são reaproveitados enquanto os arquivos não mudarem (menos espera por foto).
- **Modelo treinado (LoRA)** (rev. 2): fica como reserva, aparece em Ajustes como "reserva, desligado". Receita guardada para quando for ligado: `wavespeed-ai/z-image/turbo-lora`, palavra `nclvr`, sem descrever o corpo no texto, US$ 0,01 por foto; o rosto varia mais e a foto sai menor. Não é construído agora (precisaria publicar o arquivo do modelo no WaveSpeed e não foi o escolhido); o contrato deixa o lugar pronto.
- **De mentira** (para testes): devolve uma foto de exemplo depois de alguns segundos, sem custo; consegue simular erro, recusa e demora. Nunca aparece para o dono, só em modo de teste.
Cada foto guarda o motor e a versão da receita (impressão digital das imagens e do texto fixo), para comparar depois com as reprovações registradas.

### 4.4 Acesso e segurança
- O programa roda no notebook e só atende em dois endereços: o do próprio notebook e o do Tailscale. Ninguém da rede de casa ou da internet alcança.
- Entrada com PIN de 6 dígitos (guardado só como resumo criptográfico). Depois de entrar, o celular fica lembrado por 30 dias. Cinco erros seguidos travam por 15 minutos.
- Toda ação que muda algo exige o cabeçalho próprio do app e confere a origem, para outro site aberto no celular não conseguir gastar créditos.
- A chave do WaveSpeed fica num arquivo local fora do git e nunca vai para a tela. Fotos e histórico ficam numa pasta de dados fora do git.
- O app abre sozinho quando o notebook liga (tarefa do Windows, como a rádio do comboio) e tem atalho "Nicole" na Área de Trabalho. Criar essa tarefa só com o "pode" do dono.

### 4.5 Visual escolhido pelo dono: B, Folha de contato
Esboço aprovado: `app/.impeccable/mocks/decision/b-contato.html` (página para o dono: https://claude.ai/artifact/9AYJ7dyQAUZ4iFcH8ZYfCd).
- Fundo de filme preto, tira com furos de filme para as fotos recentes, números de quadro na cor laranja de borda de filme, marcas de lápis-cera vermelho para aprovar (círculo) e reprovar (X). O vermelho também é a cor das ações (Gerar).
- Letra Archivo (texto) e Archivo Narrow (números de quadro e rótulos).
- Gesto marcante: o círculo e o X desenhados à mão ao decidir; foto nova "revelando" do escuro enquanto carrega.
- Só tema escuro (decisão: o dono usa à noite e julga pele e corpo melhor em fundo neutro escuro).
- Celular primeiro (390 px); no computador a mesma tela, centralizada, com a folha de contato em mais colunas.
- Tudo com controles padrão (botões, abas, campos); o tema de filme entra só em cor, letra, densidade e no gesto.

### 4.6 Respostas às dúvidas do revisor (decisões minhas, marcadas)
- **Teste com dinheiro de verdade**: tudo é construído e testado com o motor de mentira. O motor de referências só faz uma chamada paga quando o dono der o "pode", com a quantidade e o preço ditos antes (regra do projeto). Depois, os três passos do pronto (seção 1).
- **Pacote de referências** (rev. 2, substitui a regra antiga de "anexar todas"): o motor usa só as 4 imagens da receita da etapa 3, na ordem dela. Anexar as 8 custaria mais e não foi testado. A impressão digital cobre as 4 imagens e o texto fixo.
- **Bloqueios de conteúdo**: duas camadas, e na dúvida bloqueia. (1) Lista local de palavras em português e inglês (nudez, sem roupa, menor, criança, adolescente, escola e parecidas), sempre ativa e sem custo. (2) O intérprete classifica o pedido. Se o intérprete estiver fora do ar ou responder algo estranho, o pedido não segue (sem tradução também não há geração). Trocar uma etiqueta à mão roda as duas camadas de novo.
- **Quantidade**: 2 ou 4 fotos são 2 ou 4 envios separados, cada um com seu número de quadro, saídos do mesmo toque. O preço mostrado é o total (e o por foto ao lado). A trava cobre o grupo inteiro; se uma falhar, só aquele quadro fica "falhou".
- **Cobrança em caso de falha e gasto**: o app grava o preço consultado no envio e confere depois com o histórico de cobranças do WaveSpeed. Gasto do dia e do mês mostram o valor conferido; enquanto não confere, aparece "a conferir". Para falha ou recusa, a tela diz "não cobrado" ou "cobrado" só depois de conferir; antes disso, "conferindo cobrança".
- **PIN**: no próprio notebook (endereço local) o app abre sem PIN, e é lá que o dono cria e troca o PIN. Pelo celular (Tailscale) o PIN é obrigatório. Esqueceu o PIN: abre no notebook e troca. Pelo Tailscale a conexão é http simples (o Tailscale já protege o caminho); a trava de origem e o cookie funcionam assim. Se o Tailscale ainda não estiver ligado quando o app abrir, o app atende só no notebook e tenta de novo a cada 30 segundos.
- **Sem conversão para reais** (tiraria uma dependência externa; o WaveSpeed cobra em dólar).
- **Telas vazias**: cada parte tem um estado vazio que diz o que vai aparecer ali e como começar (ex.: "Comparar com aprovadas" sem nenhuma aprovada diz isso e some o botão).
- **Banco SQLite**: o Node instalado (24.15) já traz o SQLite embutido; nada a instalar nem atualizar.

### 4.7 Onde fica cada coisa
- Código: `app/` (servidor, tela, motores, testes). Dados: `app/dados/` (fora do git). Configuração secreta: `app/config.local.json` (fora do git).
- Referências: lidas de `referencias/aprovadas/` (o app nunca escreve lá).
- (rev. 2) Fotos aprovadas: `app/dados/fotos/aprovadas/`, no tamanho original (1536×2730), com nome por data e número de quadro. É de lá que a etapa 5 (vídeo) vai partir.

## 5. Decisões que tomei e o dono pode corrigir
1. Programa local em Node, sem framework, dados em banco SQLite embutido no Node e fotos em pasta.
2. Intérprete do pedido pelo modelo de texto do WaveSpeed (fração de centavo por pedido, entra no gasto), com troca para a IA local.
3. Acesso pelo Tailscale com PIN de 6 dígitos e celular lembrado por 30 dias.
4. Fora agora: copiar foto de outra pessoa, roupa por foto, vídeo, trocar referências pela tela.
5. Orçamento do mês com segundo toque ao passar; valor inicial US$ 10 (o dono muda nos ajustes). Preço mostrado com teto de +30%; sem saldo, não gera.
6. Abrir sozinho com o Windows, só depois do "pode".
7. (rev. 2) Motor = a receita exata da etapa 3 (4 referências, texto fixo); o LoRA fica de reserva, sem construir agora.
8. No notebook o app abre sem PIN; no celular, com PIN.
9. (rev. 2) Sem escolha de qualidade (só 2k, o testado); botão "outra versão"; motivo "joias erradas".

## 6. O que fica para quem constrói
- Nomes de arquivos e organização interna do código; formato exato das tabelas.
- Lista curta de sugestões de roupa, lugar e pose (tirada do catálogo antigo, no máximo ~12 por grupo). (rev. 2) As 5 cenas da etapa 3 entram como sugestões prontas, porque já foram aprovadas.
- (rev. 2) Teste do intérprete: as 5 cenas da etapa 3, escritas em português simples, têm de virar cenas em inglês parecidas com as originais.
- Texto exato das mensagens de erro, seguindo: o que aconteceu + o que fazer, em português simples.
- Conferir na documentação atual do WaveSpeed: rota de preço, campos do Seedream 5.5 Edit e do modelo de texto.
- Testes: montador do texto, preço, trava de envio duplo, retomada após reinício, bloqueios de conteúdo, PIN; tela verificada em navegador sem janela, em celular e computador.
