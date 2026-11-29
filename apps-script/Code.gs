/**
 * Courseware quiz receiver — Google Apps Script
 * ------------------------------------------------
 * When a student submits a quiz on the website, this script:
 *   1. emails you the marked worksheet (in the email body, plus PDF and HTML attachments)
 *   2. adds a row to the Google Sheet "Courseware quiz submissions"
 *
 * One-time setup (see the setup guide):
 *   - Paste this whole file into a new Apps Script project.
 *   - Choose the function "setup" at the top and click Run. Approve the permissions.
 *   - Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone.
 *   - Copy the Web app URL (ends in /exec) into assets/test-config.js on the website.
 *
 * Optional settings (Project Settings > Script properties):
 *   TEACHER_EMAIL   where emails go (setup fills in your own address)
 *   STUDENT_CODES   comma-separated codes, e.g.  amy01, ben02  (leave empty to accept any name)
 */

var MAX_ANSWERS = 100;
var PROPS = PropertiesService.getScriptProperties();

function setup() {
  if (!PROPS.getProperty('TEACHER_EMAIL')) {
    PROPS.setProperty('TEACHER_EMAIL', Session.getEffectiveUser().getEmail());
  }
  var sheet = getSheet_();
  Logger.log('Emails will go to: ' + PROPS.getProperty('TEACHER_EMAIL'));
  Logger.log('Submissions sheet: ' + sheet.getParent().getUrl());
  Logger.log('Emails left today: ' + MailApp.getRemainingDailyQuota());
}

/* Sends a sample submission to yourself, so you can see the email before students use it. */
function sendTestEmail() {
  handle_({
    studio: "Vicky's Piano Studio", course: 'abrsm-theory', courseTitle: 'ABRSM Music Theory Levels 1 to 5',
    week: 1, title: 'Basic rhythm and extreme time values', student: 'Sample Student', code: '',
    answers: [
      { n: 1, question: 'How many crotchet beats does a semibreve last?', given: '4', correct: '4' },
      { n: 2, question: 'What is the US name for a quaver?', given: 'Quarter note', correct: 'Eighth note' }
    ]
  }, true);
  Logger.log('Sample email sent to ' + PROPS.getProperty('TEACHER_EMAIL'));
}

function doGet() {
  return json_({ ok: true, service: 'courseware tests' });
}

function doPost(e) {
  try {
    var d = JSON.parse(e.postData.contents);
    return json_(handle_(d, false));
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: 'Could not read the submission.' });
  }
}

function handle_(d, isSample) {
  if (d.website) return { ok: true };                       // hidden field filled in = a bot
  var clean = function (s, n) { return String(s == null ? '' : s).slice(0, n || 300); };
  var student = clean(d.student, 60).trim();
  var code = clean(d.code, 30).trim();
  if (!student) return { ok: false, error: 'Missing name.' };

  var codes = (PROPS.getProperty('STUDENT_CODES') || '').split(',')
    .map(function (c) { return c.trim().toLowerCase(); }).filter(String);
  if (codes.length && codes.indexOf(code.toLowerCase()) < 0) return { ok: false, error: 'code' };

  var week = parseInt(d.week, 10) || 0;
  var cache = CacheService.getScriptCache(), key = 'w' + week + ':' + student.toLowerCase();
  if (!isSample && cache.get(key)) return { ok: true, duplicate: true };   // same student, same test, within 60s

  var answers = (Array.isArray(d.answers) ? d.answers : []).slice(0, MAX_ANSWERS).map(function (a, i) {
    var given = clean(a.given), correct = clean(a.correct);
    return { n: i + 1, question: clean(a.question, 500), given: given, correct: correct, ok: given !== '' && given === correct };
  });
  var score = answers.filter(function (a) { return a.ok; }).length;
  var tz = Session.getScriptTimeZone();
  var data = {
    studio: clean(d.studio, 80), courseTitle: clean(d.courseTitle, 120), week: week, title: clean(d.title, 160),
    student: student, code: code, score: score, total: answers.length,
    when: Utilities.formatDate(new Date(), tz, 'MMM d, yyyy h:mm a') + ' (' + tz + ')', answers: answers
  };

  var html = worksheetHTML(data);
  var file = (student.replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-') || 'student') + '-week-' + week + '-quiz';
  var pdf = Utilities.newBlob(html, 'text/html', file + '.html').getAs('application/pdf').setName(file + '.pdf');
  MailApp.sendEmail({
    to: PROPS.getProperty('TEACHER_EMAIL') || Session.getEffectiveUser().getEmail(),
    subject: (isSample ? '[Sample] ' : '') + student + ' · Week ' + week + ' quiz · ' + score + '/' + answers.length,
    htmlBody: html,
    attachments: [pdf, Utilities.newBlob(html, 'text/html', file + '.html')],
    name: 'Courseware quizzes'
  });

  getSheet_().appendRow([new Date(), student, code, clean(d.course, 60), week, data.title, score, answers.length,
    answers.length ? score / answers.length : 0,
    answers.map(function (a) { return a.n + ':' + (a.ok ? '✓' : '✗') + ' ' + a.given; }).join(' | '),
    clean(d.page, 300), isSample ? 'sample' : '']);
  if (!isSample) cache.put(key, '1', 60);
  return { ok: true, score: score, total: answers.length };
}

function getSheet_() {
  var id = PROPS.getProperty('SHEET_ID'), ss;
  if (id) { try { ss = SpreadsheetApp.openById(id); } catch (e) { ss = null; } }
  if (!ss) {
    ss = SpreadsheetApp.create('Courseware quiz submissions');
    var sh = ss.getSheets()[0];
    sh.appendRow(['Submitted', 'Student', 'Code', 'Course', 'Week', 'Test', 'Score', 'Out of', 'Percent', 'Answers', 'Page', 'Note']);
    sh.setFrozenRows(1);
    sh.getRange('I:I').setNumberFormat('0%');
    PROPS.setProperty('SHEET_ID', ss.getId());
  }
  return ss.getSheets()[0];
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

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
