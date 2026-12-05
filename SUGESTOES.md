# Status e próximos passos

Restrição atual: manter o projeto **estritamente frontend** (site estático no GitHub Pages).
Última atualização: 05/12/2026.

## ✅ Concluído

- **Página de Formulários** (`forms.html`) com abrir, compartilhar pelo WhatsApp e copiar link; atalho na Home e no menu Início.
- **Agenda: erro "Cannot read properties of undefined (reading 'param')"** — causa: às vezes o Google devolve uma página HTML de erro (com status 200) no lugar do iCal, e o `ical.js` quebra ao lê-la. Solução:
  - a agenda valida a resposta (`BEGIN:VCALENDAR`), tenta de novo até 3 vezes (com limite de 20 s por tentativa) e tem o botão **Atualizar / Tentar novamente**;
  - o Apps Script (`apps-script/Codigo.gs`, versão 3 da implantação "ProxyGoogleCalendar") só repassa iCal válido, usa cache de 2 min e cópia de segurança de 6 h, e lê o endereço secreto da propriedade `ICAL_URL`;
  - a implantação extra "Claude 1" foi arquivada (só existe uma URL pública ativa).
- README atualizado com todas as páginas e o funcionamento do proxy.
- **Página de Pedido de Material** (`pedido.html`): pacotes → adesivos individuais e total (padrão 10 pacotes, − e + de 5 em 5), números de "Pedir" copiáveis com um toque, dados fixos e endereço de entrega salvos no `localStorage`, link do formulário numa barra no topo (nova aba); atalho na Home e no menu Início. _Ideia futura:_ gerar um link pré-preenchido do Google Forms (parâmetros `entry.*`) com os dados e as quantidades.

## 🔜 Próximos passos

### 1. Correções urgentes

- [ ] **Exames com caminhos quebrados** — `exams/exams.html` carrega `auth.js` e `agenda.css`, mas eles só existem em `cal/`. A página abre sem a tela de senha e sem o CSS base. Corrigir para `../cal/auth.js` e `../cal/agenda.css` (ou mover para `shared/`).
- [ ] **Autenticação apenas visual** — em `cal/auth.js` a senha é `"s"` em texto puro, e `?s=s` na URL pula a tela. A URL do Apps Script é pública, então qualquer pessoa com o link consegue baixar o iCal completo (nomes de clientes, faturamento).
  - Validar um token no **Apps Script** (o front envia o token e o script recusa chamadas sem ele). Continua sem servidor próprio e é a única proteção real dos dados.
  - Comparar um hash SHA-256 (`crypto.subtle`) em vez da senha em texto puro, e remover o atalho pela URL.
  - Adicionar `<meta name="robots" content="noindex">` na agenda e nos exames.

### 2. Organização do código

- [ ] Separar CSS e JS em arquivos próprios. `etc-eta`, `mcs`, `track`, `forms` e `index` têm `<style>` e `<script>` grandes, com o tema retrô duplicado. Criar `shared/retro.css` e `shared/ui.js` (relógio, copiar para a área de transferência, aviso "Copiado!").
- [ ] Usar ES Modules (`<script type="module">`), sem build.
- [ ] Separar a lógica pura da interface: `getCreightonMidpoint`, `computeETA`, `scoreMucus`, `classifyMCS`, `findAvailableSlots`, `computeRevenue`.
- [ ] Criar testes para as regras clínicas (ETC: intervalo par/ímpar e escolha do dia par; MCS). Pode ser `tests.html` ou `node --test` rodando só localmente.
- [ ] Tirar a configuração do código: preços (R$ 220/230), horários permitidos e links num `config.js`/`config.json`.

### 3. Experiência de uso

- [ ] Salvar o estado no `localStorage` no ETC/ETA e no MCS (hoje tudo se perde ao recarregar).
- [ ] Transformar em PWA (`manifest.json` + service worker): funcionar offline e poder ser instalado no celular.
- [ ] Agenda: guardar o último iCal válido no `localStorage` para exibir na hora (atenção: dados de clientes ficariam no aparelho).
- [ ] `@media print` nos relatórios (ETC, MCS, exames).
- [ ] Link de volta à Home na agenda e nos exames.

### 4. Acessibilidade e qualidade

- [ ] Trocar os `onmouseenter`/`onclick` escritos no HTML do `index.html` por `addEventListener`.
- [ ] Menu Iniciar: fechar com Esc e adicionar `aria-expanded`.
- [ ] Rever o contraste das fontes VT323/Share Tech Mono em tamanhos pequenos; respeitar `prefers-reduced-motion`.
- [ ] Google Fonts com `<link rel="preconnect">` em vez de `@import` no CSS, ou hospedar as fontes no repositório.
- [ ] `ical.js` vem do unpkg sem `integrity`: adicionar SRI ou ter uma cópia local.

### 5. Ferramentas de desenvolvimento

- [ ] Prettier e ESLint, e um GitHub Action com os testes e um verificador de links quebrados (ex.: `lychee`).
- [ ] Manter um `CHANGELOG`.

**Prioridade sugerida:** 1 → separação da lógica com testes → `localStorage` e PWA.
