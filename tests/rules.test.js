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
  assert.notEqual(check('가'.repeat(MIN - 1)), '');
  assert.equal(check('가'.repeat(MIN)), '');
  assert.equal(check('가'.repeat(MAX)), '');
  assert.notEqual(check('가'.repeat(MAX + 1)), '');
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
