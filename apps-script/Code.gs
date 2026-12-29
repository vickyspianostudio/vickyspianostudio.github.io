/**
 * Courseware quiz receiver — Google Apps Script
 * ------------------------------------------------
 * When a student submits a quiz on the website, this script:
 *   1. adds a row (Submitted, Student, Score, Out of, Percent) to the
 *      spreadsheet of that course, in the tab of that week
 *      (one spreadsheet per course, one tab per week; all attempts are kept)
 *   2. emails the marked worksheet (in the email body, plus PDF and HTML attachments)
 *
 * When a student sends their homework progress (the ticks on a week's homework list),
 * it adds a row to the "Homework" tab of that course's spreadsheet. No email is sent.
 *
 * Settings live in the "Settings" tab of your private "Quiz roster" spreadsheet
 * (never on GitHub, so a GitHub break-in cannot redirect student results):
 *   RESULTS_EMAIL      who receives the worksheet emails
 *   SHARE_SHEETS_WITH  who can open the results spreadsheets (the full list: anyone
 *                      else is removed when you run setup or reloadSettings)
 *   EMAIL_WORKSHEETS   yes / no
 *   TIMEZONE           e.g. America/Los_Angeles
 * Email changes apply within a minute. Sharing changes apply when you run
 * "reloadSettings" (or setup); the log lists who was added or removed.
 *
 * The course list (and each week's title) is read from assets/courses.js on
 * GitHub, so new courses and weeks get their own spreadsheet and tab automatically.
 *
 * Students: the private "Quiz roster" spreadsheet (created by setup, in your Drive)
 * lists who may submit. One row per student:
 *   Code | Student name | Courses | Active   (Courses: dropdown of course names, or All courses)
 * Only an active code enrolled in that course is accepted, and the name in the
 * results comes from the roster. A code appears automatically when you type a
 * student's name (clear a Code cell to get a new code); "generateCodes" does the same by hand.
 * Removing a student: set Active to "no" or delete the row (takes effect within a minute).
 *
 * One-time setup (see the setup guide):
 *   - Paste this whole file into a new Apps Script project.
 *   - Choose the function "setup" and click Run. Approve the permissions.
 *   - Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone.
 *   - Copy the Web app URL (ends in /exec) into assets/test-config.js on the website.
 *
 * Optional (Project Settings > Script properties):
 *   REPO_RAW        only if the website repository moves
 */

var VERSION = '2026-12-28 homework progress';
var REPO_RAW_DEFAULT = 'https://raw.githubusercontent.com/vickyspianostudio/vickyspianostudio.github.io/main/';
var CACHE_SECONDS = 600;
var MAX_ANSWERS = 100;
var HEADER = ['Submitted', 'Student', 'Score', 'Out of', 'Percent'];
var HW_TAB = 'Homework';
var HW_HEADER = ['Submitted', 'Student', 'Week', 'Done', 'Out of', 'Percent', 'Not done yet'];
var MAX_HW_ITEMS = 80;
var PROPS = PropertiesService.getScriptProperties();
var ROSTER_HEADER = ['Code', 'Student name', 'Courses', 'Active', 'Notes'];
var CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';     // no I, L, O, 0, 1: easy to read aloud
var ALL_COURSES = 'All courses';
var REJECT_ALERT = 50;
var SETTINGS_ROWS = [
  ['RESULTS_EMAIL', 'Who receives each marked worksheet by email. Several addresses: separate with commas.'],
  ['SHARE_SHEETS_WITH', 'Who can open and edit the six results spreadsheets (you always can). This is the full list: anyone else is removed when you run reloadSettings.'],
  ['EMAIL_WORKSHEETS', 'yes = email each worksheet; no = spreadsheet rows only.'],
  ['TIMEZONE', 'Time zone for the Submitted column, e.g. America/Los_Angeles.']
];                                   // email a warning after this many wrong codes in a day

/* ===================== functions to run from the editor ===================== */

/* Run once (and again after adding a course, if you want its tabs ready before anyone submits). */
function setup() {
  var courses = courses_(true), ids = Object.keys(courses);
  if (!ids.length) throw new Error('Could not read the course list from GitHub (assets/courses.js).');
  var roster = roster_(courses), s = settings_(true);
  ids.forEach(function (id) {
    var c = courses[id], ss = spreadsheetFor_(id, c, s);
    c.weeks.forEach(function (title, i) { tabFor_(ss, i + 1, title); });
    Logger.log(c.title + ' (' + c.weeks.length + ' weeks): ' + ss.getUrl());
  });
  syncSharing_(s);
  rosterTrigger_(roster);
  fillCodes_(roster.getSheetByName('Roster'));
  Logger.log('Automatic student codes: on. Type a student name in the roster and a code appears.');
  Logger.log('Worksheet emails go to: ' + recipients_(s).join(', ') + (yes_(s.EMAIL_WORKSHEETS) ? '' : '  (EMAIL_WORKSHEETS=no, so none are sent)'));
  Logger.log('Emails left today: ' + MailApp.getRemainingDailyQuota());
  Logger.log('Quiz roster (private), with the Settings tab: ' + roster.getUrl());
  Logger.log('Setup finished (script version ' + VERSION + ').');
}

/* Applies the Settings tab (including who can open the spreadsheets) and a changed course list now. */
function reloadSettings() {
  var courses = courses_(true);
  roster_(courses);
  CacheService.getScriptCache().remove('roster');
  var s = settings_(true);
  Logger.log('Worksheet emails go to: ' + recipients_(s).join(', ') + (yes_(s.EMAIL_WORKSHEETS) ? '' : '  (EMAIL_WORKSHEETS=no, so none are sent)'));
  Logger.log('Time zone: ' + s.TIMEZONE);
  syncSharing_(s);
  Logger.log('Courses: ' + Object.keys(courses).join(', '));
}

/* Sends a sample submission (Week 1 of the first course): adds a "Sample Student" row and emails you. */
function sendTestEmail() {
  var courses = courses_(false), id = Object.keys(courses)[0];
  var r = handle_({ course: id, week: 1, code: '', studio: "Vicky's Piano Studio",
    answers: [{ question: 'Sample question 1', given: 'A', correct: 'A' }, { question: 'Sample question 2', given: 'B', correct: 'C' }] }, true);
  Logger.log(JSON.stringify(r));
}

/* Fills in a random code (and Active = yes) for every roster row that has a name but no code. */
function generateCodes() {
  var made = fillCodes_(roster_(courses_(false)).getSheetByName('Roster'));
  Logger.log(made ? made + ' new code(s) added. Give each student their code.' : 'Every student with a name already has a code.');
}

/* Runs by itself whenever the roster is edited (installed by setup): new names get codes at once. */
function onRosterEdit(e) {
  if (!e || !e.range) return;
  var sh = e.range.getSheet();
  if (sh.getName() !== 'Roster' || e.range.getRow() + e.range.getNumRows() - 1 < 2) return;
  fillCodes_(sh);
}

function fillCodes_(sh) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var values = sh.getDataRange().getValues(), col = rosterCols_(values[0]), used = {}, made = 0;
    values.slice(1).forEach(function (r) { var c = normCode_(r[col.code]); if (c) used[c] = 1; });
    for (var i = 1; i < values.length; i++) {
      var name = String(values[i][col.name] || '').trim();
      if (!name || String(values[i][col.code] || '').trim()) continue;
      var code;
      do { code = randomCode_(); } while (used[normCode_(code)]);
      used[normCode_(code)] = 1;
      sh.getRange(i + 1, col.code + 1).setValue(code);
      if (!String(values[i][col.active] || '').trim()) sh.getRange(i + 1, col.active + 1).setValue('yes');
      made++;
    }
    if (made) CacheService.getScriptCache().remove('roster');
    return made;
  } finally {
    lock.releaseLock();
  }
}

/* Makes sure exactly one "on edit" trigger watches the roster. */
function rosterTrigger_(ss) {
  var mine = ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'onRosterEdit'; });
  var ok = mine.filter(function (t) { return t.getTriggerSourceId() === ss.getId(); });
  mine.forEach(function (t) { if (ok.indexOf(t) < 0 || t !== ok[0]) ScriptApp.deleteTrigger(t); });   // old or duplicate ones
  if (!ok.length) ScriptApp.newTrigger('onRosterEdit').forSpreadsheet(ss).onEdit().create();
}

/* ===================== web app ===================== */

function doGet() {
  return json_({ ok: true, service: 'courseware quizzes', features: ['homework'] });
}

function doPost(e) {
  try {
    var d = JSON.parse(e.postData.contents);
    return json_(d && d.kind === 'homework' ? homework_(d) : handle_(d, false));
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: 'Could not read the submission.' });
  }
}

function handle_(d, isSample) {
  if (d.website) return { ok: true };                       // hidden field filled in = a bot
  var clean = function (v, n) { return String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').slice(0, n || 300); };
  var courses = courses_(false), courseId = clean(d.course, 60), course = courses[courseId];
  if (!course) return { ok: false, error: 'Unknown course.' };

  /* who is it? the roster decides; the website only sends the code */
  var student, code = '';
  if (isSample) {
    student = 'Sample Student';
  } else {
    var entry = rosterLookup_(d.code);
    if (!entry) { rejected_(); return { ok: false, error: 'code' }; }
    if (!entry.active) { rejected_(); return { ok: false, error: 'inactive' }; }
    if (entry.courses && entry.courses.indexOf(courseId) < 0) return { ok: false, error: 'course' };
    student = entry.name; code = entry.code;
  }
  if (/^[=+\-@]/.test(student)) student = "'" + student;    // never let a name run as a spreadsheet formula
  var week = parseInt(d.week, 10);
  if (!(week >= 1 && week <= course.weeks.length)) return { ok: false, error: 'Unknown week.' };

  var cache = CacheService.getScriptCache(), key = 'sub:' + courseId + ':' + week + ':' + student.toLowerCase();
  if (!isSample && cache.get(key)) return { ok: true, duplicate: true, student: student.replace(/^'/, '') };   // same student, same quiz, within 60s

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
  return { ok: true, score: score, total: total, student: student.replace(/^'/, '') };
}

/* Homework progress: one row in the course's "Homework" tab. No email (the teacher checks the tab). */
function homework_(d) {
  if (d.website) return { ok: true };
  var clean = function (v, n) { return String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n || 120); };
  var courses = courses_(false), courseId = clean(d.course, 60), course = courses[courseId];
  if (!course) return { ok: false, error: 'Unknown course.' };
  var week = parseInt(d.week, 10);
  if (!(week >= 1 && week <= course.weeks.length)) return { ok: false, error: 'Unknown week.' };
  var entry = rosterLookup_(d.code);
  if (!entry) { rejected_(); return { ok: false, error: 'code' }; }
  if (!entry.active) { rejected_(); return { ok: false, error: 'inactive' }; }
  if (entry.courses && entry.courses.indexOf(courseId) < 0) return { ok: false, error: 'course' };
  var student = entry.name, safe = function (t) { return /^[=+\-@]/.test(t) ? "'" + t : t; };

  var items = (Array.isArray(d.items) ? d.items : []).slice(0, MAX_HW_ITEMS)
    .map(function (it) { return { label: clean(it && it.label), done: !!(it && it.done) }; })
    .filter(function (it) { return it.label; });
  if (!items.length) return { ok: false, error: 'Nothing to send.' };
  var done = items.filter(function (it) { return it.done; }).length, total = items.length;
  var missing = items.filter(function (it) { return !it.done; }).map(function (it) { return it.label; }).join('; ');

  var cache = CacheService.getScriptCache(), key = 'hw:' + courseId + ':' + week + ':' + student.toLowerCase() + ':' + done;
  if (cache.get(key)) return { ok: true, duplicate: true, student: student, done: done, total: total };   // same send within 30s

  var s = settings_(false), lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sh = homeworkTab_(spreadsheetFor_(courseId, course, s));
    sh.appendRow([new Date(), safe(student), week, done, total, done / total, safe(missing || 'All done')]);
  } finally {
    lock.releaseLock();
  }
  cache.put(key, '1', 30);
  return { ok: true, student: student, done: done, total: total };
}

function homeworkTab_(ss) {
  var sh = ss.getSheetByName(HW_TAB);
  if (sh) return sh;
  sh = ss.insertSheet(HW_TAB, ss.getSheets().length);
  sh.getRange(1, 1, 1, HW_HEADER.length).setValues([HW_HEADER]).setFontWeight('bold').setBackground('#f1efea');
  sh.setFrozenRows(1);
  sh.getRange('A:A').setNumberFormat('yyyy-mm-dd h:mm am/pm');
  sh.getRange('F:F').setNumberFormat('0%');
  sh.setColumnWidth(1, 170); sh.setColumnWidth(2, 180); sh.setColumnWidth(3, 60); sh.setColumnWidth(7, 420);
  var pct = sh.getRange('F2:F');
  sh.setConditionalFormatRules([
    SpreadsheetApp.newConditionalFormatRule().whenNumberLessThan(0.5).setBackground('#fde2dd').setRanges([pct]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenNumberEqualTo(1).setBackground('#dff2e6').setRanges([pct]).build()
  ]);
  return sh;
}

/* ===================== spreadsheets ===================== */

function spreadsheetFor_(id, course, s) {
  var ssId = PROPS.getProperty('SS_' + id), ss = null;
  if (ssId) { try { ss = SpreadsheetApp.openById(ssId); } catch (e) { ss = null; } }
  if (!ss) {
    ss = SpreadsheetApp.create('Quiz results · ' + course.title);
    PROPS.setProperty('SS_' + id, ss.getId());
    var first = ss.getSheets()[0];
    tabFor_(ss, 1, course.weeks[0]);
    if (ss.getSheets().length > 1) ss.deleteSheet(first);
  }
  if (s.TIMEZONE && ss.getSpreadsheetTimeZone() !== s.TIMEZONE) ss.setSpreadsheetTimeZone(s.TIMEZONE);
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

/* Makes access to every results spreadsheet match SHARE_SHEETS_WITH exactly (only when you run
   setup or reloadSettings, never during a student's submission). Your own account is never removed. */
function syncSharing_(s) {
  var want = emails_(s.SHARE_SHEETS_WITH), me = (Session.getEffectiveUser().getEmail() || '').toLowerCase();
  var added = {}, removed = {}, problems = [];
  Object.keys(PROPS.getProperties()).filter(function (k) { return k.indexOf('SS_') === 0; }).forEach(function (k) {
    var ss; try { ss = SpreadsheetApp.openById(PROPS.getProperty(k)); } catch (e) { return; }
    var owner = (ss.getOwner() && ss.getOwner().getEmail() || '').toLowerCase();
    var has = {};
    ss.getEditors().forEach(function (u) { has[(u.getEmail() || '').toLowerCase()] = 'editor'; });
    ss.getViewers().forEach(function (u) { var e = (u.getEmail() || '').toLowerCase(); if (!has[e]) has[e] = 'viewer'; });
    Object.keys(has).forEach(function (e) {
      if (!e || e === me || e === owner || want.indexOf(e) >= 0) return;
      try { if (has[e] === 'editor') ss.removeEditor(e); else ss.removeViewer(e); removed[e] = 1; }
      catch (err) { problems.push('could not remove ' + e + ' from ' + ss.getName() + ': ' + err); }
    });
    want.forEach(function (e) {
      if (e === me || e === owner || has[e] === 'editor') return;
      try { ss.addEditor(e); added[e] = 1; } catch (err) { problems.push('could not share ' + ss.getName() + ' with ' + e + ': ' + err); }
    });
  });
  Logger.log('Results spreadsheets can be opened by: you' + (want.filter(function (e) { return e !== me; }).length ? ', ' + want.filter(function (e) { return e !== me; }).join(', ') : ' only'));
  if (Object.keys(added).length) Logger.log('Access added: ' + Object.keys(added).join(', '));
  if (Object.keys(removed).length) Logger.log('Access removed: ' + Object.keys(removed).join(', '));
  problems.forEach(function (p) { Logger.log('Note: ' + p); });
  Logger.log('Reminder: in each spreadsheet\'s Share menu, keep "General access" set to Restricted (the script cannot check this).');
  var rid = PROPS.getProperty('ROSTER_ID');
  if (rid) {
    try {
      var r = SpreadsheetApp.openById(rid), others = r.getEditors().concat(r.getViewers())
        .map(function (u) { return (u.getEmail() || '').toLowerCase(); }).filter(function (e) { return e && e !== me; });
      if (others.length) Logger.log('Warning: your private roster (student codes and settings) is also shared with ' + others.join(', ') + '. Remove them in its Share menu unless that is intended.');
    } catch (e) {}
  }
}

/* ===================== student roster ===================== */

/* Opens (or creates) the private roster spreadsheet and refreshes its "Course IDs" tab. */
function roster_(courses) {
  var id = PROPS.getProperty('ROSTER_ID'), ss = null;
  if (id) { try { ss = SpreadsheetApp.openById(id); } catch (e) { ss = null; } }
  if (!ss) {
    ss = SpreadsheetApp.create('Quiz roster (private)');
    PROPS.setProperty('ROSTER_ID', ss.getId());
    var sh = ss.getSheets()[0];
    sh.setName('Roster');
    sh.getRange(1, 1, 1, ROSTER_HEADER.length).setValues([ROSTER_HEADER]).setFontWeight('bold').setBackground('#f1efea');
    sh.setFrozenRows(1);
    sh.setColumnWidth(1, 110); sh.setColumnWidth(2, 200); sh.setColumnWidth(3, 320); sh.setColumnWidth(4, 70); sh.setColumnWidth(5, 240);
    sh.getRange('A2:A').setNumberFormat('@');
    sh.getRange('D2:D').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['yes', 'no'], true).setAllowInvalid(false).build());
    sh.getRange('A1').setNote('Filled in automatically when you type a student name. To give a student a new code, clear this cell.');
    sh.getRange('D1').setNote('yes = can submit. no = paused / left the course.');
  }

  /* "Settings" tab: created once, prefilled from the values the script used before; never overwritten */
  if (!ss.getSheetByName('Settings')) {
    var old = JSON.parse(PROPS.getProperty('LAST_SETTINGS') || '{}'), me = Session.getEffectiveUser().getEmail();
    var defaults = { RESULTS_EMAIL: old.RESULTS_EMAIL || me, SHARE_SHEETS_WITH: old.SHARE_SHEETS_WITH || '',
                     EMAIL_WORKSHEETS: old.EMAIL_WORKSHEETS || 'yes', TIMEZONE: old.TIMEZONE || Session.getScriptTimeZone() };
    var st = ss.insertSheet('Settings');
    st.getRange(1, 1, 1, 3).setValues([['Setting', 'Value', 'What it does']]).setFontWeight('bold').setBackground('#f1efea');
    st.getRange(2, 1, SETTINGS_ROWS.length, 3).setValues(SETTINGS_ROWS.map(function (r) { return [r[0], defaults[r[0]], r[1]]; }));
    st.setFrozenRows(1); st.setColumnWidth(1, 170); st.setColumnWidth(2, 320); st.setColumnWidth(3, 520);
    st.getRange(2, 1, SETTINGS_ROWS.length, 1).setFontWeight('bold');
    var ew = 2 + SETTINGS_ROWS.map(function (r) { return r[0]; }).indexOf('EMAIL_WORKSHEETS');
    st.getRange(ew, 2).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['yes', 'no'], true).setAllowInvalid(false).build());
  }

  /* "Courses" tab: the list the Courses dropdown offers (refreshed on every setup / reloadSettings) */
  var ref = ss.getSheetByName('Courses') || ss.getSheetByName('Course IDs') || ss.insertSheet('Courses');
  ref.setName('Courses');
  ref.clear();
  var rows = [['Course (shown in the dropdown)', 'Course ID', 'Weeks'], [ALL_COURSES, 'all', '']].concat(
    Object.keys(courses || {}).map(function (k) { return [courses[k].title, k, courses[k].weeks.length]; }));
  ref.getRange(1, 1, rows.length, 3).setValues(rows);
  ref.getRange(1, 1, 1, 3).setFontWeight('bold');
  ref.setColumnWidth(1, 300);

  /* Courses column dropdown: added once, then left alone so your "Allow multiple selections" setting stays */
  var roster = ss.getSheetByName('Roster'), col = roster.getRange('C2:C');
  roster.getRange('A1').setNote('Filled in automatically a moment after you type a student name. To give a student a new code, clear their Code cell.');
  roster.getRange('C1').setNote('Pick the courses this student may submit quizzes for (or All courses). ' +
    'Several courses: in Data > Data validation, set this rule to Display style "Chip" and tick "Allow multiple selections".');
  if (!roster.getRange('C2').getDataValidation()) {
    col.setDataValidation(SpreadsheetApp.newDataValidation()
      .requireValueInRange(ref.getRange('A2:A200'), true)
      .setAllowInvalid(true)
      .setHelpText('Choose from the list. Several courses are allowed once "Allow multiple selections" is ticked.')
      .build());
  }
  return ss;
}

/* Returns {code, name, courses|null, active} for a code, or null. Cached for a minute. */
function rosterLookup_(raw) {
  var want = normCode_(raw);
  if (!want) return null;
  var cache = CacheService.getScriptCache(), list = null, hit = cache.get('roster');
  if (hit) list = JSON.parse(hit);
  else {
    var id = PROPS.getProperty('ROSTER_ID');
    if (!id) return null;
    var values = SpreadsheetApp.openById(id).getSheetByName('Roster').getDataRange().getValues(), col = rosterCols_(values[0]);
    var byName = {}, cmap = courses_(false);
    Object.keys(cmap).forEach(function (k) { byName[key_(k)] = k; byName[key_(cmap[k].title)] = k; });
    list = values.slice(1).map(function (r) {
      var raw = String(r[col.courses] || '').split(/[,;\n]+/).map(key_).filter(String);
      var all = !raw.length || raw.some(function (t) { return t === 'all' || t === key_(ALL_COURSES); });
      var cs = raw.map(function (t) { return byName[t] || t; });
      return { code: normCode_(r[col.code]), name: String(r[col.name] || '').trim(),
               courses: all ? null : cs,
               active: !/^(no|n|false|0|inactive|left)$/i.test(String(r[col.active] || '').trim()) };
    }).filter(function (e) { return e.code && e.name; });
    var json = JSON.stringify(list);
    if (json.length < 90000) cache.put('roster', json, 60);
  }
  for (var i = 0; i < list.length; i++) if (list[i].code === want) return list[i];
  return null;
}

function rosterCols_(header) {
  var h = header.map(function (x) { return String(x).trim().toLowerCase(); });
  var at = function (name, fallback) { var i = h.indexOf(name); return i >= 0 ? i : fallback; };
  return { code: at('code', 0), name: at('student name', 1), courses: at('courses', 2), active: at('active', 3) };
}

function key_(v) { return String(v == null ? '' : v).toLowerCase().replace(/\s+/g, ' ').trim(); }

function normCode_(v) { return String(v == null ? '' : v).toUpperCase().replace(/[^A-Z0-9]/g, ''); }

function randomCode_() {
  var b = Utilities.getUuid().replace(/-/g, ''), out = '';
  for (var i = 0; out.length < 6; i += 2) out += CODE_CHARS.charAt(parseInt(b.substr(i % 30, 2), 16) % CODE_CHARS.length);
  return out.slice(0, 3) + '-' + out.slice(3);
}

/* Counts wrong or paused codes; emails one warning when a day's count reaches REJECT_ALERT. */
function rejected_() {
  try {
    var key = 'REJ_' + Utilities.formatDate(new Date(), 'UTC', 'yyyyMMdd'), n = +(PROPS.getProperty(key) || 0) + 1;
    PROPS.setProperty(key, String(n));
    if (n === REJECT_ALERT) {
      MailApp.sendEmail(recipients_(settings_(false)).join(','), 'Courseware quizzes: many wrong student codes today',
        n + ' quiz submissions were rejected today because of a wrong or paused student code. ' +
        'If your students are not having trouble, someone may be trying to guess codes. ' +
        'Codes are random, so guessing is very unlikely to work, but you can give students new codes with "generateCodes" if you are worried.');
    }
  } catch (e) { console.warn(e); }
}

/* ===================== course list from GitHub (not secret: it only lists the courses) ===================== */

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

/* Reads the Settings tab of the private roster (cached for a minute). */
function settings_(fresh) {
  var cache = CacheService.getScriptCache(), s = null, hit = !fresh && cache.get('settings');
  if (hit) s = JSON.parse(hit);
  else {
    try {
      var st = SpreadsheetApp.openById(PROPS.getProperty('ROSTER_ID')).getSheetByName('Settings');
      s = {};
      st.getDataRange().getValues().slice(1).forEach(function (r) {
        var k = String(r[0] || '').trim().toUpperCase();
        if (/^[A-Z_]+$/.test(k)) s[k] = String(r[1] == null ? '' : r[1]).trim();
      });
      PROPS.setProperty('LAST_SETTINGS', JSON.stringify(s));
    } catch (e) {
      s = JSON.parse(PROPS.getProperty('LAST_SETTINGS') || '{}');      // roster not created yet / unreadable
    }
    cache.put('settings', JSON.stringify(s), 60);
  }
  if (!emails_(s.RESULTS_EMAIL).length) s.RESULTS_EMAIL = Session.getEffectiveUser().getEmail();
  if (!/^(yes|no)$/i.test(s.EMAIL_WORKSHEETS || '')) s.EMAIL_WORKSHEETS = 'yes';
  try { Utilities.formatDate(new Date(), s.TIMEZONE || 'x', 'yyyy'); if (!s.TIMEZONE) throw 0; }
  catch (e) { s.TIMEZONE = Session.getScriptTimeZone(); }
  return s;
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
