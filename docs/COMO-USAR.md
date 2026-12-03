# Como usar o Estúdio da Nicole

Guia do dia a dia. Atualizado em 03/12/2026.

## 1. Abrir
- **No notebook:** atalho **"Nicole"** na Área de Trabalho. Abre sozinho em http://127.0.0.1:17870.
- **No celular (Wi-Fi ou 4G):** ligue o app **Tailscale** no celular e abra **http://100.111.52.28:17870**. Dica: "Adicionar à Tela de Início" no navegador vira um ícone de app.
- **Para treinar sem gastar:** atalho **"Nicole (teste)"** (porta 17871). As fotos são de exemplo e nada é cobrado.
- O notebook precisa estar ligado. Se ele reiniciar, abra de novo pelo atalho.
- Não pede senha. Se quiser senha no celular, crie um PIN de 6 números em **Histórico → Ajustes** (no notebook); a partir daí o celular pede o PIN e lembra por 30 dias.

## 2. As quatro abas (barra de baixo)
| Aba | Para quê |
|---|---|
| **Estúdio** | Fazer pedidos e gerar fotos |
| **Conferir** | Olhar as fotos novas e aprovar ou reprovar (o número vermelho mostra quantas esperam) |
| **Galeria** | As aprovadas |
| **Histórico** | Tudo o que foi pedido, por dia, com o gasto; e os **Ajustes** |

No topo aparece o gasto de **hoje** e do **mês**.

## 3. Pedir uma foto (aba Estúdio)
1. Escreva o pedido em português (ex.: "selfie no espelho da academia") ou toque numa sugestão. **Pedidos prontos** traz cenas já testadas.
2. Toque **Entender pedido**. O app mostra o que entendeu em etiquetas: **roupa**, **lugar**, **pose** e **+ detalhe**. Toque numa etiqueta para mudar.
3. Escolha **1, 2 ou 4 fotos**. Em "Formato · Ousadia · **mudar**" dá para trocar o formato (9:16, 4:5, 3:4, 1:1) e a ousadia.
4. Confira o **preço** e toque **Gerar**. A foto aparece "revelando…" com o tempo correndo e fica pronta em cerca de 1 minuto.

Rosto, corpo e cabelo vêm sempre das referências da Nicole: não precisa (nem adianta) descrevê-los.

### Ousadia
- **Comportada:** roupa do dia a dia.
- **Sensual** (padrão): roupas justas e curtas, biquíni e lingerie clássicos.
- **Ousada:** o mais ousado possível, sempre vestida.

Nudez, transparência e qualquer coisa com menor de idade são barradas antes de cobrar.

## 4. Escolher a roupa
- **Anexar roupa:** mande a foto de uma peça (do celular, arrastando ou colando). O app confere se é roupa e se pode ser usada; a Nicole veste exatamente essa roupa.
  - Foto **só da peça**: o melhor resultado.
  - Foto de **outra pessoa vestindo a roupa**: vale direto; o app usa só a roupa, nada da pessoa.
  - **Separar só a roupa (opcional · cerca de US$ 0,04):** tira a pessoa da foto e deixa só a roupa. Se sair diferente, **Voltar à foto original** (grátis). Separar de novo a mesma foto também não cobra.
  - Foto só com uma parte (ex.: só a parte de baixo): o app completa com a outra parte combinando e avisa "Ajustei: …".
- **Foto dela** (troca só a roupa): escolha uma foto da Nicole da Galeria/Conferir (ou o botão de cabide no visor) ou mande do celular. Rosto, pose, lugar e luz ficam iguais; só a roupa muda. Foto do celular passa por uma conferência: tem que ser a Nicole, sozinha e vestida.
  - Precisa ter uma **roupa anexada** junto. Não usa "Entender pedido": o texto vira só um ajuste extra, e o formato é o da própria foto.
- Tamanho mínimo: roupa com 200 px; foto dela com 400 px.

Enquanto o app trabalha (conferir roupa, separar, entender, enviar), aparece uma barra com as etapas e o tempo. Se passar do dobro do normal, ele avisa "demorando mais que o normal, ainda trabalhando".

## 5. Conferir (aprovar ou reprovar)
- **Aprovar:** a foto ganha um círculo vermelho e vai para a Galeria (e para a pasta `app/dados/fotos/aprovadas/`).
- **Reprovar:** marca um X e pede o motivo: rosto diferente, corpo diferente, mãos ou dedos errados, joias erradas, cômodo ou roupa errados, pele ou cara de IA, outro.
- **Desfazer** aparece logo depois de decidir.
- Ao abrir uma foto (visor em tela cheia):
  - **× Nicole** compara com as fotos de referência dela.
  - **× Aprovadas** compara com as fotos já aprovadas.
  - **Desaprovar**, **Salvar no celular**, **Desfazer reprovação**; zoom com dois dedos e deslize para a próxima.
  - Ícone de setas = **Outra versão**: gera de novo o mesmo pedido (mostra o preço antes).
  - Ícone de cabide = **Trocar a roupa desta foto**: usa a foto como "Foto dela".
  - Nos cartões do Conferir esses dois aparecem com o nome escrito.
- Foto que falhou mostra **Tentar de novo** (mostra o preço antes). O app nunca reenvia sozinho.

## 6. Preços (conferidos na API em 02/12/2026)
O app consulta o preço na hora e mostra antes de cada geração; os valores abaixo são só referência.

| O quê | Por foto |
|---|---|
| Foto normal | ≈ US$ 0,064 |
| Foto com roupa anexada | ≈ US$ 0,071 |
| Foto dela (trocar só a roupa) | ≈ US$ 0,056 |
| Separar a roupa (opcional) | ≈ US$ 0,041 |

- Se o preço subir qualquer valor entre a tela e o envio, o app não envia e mostra o preço novo para você confirmar.
- A tela mostra também o "no máximo" (preço + 30%), usado só como margem de segurança no saldo e no orçamento.
- Tocar duas vezes em Gerar não cobra duas vezes.
- **Orçamento do mês** (Histórico → Ajustes, padrão US$ 10): ao chegar perto de passar, o app pergunta antes de gerar (a conta usa o "no máximo"). 0 desliga o aviso.
- O **saldo do WaveSpeed** aparece em Ajustes; sem saldo, o app avisa antes de enviar.

## 7. Ajustes (aba Histórico → Ajustes)
Orçamento do mês · Formato padrão · Ousadia · Motor (o principal é o Seedream com as referências) · Saldo no WaveSpeed · PIN do celular.

## 8. Se algo der errado
| Problema | O que fazer |
|---|---|
| Celular não abre | Tailscale ligado no celular? Notebook ligado? Abra o atalho "Nicole" no notebook. |
| Foto ficou "falhou" | O app nunca reenvia sozinho. Veja o motivo no Histórico (filtro "Com erro") e peça de novo se quiser. |
| "O preço mudou" | Toque de novo para confirmar o preço novo. |
| Roupa separada saiu diferente | **Voltar à foto original** (grátis). |
