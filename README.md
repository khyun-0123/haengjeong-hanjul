# 행정 불편 한 줄 번호표

「내가 바꾸고 싶은 행정 불편 한 줄」 새해 캠페인용 온라인 롤링페이퍼 시안. 민원실 번호표를 뽑듯 한 줄을 쓰고, 뜯어서 벽에 붙이고, 2027년 붉은 양 도장으로 공감한다.

## 실행
설치할 것이 없다. `index.html`을 브라우저로 열거나 `python -m http.server 8000` 후 http://localhost:8000 에 접속한다.

## 검사
```
node --test tests/rules.test.js
python scripts/check_secrets.py --selfcheck
python scripts/check_secrets.py --all
```

## 문서 지도
| 찾는 것 | 위치 |
| --- | --- |
| 요구사항과 제출 조건 | [docs/product.md](docs/product.md) |
| 결정과 이유, 저작권 | [docs/decisions.md](docs/decisions.md) |
| 할 일과 확인 결과 | [docs/tasks.md](docs/tasks.md) |
| AI 작업 규칙 | [AGENTS.md](AGENTS.md) |
| 입력 제한과 개인정보 차단 | [js/rules.js](js/rules.js), [tests/rules.test.js](tests/rules.test.js) |
| 분류와 가상 예시 문구 | [js/data.js](js/data.js) |
| 화면 동작과 저장 | [js/app.js](js/app.js) |

없는 문서: 구조·화면·계획·계약·색인. 정적 한 페이지라 생략했다(D-01).

## 저장과 개인정보
글과 도장은 각자의 브라우저(localStorage)에만 저장된다. 서버로 보내는 데이터는 없다. 글꼴은 Google Fonts에서 받아 온다.
