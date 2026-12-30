const test = require('node:test');
const assert = require('node:assert');
const { check, clean, MAX, MIN } = require('../js/rules.js');

test('평범한 불편은 통과한다', () => {
  for (const s of ['같은 서류를 창구마다 또 내야 해요', '2027년에는 24시간 발급되면 좋겠어요',
    '서류 3종을 30분 동안 5번 냈어요', '2026-12-31 까지라더니 하루 전에 닫혔어요'])
    assert.equal(check(s), '', s);
});
test('개인정보와 링크를 막는다', () => {
  for (const [s, word] of [
    ['연락 주세요 010-1234-5678', '전화번호'], ['연락 주세요 01012345678', '전화번호'],
    ['연락 주세요 ０１０ １２３４ ５６７８', '전화번호'], ['문의는 02)123-4567 로요', '전화번호'],
    ['제 번호 000101-3000000 이에요', '주민등록번호'], ['메일 test@example.com 으로요', '이메일'],
    ['계좌 123-456-789012 입니다', '긴 숫자'], ['여기 https://example.com 보세요', '링크'],
  ]) assert.ok(check(s).includes(word), `${s} → ${check(s)}`);
});
test('길이 경계', () => {
  assert.notEqual(check('   '), '');
  assert.notEqual(check('가나'.repeat(MAX).slice(0, MIN - 1)), '');
  assert.equal(check('가나'.repeat(MAX).slice(0, MIN)), '');
  assert.equal(check('가나'.repeat(MAX).slice(0, MAX)), '');
  assert.notEqual(check('가나'.repeat(MAX).slice(0, MAX + 1)), '');
});
test('줄바꿈은 한 줄로 합친다', () => assert.equal(clean(' 가\n\n나 '), '가 나'));
test('예시 문구도 같은 규칙을 지킨다', () => {
  const { SAMPLES, DESKS } = require('../js/data.js');
  for (const d of DESKS) for (const e of d.examples) assert.equal(check(e), '', e);
  for (const [desk, text, n, wish] of SAMPLES) {
    assert.equal(check(text), '', text);
    if (wish) assert.equal(check(wish), '', wish);
    assert.ok(DESKS[desk] && n >= 0);
  }
});
test('주소·이름·아이디처럼 사람을 알아볼 수 있는 글을 막는다', () => {
  for (const [s, word] of [
    ['000101-3****** 이 번호요', '주민등록번호'], ['공일공 일이삼사로 연락 주세요', '전화번호'], ['123가 4567 차량 견인됐어요', '자동차'],
    ['가상아파트 101동 1203호 살아요', '주소'], ['가상동 12번지 앞이 어두워요', '주소'], ['카톡 아이디 sample123 이에요', '메신저'],
    ['홍길동 주무관이 불친절해요', '이름'], ['홍길동 과장님 때문에 힘들어요', '이름'], ['홍길동 씨가 안 받아요', '이름'], ['제 이름은 홍길동입니다', '이름'], ['여기 sample.com 보세요', '링크'],
  ]) assert.ok(check(s).includes(word), `${s} → ${check(s)}`);
});
test('욕설·비하·위협·광고를 막는다', () => {
  for (const s of ['씨발 또 서류 내래요', '시발 진짜 오래 걸려요', '시1발 왜 이래요', '씨.발 왜 이래요', '병 신 같은 절차예요', 'ㅅㅂ 또 로그아웃됐어요', '이 새끼들 일 안 해요', '공무원은 철밥통이에요', '지랄 맞은 서류네요', 'fuck this form'])
    assert.ok(check(s).includes('욕설'), `${s} → ${check(s)}`);
  assert.ok(check('담당자 죽여버리고 싶어요').includes('해치겠다는'));
  assert.ok(check('카지노 무료 가입하세요').includes('광고'));
  assert.ok(check('너무 힘들어서 죽고 싶어요').includes('109'));
  assert.notEqual(check('ㅋㅋㅋㅋㅋㅋ'), '');
  assert.notEqual(check('아아아아아아'), '');
});
test('욕설과 글자가 겹치는 평범한 민원은 통과한다', () => {
  for (const s of ['등본을 다시 발급받으래요', '증명서를 다시발급 받았어요', '시 발급 서류와 구 발급 서류가 달라요', '간병신청이 너무 복잡해요', '질병신고 창구를 못 찾았어요', '전염병 안내가 늦어요',
    '새끼손가락만 한 글씨라 안 보여요', '화면이 자꾸 꺼져 버려요', '서류를 뒤져야 겨우 찾아요', '안내를 보지 못했어요', '공개 색인을 못 찾겠어요', '쓰레기 배출 요일이 헷갈려요', '마감이 닥쳐서야 알려 줘요',
    '이번에 과장님 결재가 늦대요', '담당 팀장이 매번 바뀌어요', '글씨가 너무 작아요', '날씨가 추운데 밖에서 기다려요', '전화로 5번 물어봤어요', '3번 창구로 2번 갔어요', '오전 10시에 가도 2시간 걸려요',
    '2027년 1월 1일부터 바뀐대요', '1시 발표라더니 안 나와요', '2층에서 3층으로 또 가래요', '너무 오래 걸려요ㅠㅠ', '대출 서류가 너무 많아요', '사망신고 하러 세 번 갔어요', '주민센터 과장님 자리에 없대요', '민원실 팀장님도 모르신대요', '지원과 과장 결재만 일주일이래요', '우리동 동장님도 모르신대요', '정부24 앱이 자꾸 멈춰요'])
    assert.equal(check(s), '', s);
});
test('낱자는 모양을 바꾸지 않는다', () => assert.equal(clean('힘들어요ㅠㅠ'), '힘들어요ㅠㅠ'));
