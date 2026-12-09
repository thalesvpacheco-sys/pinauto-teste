/**
 * Passaporte VIP · Mega Feirão da Virada Pinauto
 * Backend em Google Apps Script, ligado à planilha de cadastros.
 *
 * Abas usadas (criadas por setup()):
 *   Cadastros : um passaporte por linha
 *   Lojas     : ID, nome e PIN de cada loja (o PIN libera a conferência no /validar/)
 *
 * Publicar: Implantar > Nova implantação > App da Web
 *   Executar como: Eu · Quem pode acessar: Qualquer pessoa
 */

var CFG = {
  SITE: 'https://pinauto.grifo.agency',
  VALID_UNTIL: '19/12/2026',
  // Cadastro aberto até o fim do último dia do feirão (horário de Brasília)
  SIGNUP_CLOSES: '2026-12-20T00:00:00-03:00',
  // Conferência na loja aceita até o fim do último dia (faturamento até 19/12, conforme regulamento)
  REDEEM_CLOSES: '2026-12-20T00:00:00-03:00',
  CLOSED_MESSAGE: 'O cadastro de Passaportes VIP do Mega Feirão da Virada foi encerrado.',
  VEHICLES: { toro: 'Toro', strada: 'Strada', mobi: 'Mobi', argo: 'Argo', fastback: 'Fastback', pulse: 'Pulse', other: 'Outro', undecided: 'Ainda não decidi' },
  STORES: [
    ['goiania', 'Pinauto Fiat Goiânia'],
    ['slmb', 'Pinauto Fiat SLMB'],
    ['porangatu', 'Pinauto Porangatu'],
    ['uruacu', 'Pinauto Fiat Uruaçu'],
    ['ceres', 'Pinauto Fiat Ceres']
  ],
  CODE_ALPHABET: 'ABCDEFGHJKMNPQRSTUVWXYZ23456789',
  SIGNUPS_PER_MINUTE: 60,
  PIN_FAILS_LIMIT: 20, // erros de PIN tolerados em 15 min antes de bloquear a conferência
  TZ: 'America/Sao_Paulo'
};

var SHEET = 'Cadastros';
var STORES_SHEET = 'Lojas';
var HEADERS = ['Data do cadastro', 'Código', 'Nome', 'WhatsApp', 'E-mail', 'Modelo de interesse', 'Loja de preferência',
  'Aceita novidades', 'Status', 'Usado em', 'Loja (uso)', 'Vendedor', 'Origem (utm_source)', 'Mídia (utm_medium)',
  'Campanha (utm_campaign)', 'Conteúdo (utm_content)', 'Termo (utm_term)', 'fbclid', 'gclid', 'Referrer', 'Página', 'Token'];
var C = {}; HEADERS.forEach(function (h, i) { C[h] = i; });

/* ---------- Instalação ---------- */

function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET) || ss.insertSheet(SHEET);
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold');
    sh.setFrozenRows(1);
    sh.getRange('A:Z').setNumberFormat('@'); // tudo como texto: evita fórmulas e conversões
    sh.hideColumns(C['Token'] + 1);
  }
  var st = ss.getSheetByName(STORES_SHEET) || ss.insertSheet(STORES_SHEET);
  if (st.getLastRow() === 0) {
    st.getRange('A:C').setNumberFormat('@');
    var rows = [['ID', 'Loja', 'PIN']];
    var used = {};
    CFG.STORES.forEach(function (s) {
      var pin;
      do { pin = String(100000 + Math.floor(Math.random() * 900000)); } while (used[pin]);
      used[pin] = true;
      rows.push([s[0], s[1], pin]);
    });
    st.getRange(1, 1, rows.length, 3).setValues(rows);
    st.getRange(1, 1, 1, 3).setFontWeight('bold');
    st.setFrozenRows(1);
  }
}

/* ---------- Importação no Mobigestor ---------- */

// Tag de cada loja na importação: a mesma da mensagem do WhatsApp (js/vip.js), sem o #.
// O Mobigestor grava a tag da mensagem sem o # (teste de 09/12/2026); assim os dois caminhos caem na mesma tag.
var IMPORT_TAGS = [
  ['Pinauto Fiat Goiânia', 'MEGAFEIRAOGOIANIA'],
  ['Pinauto Fiat SLMB', 'MEGAFEIRAOSLMB'],
  ['Pinauto Porangatu', 'MEGAFEIRAOPORANGATU'],
  ['Pinauto Fiat Uruaçu', 'MEGAFEIRAOURUACU'],
  ['Pinauto Fiat Ceres', 'MEGAFEIRAOCERES']
];
var IMPORT_DEFAULT_TAG = 'MEGAFEIRAO';
var IMPORT_CHANNEL = 'Landing page Mega Feirão';
var IMPORT_DEPARTMENT = 'Venda de novos';

var IMPORT_SHEET = 'Importação Mobigestor';

// Menu "Mobigestor" na planilha, com a opção que atualiza a aba de importação.
function onOpen() {
  SpreadsheetApp.getUi().createMenu('Mobigestor')
    .addItem('Atualizar aba de importação', 'setupImportacao')
    .addToUi();
}

// Recria a aba "Importação Mobigestor" (nome, telefone, anotação, tag, canal e departamento)
// com os valores atuais de Cadastros. Sem fórmulas: fórmulas gravadas pelo script davam #ERROR! na planilha em pt-BR.
// Antes de importar: menu Mobigestor > Atualizar aba de importação; depois Arquivo > Fazer download > .xlsx ou .csv.
function setupImportacao() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(IMPORT_SHEET) || ss.insertSheet(IMPORT_SHEET);
  var tags = {}; IMPORT_TAGS.forEach(function (t) { tags[t[0]] = t[1]; });
  var out = [['Nome', 'Telefone', 'Anotação', 'Tags', 'Canal', 'Departamento']];
  rows_(sheet_()).forEach(function (r) {
    if (!r[C['Nome']]) return;
    var src = r[C['Origem (utm_source)']];
    out.push([
      r[C['Nome']],
      String(r[C['WhatsApp']]).replace(/\D/g, ''), // DDD + número, sem 55 (pedido da Mobiauto)
      'Passaporte VIP ' + r[C['Código']] + ' | Modelo: ' + r[C['Modelo de interesse']] + ' | Loja: ' + r[C['Loja de preferência']] +
        ' | Cadastro: ' + r[C['Data do cadastro']] + ' | Status: ' + r[C['Status']],
      tags[r[C['Loja de preferência']]] || IMPORT_DEFAULT_TAG,
      IMPORT_CHANNEL + (src ? ' (' + src + ')' : ''),
      IMPORT_DEPARTMENT
    ].map(safe_));
  });
  sh.clear();
  sh.getRange('A:F').setNumberFormat('@');
  sh.getRange(1, 1, out.length, 6).setValues(out);
  sh.getRange(1, 1, 1, 6).setFontWeight('bold');
  sh.setFrozenRows(1);
}

/* ---------- Entrada HTTP ---------- */

function doGet(e) {
  return handle_(function () {
    var p = (e && e.parameter) || {};
    if (p.action === 'get') return getPassport_(p.t);
    if (p.action === 'check') return check_(p);
    return { ok: true, service: 'passaporte-vip' };
  });
}

function doPost(e) {
  return handle_(function () {
    var body = {};
    try { body = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (err) { return fail_('Requisição inválida.'); }
    if (body.action === 'create') return create_(body);
    if (body.action === 'redeem') return redeem_(body);
    return fail_('Ação desconhecida.');
  });
}

function handle_(fn) {
  var out;
  try { out = fn(); } catch (err) {
    console.error(err && err.stack || err);
    out = fail_('Não foi possível concluir agora. Tente novamente em instantes.');
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

/* ---------- Cadastro ---------- */

function create_(b) {
  if (Date.now() >= Date.parse(CFG.SIGNUP_CLOSES)) return fail_(CFG.CLOSED_MESSAGE, 'closed');
  if (str_(b.website)) return fail_('Não foi possível concluir o cadastro.'); // honeypot

  var name = str_(b.fullName).replace(/\s+/g, ' ');
  var phone = str_(b.phone).replace(/\D/g, '');
  if (phone.length === 13 && phone.indexOf('55') === 0) phone = phone.slice(2);
  var email = str_(b.email).toLowerCase();
  var vehicle = str_(b.vehicle);
  var modelOther = str_(b.modelOther).slice(0, 60);
  var store = str_(b.store);

  if (name.split(' ').length < 2 || name.length > 120) return fail_('Informe seu nome completo.');
  if (phone.length < 10 || phone.length > 11 || (phone.length === 11 && phone[2] !== '9')) return fail_('Informe um WhatsApp válido com DDD.');
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email) || email.length > 160) return fail_('Informe um e-mail válido.');
  if (!CFG.VEHICLES[vehicle]) return fail_('Escolha o modelo ou “Ainda não decidi”.');
  if (vehicle === 'other' && !modelOther) return fail_('Informe o modelo.');
  if (store !== 'undecided' && !storeLabel_(store)) return fail_('Escolha a loja ou “Ainda não decidi”.');
  if (b.processing !== true) return fail_('Para emitir o passaporte, é preciso concordar com o tratamento dos dados.');

  if (!rate_('signup', CFG.SIGNUPS_PER_MINUTE, 60)) return fail_('Muitos cadastros ao mesmo tempo. Aguarde um minuto e tente novamente.');

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sh = sheet_();
    var data = rows_(sh);
    for (var i = 0; i < data.length; i++) {
      if (String(data[i][C['WhatsApp']]).replace(/\D/g, '') === phone) {
        if (String(data[i][C['E-mail']]).toLowerCase() === email) {
          return { ok: true, existing: true, token: data[i][C['Token']], url: '/passaporte/?t=' + data[i][C['Token']] };
        }
        return fail_('Este WhatsApp já tem um Passaporte VIP, cadastrado com outro e-mail. Use o mesmo e-mail do primeiro cadastro para recuperá-lo ou fale com o consultor Pinauto que te atendeu.', 'duplicate');
      }
    }
    var codes = {};
    data.forEach(function (r) { codes[r[C['Código']]] = true; });
    var code;
    do { code = 'VIP-' + randomCode_(6); } while (codes[code]);
    var token = Utilities.getUuid().replace(/-/g, '') + randomCode_(6).toLowerCase();

    var t = (b.touch && b.touch.last) || {};
    var f = (b.touch && b.touch.first) || {};
    var pick = function (k) { return str_(t[k] || f[k]).slice(0, 300); };
    var row = new Array(HEADERS.length).fill('');
    row[C['Data do cadastro']] = now_();
    row[C['Código']] = code;
    row[C['Nome']] = name;
    row[C['WhatsApp']] = formatPhone_(phone);
    row[C['E-mail']] = email;
    row[C['Modelo de interesse']] = vehicle === 'other' ? 'Outro: ' + modelOther : CFG.VEHICLES[vehicle];
    row[C['Loja de preferência']] = store === 'undecided' ? 'Ainda não decidi' : storeLabel_(store);
    row[C['Aceita novidades']] = b.marketing === true ? 'Sim' : 'Não';
    row[C['Status']] = 'Emitido';
    row[C['Origem (utm_source)']] = pick('utm_source');
    row[C['Mídia (utm_medium)']] = pick('utm_medium');
    row[C['Campanha (utm_campaign)']] = pick('utm_campaign');
    row[C['Conteúdo (utm_content)']] = pick('utm_content');
    row[C['Termo (utm_term)']] = pick('utm_term');
    row[C['fbclid']] = pick('fbclid');
    row[C['gclid']] = pick('gclid');
    row[C['Referrer']] = pick('referrer');
    row[C['Página']] = pick('landing');
    row[C['Token']] = token;
    sh.appendRow(row.map(safe_));
    return { ok: true, token: token, url: '/passaporte/?t=' + token };
  } finally {
    lock.releaseLock();
  }
}

/* ---------- Passaporte (página do cliente) ---------- */

function getPassport_(token) {
  var hit = findBy_('Token', str_(token));
  if (!hit) return fail_('Passaporte não encontrado.', 'not_found');
  var r = hit.row;
  return {
    ok: true,
    holder: shortName_(r[C['Nome']]),
    firstName: String(r[C['Nome']]).split(' ')[0],
    code: r[C['Código']],
    store: r[C['Loja de preferência']] === 'Ainda não decidi' ? null : r[C['Loja de preferência']],
    validUntil: CFG.VALID_UNTIL,
    used: r[C['Status']] === 'Usado'
  };
}

/* ---------- Conferência na loja ---------- */

function check_(p) {
  var hit = lookup_(p);
  var pin = str_(p.pin);
  if (!pin) {
    // Sem PIN: só diz se existe e se já foi usado, sem dados pessoais.
    if (!hit) return fail_('Passaporte não encontrado.', 'not_found');
    return { ok: true, limited: true, used: hit.row[C['Status']] === 'Usado' };
  }
  var st = storeByPin_(pin);
  if (!st) return st === false ? fail_('Muitas tentativas de PIN. Aguarde 15 minutos.', 'locked') : fail_('PIN da loja incorreto.', 'bad_pin');
  if (!hit) return { ok: false, status: 'not_found', message: 'Passaporte não encontrado.', storeName: st.name };
  return details_(hit.row, st);
}

function redeem_(b) {
  var st = storeByPin_(str_(b.pin));
  if (!st) return st === false ? fail_('Muitas tentativas de PIN. Aguarde 15 minutos.', 'locked') : fail_('PIN da loja incorreto.', 'bad_pin');
  if (Date.now() >= Date.parse(CFG.REDEEM_CLOSES)) return fail_('O prazo para usar o Passaporte VIP terminou.', 'closed');
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var hit = lookup_(b);
    if (!hit) return fail_('Passaporte não encontrado.', 'not_found');
    var r = hit.row;
    if (r[C['Status']] === 'Usado') {
      var d = details_(r, st);
      d.ok = false; d.status = 'already_used'; d.message = 'Este passaporte já foi utilizado.';
      return d;
    }
    var sh = sheet_();
    var rowNum = hit.index + 2;
    var when = now_();
    var seller = safe_(str_(b.seller).slice(0, 80));
    sh.getRange(rowNum, C['Status'] + 1, 1, 4).setValues([['Usado', when, st.name, seller]]);
    r[C['Status']] = 'Usado'; r[C['Usado em']] = when; r[C['Loja (uso)']] = st.name; r[C['Vendedor']] = seller;
    var out = details_(r, st);
    out.justRedeemed = true;
    return out;
  } finally {
    lock.releaseLock();
  }
}

function details_(r, st) {
  return {
    ok: true,
    storeName: st.name,
    code: r[C['Código']],
    name: r[C['Nome']],
    phone: maskPhone_(r[C['WhatsApp']]),
    vehicle: r[C['Modelo de interesse']],
    preferredStore: r[C['Loja de preferência']],
    createdAt: r[C['Data do cadastro']],
    used: r[C['Status']] === 'Usado',
    usedAt: r[C['Usado em']] || null,
    usedStore: r[C['Loja (uso)']] || null,
    usedBy: r[C['Vendedor']] || null,
    token: r[C['Token']]
  };
}

/* ---------- Apoio ---------- */

function sheet_() {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET);
  if (!sh) throw new Error('Rode setup() antes de publicar.');
  return sh;
}

function rows_(sh) {
  var n = sh.getLastRow() - 1;
  return n > 0 ? sh.getRange(2, 1, n, HEADERS.length).getDisplayValues() : [];
}

function findBy_(col, value) {
  if (!value) return null;
  var data = rows_(sheet_());
  for (var i = 0; i < data.length; i++) if (data[i][C[col]] === value) return { index: i, row: data[i] };
  return null;
}

function lookup_(p) {
  if (p.t) return findBy_('Token', str_(p.t));
  var code = str_(p.code).toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (code.indexOf('VIP') === 0) code = code.slice(3);
  return code.length === 6 ? findBy_('Código', 'VIP-' + code) : null;
}

// Devolve {id,name} se o PIN confere, null se errado, false se bloqueado por excesso de erros.
function storeByPin_(pin) {
  var cache = CacheService.getScriptCache();
  var fails = Number(cache.get('pinfails') || 0);
  if (fails >= CFG.PIN_FAILS_LIMIT) return false;
  if (pin) {
    var st = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(STORES_SHEET);
    var rows = st ? st.getRange(2, 1, Math.max(st.getLastRow() - 1, 1), 3).getDisplayValues() : [];
    for (var i = 0; i < rows.length; i++) {
      if (rows[i][2] && rows[i][2] === pin) return { id: rows[i][0], name: rows[i][1] };
    }
  }
  cache.put('pinfails', String(fails + 1), 900);
  return null;
}

function storeLabel_(id) {
  for (var i = 0; i < CFG.STORES.length; i++) if (CFG.STORES[i][0] === id) return CFG.STORES[i][1];
  return null;
}

function rate_(key, max, seconds) {
  var cache = CacheService.getScriptCache();
  var bucket = key + ':' + Math.floor(Date.now() / (seconds * 1000));
  var n = Number(cache.get(bucket) || 0) + 1;
  cache.put(bucket, String(n), seconds * 2);
  return n <= max;
}

function randomCode_(n) {
  var s = '';
  for (var i = 0; i < n; i++) s += CFG.CODE_ALPHABET[Math.floor(Math.random() * CFG.CODE_ALPHABET.length)];
  return s;
}

function str_(v) { return v == null ? '' : String(v).trim(); }

// Impede que texto digitado vire fórmula na planilha.
function safe_(v) { v = v == null ? '' : String(v); return /^[=+\-@\t\r]/.test(v) ? "'" + v : v; }

function now_() { return Utilities.formatDate(new Date(), CFG.TZ, 'dd/MM/yyyy HH:mm:ss'); }

function formatPhone_(d) {
  return d.length === 11 ? '(' + d.slice(0, 2) + ') ' + d.slice(2, 7) + '-' + d.slice(7)
    : '(' + d.slice(0, 2) + ') ' + d.slice(2, 6) + '-' + d.slice(6);
}

function maskPhone_(p) { var d = String(p).replace(/\D/g, ''); return d ? '(' + d.slice(0, 2) + ') •••••-' + d.slice(-4) : ''; }

function shortName_(n) { var p = String(n).split(' '); return p.length > 1 ? p[0] + ' ' + p[p.length - 1] : p[0]; }

function fail_(message, status) { return { ok: false, status: status || 'error', message: message }; }
