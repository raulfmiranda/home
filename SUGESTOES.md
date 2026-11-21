# Sugestões de melhoria (backlog)

Lista para avaliação futura. Restrição atual: manter o projeto **estritamente frontend** (site estático no GitHub Pages).
Levantada em 21/11/2026.

## 1. Correções urgentes

- [ ] **Exames com caminhos quebrados** — `exams/exams.html` carrega `auth.js` e `agenda.css`, mas eles só existem em `cal/`. A página abre sem a tela de senha e sem o CSS base. Corrigir para `../cal/auth.js` e `../cal/agenda.css` (ou mover para `shared/`).
- [ ] **Autenticação apenas visual** — em `cal/auth.js` a senha é `"s"` em texto puro, e `?s=s` na URL pula a tela. A URL do Apps Script está pública em `cal/agenda.js`, então qualquer pessoa consegue baixar o iCal (nomes de clientes, faturamento).
  - Comparar um hash SHA-256 (`crypto.subtle`) em vez do texto puro, e remover o atalho pela URL.
  - Validar um token no próprio **Apps Script** (o front envia o token). Continua sem backend próprio e é a única proteção real dos dados.
  - Adicionar `<meta name="robots" content="noindex">` na agenda e nos exames.

## 2. Organização do código

- [ ] Separar CSS e JS em arquivos próprios. `etc-eta`, `mcs`, `track` e `index` têm `<style>` e `<script>` grandes, com o tema retrô duplicado. Criar `shared/retro.css` e `shared/ui.js` (relógio, copiar para a área de transferência, aviso "Copiado!").
- [ ] Usar ES Modules (`<script type="module">`), sem build.
- [ ] Separar a lógica pura da interface: `getCreightonMidpoint`, `computeETA`, `scoreMucus`, `classifyMCS`, `findAvailableSlots`, `computeRevenue`.
- [ ] Criar testes para as regras clínicas (ETC: intervalo par/ímpar e escolha do dia par; MCS). Pode ser `tests.html` ou `node --test` rodando só localmente.
- [ ] Tirar a configuração do código: preços (R$ 220/230), horários permitidos e links num `config.js`/`config.json`.

## 3. Experiência de uso

- [ ] Salvar o estado no `localStorage` no ETC/ETA e no MCS (hoje tudo se perde ao recarregar).
- [ ] Transformar em PWA (`manifest.json` + service worker): funcionar offline e poder ser instalado no celular.
- [ ] Cache do iCal da agenda no `localStorage` e botão "Atualizar".
- [ ] `@media print` nos relatórios (ETC, MCS, exames).
- [ ] Navegação consistente de volta à Home em todas as ferramentas.

## 4. Acessibilidade e qualidade

- [ ] Trocar os `onmouseenter`/`onclick` escritos no HTML do `index.html` por `addEventListener`.
- [ ] Menu Iniciar: fechar com Esc e adicionar `aria-expanded`.
- [ ] Rever o contraste das fontes VT323/Share Tech Mono em tamanhos pequenos; respeitar `prefers-reduced-motion`.
- [ ] Google Fonts com `<link rel="preconnect">` em vez de `@import` no CSS, ou hospedar as fontes no repositório.
- [ ] `ical.js` vem do unpkg sem `integrity`: adicionar SRI ou ter uma cópia local.

## 5. Ferramentas de desenvolvimento

- [ ] Prettier e ESLint, e um GitHub Action com os testes e um verificador de links quebrados (ex.: `lychee`).
- [ ] Atualizar o README (agenda, exames, mural, formulários) e manter um `CHANGELOG`.

**Prioridade sugerida:** 1 → separação da lógica com testes → `localStorage` e PWA.
