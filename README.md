# Nicole — influencer virtual criada por IA

## Hospedagem
- Roda só no notebook do dono. Não tem servidor, site nem domínio.
- **No notebook:** http://127.0.0.1:17870 (de verdade, cobra no WaveSpeed) · http://127.0.0.1:17871 (modo de teste, não cobra).
- **No celular, em qualquer lugar (Wi-Fi ou 4G):** http://100.111.52.28:17870, com o app Tailscale ligado no celular na mesma conta do notebook. O notebook precisa estar ligado e com internet.
- **Código:** `C:\Users\mkcod\Documents\projetos\nicole` (o app fica em `app/`).
- **GitHub (privado):** https://github.com/mkcode-ai/nicole. Só o código e os documentos: fotos, dados e a chave ficam fora (ver "O que não vai para o GitHub").

## O que é
A Nicole é uma personagem **fictícia, adulta, 23 anos**, com fotos geradas por IA no WaveSpeed, com cara de foto de celular de influenciadora. O projeto tem duas partes:

1. **A aparência fixa:** rosto e corpo definidos num pacote de fotos de referência aprovadas pelo dono (`referencias/aprovadas/`).
2. **O Estúdio (`app/`):** app de celular para pedir fotos em português, ver o preço antes, gerar, aprovar ou reprovar e guardar o histórico.

## Como abrir
| O quê | Como |
|---|---|
| App de verdade | Atalho **"Nicole"** na Área de Trabalho (ou `app/iniciar.cmd`) |
| App de teste (não cobra) | Atalho **"Nicole (teste)"** (ou `app/iniciar-teste.cmd`) |
| Fechar | Fechar a janela preta |
| Se o notebook reiniciar | O app desliga: abrir de novo pelo atalho |

Guia completo de uso: [docs/COMO-USAR.md](docs/COMO-USAR.md).

## Documentação
| Arquivo | Para quê |
|---|---|
| [docs/ESTADO.md](docs/ESTADO.md) | Onde o projeto está, o que falta e o histórico de cada mudança. **Ler primeiro.** |
| [docs/ROTEIRO.md](docs/ROTEIRO.md) | As 5 etapas (rosto, corpo, motor, app, vídeo); uma conversa por etapa. |
| [docs/COMO-USAR.md](docs/COMO-USAR.md) | Guia do app para o dono: telas, botões, preços. |
| [docs/ARQUITETURA.md](docs/ARQUITETURA.md) | Como o app funciona por dentro, onde mudar cada coisa. |
| [docs/API.md](docs/API.md) | Todas as rotas do app. |
| [app/README.md](app/README.md) | Rodar, testar e configurar o app. |
| [app/docs/api-wavespeed.md](app/docs/api-wavespeed.md) | Notas da API do WaveSpeed. |
| [app/PRODUCT.md](app/PRODUCT.md) | Para quem é o app e o tom da tela. |
| `.planning/` | Planos, descobertas e andamento de cada etapa. |
| [CLAUDE.md](CLAUDE.md) | Regras para o Claude trabalhar no projeto. |

## Mapa das pastas
```
nicole/
├── app/                 Estúdio da Nicole (Node 24, sem bibliotecas)
│   ├── servidor.js      servidor e arquivos da tela
│   ├── lib/             regras do app (geração, roupa, foto dela, leitor, banco, acesso)
│   ├── publico/         a tela (HTML, CSS, JS, ícones)
│   ├── testes/          testes automáticos (motor de mentira, nunca cobra)
│   ├── dados/           fotos, roupas, banco (só no notebook)
│   └── config.local.json  chave do WaveSpeed (só no notebook)
├── referencias/         fotos da Nicole: aprovadas, antigas, testes e o modelo reserva (só no notebook)
├── docs/                estado, roteiro e documentação
└── .planning/           planos de cada etapa
```

## Regras fixas
- Nenhuma geração paga sem o dono autorizar, dizendo antes quantas imagens e o preço conferido na API. O app sempre mostra o preço antes de gerar.
- Tudo o que vai para um gerador é **vestido** (biquíni e lingerie podem). Nudez é barrada pelo próprio app antes de cobrar.
- Nunca criar nem ajustar a aparência da Nicole a partir de foto de pessoa real.
- Backup antes de trocar qualquer referência aprovada (`referencias/antigas/`).
- Mudança no texto do gerador ou nas referências só vira padrão depois de comparada em fotos.
- A chave do WaveSpeed nunca vai para arquivo versionado.

## O que não vai para o GitHub
Fica só no notebook (ver `.gitignore`): `app/config.local.json` (chave), `app/dados/` e `app/dados-teste/` (fotos, roupas, banco), `referencias/` (fotos e o modelo treinado de 85 MB; qualquer `*.safetensors`), `Studio/`, `.playwright-mcp/`, as prévias de tela com fotos (`app/.impeccable/mocks/` e `hook.cache.json`), `.env*` e `*.local.json`.

Para o app funcionar num computador novo é preciso copiar à mão `referencias/aprovadas/` e criar `app/config.local.json` (ver [app/README.md](app/README.md)).
