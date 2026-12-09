# Passaporte VIP · backend na planilha (Google Apps Script)

A LP grava os cadastros na planilha da Grifo e gera o código e o QR do passaporte.
Esta pasta não é publicada no site (bloqueada no `.htaccess`).

## Instalar (uma vez)

1. Abra a planilha e vá em **Extensões > Apps Script**.
2. Apague o conteúdo do arquivo `Código.gs` e cole o conteúdo de `Code.gs` desta pasta. Salve.
3. No topo, escolha a função **setup** e clique em **Executar**.
   O Google pede autorização: escolha a conta, clique em **Avançado > Acessar (não seguro)** e depois em **Permitir**.
   É o aviso padrão para scripts próprios.
   Isso cria duas abas, **Cadastros** e **Lojas**, sem mexer nas outras.
4. Clique em **Implantar > Nova implantação**. Na engrenagem, escolha **App da Web** e preencha:
   - Executar como: **Eu**
   - Quem pode acessar: **Qualquer pessoa**
5. Clique em **Implantar** e copie a **URL do app da Web**, que termina em `/exec`.
6. Coloque essa URL em `js/vip.js`, na linha `var API = ...`, e publique o site.

## Aba de importação no Mobigestor

No editor, escolha a função **setupImportacao** e clique em **Executar** (uma vez). Ela cria a aba **Importação Mobigestor**
com os cadastros do momento (valores, sem fórmula: fórmulas gravadas pelo script davam #ERROR! na planilha em pt-BR).
Ao reabrir a planilha aparece o menu **Mobigestor > Atualizar aba de importação**: use antes de cada importação.
Depois: **Arquivo > Fazer download > .xlsx** (ou .csv).

## Depois de instalado

- **Aba Lojas:** tem o PIN de 6 dígitos de cada loja. Passe cada PIN só ao gerente da loja.
  Para trocar um PIN, edite a célula. O PIN novo vale na hora.
- **Aba Cadastros:** um passaporte por linha. A coluna Token fica oculta e não deve ser apagada.
- **Alterar o código:** vá em **Implantar > Gerenciar implantações**, clique no lápis, escolha
  **Versão: Nova versão** e depois **Implantar**. Assim a URL continua a mesma.
- **Datas:** o bloco `CFG` no início do código define as datas.
  O cadastro e a conferência na loja fecham às 00h de 20/12.
