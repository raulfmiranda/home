# Creighton Tools 🌿

Ferramentas de apoio ao **Sistema Creighton** de monitoramento da fertilidade, hospedadas como página estática no **GitHub Pages**.
O projeto é **estritamente frontend**: HTML, CSS e JavaScript puro, sem build e sem servidor próprio.

## 🌐 Link de Acesso

👉 **[https://raulfmiranda.github.io/home/](https://raulfmiranda.github.io/home/)**

Cada push no `main` é publicado automaticamente pelo GitHub Pages (leva cerca de 1 minuto).

---

## 🎨 Tema

Todas as páginas usam o mesmo tema escuro, definido em `shared/theme.css`, com o estilo do [Mestre Xadrez](https://raulfmiranda.github.io/mestrexadrez/).
Cores e fontes são variáveis CSS no início do arquivo (`--tinta`, `--papel`, `--rosa`…); cada página só define o que é exclusivo dela.

---

## 📄 Páginas

### 🏠 Home (`index.html`)
Painel de cartões (e um menu Início) que dá acesso a todas as ferramentas.

### 📅 Calculadora ETC / ETA (`etc-eta.html`)
Ferramenta para calcular a **Estimativa do Tempo de Concepção (ETC)** e a **Estimativa do Tempo para o Parto (ETA)** com base no método Creighton.

**Como funciona:**
- O usuário informa o **Dia Pico** do ciclo
- Marca os dias em que ocorreram relações sexuais (de P−4 até P+3)
- A calculadora determina automaticamente o intervalo de concepção, o ETC (ponto médio do intervalo) e o ETA (ETC + 9 meses − 7 dias)
- Suporta múltiplos cálculos por ciclo e múltiplos ciclos por sessão
- Gera um **relatório exportável** em dois formatos de data: `DD/MM/AAAA` e `MM/DD`

**Regras do cálculo do ETC:**
- Relações apenas na fase pré-Pico: intervalo vai do primeiro ato até o **Dia Pico**
- Relações na fase pós-Pico ou cruzando o Pico: intervalo entre o primeiro e o último ato
- Intervalo com número ímpar de dias: ponto médio exato
- Intervalo com número par de dias: escolhe-se o candidato central cujo **número do dia no calendário seja par**

### 🧮 Calculadora MCS (`mcs.html`)
Calcula a pontuação **MCS** (muco) por ciclo, classifica o resultado e gera um relatório para copiar.

### 📈 Acompanhamento do Ciclo (`track.html`)
Gráfico do ciclo com adesivos, datas e anotações de muco.
O estado fica salvo no `#hash` da URL (link compartilhável), e é possível exportar/importar JSON, gerar imagem (html2canvas) e compartilhar pelo WhatsApp.

### 🗓️ Agenda CrMS (`cal/agenda.html`)
Agenda dos encontros, protegida por senha simples (`cal/auth.js`).
- Lê o iCal do Google Calendar por meio de um proxy no Google Apps Script (ver abaixo)
- Mostra o mês atual e o seguinte, detalhes de cada evento e uma tabela de faturamento
- Gera textos para o WhatsApp: boas-vindas, convite de inscrição no Encontro Introdutório (link em `INTRO_FORM_LINK`, em `cal/agenda.js`; o mesmo formulário está em `forms.html`), lembrete de encontro e sugestão de horários livres
- No lembrete, o pedido de fotos da planilha não é incluído quando o nome do evento começa com `(EI)` ou `(EI-26)`
- **Padrão dos títulos:** `(EI-26) Nome` e `(SS1-26) Nome` a `(SS8-26) Nome`. O número é o ano em que a cliente **iniciou** (ano do EI dela) e vale para todos os encontros dela, mesmo nos anos seguintes
- **Cancelados:** `(SS1-cancel) Nome` ou qualquer outro texto no lugar do ano (ex.: `(SS6-gravidez)`) não entra no faturamento
- **Preços:** ficam em `PRICES_BY_START_YEAR`, em `cal/agenda.js`, por ano de início; são usados no lembrete e no faturamento (as boas-vindas usam o ano mais recente). No reajuste anual, acrescentar uma linha. Sem o ano no título, o preço é estimado pela data do evento e a agenda mostra um aviso
- **Carregamento resiliente:** valida se a resposta é um iCal (`BEGIN:VCALENDAR`), tenta de novo até 3 vezes em falhas temporárias e tem o botão **🔄 Atualizar / Tentar novamente**, que mantém os dados anteriores na tela se a atualização falhar

### 📝 Exames (`exams/exams.html`)
Revisões OR e CR com correção automática, nota e relatório detalhado.

### 🎓 Mural de Certificados (`mural/mural-certificados.html`)
Mural com os certificados de participação em eventos (arquivos em `mural/docs/`).

### 📋 Formulários (`forms.html`)
Lista dos formulários do Google Forms (inscrição e avaliações), cada um com botões para **abrir**, **compartilhar pelo WhatsApp** (com mensagem pedindo o preenchimento) e **copiar o link**.
Títulos, descrições e mensagens ficam na constante `FORMS`, no início do script da página.

### 📦 Pedido de Material (`pedido.html`)
Auxílio para o pedido de adesivos pelo Google Forms.
- No topo, uma barra compacta com o link do formulário (abre sempre em nova aba; URL em `ORDER_FORM_URL`)
- Informa-se quantos **pacotes** se quer montar (começa em `DEFAULT_PACKS` = 10; os botões − e + mudam de `PACK_STEP` = 5 em 5, e dá para digitar qualquer número)
- Tabela com as colunas **Pedir → Adesivo → Por pacote** e o **total** de adesivos; cada número de "Pedir" é um botão que copia o valor ao ser tocado (funciona no celular, com alternativa para navegadores sem a API de clipboard). Há também **Copiar resumo**
- Composição de um pacote (constante `PACK`): 5 verde liso, 3 brancos com bebê, 2 vermelhos, 1 verde com bebê
- Os dados que se repetem no formulário (e-mail, nome, CPF/CNPJ, categoria e endereço de entrega: rua, número, complemento, bairro, cidade, UF, CEP) ficam salvos **só no `localStorage`** do aparelho (chave `pedido.dados`), nunca no repositório, com botões para copiar. É preciso salvar uma vez em cada navegador/aparelho
- Para testar o `localStorage` localmente, sirva a pasta por HTTP (ex.: `python -m http.server`); aberta como arquivo, a página pode não conseguir salvar

### 💰 Orçamento (`orcamento.html`)
Gera o orçamento de materiais (planilha e adesivos) para a cliente.
- Informa-se a quantidade de cada material; subtotais, total e a prévia da mensagem são atualizados na hora
- **Enviar pelo WhatsApp** abre a conversa com o número informado ou, sem número, deixa escolher o contato; há também **Copiar orçamento**
- Nome, número da cliente e observações são opcionais e **não ficam salvos**
- A mensagem inclui a **chave Pix** e o pedido do comprovante. A chave é digitada uma vez e fica **só no `localStorage`** do aparelho (chave `orcamento.pix`), nunca no repositório; sem ela, essa parte não é incluída
- **Alterar preços** salva os novos valores **só no `localStorage`** do aparelho (chave `orcamento.precos`), com botão para restaurar o padrão. Para mudar o preço padrão em todos os aparelhos, editar a constante `PRODUCTS` (valores em centavos); um preço já alterado no aparelho continua valendo até ser restaurado

### 🧾 Recibo (`recibo.html`)
Gera um recibo em A4, com prévia na hora e valor por extenso. É a versão web do antigo aplicativo desktop "Gerador de Recibos" (Electron).
- **Salvar PDF** abre a impressão do navegador (escolher **Salvar como PDF**); só a folha é impressa, e o nome sugerido do arquivo é `Recibo <número> <pagador>`
- Em branco, "Referente a" usa `DEFAULT_SERVICE` e a data é a de hoje; a cidade fica em `CITY`
- O valor por extenso (`moneyInWords`) é calculado na própria página, sem biblioteca, até R$ 999.999.999,99
- Nome, CPF/CNPJ e endereço do emitente ficam **só no `localStorage`** do aparelho (chave `recibo.emitente`), nunca no repositório. Os dados do pagador **não ficam salvos**

---

## ☁️ Proxy do iCal (Google Apps Script)

A agenda não acessa o Google Calendar diretamente: ela chama uma implantação do Apps Script (projeto **ProxyGoogleCalendar**), cuja URL está em `APPS_SCRIPT_URL`, em `cal/agenda.js`.

- Cópia de referência do código: [`apps-script/Codigo.gs`](apps-script/Codigo.gs)
- O endereço secreto do iCal **não** fica no código: é lido da propriedade de script `ICAL_URL`
- Só repassa um iCal válido, com uma nova tentativa, cache de 2 minutos e cópia de segurança de 6 horas; sem dados válidos, responde `ERROR: …`

**Para publicar uma alteração no script:** colar o código em `Código.gs` → **Implantar → Gerenciar implantações** → editar a implantação ativa "ProxyGoogleCalendar" → **Nova versão** → **Implantar**. Assim a URL continua a mesma.

---

## 🛠️ Tecnologias

| Tecnologia | Uso |
|---|---|
| HTML5 + CSS3 | Estrutura e estilo de todas as páginas |
| JavaScript (vanilla) | Lógica de cálculo e interação |
| [ical.js](https://github.com/kewisch/ical.js) 2.2.0 | Leitura do iCal na agenda |
| html2canvas 1.4.1 | Exportação de imagem no acompanhamento do ciclo |
| Google Apps Script | Proxy do iCal do Google Calendar |
| Google Fonts (Fraunces, Space Grotesk) | Tipografia dos títulos e dos textos |
| GitHub Pages | Hospedagem estática e gratuita |

---

## 📂 Estrutura do Repositório

```
index.html                  Home (painel de cartões)
etc-eta.html                Calculadora ETC / ETA
mcs.html                    Calculadora MCS
track.html                  Acompanhamento do ciclo
forms.html                  Formulários do Google Forms
pedido.html                 Pedido de material (cálculo de adesivos por pacote)
orcamento.html              Orçamento de materiais para enviar pelo WhatsApp
recibo.html                 Recibo em A4 com valor por extenso (PDF)
shared/theme.css            Tema único de todas as páginas (cores, fontes, botões, cartões, tabelas)
cal/                        Agenda CrMS (agenda.html, agenda.js, agenda.css, auth.js)
exams/                      Exames OR/CR (exams.html, exams.js, exams.css, imagens)
mural/                      Mural de certificados (página + docs/)
apps-script/Codigo.gs       Cópia de referência do proxy do iCal
SUGESTOES.md                Status atual e próximos passos
```

---

## 🧭 Status e próximos passos

Ver [`SUGESTOES.md`](SUGESTOES.md).
