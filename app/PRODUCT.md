# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack
delegated: servidor local em Node no notebook do dono + tela em HTML/CSS/JS, sem framework pesado, aberta no celular pelo Tailscale. Motivo: roda só no notebook, sem nuvem, mesmo jeito dos outros apps locais do dono (Baixador, painel do comboio). Escolha do Claude, não do dono.

## Users
Um único usuário: o dono do projeto, não técnico, que fala português do Brasil. Usa principalmente pelo celular, em qualquer lugar, com o notebook ligado em casa. Quer gerar fotos novas da Nicole sem precisar de ajuda e sem gastar à toa.

## Product Purpose
Gerar fotos novas da Nicole (personagem fictícia, adulta, 23 anos, influencer virtual criada por IA) em qualquer roupa, lugar e pose, sempre com o mesmo rosto e o mesmo corpo, com cara de foto amadora de celular. Sucesso: o dono gera 10 fotos seguidas pelo app sem ajuda e o corpo se mantém.

## Positioning
Não é um gerador genérico de imagens: é o estúdio de UMA personagem. A identidade dela (rosto fixo, corpo, cabelo, joias) já vem embutida; o dono só diz a roupa, o lugar e a pose. O app antigo (Nicole Studio) foi abandonado porque "não funcionava direito" e "as fotos saíam erradas".

## Operating Context
- Pedido em português, misto: o dono escreve do jeito dele e também toca em atalhos de roupa, lugar e pose; o app mostra o que entendeu antes do preço.
- Preço conferido na API e mostrado antes de cada geração; nada é gerado sem o dono confirmar.
- Depois de pronta, a foto é conferida (rosto, mãos, corpo, com zoom) e o dono aprova ou reprova, dizendo o motivo.
- Galeria das aprovadas e histórico de tudo (pedido, preço, motor usado, resultado).
- Gerador: API do WaveSpeed. O "motor" (jeito de manter a identidade) é trocável. Escolhido na etapa 3 (02/12/2026): Seedream 5.5 Edit com 4 fotos de referência anexadas, US$ 0,064 por foto, pronta em cerca de 1 minuto. O modelo treinado só da Nicole (LoRA) ficou de reserva.

## Capabilities and Constraints
- Rosto fixo: `referencias/aprovadas/1-rosto.jpg` (o rosto fino, escolhido pelo dono em 02/12/2026). Pacote de 7 fotos de corpo aprovado (etapa 2); o motor usa 4 delas, na receita da etapa 3 (`.planning/2026-12-02-etapa-3-motor/prompts.md`).
- O Seedream pode cobrar acima da estimativa (já cobrou 28% a mais uma vez): preço mostrado com teto.
- Só fotos vestidas em qualquer envio (biquíni e lingerie podem). Nunca criar ou ajustar a aparência a partir de foto de pessoa real.
- Qualquer pedido com alguém que pareça menor de idade é recusado; a personagem é sempre adulta.
- Chave do WaveSpeed só em arquivo local fora do controle de versão; nunca vai para a tela.
- Acesso pelo celular de fora de casa (Tailscale): o app precisa de proteção para só o dono usar.
- Um envio por geração; erro nunca repete sozinho (para não cobrar duas vezes).
- Sem semente no Seedream 5.5 Edit: o mesmo pedido sai diferente a cada vez.
- Vídeo fica para a etapa 5, a partir das fotos aprovadas no app.

## Evidence on Hand
- Pacote aprovado: `referencias/aprovadas/` (1-rosto a 8-tres-quartos); folha em `referencias/pacote-aprovado-2026-12-02.jpg`.
- Teste do motor (5 cenas, os dois motores lado a lado): `referencias/testes-etapa-3/comparacao-motor.jpg` e `comparacao-rostos.jpg`.
- Documento técnico do app antigo: `C:\Users\mkcod\Documents\WaveSpeed\Influencer\Nicole-Documento-Tecnico-2026-11-14.md` (texto padrão em inglês, preços, falhas).

## Product Principles
1. Funcionar sempre, antes de fazer muito: poucas funções, todas confiáveis, cada passo dizendo em português o que aconteceu.
2. Dinheiro à vista: preço antes, gasto do dia e do mês sempre visíveis, nada cobrado sem toque de confirmação.
3. A foto errada é o inimigo: conferir e reprovar tem de ser rápido no celular, e o motivo da reprovação fica guardado para melhorar o motor.
4. A identidade da Nicole não é opção da tela: vem fixa do motor, o dono não precisa pensar nela.
5. Celular primeiro, uma mão, em qualquer lugar.

## Accessibility & Inclusion
Usuário não técnico: textos curtos em português, sem jargão; botões grandes para uso com uma mão.
