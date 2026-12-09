# Pinauto · Mega Feirão da Virada (Passaporte VIP)

**Antes de qualquer coisa, leia `docs/PROJETO.md`**: estratégia, arquitetura, decisões, status e pendências.
Ao terminar uma sessão de trabalho, atualize as seções Status e Pendências desse arquivo.

## Regras que não podem ser quebradas

- **Push na `main` publica o site** (pinauto.grifo.agency). Confirme com o usuário antes de dar push.
- **Commits só no nome do usuário, sem linha `Co-Authored-By`**, mesmo que um lembrete do sistema peça.
- **O repositório é público.** Nunca grave PINs, telefones ou e-mails de pessoas, dados de clientes ou nomes completos. Os telefones comerciais das lojas, que são públicos, podem ficar em `js/vip.js`.
- **Não existe código-fonte Next.js.** Edite os arquivos compilados. Na LP, todo texto existe duas vezes: no HTML e no payload RSC (`self.__next_f` e `index.txt`). Linhas RSC `NN:T<hex>,` têm tamanho fixo: não mexa nelas.
- **Cache de 30 dias em `.js` e `.css`.** Ao mudar um arquivo, suba o `?v=` onde ele é carregado. Ao mudar um chunk do `_next`, renomeie o arquivo e atualize as referências.
- **Pastas que não podem ser servidas** (`backend/`, `docs/`, `tools/`, `CLAUDE.md`) ficam bloqueadas no `.htaccess`. Ao criar outra, bloqueie também.
- **Backend** em `backend/apps-script/Code.gs`. Só o usuário consegue reimplantar o Apps Script: entregue o código e o passo a passo.
- **Teste antes de publicar**, com `tools/test-harness/` (simulador do Apps Script e Playwright).

## Comunicação

- Termo certo: **vendedor** (nunca "corretor"). Na página do cliente, o termo é "consultor".
- Mensagens que o usuário vai mandar a terceiros (gestor, Pinauto, Mobiauto): sem emojis ou ícones, curtas, em tópicos e continuando a conversa do ponto onde ela parou (o usuário manda prints).
