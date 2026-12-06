/**
 * Courseware quiz receiver — Google Apps Script
 * ------------------------------------------------
 * When a student submits a quiz on the website, this script:
 *   1. adds a row (Submitted, Student, Score, Out of, Percent) to the
 *      spreadsheet of that course, in the tab of that week
 *      (one spreadsheet per course, one tab per week; all attempts are kept)
 *   2. emails the marked worksheet (in the email body, plus PDF and HTML attachments)
 *
 * Settings live in the website repository on GitHub: config/settings.env
 *   RESULTS_EMAIL      who receives the worksheet emails
 *   SHARE_SHEETS_WITH  who gets edit access to the spreadsheets
 *   EMAIL_WORKSHEETS   yes / no
 *   TIMEZONE           e.g. America/Los_Angeles
 * Edit that file on GitHub; the script picks up changes within ~10 minutes
 * (run "reloadSettings" to apply them at once).
 *
 * The course list (and each week's title) is read from assets/courses.js on
 * GitHub, so new courses and weeks get their own spreadsheet and tab automatically.
 *
 * One-time setup (see the setup guide):
 *   - Paste this whole file into a new Apps Script project.
 *   - Choose the function "setup" and click Run. Approve the permissions.
 *   - Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone.
 *   - Copy the Web app URL (ends in /exec) into assets/test-config.js on the website.
 *
 * Optional (Project Settings > Script properties):
 *   STUDENT_CODES   comma-separated codes, e.g.  amy01, ben02  (leave empty to accept any name)
 *   REPO_RAW        only if the website repository moves
 */

var REPO_RAW_DEFAULT = 'https://raw.githubusercontent.com/vickyspianostudio/vickyspianostudio.github.io/main/';
var CACHE_SECONDS = 600;
var MAX_ANSWERS = 100;
var HEADER = ['Submitted', 'Student', 'Score', 'Out of', 'Percent'];
var PROPS = PropertiesService.getScriptProperties();

/* ===================== functions to run from the editor ===================== */

/* Run once (and again after adding a course, if you want its tabs ready before anyone submits). */
function setup() {
  var s = settings_(true), courses = courses_(true), ids = Object.keys(courses);
  if (!ids.length) throw new Error('Could not read the course list from GitHub (assets/courses.js).');
  ids.forEach(function (id) {
    var c = courses[id], ss = spreadsheetFor_(id, c, s);
    c.weeks.forEach(function (title, i) { tabFor_(ss, i + 1, title); });
    Logger.log(c.title + ' (' + c.weeks.length + ' weeks): ' + ss.getUrl());
  });
  Logger.log('Spreadsheets are in the Drive folder "Quiz results": ' + folder_().getUrl());
  Logger.log('Worksheet emails go to: ' + recipients_(s).join(', ') + (yes_(s.EMAIL_WORKSHEETS) ? '' : '  (EMAIL_WORKSHEETS=no, so none are sent)'));
  Logger.log('Emails left today: ' + MailApp.getRemainingDailyQuota());
}

/* Applies a changed config/settings.env (or course list) immediately. */
function reloadSettings() {
  var s = settings_(true), courses = courses_(true);
  Object.keys(courses).forEach(function (id) {
    var ssId = PROPS.getProperty('SS_' + id);
    if (ssId) share_(SpreadsheetApp.openById(ssId), id, s);
  });
  Logger.log('Settings now: ' + JSON.stringify(s));
  Logger.log('Courses: ' + Object.keys(courses).join(', '));
}

/* Sends a sample submission (Week 1 of the first course): adds a "Sample Student" row and emails you. */
function sendTestEmail() {
  var courses = courses_(false), id = Object.keys(courses)[0];
  var r = handle_({ course: id, week: 1, student: 'Sample Student', code: '', studio: "Vicky's Piano Studio",
    answers: [{ question: 'Sample question 1', given: 'A', correct: 'A' }, { question: 'Sample question 2', given: 'B', correct: 'C' }] }, true);
  Logger.log(JSON.stringify(r));
}

/* ===================== web app ===================== */

function doGet() {
  return json_({ ok: true, service: 'courseware quizzes' });
}

function doPost(e) {
  try {
    return json_(handle_(JSON.parse(e.postData.contents), false));
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: 'Could not read the submission.' });
  }
}

function handle_(d, isSample) {
  if (d.website) return { ok: true };                       // hidden field filled in = a bot
  var clean = function (v, n) { return String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').slice(0, n || 300); };
  var student = clean(d.student, 60).trim(), code = clean(d.code, 30).trim();
  if (!student) return { ok: false, error: 'Missing name.' };
  if (/^[=+\-@]/.test(student)) student = "'" + student;    // never let a name run as a spreadsheet formula

  var codes = (PROPS.getProperty('STUDENT_CODES') || '').split(',')
    .map(function (c) { return c.trim().toLowerCase(); }).filter(String);
  if (codes.length && codes.indexOf(code.toLowerCase()) < 0) return { ok: false, error: 'code' };

  var courses = courses_(false), courseId = clean(d.course, 60), course = courses[courseId];
  if (!course) return { ok: false, error: 'Unknown course.' };
  var week = parseInt(d.week, 10);
  if (!(week >= 1 && week <= course.weeks.length)) return { ok: false, error: 'Unknown week.' };

  var cache = CacheService.getScriptCache(), key = 'sub:' + courseId + ':' + week + ':' + student.toLowerCase();
  if (!isSample && cache.get(key)) return { ok: true, duplicate: true };   // same student, same quiz, within 60s

  var answers = (Array.isArray(d.answers) ? d.answers : []).slice(0, MAX_ANSWERS).map(function (a, i) {
    var given = clean(a.given), correct = clean(a.correct);
    return { n: i + 1, question: clean(a.question, 500), given: given, correct: correct, ok: given !== '' && given === correct };
  });
  var score = answers.filter(function (a) { return a.ok; }).length, total = answers.length;
  var s = settings_(false), tz = s.TIMEZONE || Session.getScriptTimeZone();
  var title = course.weeks[week - 1];

  /* 1. spreadsheet row */
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var ss = spreadsheetFor_(courseId, course, s), sh = tabFor_(ss, week, title);
    sh.appendRow([new Date(), student, score, total, total ? score / total : 0]);
  } finally {
    lock.releaseLock();
  }

  /* 2. email */
  if (yes_(s.EMAIL_WORKSHEETS)) {
    var data = {
      studio: clean(d.studio, 80), courseTitle: course.title, week: week, title: title,
      student: student.replace(/^'/, ''), code: code, score: score, total: total,
      when: Utilities.formatDate(new Date(), tz, 'MMM d, yyyy h:mm a') + ' (' + tz + ')', answers: answers
    };
    var html = worksheetHTML(data);
    var file = (data.student.replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-') || 'student') + '-' + courseId + '-week-' + week;
    try {
      var pdf = Utilities.newBlob(html, 'text/html', file + '.html').getAs('application/pdf').setName(file + '.pdf');
      MailApp.sendEmail({
        to: recipients_(s).join(','),
        subject: (isSample ? '[Sample] ' : '') + data.student + ' · ' + course.title + ' · Week ' + week + ' · ' + score + '/' + total,
        htmlBody: html,
        attachments: [pdf, Utilities.newBlob(html, 'text/html', file + '.html')],
        name: 'Courseware quizzes'
      });
    } catch (err) {
      console.error('Row saved, but the email was not sent: ' + err);  // e.g. daily email limit reached
    }
  }
  if (!isSample) cache.put(key, '1', 60);
  return { ok: true, score: score, total: total };
}

/* ===================== spreadsheets ===================== */

function spreadsheetFor_(id, course, s) {
  var ssId = PROPS.getProperty('SS_' + id), ss = null;
  if (ssId) { try { ss = SpreadsheetApp.openById(ssId); } catch (e) { ss = null; } }
  if (!ss) {
    ss = SpreadsheetApp.create('Quiz results · ' + course.title);
    PROPS.setProperty('SS_' + id, ss.getId());
    PROPS.deleteProperty('SHARED_' + id);
    try { DriveApp.getFileById(ss.getId()).moveTo(folder_()); } catch (e) { console.warn(e); }
    var first = ss.getSheets()[0];
    tabFor_(ss, 1, course.weeks[0]);
    if (ss.getSheets().length > 1) ss.deleteSheet(first);
  }
  if (s.TIMEZONE && ss.getSpreadsheetTimeZone() !== s.TIMEZONE) ss.setSpreadsheetTimeZone(s.TIMEZONE);
  share_(ss, id, s);
  return ss;
}

function tabFor_(ss, week, title) {
  var prefix = 'Week ' + (week < 10 ? '0' : '') + week;
  var sheets = ss.getSheets();
  for (var i = 0; i < sheets.length; i++) {
    var n = sheets[i].getName();
    if (n === prefix || n.indexOf(prefix + ' ') === 0) return sheets[i];
  }
  var name = (prefix + ' · ' + String(title || '').replace(/[\[\]\*\?\/\\:']/g, ' ').replace(/\s+/g, ' ').trim()).slice(0, 90).trim();
  var pos = 0;
  sheets.forEach(function (sh, j) { var m = /^Week (\d+)/.exec(sh.getName()); if (m && +m[1] < week) pos = j + 1; });
  var sh = ss.insertSheet(name, pos);
  sh.getRange(1, 1, 1, HEADER.length).setValues([HEADER]).setFontWeight('bold').setBackground('#f1efea');
  sh.setFrozenRows(1);
  sh.getRange('A:A').setNumberFormat('yyyy-mm-dd h:mm am/pm');
  sh.getRange('E:E').setNumberFormat('0%');
  sh.setColumnWidth(1, 170); sh.setColumnWidth(2, 200);
  var pct = sh.getRange('E2:E');
  sh.setConditionalFormatRules([
    SpreadsheetApp.newConditionalFormatRule().whenNumberLessThan(0.6).setBackground('#fde2dd').setRanges([pct]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenNumberGreaterThanOrEqualTo(0.8).setBackground('#dff2e6').setRanges([pct]).build()
  ]);
  return sh;
}

function share_(ss, id, s) {
  var want = emails_(s.SHARE_SHEETS_WITH), done = (PROPS.getProperty('SHARED_' + id) || '').split(',').filter(String);
  var me = (Session.getEffectiveUser().getEmail() || '').toLowerCase();
  want.forEach(function (e) {
    if (e === me || done.indexOf(e) >= 0) return;
    try { ss.addEditor(e); done.push(e); } catch (err) { console.warn('Could not share with ' + e + ': ' + err); }
  });
  PROPS.setProperty('SHARED_' + id, done.join(','));
}

function folder_() {
  var id = PROPS.getProperty('FOLDER_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  var f = DriveApp.createFolder('Quiz results');
  PROPS.setProperty('FOLDER_ID', f.getId());
  return f;
}

/* ===================== settings and course list from GitHub ===================== */

function fetchText_(path, cacheKey, fresh) {
  var cache = CacheService.getScriptCache();
  if (!fresh) { var hit = cache.get(cacheKey); if (hit) return hit; }
  try {
    var r = UrlFetchApp.fetch((PROPS.getProperty('REPO_RAW') || REPO_RAW_DEFAULT) + path, { muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) throw new Error('HTTP ' + r.getResponseCode());
    var text = r.getContentText();
    if (text.length < 90000) cache.put(cacheKey, text, CACHE_SECONDS);
    return text;
  } catch (err) {
    console.warn('Could not fetch ' + path + ': ' + err);
    return null;
  }
}

function settings_(fresh) {
  var text = fetchText_('config/settings.env', 'settings', fresh), s;
  if (text != null) { s = parseEnv_(text); PROPS.setProperty('LAST_SETTINGS', JSON.stringify(s)); }
  else s = JSON.parse(PROPS.getProperty('LAST_SETTINGS') || '{}');      // GitHub unreachable: use last good copy
  if (!emails_(s.RESULTS_EMAIL).length) s.RESULTS_EMAIL = Session.getEffectiveUser().getEmail();
  if (!s.EMAIL_WORKSHEETS) s.EMAIL_WORKSHEETS = 'yes';
  return s;
}

function parseEnv_(text) {
  var out = {};
  String(text).split(/\r?\n/).forEach(function (line) {
    var m = /^\s*([A-Z][A-Z0-9_]*)\s*=\s*(.*?)\s*$/.exec(line);
    if (!m || /^\s*#/.test(line)) return;
    out[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
  });
  return out;
}

function courses_(fresh) {
  var text = fetchText_('assets/courses.js', 'courses', fresh), map;
  if (text != null) {
    map = parseCourses_(text);
    if (Object.keys(map).length) PROPS.setProperty('LAST_COURSES', JSON.stringify(map));
  }
  if (!map || !Object.keys(map).length) map = JSON.parse(PROPS.getProperty('LAST_COURSES') || '{}');
  return map;
}

/* Reads course ids, titles and week titles from courses.js as text (it is never run as code). */
function parseCourses_(text) {
  var map = {}, re = /\bid:\s*"([^"]+)"/g, hits = [], m;
  while ((m = re.exec(text))) hits.push({ id: m[1], at: m.index });
  hits.forEach(function (h, i) {
    var chunk = text.slice(h.at, i + 1 < hits.length ? hits[i + 1].at : text.length);
    var t = /\btitle:\s*"((?:[^"\\]|\\.)*)"/.exec(chunk), w = /\bweeks:\s*\[([\s\S]*?)\]/.exec(chunk);
    if (!t || !w) return;                                             // e.g. the ABRSM / CM group labels
    var weeks = [], sm, sre = /"((?:[^"\\]|\\.)*)"/g;
    while ((sm = sre.exec(w[1]))) weeks.push(unq_(sm[1]));
    if (weeks.length) map[h.id] = { title: unq_(t[1]), weeks: weeks };
  });
  return map;
}

function unq_(s) { try { return JSON.parse('"' + s + '"'); } catch (e) { return s; } }
function emails_(v) { return String(v || '').split(',').map(function (e) { return e.trim().toLowerCase(); }).filter(function (e) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e); }); }
function recipients_(s) { var r = emails_(s.RESULTS_EMAIL); return r.length ? r : [Session.getEffectiveUser().getEmail()]; }
function yes_(v) { return /^(yes|y|true|1|on)$/i.test(String(v || '').trim()); }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/* ---- worksheet template (same as assets/worksheet.js on the website) ---- */
/* Builds the student's marked worksheet as a standalone HTML page.
   The same function is copied into apps-script/Code.gs, so the
   email/PDF and the student's download always look the same.
   d = {studio, courseTitle, week, title, student, code, when, score, total,
        answers:[{n, question, given, correct, ok}]} */
function worksheetHTML(d) {
  var esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  var pct = d.total ? Math.round((d.score / d.total) * 100) : 0;
  var rows = (d.answers || []).map(function (a) {
    return '<tr class="' + (a.ok ? "ok" : "no") + '">' +
      '<td class="n">' + esc(a.n) + '</td>' +
      '<td>' + esc(a.question) + '</td>' +
      '<td>' + (a.given ? esc(a.given) : '<i>No answer</i>') + '</td>' +
      '<td>' + esc(a.correct) + '</td>' +
      '<td class="m">' + (a.ok ? "&#10003;" : "&#10007;") + '</td></tr>';
  }).join("");
  return '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1">' +
    '<title>' + esc(d.student) + ' - Week ' + esc(d.week) + ' quiz</title>' +
    '<style>' +
    'body{font-family:Arial,Helvetica,sans-serif;color:#151515;margin:0;padding:28px;font-size:13px;line-height:1.45}' +
    'h1{font-family:Georgia,serif;font-size:22px;margin:0 0 4px}' +
    '.sub{color:#5d5d5a;margin:0 0 16px}' +
    '.info{width:100%;border-collapse:collapse;margin:0 0 18px}' +
    '.info td{padding:4px 0;vertical-align:top}.info td:first-child{color:#5d5d5a;width:120px}' +
    '.score{font-family:Georgia,serif;font-size:28px;color:#d23a26;font-weight:bold}' +
    '.ans{width:100%;border-collapse:collapse}' +
    '.ans th{text-align:left;font-size:12px;color:#5d5d5a;border-bottom:2px solid #151515;padding:6px}' +
    '.ans td{border-bottom:1px solid #dcdad4;padding:7px 6px;vertical-align:top}' +
    '.ans .n{width:28px;color:#5d5d5a}.ans .m{width:28px;font-size:16px;font-weight:bold;text-align:center}' +
    '.ok .m{color:#1e8a4c}.no .m{color:#d23a26}.no td:nth-child(3){color:#d23a26}' +
    '.foot{margin-top:18px;color:#5d5d5a;font-size:11px}' +
    '</style></head><body>' +
    '<h1>Week ' + esc(d.week) + ' quiz: ' + esc(d.title) + '</h1>' +
    '<p class="sub">' + esc(d.courseTitle) + ' &middot; ' + esc(d.studio) + '</p>' +
    '<table class="info">' +
    '<tr><td>Student</td><td><b>' + esc(d.student) + '</b></td></tr>' +
    (d.code ? '<tr><td>Student code</td><td>' + esc(d.code) + '</td></tr>' : '') +
    '<tr><td>Submitted</td><td>' + esc(d.when) + '</td></tr>' +
    '<tr><td>Score</td><td><span class="score">' + esc(d.score) + ' / ' + esc(d.total) + '</span> &nbsp;(' + pct + '%)</td></tr>' +
    '</table>' +
    '<table class="ans"><thead><tr><th>#</th><th>Question</th><th>Student answer</th><th>Correct answer</th><th></th></tr></thead>' +
    '<tbody>' + rows + '</tbody></table>' +
    '<p class="foot">Generated by the online courseware.</p>' +
    '</body></html>';
}
