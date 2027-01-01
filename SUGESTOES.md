# Status e próximos passos

Restrição atual: manter o projeto **estritamente frontend** (site estático no GitHub Pages).
Última atualização: 01/01/2027.

## ✅ Concluído

- **Tema único** em todas as páginas (`shared/theme.css`), no estilo do Mestre Xadrez, no lugar do visual retrô; agenda e exames ganharam link de volta à Home.
- **Agenda:** o lembrete de eventos que começam com `(EI)` não inclui mais o pedido de fotos da planilha.
- **Página de Formulários** (`forms.html`) com abrir, compartilhar pelo WhatsApp e copiar link; atalho na Home e no menu Início.
- **Agenda: erro "Cannot read properties of undefined (reading 'param')"** — causa: às vezes o Google devolve uma página HTML de erro (com status 200) no lugar do iCal, e o `ical.js` quebra ao lê-la. Solução:
  - a agenda valida a resposta (`BEGIN:VCALENDAR`), tenta de novo até 3 vezes (com limite de 20 s por tentativa) e tem o botão **Atualizar / Tentar novamente**;
  - o Apps Script (`apps-script/Codigo.gs`, versão 3 da implantação "ProxyGoogleCalendar") só repassa iCal válido, usa cache de 2 min e cópia de segurança de 6 h, e lê o endereço secreto da propriedade `ICAL_URL`;
  - a implantação extra "Claude 1" foi arquivada (só existe uma URL pública ativa).
- README atualizado com todas as páginas e o funcionamento do proxy.
- **Página de Pedido de Material** (`pedido.html`): pacotes → adesivos individuais e total (padrão 10 pacotes, − e + de 5 em 5), números de "Pedir" copiáveis com um toque, dados fixos e endereço de entrega salvos no `localStorage`, link do formulário numa barra no topo (nova aba); atalho na Home e no menu Início. _Ideia futura:_ gerar um link pré-preenchido do Google Forms (parâmetros `entry.*`) com os dados e as quantidades.
- **Página de Orçamento** (`orcamento.html`): quantidades, total, envio pelo WhatsApp com chave Pix e pedido do comprovante; preços alteráveis e chave Pix salvos só no `localStorage`; atalho na Home e no menu Início.
- **Página de Recibo** (`recibo.html`): versão web do Gerador de Recibos (Electron), com prévia em A4, valor por extenso e PDF pela impressão do navegador; dados do emitente salvos só no `localStorage`; atalho na Home e no menu Início.
- **Agenda: preços por ano de início** da cliente, lidos do título do evento (`(EI-26)`, `(SS1-26)`) e definidos só em `PRICES_BY_START_YEAR` (`cal/agenda.js`).
- **Calculadora MCS:** o **Resetar** agora limpa os códigos também no celular; os códigos continuam na tela ao girar o aparelho; soma 34 (média 5,7) é classificada como "Médio Limitado" na tela, igual ao relatório (antes aparecia "Indeterminado").

## 🔜 Próximos passos

### 1. Correções urgentes

- [ ] **Exames com caminhos quebrados** — `exams/exams.html` carrega `auth.js`, que só existe em `cal/`, e por isso a página abre sem a tela de senha. Corrigir para `../cal/auth.js` (ou mover para `shared/`). _O CSS base já foi resolvido com `shared/theme.css`._
- [ ] **Autenticação apenas visual** — em `cal/auth.js` a senha é `"s"` em texto puro, e `?s=s` na URL pula a tela. A URL do Apps Script é pública, então qualquer pessoa com o link consegue baixar o iCal completo (nomes de clientes, faturamento).
  - Validar um token no **Apps Script** (o front envia o token e o script recusa chamadas sem ele). Continua sem servidor próprio e é a única proteção real dos dados.
  - Comparar um hash SHA-256 (`crypto.subtle`) em vez da senha em texto puro, e remover o atalho pela URL.
  - Adicionar `<meta name="robots" content="noindex">` na agenda e nos exames.

### 2. Organização do código

- [ ] Separar o JS em arquivos próprios (o CSS comum já está em `shared/theme.css`). Criar `shared/ui.js` (relógio, copiar para a área de transferência, aviso "Copiado!").
- [ ] Usar ES Modules (`<script type="module">`), sem build.
- [ ] Separar a lógica pura da interface: `getCreightonMidpoint`, `computeETA`, `scoreMucus`, `classifyMCS`, `findAvailableSlots`, `computeRevenue`.
- [ ] Criar testes para as regras clínicas (ETC: intervalo par/ímpar e escolha do dia par; MCS). Pode ser `tests.html` ou `node --test` rodando só localmente.
- [ ] Tirar a configuração do código: horários permitidos e links num `config.js`/`config.json`.

### 3. Experiência de uso

- [ ] Salvar o estado no `localStorage` no ETC/ETA e no MCS (hoje tudo se perde ao recarregar).
- [ ] Transformar em PWA (`manifest.json` + service worker): funcionar offline e poder ser instalado no celular.
- [ ] Agenda: guardar o último iCal válido no `localStorage` para exibir na hora (atenção: dados de clientes ficariam no aparelho).
- [ ] `@media print` nos relatórios (ETC, MCS, exames).

### 4. Acessibilidade e qualidade

- [ ] Trocar os `onmouseenter`/`onclick` escritos no HTML do `index.html` por `addEventListener`.
- [ ] Menu Iniciar: fechar com Esc e adicionar `aria-expanded`.
- [ ] Hospedar as fontes no repositório em vez de usar o Google Fonts.
- [ ] `ical.js` vem do unpkg sem `integrity`: adicionar SRI ou ter uma cópia local.

### 5. Ferramentas de desenvolvimento

- [ ] Prettier e ESLint, e um GitHub Action com os testes e um verificador de links quebrados (ex.: `lychee`).
- [ ] Manter um `CHANGELOG`.

**Prioridade sugerida:** 1 → separação da lógica com testes → `localStorage` e PWA.
