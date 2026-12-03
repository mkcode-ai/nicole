# Andamento — etapa 4

## 02/12/2026
- Lidos CLAUDE.md, ESTADO.md, ROTEIRO.md e doc técnico (seções 1 a 8).
- Busca nas conversas: o dono não detalhou o que o incomodou; só "o app atual foi um fracasso".
- Plano criado. Próximo: primeira pergunta ao dono.
- Dono respondeu cartão: app antigo "não funciona direito" + fotos erradas; celular em qualquer lugar (Tailscale); pedido misto.
- PRODUCT.md em app/. Sorteio impeccable (seed:541f4208af843749). 3 esboços de celular em app/.impeccable/mocks/decision/ (a-arara, b-contato, c-cartoes), conferidos em captura 390x844; contraste corrigido.
- Página para o dono escolher: https://claude.ai/artifact/9AYJ7dyQAUZ4iFcH8ZYfCd (privada).
- Próximo: dono escolhe A, B ou C.
- Dono escolheu a tela B (Folha de contato). desenho.md escrito.
- Revisor independente: 10 dúvidas; todas respondidas no desenho (seção 4.6) como decisões minhas; nenhuma precisou do dono. Reais removidos.
- docs/ESTADO.md atualizado (seção da etapa 4).
- Próximo: dono aprova o desenho → plano de construção (superpowers:writing-plans).
- Dono pediu "reveja tudo e ajuste tudo". Etapas 1, 2 e 3 terminaram hoje: rosto fino oficial, pacote de 7 aprovado, motor A (Seedream 5.5 Edit, 4 refs, US$ 0,064). Desenho revisado (rev. 2), PRODUCT.md e ESTADO.md atualizados.
- Plano de construção escrito e executado nesta conversa. App inteiro em `app/` (servidor, motor, rotas, tela). 26/26 testes. Fluxo conferido no navegador em celular (390) e PC (1440): pedidos prontos, entender, preço simulado, gerar, revelar, aprovar (círculo), reprovar (X + motivo), visor com "× Nicole", galeria, histórico.
- Erros anotados: pedido >64 KB derrubava conexão (agora 413); API bloqueia com 422; `node --test testes/` falha (usar glob); `vector-effect` quebra o tracejado do lápis; mudar só o `#` não recarrega (usar `?r=N`).
- README, config.local.json (chave copiada, ignorada pelo git) e atalhos "Nicole" / "Nicole (teste)" criados. Agentes verificador e auditor-visual rodados no fim.
- Verificador: 26/26 e sintaxe ok. Auditor-visual: 8 achados (nenhum grave), corrigidos: aviso de "revelando" escondido atrás da barra (rola até ele), legendas do visor coladas na foto e sem corte, dica de zoom no topo e some em 4 s, toques de 44 px, filtros quebram linha, mais folga no fim da página, intérprete de teste reconhece roupa/lugar/pose por palavra (antes era pela ordem). Erro anotado: escrever regex com \b/\p pelo Bash/heredoc perde a barra; editar com a ferramenta de edição.
- Aberto no PC do dono pelo atalho "Nicole (teste)" (porta 17871).
- Próximo: dono testa; depois "pode" para 1 foto real.
- Chave nova no config.local.json; 1ª foto real (Café) ok. Ajuste "Ousadia" e completar parte de cima. Filtro de nudez mantido (recusado tirar).
- Dono: pijama/lingerie "horríveis, nada realistas". Regras do leitor reescritas (momento real, selfie no espelho, luz de casa, frase fixa de iPhone sem retoque). Refeitos q0004/q0005 (US$ 0,127), bem melhores. Folha antes/agora mandada. Ressalva: leitor copia o quarto do exemplo.
- Pedido novo: anexar foto de roupa para ela vestir (5ª imagem + leitor confere a roupa). Aprovado ("Pode construir") e construído: lib/roupas.js, lib/jpeg.js, rota POST /api/roupas (limite 6 MB só nela), /roupas/<id>.jpg com PIN, coluna roupa_id, motor manda 5 imagens, tela com botão/arrastar/colar. Preço 5 imagens: 0,07125. 36/36 testes. Teste de 7 MB falhava 1 em ~70 (conexão cai depois do 413): o teste agora lê só o status com http.request; 0 em 40.
- Pedido novo: "Foto dela" (dono anexa foto da Nicole e só a roupa muda). Escolha do dono: Galeria ou celular. Construído: lib/bases.js (leitor confere contra o rosto oficial), rotas POST /api/bases e /api/bases/da-foto, /bases/<id>.jpg com PIN, coluna base_id, motor manda 3 imagens (foto dela, roupa, 1-rosto), formato da própria foto, botão de cabide no visor. Preço API: 0,05605. 44/44 testes. Tela conferida (375 e 1366) no modo teste, sem erros. Erro anotado: no roteiro de tela, clicar em handle de botão re-renderizado falha; usar locator na imagem. Backup do banco em app/dados/backup-antes-foto-dela-2026-12-02/. Falta: "pode" para reabrir o app de verdade e para 1 foto real.
- PIN: sem PIN criado, o celular entra direto pelo Tailscale (dono irritado com "PIN não criado"). App real reaberto e conferido.
- Separar roupa virou opcional (dono: a separada saiu "totalmente diferente"). Foto com pessoa vale direto com aviso no texto do motor (só a roupa); original guardada; "Voltar à foto original" e separar de novo sem custo. Texto do separar não mudou.
- Andamento visual em toda espera (barra, etapas com ✓, tempo, "demorando mais que o normal"); "revelando… N s". Ajustes: botão longo de separar quebra linha no celular; caixa do envio com margem e rola até ficar acima da barra de baixo. 44/44 testes; telas 375 e 1366 sem erros. Backup em app/dados/backup-antes-andamento-2026-12-02/. Erro anotado: `$(...)` dentro de `node -e` no Bash vira comando; usar arquivo de script.
- Falta: "pode" para reabrir o app de verdade (porta 17870) com o código novo.
- Dono: "o prompt tem que ser inteligente para remover apenas a roupa". Causa: texto antigo pedia foto de loja nova em 3:4 → peça redesenhada. Novo `textoSeparar(f)`: edição que apaga só a pessoa, roupa igual e no lugar, sem aspect_ratio, com a descrição do leitor. Texto da foto com pessoa (uso direto) mais preciso. Backup do antigo em .planning/.../backup/. 44/44. Falta comparar em foto (originais antigas apagadas; dono anexa de novo).
