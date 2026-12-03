# Nicole — influencer virtual criada por IA

## Hospedagem
- Roda só neste notebook. Sem servidor, sem site, sem domínio.
- Código e documentos novos: `C:\Users\mkcod\Documents\projetos\nicole`.
- Material antigo (só leitura, não apagar): `C:\Users\mkcod\Documents\WaveSpeed\Influencer` — Nicole Studio antigo, referências antigas, fotos geradas e o documento técnico de 14/11/2026 (`Nicole-Documento-Tecnico-2026-11-14.md`), que tem tudo o que já foi testado e o que deu errado. Ler a seção 8 dele antes de decidir algo sobre geração.
- Gerador de imagem: API do WaveSpeed (chave em `app/config.local.json`, fora do git; nunca copiar a chave para arquivo versionado).
- GitHub (privado): https://github.com/mkcode-ai/nicole, ramo `main`. Só código e documentos: `referencias/`, `app/dados*`, a chave e `Studio/` ficam fora (`.gitignore`). Commit e push só quando o dono pedir.
- Documentação: índice no `README.md` da raiz; `docs/COMO-USAR.md`, `docs/ARQUITETURA.md`, `docs/API.md`. Mudou o app: atualizar o documento que fala daquilo.

## Ler primeiro, em toda conversa
1. `docs/ESTADO.md` — onde o projeto está e o próximo passo.
2. `docs/ROTEIRO.md` — as etapas; cada etapa tem a sua conversa.
3. A pasta `.planning/` da etapa em andamento, se houver.

## Quem é a Nicole
- Personagem fictícia, adulta, 23 anos. Não é uma pessoa real.
- Nunca criar nem ajustar a aparência dela a partir de foto de pessoa real.
- Fotos com cara de celular amador, de influenciadora.

## Regras fixas
- Nenhuma geração paga sem o dono autorizar, dizendo antes quantas imagens e o preço conferido na API.
- Referências e qualquer conjunto de fotos enviado a um modelo (inclusive treino): só vestidas (biquíni e lingerie podem). Fotos sem roupa servem só para o dono conferir o corpo a olho; não entram em nenhum envio nem nesta pasta.
- Backup antes de trocar qualquer referência aprovada (`referencias/antigas/`).
- Toda foto conferida com zoom (rosto, mãos, corpo) antes de mostrar ao dono.
- Comparação justa: mudança no texto ou nas referências só vira padrão depois de comparada em fotos.

## Como trabalhar (uma etapa por conversa)
- Uma conversa por etapa do `docs/ROTEIRO.md`. Não misturar etapas.
- Ao terminar ou parar: atualizar `docs/ESTADO.md` (o que ficou pronto, o que falta, próximo passo) e rodar `/handoff`.
- Nunca retomar com "continue" uma conversa parada há mais de 1 h; abrir outra a partir do ESTADO.md.
