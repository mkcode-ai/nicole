# Estúdio da Nicole

## Hospedagem
- Roda só neste notebook. Sem servidor, sem site, sem domínio.
- Endereço no notebook: http://127.0.0.1:17870 (de verdade, cobra no WaveSpeed) e http://127.0.0.1:17871 (modo de teste, não cobra nada).
- Pelo celular (Wi-Fi ou 4G), com o Tailscale ligado: http://100.111.52.28:17870 (ou :17871 no teste). Sem PIN criado, entra direto (o Tailscale já é a trava). Se criar um PIN no notebook (Histórico → Ajustes), o celular passa a pedir.
- Código: `C:\Users\mkcod\Documents\projetos\nicole\app`. GitHub (privado): https://github.com/mkcode-ai/nicole.
- Documentação completa: [../README.md](../README.md) (índice), [uso](../docs/COMO-USAR.md), [arquitetura](../docs/ARQUITETURA.md), [rotas](../docs/API.md).

## Como abrir
- Atalho "Nicole (teste)" na Área de Trabalho: abre em modo de teste (fotos de exemplo, nada cobrado). Ou dois cliques em `iniciar-teste.cmd`.
- Atalho "Nicole": abre de verdade (gera fotos pagas, sempre mostrando o preço antes). Ou dois cliques em `iniciar.cmd`.
- Para fechar: feche a janela preta.
- Sem janela (o celular continua entrando): `node servidor.js` dentro de `app/`.

## O que precisa
- Node 24 (sem nenhuma biblioteca para instalar).
- `config.local.json` com a chave do WaveSpeed: `{ "chave": "..." }`. Fica fora do git; nunca copiar a chave para outro arquivo.
- As fotos de referência em `../referencias/aprovadas/` (fora do git; num computador novo, copiar à mão).

## Onde ficam as coisas
- Fotos geradas: `dados/fotos/` (aprovadas também em `dados/fotos/aprovadas/`). No teste: `dados-teste/`.
- Roupas anexadas: `dados/roupas/` (original, separada e ficha). Fotos dela: `dados/bases/`.
- Banco (pedidos, decisões, gastos): `dados/nicole.db`.
- Referências da Nicole usadas na geração: `../referencias/aprovadas/` (só fotos vestidas).

## Testes
`npm test` — 44 testes, com um WaveSpeed falso (nunca cobra).
