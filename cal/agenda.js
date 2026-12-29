// ==========================================================
// CONFIGURACAO
// ==========================================================
const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbyA1WRqg2FFlSSDaFgVVp5zJPlbojTj8E0Hra8PAnZWAYMZEjCHcn_-FARTXqLvYk21/exec";

const WEEKDAY_LABELS = ["dom", "seg", "ter", "qua", "qui", "sex", "sab"];
const MONTH_LABELS = [
  "janeiro", "fevereiro", "marco", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"
];
const MONTHS_FULL = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"
];
const WEEKDAYS_FULL = [
  "domingo", "segunda-feira", "terça-feira", "quarta-feira",
  "quinta-feira", "sexta-feira", "sábado"
];
const INTRO_FORM_LINK = "https://docs.google.com/forms/d/e/1FAIpQLSdn0dwysysDQeHONBcydd139MHc6tNcDkGYgDv6mvyDC1HyRw/viewform";
const SUBSCRIBE_FORM_LINK = "https://docs.google.com/forms/d/e/1FAIpQLScCJZckTJpowlCPlCNT74XNwXRSbGeNgZBiES9xEO0RvrItJg/viewform?usp=sharing&ouid=103560756861124673676";
const SESSION_PATTERN = /(?<![\p{L}\p{N}])(?:SS[1-9]|EI)(?![\p{L}\p{N}])/iu;

// Titulo de encontro valido: "(EI-26) Nome", "(SS1-26) Nome" (ou sem o ano: "(EI) Nome").
// Titulos como "(SS1-cancel)" ou "(SS6-gravidez)" nao casam: nao foram pagos.
const SESSION_TITLE_PATTERN = /^\s*\(\s*(EI|SS[1-8])\s*(?:-\s*(\d{2})\s*)?\)/i;

// Precos (R$) pelo ano em que a cliente INICIOU (ano do EI dela), valido para todos os encontros dela.
// No reajuste anual, basta acrescentar uma linha com o novo ano.
const PRICES_BY_START_YEAR = {
  2025: { ei: 330, ss: 220 },
  2026: { ei: 340, ss: 230 },
  2027: { ei: 350, ss: 240 }
};

// Parametros de sugestao de horarios (Funcionalidade 3)
const SUGGEST_ALLOWED_WEEKDAYS = [1, 3, 5];
const SUGGEST_ALLOWED_START_HOURS = [10, 14, 16];
const SUGGEST_SLOT_DURATION_HOURS = 2;
const SUGGEST_COUNT = 3;
const SUGGEST_SEARCH_WINDOW_DAYS = 60;

const statusEl = document.getElementById("status");
const reloadBtn = document.getElementById("reload-btn");
const containerEl = document.getElementById("calendars-container");
const modalEl = document.getElementById("event-modal");
const modalTitleEl = document.getElementById("modal-title");
const modalDateEl = document.getElementById("modal-date");
const modalLocationEl = document.getElementById("modal-location");
const modalDescriptionEl = document.getElementById("modal-description");
const modalCloseBtn = document.getElementById("modal-close");
const welcomeWhatsappBtn = document.getElementById("welcome-whatsapp-btn");
const inviteWhatsappBtn = document.getElementById("invite-whatsapp-btn");
const modalReminderSection = document.getElementById("modal-reminder-section");
const modalPriceHint = document.getElementById("modal-price-hint");
const modalCopyReminderBtn = document.getElementById("modal-copy-reminder-btn");
const modalCopyFeedback = document.getElementById("modal-copy-feedback");
const suggestSlotsBtn = document.getElementById("suggest-slots-btn");
const menuToggleBtn = document.getElementById("menu-whatsapp-toggle");
const menuListEl = document.getElementById("menu-whatsapp-list");

let currentModalEvent = null;
let allLoadedEvents = [];

document.addEventListener("DOMContentLoaded", init);
modalCloseBtn.addEventListener("click", closeModal);
modalEl.addEventListener("click", (e) => {
  if (e.target === modalEl) closeModal();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeModal();
});
welcomeWhatsappBtn.addEventListener("click", handleCopyWelcomeText);
inviteWhatsappBtn.addEventListener("click", handleCopyInviteText);
modalCopyReminderBtn.addEventListener("click", handleCopyReminderText);
suggestSlotsBtn.addEventListener("click", handleCopySuggestedSlotsText);

// ==========================================================
// MENU DO TOPO (dropdown "Mensagens WhatsApp")
// ==========================================================
function setMenuOpen(open) {
  menuListEl.classList.toggle("hidden", !open);
  menuToggleBtn.setAttribute("aria-expanded", String(open));
}

menuToggleBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  setMenuOpen(menuListEl.classList.contains("hidden"));
});
document.addEventListener("click", (e) => {
  if (!menuListEl.contains(e.target)) setMenuOpen(false);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") setMenuOpen(false);
});
// Mantem o menu aberto ate o "Copiado!" (1,6 s) terminar
menuListEl.addEventListener("click", (e) => {
  if (e.target.closest(".menu-item")) setTimeout(() => setMenuOpen(false), 1700);
});

// ==========================================================
// CARREGAMENTO DA AGENDA (com validacao e novas tentativas)
// ==========================================================
// O Google as vezes devolve uma pagina HTML de erro (com status 200) no lugar
// do iCal. Por isso a resposta e validada antes do parse e, em caso de falha
// temporaria, a busca e repetida algumas vezes antes de mostrar o erro.
const FETCH_MAX_ATTEMPTS = 3;
const FETCH_RETRY_DELAYS_MS = [1000, 2000]; // espera antes da 2a e da 3a tentativa
const FETCH_TIMEOUT_MS = 20000;

let isLoading = false;
let hasLoadedOnce = false;

class TransientFetchError extends Error {}

reloadBtn.addEventListener("click", init);

async function init() {
  if (isLoading) return;
  isLoading = true;
  setLoadingState(true);
  setStatus(hasLoadedOnce ? "Atualizando agenda..." : "Carregando eventos...");

  try {
    const icsText = await fetchIcalWithRetry();
    const { events, skippedCount } = parseIcalEvents(icsText);
    allLoadedEvents = events;
    renderCalendars(events);
    // Funcionalidade 4: faturamento isolado em try/catch proprio
    try {
      renderRevenueSection(icsText);
    } catch (revErr) {
      console.error("Erro ao calcular faturamento:", revErr);
    }
    hasLoadedOnce = true;
    const loadedAt = formatTime(new Date());
    setStatus(skippedCount > 0
      ? `${events.length} evento(s) carregado(s) às ${loadedAt}. ${skippedCount} evento(s) ignorado(s) por erro de formatação.`
      : `${events.length} evento(s) carregado(s) às ${loadedAt}.`);
  } catch (err) {
    console.error(err);
    const reason = err instanceof TransientFetchError
      ? "o Google não respondeu corretamente. Aguarde alguns instantes e tente novamente."
      : err.message;
    setStatus(hasLoadedOnce
      ? `Não foi possível atualizar: ${reason} Exibindo os dados carregados anteriormente.`
      : `Não foi possível carregar a agenda: ${reason}`, true);
  } finally {
    isLoading = false;
    setLoadingState(false);
  }
}

function setStatus(text, isError = false) {
  statusEl.textContent = text;
  statusEl.classList.toggle("error", isError);
}

function setLoadingState(loading) {
  reloadBtn.disabled = loading;
  reloadBtn.textContent = loading
    ? "⏳ Carregando..."
    : statusEl.classList.contains("error") ? "🔄 Tentar novamente" : "🔄 Atualizar";
}

async function fetchIcalWithRetry() {
  let lastError;
  for (let attempt = 1; attempt <= FETCH_MAX_ATTEMPTS; attempt++) {
    try {
      return await fetchIcal();
    } catch (err) {
      lastError = err;
      console.warn(`Tentativa ${attempt}/${FETCH_MAX_ATTEMPTS} falhou:`, err.message);
      if (attempt < FETCH_MAX_ATTEMPTS) {
        setStatus(`O Google não respondeu corretamente. Tentando novamente (${attempt + 1}/${FETCH_MAX_ATTEMPTS})...`);
        await sleep(FETCH_RETRY_DELAYS_MS[attempt - 1]);
      }
    }
  }
  throw lastError;
}

async function fetchIcal() {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  let response;
  try {
    response = await fetch(APPS_SCRIPT_URL, { cache: "no-store", signal: controller.signal });
  } catch (err) {
    throw new TransientFetchError(err.name === "AbortError"
      ? "Tempo de resposta esgotado"
      : `Falha de rede: ${err.message}`);
  } finally {
    clearTimeout(timeoutId);
  }
  if (!response.ok) throw new TransientFetchError(`Falha na requisicao (status ${response.status})`);

  // Remove BOM/espacos iniciais e confere se o conteudo e realmente um iCal
  const text = (await response.text()).replace(/^﻿/, "").trimStart();
  if (!text.startsWith("BEGIN:VCALENDAR")) {
    throw new TransientFetchError(`Resposta inesperada (nao e iCal): ${text.slice(0, 80)}`);
  }
  return text;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Parsing do iCal com expansao de recorrencias (RRULE) na janela de 2 meses
function parseIcalEvents(icsText) {
  const jcalData = ICAL.parse(icsText);
  const comp = new ICAL.Component(jcalData);
  const vevents = comp.getAllSubcomponents("vevent");
  const { rangeStart, rangeEnd } = getVisibleRange();
  const rangeStartICAL = ICAL.Time.fromJSDate(rangeStart, false);
  const rangeEndICAL = ICAL.Time.fromJSDate(rangeEnd, false);
  const events = [];
  let skippedCount = 0;

  vevents.forEach((veventComp) => {
    try {
      const event = new ICAL.Event(veventComp);
      if (event.isRecurring()) {
        const duration = event.duration;
        const expand = new ICAL.RecurExpansion({
          component: veventComp,
          dtstart: veventComp.getFirstPropertyValue("dtstart")
        });
        let next;
        let safetyCounter = 0;
        while ((next = expand.next()) && safetyCounter < 2000) {
          safetyCounter++;
          if (next.compare(rangeEndICAL) > 0) break;
          if (next.compare(rangeStartICAL) < 0) continue;
          const occStart = next.clone();
          const occEnd = occStart.clone();
          occEnd.addDuration(duration);
          events.push(buildEventObject(event, occStart, occEnd));
        }
      } else {
        const start = event.startDate;
        const end = event.endDate;
        if (start.compare(rangeEndICAL) <= 0 && end.compare(rangeStartICAL) >= 0) {
          events.push(buildEventObject(event, start, end));
        }
      }
    } catch (err) {
      skippedCount++;
      console.warn("Evento ignorado por erro de parsing (formatação inválida no iCal):", err, veventComp);
    }
  });

  events.sort((a, b) => a.start - b.start);
  return { events, skippedCount };

  function buildEventObject(event, startICAL, endICAL) {
    return {
      uid: event.uid,
      summary: event.summary || "(Sem titulo)",
      description: event.description || "",
      location: event.location || "",
      isAllDay: startICAL.isDate,
      start: startICAL.toJSDate(),
      end: endICAL.toJSDate()
    };
  }

  function getVisibleRange() {
    const now = new Date();
    const rangeStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const rangeEnd = new Date(now.getFullYear(), now.getMonth() + 2, 0, 23, 59, 59);
    return { rangeStart, rangeEnd };
  }
}

// Renderiza o calendario de 2 meses (atual + proximo)
function renderCalendars(events) {
  containerEl.innerHTML = "";
  const now = new Date();
  const monthsToShow = [
    { year: now.getFullYear(), month: now.getMonth() },
    { year: now.getMonth() === 11 ? now.getFullYear() + 1 : now.getFullYear(), month: (now.getMonth() + 1) % 12 }
  ];

  monthsToShow.forEach(({ year, month }) => {
    const monthBlock = renderMonth(year, month, events, now);
    containerEl.appendChild(monthBlock);
  });

  function renderMonth(year, month, events, today) {
    const monthBlock = document.createElement("section");
    monthBlock.className = "month-block";
    const title = document.createElement("h2");
    title.className = "month-title";
    title.textContent = `${MONTH_LABELS[month]} de ${year}`;
    monthBlock.appendChild(title);
    const weekdaysRow = document.createElement("div");
    weekdaysRow.className = "weekdays";
    WEEKDAY_LABELS.forEach((label) => {
      const span = document.createElement("span");
      span.textContent = label;
      weekdaysRow.appendChild(span);
    });
    monthBlock.appendChild(weekdaysRow);
    const daysGrid = document.createElement("div");
    daysGrid.className = "days-grid";
    const firstDayOfMonth = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const startWeekday = firstDayOfMonth.getDay();
    for (let i = 0; i < startWeekday; i++) {
      const emptyCell = document.createElement("div");
      emptyCell.className = "day-cell empty";
      daysGrid.appendChild(emptyCell);
    }
    const eventsByDay = groupEventsByDay(events, year, month);
    for (let day = 1; day <= daysInMonth; day++) {
      const cell = document.createElement("div");
      cell.className = "day-cell";
      const isToday = today.getFullYear() === year && today.getMonth() === month && today.getDate() === day;
      if (isToday) cell.classList.add("today");
      const dayNumber = document.createElement("div");
      dayNumber.className = "day-number";
      dayNumber.textContent = day;
      cell.appendChild(dayNumber);
      const dayEvents = eventsByDay[day] || [];
      const maxVisible = 3;
      dayEvents.slice(0, maxVisible).forEach((ev) => {
        cell.appendChild(buildEventPill(ev));
      });
      if (dayEvents.length > maxVisible) {
        const moreBtn = document.createElement("button");
        moreBtn.className = "more-events";
        moreBtn.textContent = `+${dayEvents.length - maxVisible} mais`;
        moreBtn.addEventListener("click", () => openModal(dayEvents[maxVisible]));
        cell.appendChild(moreBtn);
      }
      daysGrid.appendChild(cell);
    }
    monthBlock.appendChild(daysGrid);
    return monthBlock;
  }

  function groupEventsByDay(events, year, month) {
    const map = {};
    events.forEach((ev) => {
      if (ev.start.getFullYear() === year && ev.start.getMonth() === month) {
        const day = ev.start.getDate();
        if (!map[day]) map[day] = [];
        map[day].push(ev);
      }
    });
    return map;
  }

  function buildEventPill(ev) {
    const btn = document.createElement("button");
    btn.className = "event-pill" + (ev.isAllDay ? " all-day" : "");
    btn.textContent = ev.isAllDay ? ev.summary : `${formatTime(ev.start)} ${ev.summary}`;
    btn.addEventListener("click", () => openModal(ev));
    return btn;
  }
}

function openModal(ev) {
  currentModalEvent = ev;
  modalTitleEl.textContent = ev.summary;
  modalDateEl.textContent = formatEventDateRange(ev);
  modalLocationEl.textContent = ev.location ? `Local: ${ev.location}` : "";
  modalDescriptionEl.textContent = ev.description || "";
  const isSessionEvent = SESSION_PATTERN.test(ev.summary || "");
  if (isSessionEvent) {
    modalPriceHint.textContent = buildPriceHint(ev);
    modalReminderSection.classList.remove("hidden");
  } else {
    modalReminderSection.classList.add("hidden");
  }
  hideCopyFeedback();
  modalEl.classList.remove("hidden");
}

function closeModal() {
  modalEl.classList.add("hidden");
  currentModalEvent = null;
}

function formatTime(date) {
  return date.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

function formatEventDateRange(ev) {
  const dateOptions = { day: "2-digit", month: "long", year: "numeric" };
  const startDateStr = ev.start.toLocaleDateString("pt-BR", dateOptions);
  if (ev.isAllDay) return `${startDateStr} (dia inteiro)`;
  const endDateStr = ev.end.toLocaleDateString("pt-BR", dateOptions);
  const startTimeStr = formatTime(ev.start);
  const endTimeStr = formatTime(ev.end);
  if (startDateStr === endDateStr) return `${startDateStr}, ${startTimeStr} - ${endTimeStr}`;
  return `${startDateStr} ${startTimeStr} - ${endDateStr} ${endTimeStr}`;
}

// Ano fora da tabela usa o preco do ano cadastrado mais proximo
function getPricesForYear(year) {
  const years = Object.keys(PRICES_BY_START_YEAR).map(Number);
  const known = Math.min(Math.max(year, Math.min(...years)), Math.max(...years));
  return PRICES_BY_START_YEAR[known];
}

// Tipo, ano de inicio e preco do encontro; null se nao for um encontro valido (ex.: cancelado).
// Sem o ano no titulo, o preco e estimado pelo ano do proprio evento.
function getSessionInfo(ev) {
  const match = (ev.summary || "").match(SESSION_TITLE_PATTERN);
  if (!match) return null;
  const key = match[1].toUpperCase() === "EI" ? "ei" : "ss";
  const hasYear = Boolean(match[2]);
  const startYear = hasYear ? 2000 + Number(match[2]) : ev.start.getFullYear();
  return { key, startYear, hasYear, price: getPricesForYear(startYear)[key] };
}

function buildPriceHint(ev) {
  const info = getSessionInfo(ev);
  if (!info) return "Encontro cancelado ou título fora do padrão: sem cobrança.";
  const price = `Valor: R$ ${info.price},00`;
  return info.hasYear
    ? `${price} (cliente iniciada em ${info.startYear})`
    : `⚠️ ${price}, estimado pela data do evento. Coloque no título o ano de início, ex.: (SS1-26).`;
}

function buildWelcomeWhatsappText() {
  const prices = getPricesForYear(Infinity); // clientes novas: tabela mais recente
  return (
    "Olá! Agradeço pelo seu contato e pelo interesse em conhecer o *Creighton Model System (CrMS)*.\n\n" +
    "A seguir, envio as informações sobre como iniciar o aprendizado do método:\n\n" +
    "O *Creighton Model System (CrMS)* é um método de planejamento familiar natural baseado no autoconhecimento do corpo feminino, por meio da observação das secreções vaginais. Com ele, o casal pode identificar os dias férteis e inférteis, permitindo tanto o planejamento para alcançar quanto para adiar uma gravidez. Além disso, o método possibilita o acompanhamento da saúde procriativa da mulher e auxilia o médico especializado em *Naprotechnology* a indicar tratamentos adequados para a fertilidade.\n\n" +
    "O primeiro passo para aprender o CrMS é participar de um *Encontro Introdutório*, cujo valor é de *R$ " + prices.ei + ",00*, em que explico detalhadamente o funcionamento do método e ensino as instruções básicas para começar. Após esse encontro, você poderá decidir se deseja seguir com o acompanhamento.\n\n" +
    "O material do CrMS *não é autoinstrucional* e não deve ser utilizado sem o acompanhamento de um instrutor credenciado. Por isso, o material somente é recebido após o *Encontro Introdutório* quando houver a decisão firme de realizar, no mínimo, os *5 primeiros Encontros de Acompanhamento*.\n\n" +
    "Caso ainda não esteja plenamente decidida, poderá aguardar até *3 meses* para iniciar os acompanhamentos. Se eles não forem iniciados dentro desse prazo e você desejar começar posteriormente, será necessário participar novamente do *Encontro Introdutório*.\n\n" +
    "Também é importante saber que a participante só é reconhecida formalmente como usuária do método quando inicia os *Encontros de Acompanhamento*. Se o material for recebido e houver desistência antes da realização dos 5 primeiros encontros, ele deverá ser devolvido integralmente.\n\n" +
    "O processo de aprendizado completo é individualizado e inclui pelo menos *8 Encontros de Acompanhamento ao longo de 12 meses*, com o valor de *R$ " + prices.ss + ",00* por sessão.\n\n" +
    "A duração do *Encontro Introdutório* é de aproximadamente 1h40, e os *Encontros de Acompanhamento* duram, no mínimo, 1h. A participação do marido ou do noivo é altamente recomendada, especialmente no primeiro encontro.\n\n" +
    "Os pagamentos podem ser feitos por *PIX ou em dinheiro*, antes de cada encontro, para garantir a inscrição.\n\n" +
    "Os atendimentos são *virtuais (pelo Google Meet)*.\n\n" +
    "Fico à disposição para agendarmos o seu *Encontro Introdutório*!\n\n" +
    "Raul F. Miranda, FCP"
  );
}

async function handleCopyWelcomeText() {
  const text = buildWelcomeWhatsappText();
  await copyTextToClipboard(text);
  flashButtonFeedback(welcomeWhatsappBtn, "✅ Copiado!");
}

function buildInviteWhatsappText() {
  return (
    "Gostaria de convidá-la a realizar a sua inscrição no *Encontro Introdutório*, o primeiro passo para conhecer o método. Para isso, peço, por gentileza, que preencha o formulário abaixo:\n\n" +
    "📝 *Formulário de Inscrição:*\n" +
    INTRO_FORM_LINK + "\n\n" +
    "As suas respostas me ajudarão a conhecer melhor as suas necessidades e os seus objetivos, para que eu possa preparar o nosso encontro com mais atenção.\n\n" +
    "Após o preenchimento, por favor, avise-me. Se tiver qualquer dúvida, estou à disposição."
  );
}

async function handleCopyInviteText() {
  const text = buildInviteWhatsappText();
  await copyTextToClipboard(text);
  flashButtonFeedback(inviteWhatsappBtn, "✅ Copiado!");
}

function extractSessionCode(summary) {
  const match = (summary || "").match(SESSION_PATTERN);
  return match ? match[0].toUpperCase() : "";
}

function formatDateTimePtBR(dateObj) {
  const day = dateObj.getDate();
  const month = MONTHS_FULL[dateObj.getMonth()];
  const weekday = WEEKDAYS_FULL[dateObj.getDay()];
  const formattedDate = `${day} de ${month} (${weekday})`;
  const hour = dateObj.getHours();
  const minute = dateObj.getMinutes();
  const formattedTime = `${hour}h${minute < 10 ? "0" : ""}${minute}`;
  let period = "";
  if (hour >= 5 && hour < 12) period = " da manhã";
  else if (hour >= 12 && hour < 18) period = " da tarde";
  else period = " da noite";
  return { formattedDate, finalFormattedTime: formattedTime + period };
}

function getSessionInstructionText(session) {
  if (session === "SS1") {
    return "- *Preencher o formulário antes do encontro*:\n " + SUBSCRIBE_FORM_LINK + "\n" +
      "- Preencher o *FORMULÁRIO DE INSCRIÇÃO* entregue no encontro anterior e levá-lo junto com o Gráfico e Adesivos.\n";
  }
  if (session === "SS2") {
    return "- Preencher o *formulário SPICE INDEX* que foi entregue junto com o restante do material no Encontro Introdutório e levar esse formulário preenchido no próximo encontro.\n";
  }
  return "";
}

function buildReminderWhatsappText(ev) {
  const session = extractSessionCode(ev.summary);
  const { formattedDate, finalFormattedTime } = formatDateTimePtBR(ev.start);
  const info = getSessionInfo(ev);
  const instructionText = getSessionInstructionText(session);
  let text = `Olá *${extractRecipientName(ev)}*, tudo bem?\n\n`;
  text += "Gostaria de lembrar que o seu próximo encontro de acompanhamento do Método Creighton será:\n\n";
  text += `📅 Data: *${formattedDate}*\n`;
  text += `⏰ Horário: *${finalFormattedTime}*\n`;
  text += "📍 Local: Google Meet\n\n";
  text += "Para que o nosso encontro seja ainda mais proveitoso, peço a sua colaboração no(s) ponto(s) a seguir:\n\n";
  if (instructionText) text += instructionText + "\n";
  if (info) {
    text += `- *Realizar o pagamento de R$ ${info.price},00 antes do encontro via PIX*\n`;
    text += " 🔑 Chave PIX: *crmsraul@gmail.com*\n\n";
  }
  // Eventos iniciados com "(EI" (Encontro Introdutorio) ainda nao tem planilha para enviar
  if (info?.key !== "ei") {
    text += "- No dia do encontro de acompanhamento, envie-me, assim que possível, fotos nítidas da frente e do verso da planilha, de modo que eu possa ler as anotações sobre o muco e as instruções circuladas no verso. Assim, consigo revisar o material com antecedência e preparar nosso encontro para começarmos no horário.\n\n";
  }
  text += "Agradeço desde já a sua atenção e empenho no acompanhamento.\nSerá um prazer encontrá-la em breve!\n\n";
  text += "Atenciosamente,\nRaul F. Miranda, FCP";
  return text;
}

function extractRecipientName(ev) {
  const sessionRegexGlobal = new RegExp(SESSION_PATTERN.source, "giu");
  const withoutSession = (ev.summary || "")
    .replace(/[\(\[\{]\s*(?:SS[1-9]|EI)(?![\p{L}\p{N}])[^)\]}]*[\)\]\}]/giu, " ")
    .replace(sessionRegexGlobal, " ")
    .replace(/[-–—:()\[\]{}]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!withoutSession) return "[NOME]";
  const particles = new Set(["de", "da", "do", "dos", "das", "e"]);
  return withoutSession.split(" ").filter((p) => !particles.has(p.toLowerCase())).slice(0, 2).join(" ");
}

async function handleCopyReminderText() {
  if (!currentModalEvent) return;
  const text = buildReminderWhatsappText(currentModalEvent);
  await copyTextToClipboard(text);
  flashButtonFeedback(modalCopyReminderBtn, "✅ Copiado!");
  showCopyFeedback();
}

function isSlotFree(slotStart, slotEnd, events) {
  return !events.some((ev) => {
    if (ev.isAllDay) {
      return ev.start.getFullYear() === slotStart.getFullYear() &&
        ev.start.getMonth() === slotStart.getMonth() &&
        ev.start.getDate() === slotStart.getDate();
    }
    return slotStart < ev.end && slotEnd > ev.start;
  });
}

// Sugere horarios livres com diversidade de dia e horario de inicio
function findAvailableSlots(events, maxResults) {
  const results = [];
  const usedWeekdays = new Set();
  const usedStartHours = new Set();
  const now = new Date();
  const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  cursor.setDate(cursor.getDate() + 1);

  // Passo 1: busca priorizando dia e horario distintos
  for (let dayOffset = 0; dayOffset < SUGGEST_SEARCH_WINDOW_DAYS && results.length < maxResults; dayOffset++) {
    const day = new Date(cursor);
    day.setDate(cursor.getDate() + dayOffset);
    const weekday = day.getDay();
    if (!SUGGEST_ALLOWED_WEEKDAYS.includes(weekday)) continue;
    if (usedWeekdays.has(weekday)) continue;
    for (const startHour of SUGGEST_ALLOWED_START_HOURS) {
      if (results.length >= maxResults) break;
      if (usedStartHours.has(startHour)) continue;
      const slotStart = new Date(day.getFullYear(), day.getMonth(), day.getDate(), startHour, 0, 0, 0);
      const slotEnd = new Date(slotStart);
      slotEnd.setHours(slotEnd.getHours() + SUGGEST_SLOT_DURATION_HOURS);
      if (isSlotFree(slotStart, slotEnd, events)) {
        results.push({ start: slotStart, end: slotEnd });
        usedWeekdays.add(weekday);
        usedStartHours.add(startHour);
        break;
      }
    }
  }

  // Passo 2 (fallback): completa com slots livres mesmo repetindo dia/horario
  if (results.length < maxResults) {
    const usedKeys = new Set(results.map((s) => s.start.getTime()));
    for (let dayOffset = 0; dayOffset < SUGGEST_SEARCH_WINDOW_DAYS && results.length < maxResults; dayOffset++) {
      const day = new Date(cursor);
      day.setDate(cursor.getDate() + dayOffset);
      if (!SUGGEST_ALLOWED_WEEKDAYS.includes(day.getDay())) continue;
      for (const startHour of SUGGEST_ALLOWED_START_HOURS) {
        if (results.length >= maxResults) break;
        const slotStart = new Date(day.getFullYear(), day.getMonth(), day.getDate(), startHour, 0, 0, 0);
        if (usedKeys.has(slotStart.getTime())) continue;
        const slotEnd = new Date(slotStart);
        slotEnd.setHours(slotEnd.getHours() + SUGGEST_SLOT_DURATION_HOURS);
        if (isSlotFree(slotStart, slotEnd, events)) {
          results.push({ start: slotStart, end: slotEnd });
          usedKeys.add(slotStart.getTime());
        }
      }
    }
    results.sort((a, b) => a.start - b.start);
  }
  return results;
}

function formatSlotSuggestion(slot) {
  const weekday = WEEKDAYS_FULL[slot.start.getDay()];
  const day = slot.start.getDate();
  const month = MONTHS_FULL[slot.start.getMonth()];
  const startHour = slot.start.getHours();
  const endHour = slot.end.getHours();
  return `*${weekday}*, ${day} de ${month}, das *${startHour}h* às *${endHour}h*`;
}

function buildSuggestedSlotsWhatsappText(events) {
  const slots = findAvailableSlots(events, SUGGEST_COUNT);
  let text = "Para agendarmos o seu próximo encontro, você teria alguma preferência de horário (manhã ou tarde) e de dia da semana? 😊\n\n";
  if (slots.length === 0) {
    text += "No momento não encontrei horários vazios de 2h disponíveis nas segundas, quartas ou sextas (10h, 14h ou 16h) dentro dos próximos dias. Posso verificar outras datas, se preferir.";
    return text;
  }
  text += "Seguem algumas opções de horários que estão livres na minha agenda:\n\n";
  slots.forEach((slot, index) => {
    text += `${index + 1}️⃣ ${formatSlotSuggestion(slot)}\n`;
  });
  text += "\nFico no aguardo do seu retorno!";
  return text;
}

async function handleCopySuggestedSlotsText() {
  const text = buildSuggestedSlotsWhatsappText(allLoadedEvents);
  await copyTextToClipboard(text);
  flashButtonFeedback(suggestSlotsBtn, "✅ Copiado!");
}

// ==========================================================
// FUNCIONALIDADE 4: FATURAMENTO BRUTO MENSAL / ANUAL
// ==========================================================
const IMPORTANT_LINKS = [
  {
    label: "Gerador de DAS",
    url: "https://www8.receita.fazenda.gov.br/SimplesNacional/Aplicacoes/ATSPO/pgmei.app/Identificacao",
    cnpj: "69.566.778/0001-69"
  }
];
const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

// Parse dedicado ao faturamento: ano anterior + ano atual, com expansao de RRULE
function parseEventsForRevenue(icsText, rangeStart, rangeEnd) {
  const comp = new ICAL.Component(ICAL.parse(icsText));
  const vevents = comp.getAllSubcomponents("vevent");
  const startI = ICAL.Time.fromJSDate(rangeStart, false);
  const endI = ICAL.Time.fromJSDate(rangeEnd, false);
  const out = [];
  // Excecoes de recorrencia (RECURRENCE-ID) substituem a ocorrencia original
  const overridden = new Set();
  vevents.forEach((v) => {
    try {
      const rid = v.getFirstPropertyValue("recurrence-id");
      if (rid) overridden.add(v.getFirstPropertyValue("uid") + "|" + rid.toJSDate().getTime());
    } catch (e) { }
  });

  vevents.forEach((v) => {
    try {
      const status = (v.getFirstPropertyValue("status") || "").toString().toUpperCase();
      if (status === "CANCELLED") return;
      const event = new ICAL.Event(v);
      const isException = !!v.getFirstPropertyValue("recurrence-id");
      if (event.isRecurring() && !isException) {
        const expand = new ICAL.RecurExpansion({
          component: v,
          dtstart: v.getFirstPropertyValue("dtstart")
        });
        let next;
        let guard = 0;
        while ((next = expand.next()) && guard < 10000) {
          guard++;
          if (next.compare(endI) > 0) break;
          if (next.compare(startI) < 0) continue;
          const d = next.toJSDate();
          if (overridden.has(event.uid + "|" + d.getTime())) continue;
          out.push({ summary: event.summary || "", start: d });
        }
      } else {
        const s = event.startDate;
        if (s.compare(startI) >= 0 && s.compare(endI) <= 0) {
          out.push({ summary: event.summary || "", start: s.toJSDate() });
        }
      }
    } catch (err) {
      console.warn("Evento ignorado no calculo de faturamento:", err);
    }
  });
  return out;
}

// Calcula faturamento por mes, com o preco do ano de inicio de cada cliente
function computeRevenue(icsText, now) {
  const year = now.getFullYear();
  const events = parseEventsForRevenue(
    icsText,
    new Date(year - 1, 0, 1),
    new Date(year, 11, 31, 23, 59, 59)
  );
  const data = {};
  [year - 1, year].forEach((y) => {
    data[y] = Array.from({ length: 12 }, () => ({
      received: 0, upcoming: 0, countEI: 0, countSS: 0
    }));
  });

  events.forEach((ev) => {
    const info = getSessionInfo(ev);
    if (!info) return;
    const yearData = data[ev.start.getFullYear()];
    if (!yearData) return;
    const cell = yearData[ev.start.getMonth()];
    if (info.key === "ei") cell.countEI++;
    else cell.countSS++;
    if (ev.start <= now) cell.received += info.price;
    else cell.upcoming += info.price;
  });
  return data;
}

function formatEventCounts(ei, ss) {
  return `${ei} EI · ${ss} SS`;
}

function buildImportantLinksSection() {
  const box = document.createElement("div");
  box.className = "important-links";

  const title = document.createElement("h3");
  title.className = "important-links-title";
  title.textContent = "🔗 Links importantes";
  box.appendChild(title);

  const list = document.createElement("ul");
  list.className = "important-links-list";

  IMPORTANT_LINKS.forEach((item) => {
    const li = document.createElement("li");

    const a = document.createElement("a");
    a.href = item.url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.textContent = item.label;
    a.title = "Ao clicar, o CNPJ é copiado automaticamente. Cole-o no campo da Receita.";
    a.addEventListener("click", () => {
      copyTextToClipboard(item.cnpj); // não bloqueia a abertura do link
    });
    li.appendChild(a);

    if (item.cnpj) {
      const cnpjSpan = document.createElement("span");
      cnpjSpan.className = "important-link-cnpj";
      cnpjSpan.textContent = `CNPJ: ${item.cnpj}`;
      li.appendChild(cnpjSpan);

      const copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.className = "copy-btn important-link-copy";
      copyBtn.textContent = "📋 Copiar CNPJ";
      copyBtn.addEventListener("click", async () => {
        await copyTextToClipboard(item.cnpj);
        flashButtonFeedback(copyBtn, "✅ Copiado!");
      });
      li.appendChild(copyBtn);
    }
    list.appendChild(li);
  });

  box.appendChild(list);
  return box;
}

// Renderiza a tabela de faturamento abaixo do calendario
function renderRevenueSection(icsText) {
  const now = new Date();
  const data = computeRevenue(icsText, now);
  const previous = document.getElementById("revenue-section");
  if (previous) previous.remove();

  const section = document.createElement("section");
  section.id = "revenue-section";
  section.className = "revenue-section";
  const toggleBtn = document.createElement("button");
  toggleBtn.type = "button";
  toggleBtn.className = "revenue-toggle";
  toggleBtn.setAttribute("aria-expanded", "false");
  toggleBtn.textContent = "💰 Mostrar faturamento";

  const wrapper = document.createElement("div");
  wrapper.className = "revenue-wrapper hidden";
  const table = document.createElement("table");
  table.className = "revenue-table";
  table.innerHTML =
    "<thead><tr>" +
    "<th>Mês</th><th>Eventos (EI · SS)</th><th>Recebido até hoje</th>" +
    "<th>A receber</th><th>Previsão fim do mês</th>" +
    "</tr></thead>";
  const tbody = document.createElement("tbody");

  Object.keys(data).map(Number).sort((a, b) => b - a).forEach((year) => {
    const totals = { received: 0, upcoming: 0, countEI: 0, countSS: 0 };
    data[year].forEach((m, idx) => {
      totals.received += m.received;
      totals.upcoming += m.upcoming;
      totals.countEI += m.countEI;
      totals.countSS += m.countSS;
      const tr = document.createElement("tr");
      if (year === now.getFullYear() && idx === now.getMonth()) tr.classList.add("current");
      tr.innerHTML =
        `<td>${MONTHS_FULL[idx]} de ${year}</td>` +
        `<td>${formatEventCounts(m.countEI, m.countSS)}</td>` +
        `<td>${brl.format(m.received)}</td>` +
        `<td>${brl.format(m.upcoming)}</td>` +
        `<td>${brl.format(m.received + m.upcoming)}</td>`;
      tbody.appendChild(tr);
    });
    const totalTr = document.createElement("tr");
    totalTr.className = "revenue-year-total";
    totalTr.innerHTML =
      `<td>Total ${year}</td>` +
      `<td>${formatEventCounts(totals.countEI, totals.countSS)}</td>` +
      `<td>${brl.format(totals.received)}</td>` +
      `<td>${brl.format(totals.upcoming)}</td>` +
      `<td>${brl.format(totals.received + totals.upcoming)}</td>`;
    tbody.appendChild(totalTr);
  });

  table.appendChild(tbody);
  wrapper.appendChild(buildImportantLinksSection()); // links no topo
  wrapper.appendChild(table);
  const note = document.createElement("p");
  note.className = "revenue-note";
  note.textContent =
    "Preços pelo ano de início da cliente, indicado no título, ex.: (SS1-26). " +
    Object.entries(PRICES_BY_START_YEAR)
      .map(([year, p]) => `${year}: EI R$ ${p.ei},00, SS R$ ${p.ss},00`).join(" · ") + ". " +
    "Cancelados não entram. " +
    "\"Recebido\" = eventos até agora; \"A receber\" = eventos futuros ainda na agenda; " +
    "\"Previsão\" = soma dos dois.";
  wrapper.appendChild(note);

  toggleBtn.addEventListener("click", () => {
    const isHidden = wrapper.classList.toggle("hidden");
    toggleBtn.setAttribute("aria-expanded", String(!isHidden));
    toggleBtn.textContent = isHidden ? "💰 Mostrar faturamento" : "🙈 Ocultar faturamento";
  });

  section.appendChild(toggleBtn);
  section.appendChild(wrapper);
  containerEl.insertAdjacentElement("afterend", section);
}

async function copyTextToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch (err) {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    document.execCommand("copy");
    document.body.removeChild(textarea);
  }
}

function flashButtonFeedback(button, tempLabel) {
  const originalLabel = button.textContent;
  button.textContent = tempLabel;
  button.disabled = true;
  setTimeout(() => {
    button.textContent = originalLabel;
    button.disabled = false;
  }, 1600);
}

function showCopyFeedback() {
  modalCopyFeedback.classList.remove("hidden");
  setTimeout(hideCopyFeedback, 1600);
}

function hideCopyFeedback() {
  modalCopyFeedback.classList.add("hidden");
}