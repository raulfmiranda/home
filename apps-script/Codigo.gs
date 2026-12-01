/**
 * Proxy do iCal da Agenda CrMS (Google Apps Script).
 *
 * Cópia de referência do arquivo Código.gs do projeto no Apps Script.
 * O endereço secreto do iCal NÃO fica neste arquivo: ele é lido da
 * propriedade de script ICAL_URL (Configurações do projeto > Propriedades do script).
 *
 * O que este script faz:
 *  - Só repassa a resposta do Google Calendar se ela for realmente um iCal
 *    (status 200 e conteúdo começando com BEGIN:VCALENDAR).
 *  - Tenta buscar de novo uma vez se a primeira busca falhar.
 *  - Guarda o iCal em cache por alguns minutos, para reduzir chamadas ao
 *    Google (e o risco de atingir limites de uso).
 *  - Guarda também uma cópia de segurança por até 6 horas, que é devolvida
 *    quando o Google falha.
 *  - Sem iCal válido e sem cópia, devolve um texto começando com "ERROR:",
 *    que a página da agenda trata como falha temporária.
 */

var FRESH_KEY = 'ics_fresh';
var BACKUP_KEY = 'ics_backup';
var FRESH_SECONDS = 120;      // novos agendamentos aparecem em até 2 minutos
var BACKUP_SECONDS = 21600;   // 6 horas (máximo permitido pelo CacheService)
var CHUNK_CHARS = 30000;      // cada valor do cache aceita até 100 KB
var FETCH_ATTEMPTS = 2;

function doGet() {
  var fresh = readCache_(FRESH_KEY);
  if (fresh) return textOutput_(fresh);

  var ics = fetchIcal_();
  if (ics) {
    writeCache_(FRESH_KEY, ics, FRESH_SECONDS);
    writeCache_(BACKUP_KEY, ics, BACKUP_SECONDS);
    return textOutput_(ics);
  }

  var backup = readCache_(BACKUP_KEY);
  if (backup) return textOutput_(backup);

  return textOutput_('ERROR: não foi possível obter a agenda do Google Calendar.');
}

function fetchIcal_() {
  var url = PropertiesService.getScriptProperties().getProperty('ICAL_URL');
  if (!url) throw new Error('Propriedade de script ICAL_URL não configurada.');

  for (var attempt = 1; attempt <= FETCH_ATTEMPTS; attempt++) {
    try {
      var response = UrlFetchApp.fetch(url, { muteHttpExceptions: true, followRedirects: true });
      var code = response.getResponseCode();
      var text = response.getContentText('UTF-8').replace(/^﻿/, '');
      if (code === 200 && text.trim().indexOf('BEGIN:VCALENDAR') === 0) return text;
      console.warn('Resposta inválida do Google Calendar (status ' + code + '): ' + text.slice(0, 200));
    } catch (err) {
      console.warn('Falha ao buscar o iCal: ' + err);
    }
    if (attempt < FETCH_ATTEMPTS) Utilities.sleep(1000);
  }
  return null;
}

function textOutput_(text) {
  return ContentService.createTextOutput(text).setMimeType(ContentService.MimeType.TEXT);
}

/* ---------- Cache em partes (o CacheService limita cada valor a 100 KB) ---------- */

// Divide o texto em quebras de linha, para nunca cortar um caractere ao meio.
function splitIntoChunks_(text) {
  var lines = text.split('\n');
  var chunks = [];
  var current = '';
  for (var i = 0; i < lines.length; i++) {
    var line = lines[i] + (i < lines.length - 1 ? '\n' : '');
    if (current.length + line.length > CHUNK_CHARS && current) {
      chunks.push(current);
      current = '';
    }
    current += line;
  }
  if (current) chunks.push(current);
  return chunks;
}

function writeCache_(key, text, seconds) {
  try {
    var chunks = splitIntoChunks_(text);
    var values = {};
    for (var i = 0; i < chunks.length; i++) values[key + '_' + i] = chunks[i];
    values[key + '_n'] = String(chunks.length);
    CacheService.getScriptCache().putAll(values, seconds);
  } catch (err) {
    console.warn('Não foi possível gravar o cache "' + key + '": ' + err);
  }
}

function readCache_(key) {
  try {
    var cache = CacheService.getScriptCache();
    var n = Number(cache.get(key + '_n'));
    if (!n) return null;
    var keys = [];
    for (var i = 0; i < n; i++) keys.push(key + '_' + i);
    var parts = cache.getAll(keys);
    var text = '';
    for (var j = 0; j < n; j++) {
      if (parts[keys[j]] == null) return null; // alguma parte expirou
      text += parts[keys[j]];
    }
    return text;
  } catch (err) {
    console.warn('Não foi possível ler o cache "' + key + '": ' + err);
    return null;
  }
}
