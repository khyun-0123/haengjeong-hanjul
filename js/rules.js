// 입력 규칙 (REQ-01, REQ-02). 화면과 테스트가 함께 쓴다.
(function (root) {
  const MIN = 5, MAX = 40;

  const clean = (s) => String(s).normalize('NFKC').replace(/\s+/g, ' ').trim();
  const length = (s) => [...clean(s)].length;

  const BLOCKED = [
    [/[\w.+-]+\s?@\s?[\w-]+\.\w+/, '이메일 주소가 들어 있어요. 지우고 다시 뽑아 주세요.'],
    [/https?:\/\/|www\./i, '링크는 넣을 수 없어요. 지우고 다시 뽑아 주세요.'],
    [/\d{6}[\s.-]*[1-8]\d{6}/, '주민등록번호처럼 보이는 숫자가 있어요. 지우고 다시 뽑아 주세요.'],
    [/(?<!\d)0\d{1,2}[\s.)-]*\d{3,4}[\s.-]*\d{4}(?!\d)/, '전화번호처럼 보이는 숫자가 있어요. 지우고 다시 뽑아 주세요.'],
    [/\d(?:[\s.-]*\d){8,}/, '계좌나 카드 번호처럼 긴 숫자가 있어요. 지우고 다시 뽑아 주세요.'],
  ];

  // 통과하면 빈 문자열, 아니면 사용자에게 보여 줄 안내를 돌려준다.
  function check(text) {
    const t = clean(text);
    if (!t) return '불편했던 일을 한 줄로 적어 주세요.';
    for (const [re, message] of BLOCKED) if (re.test(t)) return message;
    const n = length(t);
    if (n < MIN) return `조금만 더 자세히 적어 주세요. ${MIN}자부터 뽑을 수 있어요.`;
    if (n > MAX) return `${n - MAX}자를 줄여 주세요. ${MAX}자까지 뽑을 수 있어요.`;
    return '';
  }

  const api = { MIN, MAX, clean, length, check };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Rules = api;
})(this);
