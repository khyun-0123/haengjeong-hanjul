# AGENTS.md

설 액막이연 콘셉트의 행정 불편 한 줄 롤링페이퍼(D-06, D-07). 정적 웹 한 페이지다. 보고는 한국어로 한다.

## 읽기
| 작업 | 볼 곳 |
| --- | --- |
| 모든 작업 | docs/tasks.md의 첫 미완료 항목, docs/product.md의 해당 REQ·AC |
| 입력 제한·개인정보 | js/rules.js, tests/rules.test.js |
| 화면·동작 | index.html, css/style.css, js/app.js |
| 예시 문구 | js/data.js (모두 가상) |
| 기술·콘셉트 변경 | docs/decisions.md |

## 명령
- 실행: `python -m http.server 8000` 후 http://localhost:8000
- 완료 전: `node --test tests/rules.test.js`, `python scripts/check_secrets.py --all`

## 규칙
- 실제 개인정보를 넣거나 입력란으로 받지 않는다. 사용자 글은 textContent로만 출력한다.
- 이미지·글꼴·음원을 추가하면 이용 조건을 D-05에 적는다. 기관 로고를 쓰지 않는다.
- 가상 예시와 공감 수는 화면에 가상이라고 밝힌다.
- 계속 움직이는 요소는 transform·opacity·rotate만 쓰고, '움직임 끄기'와 움직임 줄이기 설정에서 멈추게 한다.
- img/share.png는 링크 미리보기 그림이다. 첫 화면 디자인이 크게 바뀌면 다시 만든다.
- 기준이 바뀌면 product.md와 테스트를 함께 고친다. 실행하지 않은 검사는 미실행으로 적는다.
- 원격 생성·push·배포·메일 발송은 사용자가 승인한 뒤에만 한다.
