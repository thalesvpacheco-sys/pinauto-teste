# Mega Feirão da Virada Pinauto · Passaporte VIP

Documento de contexto do projeto: estratégia, arquitetura, decisões, status e pendências.
Leia inteiro antes de mexer. Atualize as seções **Status** e **Pendências** ao fim de cada sessão de trabalho.

> Este repositório é **público** no GitHub. Não escreva aqui telefones ou e-mails de pessoas, PINs das lojas,
> dados de clientes nem nomes completos. Esses dados ficam na planilha ou com o usuário. Os telefones comerciais
> das lojas, que são públicos, ficam em `js/vip.js`.

## 1. A campanha

- **Cliente:** Grupo Pinauto, concessionárias Fiat em Goiás. A agência responsável é a Grifo (Thales, dev da Grifo, é quem opera este repositório).
- **Evento:** Mega Feirão da Virada, nos dias **17, 18 e 19 de dezembro de 2026**.
- **Benefício:** quem tem o Passaporte VIP e compra um **Fiat 0 km faturado de 17 a 19/12** ganha **R$ 500 em acessórios genuínos Fiat**, na mesma negociação, uma vez por passaporte.
- **Lojas** (ID usado no sistema → nome):
  - `goiania` → Pinauto Fiat Goiânia
  - `slmb` → Pinauto Fiat SLMB (São Luís de Montes Belos)
  - `porangatu` → Pinauto Porangatu
  - `uruacu` → Pinauto Fiat Uruaçu
  - `ceres` → Pinauto Fiat Ceres
- **Modelos do formulário:** Toro, Strada, Mobi, Argo, Fastback, Pulse, Outro e Ainda não decidi.

## 2. Fluxo da campanha (estratégia atual, definida em 09/12/2026)

```
Anúncio no Meta (Facebook/Instagram), campanha para o SITE, não formulário nativo do Meta
  → LP: pinauto.grifo.agency/mega-feirao-da-virada
  → cliente preenche o formulário (nome, WhatsApp, e-mail, modelo, loja)
  → passaporte na hora: /passaporte/?t=TOKEN (senha VIP-XXXXXX + QR Code)   → linha na planilha
  → botão "Falar com a loja no WhatsApp": abre o WhatsApp da loja ligado ao Mobigestor,
    com mensagem pronta contendo a senha e a TAG da loja
  → o cliente envia → o lead entra no Mobigestor (CRM da Pinauto, da Mobiauto) já marcado pela tag
  → na loja (17 a 19/12): o vendedor lê o QR → /validar/ → PIN da loja → "VÁLIDO" → no fechamento, "Confirmar uso"
```

**Por que assim:**
- **Formulário do Meta não serve:** ele não consegue devolver o código do passaporte ao cliente, e o código é o centro da campanha.
- **Integração por WhatsApp:** o suporte da Mobiauto confirmou que todo lead que chega pelo WhatsApp conectado ao Mobigestor entra sozinho no CRM. Qualquer `#tag` no texto marca o lead, e a tag é escolha nossa. Integração direta por API dependeria da aprovação do time de segurança da Mobiauto, sem prazo. Foi descartada para o feirão.
- **Garantia para quem não envia a mensagem:** o lead continua na planilha. A Mobiauto confirmou que dá para **importar planilha no Mobigestor com tag**. O vendedor também pode iniciar a conversa e adicionar a tag manualmente, fluxo que eles já conhecem.
- **Por que o PIN:** o passaporte é uma imagem que qualquer um copia. O PIN garante que só a loja dá baixa, que cada passaporte vale uma vez em todas as lojas, que dados pessoais só aparecem para a loja (LGPD) e que fica registrado qual loja e vendedor vendeu.

**Tags** (em `js/vip.js`):
- `#MEGAFEIRAOGOIANIA`
- `#MEGAFEIRAOSLMB`
- `#MEGAFEIRAOPORANGATU`
- `#MEGAFEIRAOURUACU`
- `#MEGAFEIRAOCERES`
- `#MEGAFEIRAO` para quem marcou "Ainda não decidi"

**Origem dos leads:** a LP grava UTMs, fbclid e gclid na planilha. Os anúncios devem usar `?utm_source=meta&utm_campaign=...`. A ideia de "um link por vendedor" (`utm_content`) foi **abandonada**, porque o anúncio leva direto à LP e o vendedor não manda link.

## 3. Arquitetura

O repositório **é a pasta pública do site**. Um push na branch `main` publica automaticamente em `pinauto.grifo.agency` (LiteSpeed). **Não existe código-fonte do Next.js**: o site é um export estático já compilado, feito por outra pessoa. Toda mudança é feita direto no HTML e JS compilados.

| Caminho | O que é |
|---|---|
| `mega-feirao-da-virada/index.html` + `index.txt` | LP (export do Next). O conteúdo existe **duas vezes**: o HTML renderizado e o payload React (RSC) dentro de `self.__next_f.push(...)` no HTML, mais o `index.txt`. Mudar texto exige mudar as duas versões, senão o React sobrescreve na hidratação. Linhas RSC do tipo `NN:T<hex>,` têm tamanho fixo: não mexa nelas. |
| `_next/static/chunks/app/page-f85799d4918d2845.js` | Bundle da LP. Foi **corrigido à mão**: o envio falso de demonstração virou `window.PinautoVIP.submit(...)`. Se alterar, **renomeie o arquivo** (novo hash) e atualize as referências na LP e no `index.txt`, porque `.js` tem cache de 30 dias. |
| `js/vip.js` | Cliente da API (URL do Apps Script) e **configuração do WhatsApp/tags**. Carregado com `?v=N`: ao alterar, **suba o `v`** em todas as páginas que o usam (LP, `/passaporte/`, `/validar/`). |
| `js/passaporte.js`, `passaporte/index.html` | Página do passaporte do cliente (cartão, QR, botões). |
| `js/validar.js`, `validar/index.html` | Página de conferência da loja (PIN, válido/usado, confirmar uso). |
| `js/qrcode.js` | Biblioteca qrcode-generator 2.0.4 (MIT). |
| `css/passaporte-card.css` | CSS do cartão, extraído do componente original. |
| `privacidade/index.html` | Política de privacidade básica, estática (sem CNPJ, pendente de dados da empresa). |
| `mega-feirao-da-virada/regulamento/index.html` | Regulamento, estático. Faturamento de 17 a 19/12. |
| `backend/apps-script/Code.gs` | Backend. **Não é servido** (bloqueado no `.htaccess`). Ver `LEIA-ME.md`. |
| `tools/test-harness/` | Simulador do Apps Script e testes de navegador. Ver o README dele. |

**Backend (Google Apps Script)** ligado à planilha "Mega Feirão da Virada - Pinauto (Grifo)", da conta da Grifo:
- **Aba Cadastros:** um passaporte por linha (dados, status Emitido/Usado, uso, UTMs). A coluna Token fica oculta.
- **Aba Lojas:** ID, nome e PIN de cada loja. Trocar o PIN na célula vale na hora.
- **API:**
  - `GET ?action=get&t=` → dados do passaporte
  - `GET ?action=check&t=|code=[&pin=]` → sem PIN, só diz se é válido; com PIN, dados completos
  - `POST {action:'create'}` → cadastro
  - `POST {action:'redeem'}` → confirma uso
- **Proteções:**
  - duplicidade por WhatsApp: mesmo WhatsApp com mesmo e-mail recupera o passaporte; com outro e-mail, bloqueia;
  - honeypot;
  - limite de 60 cadastros por minuto;
  - bloqueio após 20 PINs errados em 15 minutos;
  - texto que começaria como fórmula na planilha é escapado.
- **Prazos** em `CFG`: cadastro e conferência fecham às 00h de 20/12.
- **Alterar o backend:** colar o `Code.gs` no editor do Apps Script e ir em **Implantar > Gerenciar implantações > lápis > Nova versão**. A URL `/exec` não muda. Quem faz isso é o usuário, porque Claude não tem acesso ao Apps Script.

## 4. Decisões já tomadas (não reabrir sem o usuário)

- Planilha da Grifo como banco. Não há servidor próprio.
- Faturamento só de 17 a 19/12 (o regulamento tinha uma contradição com "24/12", corrigida).
- Política de privacidade básica, sem CNPJ, até a Pinauto mandar os dados.
- Faixa "AMBIENTE DE DEMONSTRAÇÃO" removida de todas as páginas.
- O Passaporte não exige CPF.
- Commits **só no nome do usuário, sem linha Co-Authored-By**.
- Chamar de **vendedor**, não de "corretor". Na página voltada ao cliente, o termo é "consultor".
- Mensagens que o usuário manda a terceiros: sem emojis ou ícones, curtas, em tópicos e continuando a conversa de onde ela parou.

## 5. Status (atualizado em 09/12/2026)

- **No ar** (commit `6055620`): LP gravando na planilha, passaporte com QR, `/validar/` com PIN, privacidade, regulamento corrigido. Testado no domínio real.
- **No ar desde 09/12/2026:** botão "Falar com a loja no WhatsApp" com as tags e os números das lojas em `js/vip.js` (`?v=3`). Uruaçu usa (62) 2398-1914, o número ativo no Mobigestor segundo a Mobiauto, confirmado pela Pinauto. Em 09/12 a Aline confirmou que os outros quatro números estão no Mobigestor. Os números são WhatsApp Business com menu de filas (Venda de novos, Agendamento etc.). Quem não escolheu loja vai para a matriz, em Goiânia. Teste real em 09/12 (Goiânia), **fluxo validado**: a mensagem com a tag chegou, o bot respondeu e o lead entrou no Mobigestor como proposta criada pelo bot, já com a tag `MEGAFEIRAOGOIANIA` (o Mobigestor tira o #), e foi distribuído a um vendedor. Confirmado pela Aline (Mobiauto). Departamento "Venda de novos" confirmado pela Pinauto.
- **Guia do vendedor:** Google Doc criado no Drive da Grifo. Ainda cita "link pessoal do vendedor" e "mensagem sugerida", que ficaram obsoletos com o novo fluxo. Precisa ser revisado.

## 6. Pendências

1. ~~Números de WhatsApp das lojas~~: configurados e confirmados no Mobigestor pela Mobiauto.
2. ~~Teste do fluxo WhatsApp → Mobigestor~~: feito em 09/12 em Goiânia; o lead entrou com a tag. As outras quatro lojas não foram testadas uma a uma.
3. **Importação no Mobigestor:** a Mobiauto pediu colunas separadas com nome, telefone, anotação, tags, canal e departamento. A função `setupImportacao()` do `Code.gs` cria a aba "Importação Mobigestor" com os valores de Cadastros (sem fórmula: fórmulas gravadas pelo script deram #ERROR! na planilha pt-BR, nas duas tentativas). Atualiza pelo menu "Mobigestor > Atualizar aba de importação" (onOpen). Verificado na planilha em 09/12/2026: as 6 colunas saem certas. A Mobiauto definiu: telefone sem 55 (DDD + número) e tag sem # na importação ("Mega Feirao Goiania" etc.); na mensagem do WhatsApp a tag continua com #. Departamento "Venda de novos" confirmado. **Atenção:** no teste, o lead do WhatsApp ficou com a tag `MEGAFEIRAOGOIANIA`, enquanto a importação usa "Mega Feirao Goiania". Se forem tags diferentes no Mobigestor, os leads do feirão ficam divididos em duas tags por loja. Decidir se a importação passa a usar o mesmo texto da mensagem, sem #.
4. Saber quem da Pinauto importa a planilha e liberar o acesso para essa pessoa.
5. Confirmar se o usuário já reimplantou o Apps Script com `REDEEM_CLOSES` de 20/12. A primeira implantação usava 25/12.
6. Apagar a linha de teste "TESTE Apagar" (VIP-VGCHKY) da aba Cadastros antes da campanha.
7. PINs: entregar a cada gerente pelo gestor da Grifo, um por loja, em particular.
8. Revisar o Guia do vendedor (item 5) para o fluxo atual: foco em conferência na loja e na tag no WhatsApp.
9. Opcional: aviso por e-mail ao gerente da loja a cada cadastro (`MailApp` no Apps Script). Precisa dos e-mails.
10. Opcional: completar a política de privacidade com razão social, CNPJ e contato quando a Pinauto mandar.
