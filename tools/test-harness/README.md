# Simulador para testes locais

`server.js` roda o `backend/apps-script/Code.gs` de verdade, com a planilha simulada em memória.
Ele sobe dois servidores:
- `:8788/exec`: a API (equivale à URL do Apps Script);
- `:8080`: o site, com o `js/vip.js` apontando para a API local.

O estado da planilha é salvo em `state.json`, inclusive os PINs gerados na aba Lojas.

```bash
cd tools/test-harness
npm init -y && npm i playwright@1 && npx playwright install chromium
sudo npx playwright install-deps chromium   # só na primeira vez, no codespace
node server.js &          # sobe a API e o site
node e2e.js               # cadastro → passaporte → PIN → confirmar uso
```

Para testar o botão do WhatsApp sem mexer em `js/vip.js`, defina a configuração antes da página carregar:
`ctx.addInitScript(c => { window.PINAUTO_VIP_WHATSAPP = c }, {...})`.
Do mesmo jeito, `window.PINAUTO_VIP_API` troca a URL da API.
