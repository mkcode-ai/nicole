# Descobertas — etapa 4 (app novo)

## O que o app antigo (Nicole Studio) fazia — doc técnico de 14/11, seções 2 a 8
- Servidor Node sem bibliotecas, tela única HTML, http://127.0.0.1:4310. Abas: Criar, Copiar foto, Vídeo, Galeria, Referências, Ajustes. Preço e progresso no topo.
- Monta texto em inglês em blocos fixos (abertura, quem ela é, roupa, complementos, cena, enquadramento, estilo, opcionais). Catálogo de 21 grupos e 46 looks.
- Anexa as 7 referências a cada pedido (Seedream 5.5 Edit, padrão 9:16 2k). Guarda endereço do envio por 12 h.
- Preço consultado com o pedido exato antes de gerar. Um envio só por geração; sem repetir sozinho.
- "Do seu jeito": IA de texto (qwen3-vl via WaveSpeed) encaixa pedido em português no texto.
- Roupa por foto e Copiar foto (imagem 8). Copiar foto decalca o corpo da outra pessoa.
- 94 testes, WaveSpeed de mentira para testar sem gastar.
- Segurança: só 127.0.0.1, chave nunca vai para a tela, confere origem e cabeçalho próprio.

## Por que falhou (ROTEIRO.md + seção 8)
- Feito antes da aparência estar fechada: corpo variava entre referências.
- Cômodo das referências vazava para as fotos novas.
- Copiar foto decalcava o corpo.
- Dependia de 7 fotos + texto longo; nunca testou LoRA.
- Conversa única e longa, decisões se perdiam.
- O dono disse só "o app atual foi um fracasso" — falta saber o que mais o incomodou NA TELA/USO.

## Preços de referência (14/11)
- Seedream 5.5, 7 refs, 2k: US$ 0,086/foto; cada imagem anexada ~US$ 0,008.
- Sem semente no Seedream 5.5 Edit.

## Respostas do dono (02/12, cartão de perguntas)
- O que fazia desistir do app antigo: "não funciona direito" + "fotos saíam erradas".
- Onde usar: celular em qualquer lugar (app roda no notebook, celular acessa pelo Tailscale, como o painel do comboio em 100.111.52.28).
- Como pedir: "um pouco de cada" (escrever + tocar em opções).
- Ele respondeu "continue" à pergunta aberta: prefere botões a perguntas abertas.

## Consequências para o desenho
- Confiabilidade acima de recursos: poucas funções, todas funcionando; cada passo mostra claramente o que aconteceu (enviado, gerando, pronto, erro com motivo em português).
- Foto errada é o problema central → conferência fácil no celular (zoom em rosto, mãos, corpo) e reprovação com motivo, que alimenta a etapa 3.
- Pedido misto: caixa de texto + atalhos tocáveis (roupa, lugar, pose) que preenchem/ajustam; o app mostra o que entendeu antes do preço.
- Acesso remoto pelo Tailscale: precisa de senha/PIN ou travar só para a rede do Tailscale (o antigo só escutava em 127.0.0.1).

## Direções visuais (impeccable, sorteio seed:541f4208af843749, modo operate, construção em código)
Minha lista (por ressonância): 1 folha de contato com lápis-cera; 2 polaroid revelando; 3 envelope de revelação de foto; 4 grade/stories do Instagram; 5 arara de provador com etiquetas de roupa; 6 cardápio de quiosque de praia; 7 revista teen.
Sorteada: nº 5, arara/etiqueta (direção A). Minha favorita: nº 1, folha de contato (B, "pick").
Desafiantes: app aconchegante de cartões = competitivo (C). Recusados, com o que doaram para A:
- mapa de orientação → identidade fixa é a camada de baixo que o pedido nunca edita;
- folha botânica → aprovadas comparadas sempre na mesma escala, para ver se o corpo mudou;
- fita cassete → orçamento do mês como capacidade fixa que enche;
- linha de emissão → estado pela forma da linha (tracejada = gerando, cheia = pronta);
- placa de aeroporto → no celular, só a próxima decisão em destaque.
Padrão da categoria (saída quieta): gerador de IA escuro com caixa de texto embaixo e grade de fotos.
Esqueleto comum (igual nas 3): Estúdio (pedido + preço + Gerar), Conferir, Galeria, Histórico; gasto do dia no topo.
Fotos usadas nos esboços: miniaturas em app/.impeccable/mocks/decision/img (todas vestidas, conferidas).

## Revisão 2 (02/12, depois das etapas 1 a 3)
- Motor escolhido: Seedream 5.5 Edit, 2k, 4 refs na ordem 1-rosto, 2-frente, 3-costas-sala, 8-tres-quartos; texto fixo + "New photo: <cena>" (receita em .planning/2026-12-02-etapa-3-motor/prompts.md). US$ 0,064/foto; já cobrou 28% acima uma vez → teto +30%.
- Desenho antigo dizia "anexar todas as aprovadas" e "não gera sem pacote de corpo" → obsoleto; trocado pela receita exata.
- Erro mais comum na etapa 3: joias (bracelete, pulseira vermelha) → motivo de reprovação próprio.
- App antigo já chamava o LLM do WaveSpeed (https://llm.wavespeed.ai/v1) e o preço por POST /model/price com model_id + input; enviava as referências ao WaveSpeed antes de anexar.
- Saldo US$ 3,64: cobre 1 foto de prova + as 10 do pronto (teto US$ 0,88).
