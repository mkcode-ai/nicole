# Task Plan: Nicole — Etapas 1 (rosto fixo) e 2 (corpo e pacote de referências)

## Goal
Provar que o rosto de `referencias/aprovadas/1-rosto.jpg` se mantém em 3 fotos novas (etapa 1) e montar o pacote de corpo vestido com o mesmo rosto: frente reta, costas, perfil, três quartos e busto com decote, fundo e roupa neutros, conferido lado a lado (etapa 2).

## Next Step
Nenhum nesta conversa: etapas 1 e 2 prontas. Próximo: conversa da etapa 3 (motor).

## Current Phase
Phase 5

## Phases

### Phase 1: Descoberta
- [x] Ler CLAUDE.md, ESTADO.md, ROTEIRO.md e a seção 8 do documento técnico
- [x] Ver o rosto fixo e as 7 candidatas (findings.md)
- [x] Conferir modelo, saldo e preço na API
- **Status:** complete

### Phase 2: Pedir ao dono (fotos que faltam + "pode" da etapa 1)
- [x] Pedir as 4 fotos de corpo: rosa de costas (quarto, porta rosa), lilás de costas (sala, sofá), lilás no espelho, preto no espelho
- [x] Pedir "pode" para 3 fotos, Seedream 5.5 Edit, 2 referências, 2k: US$ 0,048 cada = ~US$ 0,15
- **Status:** complete

### Phase 3: Etapa 1 — rosto em 3 fotos novas
- [x] Enviar 1-rosto.jpg + frente-cinza.webp ao WaveSpeed (só vestidas)
- [x] Gerar 3 fotos (café de dia / praia fim de tarde / rua à noite), textos em `prompts-etapa-1.md`
- [x] Salvar em `referencias/testes-etapa-1/`, conferir com zoom (rosto, mãos, corpo)
- [x] Montar folha lado a lado: rosto fixo x as 3; mostrar ao dono
- [x] Dono aprova → atualizar ESTADO.md e ROTEIRO.md (etapa 1 pronta)
- **Status:** complete

### Phase 4: Etapa 2 — pacote de corpo vestido
- [x] Olhar as 4 fotos novas e escolher o guia de corpo (hoje: conjunto cinza + rosa)
- [x] Foto-base: frente reta, corpo inteiro, 2 versões (refs: rosto + frente-cinza + costas-cinza + frente-conjunto-rosa; 4 refs 2k = US$ 0,064 cada) — pedir "pode"
- [x] Dono escolhe a foto-base (substituído: método de editar as fotos do dono)
- [x] A partir dela: costas retas, perfil, três quartos, busto com decote (2 versões cada = 8 fotos, ~US$ 0,51) — pedir "pode" (substituído: método de editar as fotos do dono)
- [x] Conferir com zoom e folha lado a lado (mesmo corpo em todas)
- [x] Dono aprova (02/12, "sim, ficaram") → copiadas para `referencias/aprovadas/` (2-frente, 3-costas-sala, 4-costas-quarto, 5-lateral-espelho, 6-busto; nada foi substituído)
- [x] Rosto oficial (fino, da 6-busto), perfil e três quartos de frente aprovados ("aprovo"); 2-frente trocada com backup em antigas/
- **Status:** complete

### Phase 5: Documentos
- [x] ESTADO.md e ROTEIRO.md atualizados em 02/12 (pacote 5 de 7)
- [x] Nota de passagem na pasta de notas compartilhadas
- **Status:** complete

## Decisions Made
| Decision | Rationale |
|----------|-----------|
| Modelo: Seedream 5.5 Edit, 2k, jpeg, 9:16 | Foi o que segurou o rosto (doc 8.1); GPT deu pele oleosa e recusa biquíni (8.5); Nano Banana piorou o rosto (8.6) |
| Etapa 1 com 2 refs: rosto + frente-cinza | Rosto manda; frente-cinza é a candidata de rosto mais parecido e dá as proporções do corpo. Mais refs = mais chance de vazar cômodo |
| Guia de corpo: conjunto cinza + rosa (mesmo cômodo) | É o conjunto mais coerente entre si e com o rosto fixo; perfil e espelho têm rosto/corpo diferentes |
| Etapa 2 começa por uma foto-base de frente | Doc 8.2: gerar sem foto de frente servindo de guia deformou quadril e cintura; doc 12: tudo sai de uma foto-base |
| Pacote: fundo liso claro, luz suave de frente, mesma roupa lisa justa com decote em V | Pedido da tarefa e ROTEIRO; evita vazar cômodo e roupa (doc 8.3) |
| Texto em inglês, afirmativo, < 600 palavras | Doc 8.2 e guia do Seedream |
| 02/12: rosto oficial = o fino da 6-busto.jpg (escolha do dono); 1-rosto.jpg trocado, antigo em antigas/ | Aparece em 4 das 5 fotos aprovadas; o redondo foi rejeitado |
| 02/12: pacote sai das fotos do dono, editando só o fundo (1 foto por pedido, mesma proporção) | Dono: "tudo [corpo e rosto] longe, use as que eu mandei como referência". Rosto do pacote = o das fotos dele; 1-rosto.jpg não é trocado sem aprovação |

## Errors Encountered
| Error | Resolution |
|-------|------------|
| Etapa 1: corpo saiu magro/atlético (praia) com 1 ref de corpo + texto | Dono mandou fotos "corpo precisa ser assim"; reforçado texto e 3 refs de corpo |
| Foto-base A e B (frente reta, fundo liso, 4 refs + texto): dono "nenhuma das duas, nada a ver" | NÃO repetir "gerar o corpo do zero de frente reta". Diagnóstico: o modelo puxa para um corpo médio, a pose reta de catálogo achata as curvas, busto menor, rosto mais redondo e sem maquiagem. Mudar de método: editar as fotos dele (trocar só rosto/fundo) em vez de recriar o corpo |
