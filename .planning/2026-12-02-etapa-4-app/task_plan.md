# Task Plan: Etapa 4 da Nicole — app novo, recriado do zero

## Goal
Desenho do app novo aprovado pelo dono e plano de construção escrito; construir aqui se ele aprovar.

## Next Step
Dono aprova desenho.md; depois escrever o plano de construção.

## Current Phase
Phase 3

## Phases

### Phase 1: Entender o que o dono quer
- [x] Ler CLAUDE.md, ESTADO.md, ROTEIRO.md e seções 2 a 8 do documento técnico
- [x] Perguntar o que mais incomodou no app antigo (uma pergunta por vez)
- [x] Anotar respostas em findings.md
- **Status:** complete

### Phase 2: Direções de tela
- [x] Mostrar 2 ou 3 direções de tela (celular primeiro), com /impeccable shape
- [x] Dono escolhe uma (B, Folha de contato)
- **Status:** complete

### Phase 3: Desenho escrito
- [x] Escrever o desenho (desenho.md nesta pasta), com motor trocável
- [x] Revisão por um "construtor" independente
- [ ] Dono aprova o desenho
- **Status:** in_progress

### Phase 4: Plano de construção
- [ ] Plano passo a passo (superpowers:writing-plans)
- [ ] Atualizar docs/ESTADO.md
- **Status:** pending

### Phase 5: Construção (só se o dono aprovar)
- [ ] Construir em app/ com motor de mentira (sem gastar)
- [ ] 1 foto real com "pode" (≈ US$ 0,064, teto 0,08)
- [ ] Dono faz 10 fotos pelo celular (pronto do roteiro)
- [ ] Verificar (verificador + auditor-visual, celular e computador)
- **Status:** pending

## Restrições
- Mexer só em `app/`, nesta pasta de plano e em `docs/ESTADO.md`. Sem commit, sem trocar de ramo.
- Nenhuma geração paga sem preço aprovado. Só fotos vestidas em qualquer envio.
- Chave do WaveSpeed nunca em arquivo versionado (está no config.json do Nicole Studio antigo).
- Rosto fixo: `referencias/aprovadas/1-rosto.jpg`.
- Motor trocável: a etapa 3 decide entre anexar referências e LoRA.
- `.planning/.active_plan` pertence à outra conversa (etapa 1-2): não mudar.

## Decisions Made
| Decision | Rationale |
|----------|-----------|
| Visual B, Folha de contato | Escolha do dono em 02/12 (cartão) |
| Programa local Node + SQLite embutido, motores trocáveis | Um usuário, sem nuvem; padrão dos apps locais do dono |
| Acesso por Tailscale + PIN | Dono quer usar o celular em qualquer lugar |
| Motor = receita exata da etapa 3; LoRA de reserva | Etapa 3 escolheu o A em 02/12 |

## Errors Encountered
| Error | Resolution |
|-------|------------|
| init-session.sh trocou o `.active_plan` da outra conversa | Devolvido para `2026-12-02-etapa-1-2-rosto-corpo` |
