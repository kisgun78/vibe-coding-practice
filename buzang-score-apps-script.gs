/**
 * 부장교사 차출 점수 수합용 Google Apps Script
 *
 * 계산기(buzang-score.html)에서 '제출'을 누르면 이 스크립트가 받아서
 * 교감 선생님의 구글 시트에 저장합니다. 이 스크립트는 저장만 하고 조회 기능이 없으므로,
 * 시트를 공유하지 않는 한 다른 선생님은 점수를 볼 수 없습니다.
 *
 * [설정 방법] (교감 또는 담당자 구글 계정으로, 한 번만)
 *  1. 구글 시트를 새로 만든다. (이름 예: 부장교사 차출 점수 수합)
 *  2. 메뉴 [확장 프로그램] → [Apps Script] 를 연다.
 *  3. 기본 코드를 모두 지우고 이 파일 내용을 붙여넣은 뒤 저장한다.
 *  4. 오른쪽 위 [배포] → [새 배포] → 톱니바퀴에서 [웹 앱] 선택
 *       - 다음 사용자로 실행: 나
 *       - 액세스 권한이 있는 사용자: 모든 사용자
 *     [배포] → 권한 승인(“고급” → “안전하지 않음으로 이동” 포함) 진행.
 *  5. 나온 '웹 앱 URL'(https://script.google.com/macros/s/.../exec)을 복사해
 *     buzang-score.html 의 SCRIPT_URL 에 붙여넣는다.
 *  ※ 시트는 다른 선생님과 공유하지 마세요.
 *  ※ 코드를 고친 뒤에는 [배포] → [배포 관리] → 연필 → 버전 '새 버전'으로 다시 배포해야 반영됩니다.
 *
 * 시트 구성 (자동 생성)
 *  - 최종점수: 이름별 가장 최근 제출 1줄 (수합용)
 *  - 제출기록: 모든 제출 이력 (같은 이름으로 여러 번/다른 사람이 제출했는지 확인용)
 */

// ===== 점수 기준 (buzang-score.html 과 동일) =====
const TOTAL_CAREER = [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21,
                      20, 19, 18, 17, 16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5]; // 5년 이하 ~ 36년 이하
const TOTAL_CAREER_OVER = 4; // 36년 초과
const SCHOOL_CAREER = [{ atLeast: 4, score: 11 }, { atLeast: 3, score: 9 }, { atLeast: 2, score: 7 }, { atLeast: 1, score: 5 }];
const HEAD_CAREER = [{ atLeast: 3, score: 40 }, { atLeast: 2, score: 30 }, { atLeast: 1, score: 20 }];

const HEADER = ['제출 시각', '이름', '최종 점수', '① 교육총경력 점수', '② 본교재직 점수', '③ 부장역임 차감',
                '교육총경력', '본교재직경력', '본교부장경력'];

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const data = JSON.parse(e.postData.contents);
    const name = String(data.name || '').trim();
    if (!name || name.length > 20) return reply({ ok: false, error: '이름을 확인해 주세요.' });

    const total = readCareer(data.total);
    const school = readCareer(data.school);
    const head = readCareer(data.head);
    if (!total || !school || !head) return reply({ ok: false, error: '경력 입력값을 확인해 주세요.' });

    // 점수는 서버에서 다시 계산해 저장 (화면 값을 그대로 믿지 않음)
    const s1 = scoreTotalCareer(total);
    const s2 = scoreAtLeast(SCHOOL_CAREER, school.years);
    const s3 = scoreAtLeast(HEAD_CAREER, head.years);
    const final = s1 + s2 - s3;

    const row = [new Date(), name, final, s1, s2, -s3, total.text, school.text, head.text];
    getSheet('제출기록').appendRow(row);
    upsertByName(getSheet('최종점수'), name, row);

    return reply({ ok: true, score: final });
  } catch (err) {
    return reply({ ok: false, error: '저장 중 오류가 발생했습니다.' });
  } finally {
    lock.releaseLock();
  }
}

// 조회 기능 없음: 주소로 직접 열어도 점수가 보이지 않는다
function doGet() {
  return ContentService.createTextOutput('부장교사 차출 점수 제출 전용 주소입니다.');
}

function readCareer(c) {
  c = c || {}; // 비워 둔 항목은 0년으로 본다
  const y = toInt(c.y), m = toInt(c.m), d = toInt(c.d);
  if ([y, m, d].some(n => n === null) || y > 60 || m > 11 || d > 30) return null;
  return { years: y, hasRemainder: m > 0 || d > 0, text: y + '년 ' + m + '개월 ' + d + '일' };
}

function toInt(v) {
  if (v === '' || v === undefined || v === null) return 0;
  const n = Number(v);
  return Number.isInteger(n) && n >= 0 ? n : null;
}

function scoreTotalCareer(c) {
  const ceilYears = Math.max(5, c.hasRemainder ? c.years + 1 : c.years);
  return ceilYears <= 36 ? TOTAL_CAREER[ceilYears - 5] : TOTAL_CAREER_OVER;
}

function scoreAtLeast(table, years) {
  const row = table.find(r => years >= r.atLeast);
  return row ? row.score : 0;
}

function getSheet(title) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(title);
  if (!sheet) {
    sheet = ss.insertSheet(title);
    sheet.appendRow(HEADER);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, HEADER.length).setFontWeight('bold');
  }
  return sheet;
}

function upsertByName(sheet, name, row) {
  const last = sheet.getLastRow();
  if (last > 1) {
    const names = sheet.getRange(2, 2, last - 1, 1).getValues();
    const i = names.findIndex(r => String(r[0]).trim() === name);
    if (i >= 0) {
      sheet.getRange(i + 2, 1, 1, row.length).setValues([row]);
      return;
    }
  }
  sheet.appendRow(row);
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
