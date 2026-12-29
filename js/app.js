{
  const $ = (id) => document.getElementById(id);
  const PAGE = 12;
  const FIRST = 's7';

  // 저장소. 실제 운영 때는 이 객체만 서버 API로 바꾼다 (docs/decisions.md D-03).
  const KEY = 'rolling-paper-2027';
  const store = {
    load() {
      try {
        const d = JSON.parse(localStorage.getItem(KEY)) || {};
        return {
          mine: (Array.isArray(d.mine) ? d.mine : [])
            .filter((t) => t && DESKS[t.desk] && Number.isInteger(t.no) && !Rules.check(t.text))
            .map((t) => ({ id: String(t.id), no: t.no, desk: t.desk, text: t.text, likes: 0, wish: t.wish && !Rules.check(t.wish) ? t.wish : '' })),
          stamps: Array.isArray(d.stamps) ? d.stamps.map(String) : [],
        };
      } catch { return { mine: [], stamps: [] }; }
    },
    save(d) {
      try { localStorage.setItem(KEY, JSON.stringify(d)); return true; } catch { return false; }
    },
  };

  const samples = SAMPLES.map(([desk, text, likes, wish], i) => ({ id: `s${i + 1}`, no: i + 1, desk, text, likes, wish }));
  let data = store.load();
  let filter = -1;
  let shown = PAGE;
  let metId = FIRST;
  let lastId = '';
  let openId; // 단추를 펼쳐 둔 내 연. 정하지 않았으면 가장 최근 연
  let landed = '';

  const all = () => [...samples, ...data.mine];
  const byId = (id) => all().find((t) => t.id === id);
  const isMine = (t) => t.id[0] === 'u';
  const joined = (t) => data.stamps.includes(t.id);
  const likes = (t) => t.likes + (joined(t) ? 1 : 0);

  // 사용자 글은 항상 textContent로 넣는다.
  function el(tag, props = {}, ...kids) {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...kids);
    return node;
  }
  let toastTimer;
  function toast(message) {
    $('toast').textContent = message;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { $('toast').textContent = ''; }, 4000);
  }
  function save() {
    if (!store.save(data)) toast('이 브라우저에서는 저장할 수 없어요. 창을 닫으면 사라져요.');
  }

  /* 움직임 끄기 */
  const STILL = 'rolling-paper-still';
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const canMove = () => !calm.matches && !document.body.classList.contains('still');
  function setStill(on) {
    document.body.classList.toggle('still', on);
    $('still').querySelector('span').textContent = on ? '움직임 켜기' : '움직임 끄기';
    try { localStorage.setItem(STILL, on ? '1' : ''); } catch { /* 이번 방문에만 적용된다 */ }
  }
  try { if (localStorage.getItem(STILL)) setStill(true); } catch { /* 저장소를 못 쓰면 켠 채로 둔다 */ }
  $('still').hidden = calm.matches;
  $('still').addEventListener('click', () => setStill(!document.body.classList.contains('still')));

  /* 방패연 그림. 300x400 한 장을 그려 두고 머리와 치마만 잘라 쓴다. type이 -1이면 무늬 없는 연 */
  const PATTERNS = [
    '<path d="M0 0h112L0 87z" fill="#d9a23b"/><path d="M300 0H188l112 87z" fill="#d9a23b"/><path d="M0 0h78L0 60z" fill="#b92d20"/><path d="M300 0h-78l78 60z" fill="#b92d20"/>',
    '<path d="M88 0a62 62 0 0 0 124 0z" fill="#27496f"/>',
    '<path d="M0 340h100v60H0z" fill="#b92d20"/><path d="M100 340h100v60H100z" fill="#d9a23b"/><path d="M200 340h100v60H200z" fill="#27496f"/>',
    '<path d="M0 0h150v46H0z" fill="#b92d20"/><path d="M150 0h150v46H150z" fill="#27496f"/>',
    '<g fill="#457960"><circle cx="46" cy="44" r="24"/><circle cx="254" cy="44" r="24"/></g><g fill="#d9a23b"><circle cx="46" cy="142" r="24"/><circle cx="254" cy="142" r="24"/></g>',
  ];
  function kiteSVG(type, box = '0 0 300 400', frame = false) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" aria-hidden="true">`
      + '<path fill-rule="evenodd" d="M0 0h300v400H0zM150 66a50 50 0 1 0 0 100 50 50 0 0 0 0-100z" fill="#fff" class="paper"/>'
      + (PATTERNS[type] || '')
      + `<path d="M0 0l150 116L300 0M150 0v116${frame ? 'V400M0 400L150 116 300 400M0 116h300' : ''}" stroke="#10233d" stroke-opacity=".28" stroke-width="2" fill="none"/>`
      + '<circle cx="150" cy="116" r="50" fill="none" stroke="#10233d" stroke-width="3"/>'
      + (frame ? '<path d="M5 5h290v390H5z" fill="none" stroke="#10233d" stroke-width="10"/>' : '') + '</svg>';
  }
  // 연 종류마다 다른 한지 색
  const PAPER = ['#fff', '#d5e2d3', '#d3dde8', '#f6e7bd', '#f0d5cd'];
  const HEAD = '0 0 300 182', SKIRT = '0 340 300 60';
  // 휴대폰 입력용 연 머리. 입력란이 첫 화면에 들어오도록 키를 낮춘다.
  const lowHead = (type) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 104" aria-hidden="true">'
    + '<path fill-rule="evenodd" d="M0 0h300v104H0zM150 38a28 28 0 1 0 0 56 28 28 0 0 0 0-56z" fill="#fff" class="paper"/>'
    + `<g transform="${type === 3 || type === 0 ? 'scale(1 .57)' : 'translate(64.5) scale(.57)'}">${type === 2 ? '' : PATTERNS[type] || ''}</g>`
    + '<path d="M0 0l150 66L300 0M150 0v66" stroke="#10233d" stroke-opacity=".28" stroke-width="1.500" fill="none"/>'
    + '<circle cx="150" cy="66" r="28" fill="none" stroke="#10233d" stroke-width="2"/></svg>';
  // 구멍에서 아래 두 귀퉁이까지 내려가는 살. 연 길이에 맞춰 늘어난다.
  const ribs = () => el('div', { className: 'ribs', innerHTML: '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 100L50 0l50 100M50 0v100M0 0h100" fill="none" stroke="#10233d" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>' });
  function kite(t, text) {
    const node = el('div', { className: 'kite' }, el('div', { innerHTML: kiteSVG(t.desk, HEAD) }), el('div', { className: 'body', textContent: text }));
    if (t.desk === 2) node.append(el('div', { innerHTML: kiteSVG(2, SKIRT) }));
    node.append(ribs());
    return node;
  }

  /* 공감 */
  function paintJoin(button, t) {
    const on = joined(t);
    button.setAttribute('aria-pressed', on);
    button.innerHTML = kiteSVG(t.desk, '0 0 300 400', true);
    button.append(el('span', { textContent: `나도 겪었어요 ${likes(t)}` }));
  }
  // 공감하면 단추에서 색동 조각이 흩날린다.
  function burst(button) {
    for (let i = 0; i < 12; i++) {
      const bit = el('i', { className: 'bit' });
      bit.style.background = ['#b92d20', '#d9a23b', '#457960', '#27496f', '#cf8d92'][i % 5];
      button.append(bit);
      const a = (i / 12) * Math.PI * 2, x = Math.cos(a) * 118, y = Math.sin(a) * 46;
      bit.animate([{ transform: 'translate(0, 0)', opacity: 1 }, { transform: `translate(${x}px, ${y}px) rotate(${i * 50}deg)`, opacity: 1, offset: 0.6 }, { transform: `translate(${x * 1.1}px, ${y + 22}px) rotate(${i * 90}deg)`, opacity: 0 }],
        { duration: 800, easing: 'cubic-bezier(.15, .7, .4, 1)' }).onfinish = () => bit.remove();
    }
  }
  function toggleJoin(id) {
    const t = byId(id);
    if (!t) return;
    data.stamps = joined(t) ? data.stamps.filter((x) => x !== id) : [...data.stamps, id];
    const on = joined(t);
    toast(on ? '나도 겪었다고 보탰어요.' : '공감을 거뒀어요.');
    save();
    for (const b of document.querySelectorAll('.metoo')) {
      if (b.dataset.id !== id) continue;
      paintJoin(b, t);
      const box = b.closest('.flown') || b.closest('.meet');
      if (box.classList.contains('flown')) box.classList.toggle('up', on);
      if (!canMove()) continue;
      b.animate([{ scale: 1 }, { scale: 0.93, offset: 0.2 }, { scale: on ? 1.07 : 1, offset: 0.55 }, { scale: 1 }], { duration: 380, easing: 'ease-out' });
      if (!on) continue;
      burst(b);
      (box.querySelector('.air') || box.querySelector('.kite')).animate([{ translate: '0 0' }, { translate: '0 -34px', offset: 0.45 }, { translate: box.classList.contains('up') ? '0 -12px' : '0 0' }], { duration: 900, easing: 'ease-out' });
      const plus = el('span', { className: 'plus', textContent: '+1' });
      plus.setAttribute('aria-hidden', 'true');
      b.append(plus);
      plus.animate([{ opacity: 1, translate: '0 0' }, { opacity: 0, translate: '0 -46px' }], { duration: 900 }).onfinish = () => plus.remove();
    }
  }

  function drawMeet() {
    const t = byId(metId);
    $('met').replaceChildren(kite(t, t.text));
    $('me-too').dataset.id = t.id;
    paintJoin($('me-too'), t);
  }
  let queue = [];
  $('next').addEventListener('click', () => {
    queue = queue.filter(byId);
    if (!queue.length) {
      queue = all().map((t) => t.id).filter((id) => id !== metId);
      for (let i = queue.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [queue[i], queue[j]] = [queue[j], queue[i]];
      }
    }
    metId = queue.pop();
    const old = $('met').firstChild, row = $('met').parentElement;
    for (const g of row.querySelectorAll('.ghost')) g.remove();
    if (!canMove()) return drawMeet();
    // 보던 연은 왼쪽 화면 밖으로 날아가고 새 연이 오른쪽에서 들어온다.
    const ghost = el('div', { className: 'ghost' }, old);
    ghost.setAttribute('aria-hidden', 'true');
    ghost.style.width = `${$('met').offsetWidth}px`;
    ghost.style.top = `${$('met').offsetTop}px`;
    row.append(ghost);
    drawMeet();
    ghost.animate([{ transform: 'none' }, { transform: 'translate(24px, 8px) rotate(5deg)', offset: 0.22 },
      { transform: `translate(${-(row.getBoundingClientRect().left + ghost.offsetWidth * 1.3)}px, -150px) rotate(-26deg)` }],
    { duration: 850, easing: 'cubic-bezier(.45, 0, .75, .5)', fill: 'forwards' }).onfinish = () => ghost.remove();
    $('met').animate([{ transform: 'translate(110px, 40px) rotate(14deg)', opacity: 0 }, { transform: 'translate(-10px, -6px) rotate(-3deg)', opacity: 1, offset: 0.75 }, { transform: 'none', opacity: 1 }],
      { duration: 750, delay: 260, easing: 'ease-out', fill: 'backwards' });
  });
  $('me-too').addEventListener('click', () => toggleJoin(metId));

  /* 모두의 하늘 */
  function flown(t, i) {
    const air = el('div', { className: 'air' }, kite(t, t.text));
    const node = el('article', { className: 'flown', tabIndex: -1 }, air);
    node.dataset.id = t.id;
    const look = {
      r: `${isMine(t) ? [-4, 3.5, -2.5][t.no % 3] : [-6, 3, -2, 5, -3.5, 6, 1.5][i % 7]}deg`, y: `${[0, 24, 8, 30, 14][i % 5]}px`, x: `${[-6, 10, 4, -12, 8, 0, -8][i % 7]}px`,
      ty: `${[-13, 9, 14, -8, 11, -15][(t.no + i) % 6]}deg`,
      w: isMine(t) ? '94%' : ['100%', '84%', '92%', '78%', '96%'][t.no % 5],
      d: `${3.2 + (t.no * 7 % 5) * 0.45}s`, delay: `${-(t.no * 13 % 30) / 10}s`,
      paper: isMine(t) ? PAPER[t.desk] : ['#fff', '#f6e7bd', '#f0d5cd', '#fff', '#d5e2d3', '#fff', '#d3dde8'][t.no % 7],
    };
    for (const k in look) node.style.setProperty(`--${k}`, look[k]);
    node.classList.toggle('up', joined(t));
    if (t.wish) air.append(el('div', { className: 'tail' }, el('b', { textContent: '바라는 복' }), t.wish));
    if (!isMine(t)) {
      const join = el('button', { type: 'button', className: 'metoo' });
      join.dataset.id = t.id;
      paintJoin(join, t);
      node.append(join);
    } else {
      node.classList.add('mine');
      const open = t.id === (openId ?? data.mine[data.mine.length - 1].id);
      if (data.mine.length > 1) {
        node.classList.add('folds');
        node.append(el('button', { type: 'button', className: 'fold' }));
      }
      node.append(el('div', { className: 'own' },
        el('p', { className: 'not-filed' }, '민원으로 접수되지는 않았어요. 답변이 필요하면 ', el('a', { href: 'https://www.epeople.go.kr', textContent: '국민신문고' }), '에 남겨 주세요.'),
        el('button', { type: 'button', className: 'save', textContent: '이미지로 저장', onclick: () => saveImage(t) }),
        el('button', { type: 'button', className: 'again', textContent: '연 하나 더 날리기', onclick: again }),
        el('button', { type: 'button', className: 'send', textContent: '친구에게 링크 보내기', onclick: share }),
        el('button', { type: 'button', className: 'erase', textContent: '내 연 지우기', onclick: (e) => {
          if (e.target.dataset.sure) return remove(t);
          e.target.dataset.sure = '1';
          e.target.textContent = '한 번 더 누르면 지워져요';
        } })));
      fold(node, open);
    }
    if (t.id === landed) node.classList.add('landed');
    return node;
  }
  // 내 연이 여럿이면 하나만 단추를 펼친다.
  function fold(node, open) {
    node.querySelector('.own').hidden = !open;
    const b = node.querySelector('.fold');
    if (!b) return;
    b.textContent = open ? '접기' : '저장하거나 지우기';
    b.setAttribute('aria-expanded', open);
  }
  function toggleOwn(node) {
    const open = node.querySelector('.own').hidden;
    openId = open ? node.dataset.id : '';
    grow(() => { for (const n of $('kites').querySelectorAll('.mine')) fold(n, open && n === node); });
  }
  // 목록 길이가 바뀔 때 아래쪽이 뚝 끊기지 않고 밀려나게 한다.
  let growing;
  function grow(change) {
    const box = $('kites'), before = $('sky').offsetHeight;
    growing?.cancel();
    change();
    const to = box.offsetHeight, from = Math.max(0, to - ($('sky').offsetHeight - before));
    if (!canMove() || Math.abs(to - from) < 2) return;
    box.classList.add('growing');
    const run = growing = box.animate([{ height: `${from}px` }, { height: `${to}px` }], { duration: 450 + Math.min(650, Math.abs(to - from) * 0.6), easing: 'cubic-bezier(.4, 0, .2, 1)' });
    run.onfinish = run.oncancel = () => { if (growing === run) box.classList.remove('growing'); };
  }
  const rise = (nodes) => {
    if (!canMove()) return;
    nodes.forEach((n, i) => n.animate([{ opacity: 0, transform: 'translate(-30px, 110px) rotate(-9deg)' }, { opacity: 1, transform: 'none' }], { duration: 750, delay: i * 65, easing: 'cubic-bezier(.2, .7, .3, 1)', fill: 'backwards' }));
  };
  // 화면에 보이는 연만 흔든다.
  const watcher = 'IntersectionObserver' in window
    ? new IntersectionObserver((list) => { for (const e of list) e.target.classList.toggle('off', !e.isIntersecting); }, { rootMargin: '80px' }) : null;
  const listed = () => all()
    .filter((t) => filter < 0 || t.desk === filter)
    .sort((a, b) => ($('sort').value === 'top' ? likes(b) - likes(a) : 0) || b.no - a.no);
  function drawSky() {
    const list = listed();
    $('kites').replaceChildren(...list.slice(0, shown).map(flown));
    watcher?.disconnect();
    for (const node of $('kites').children) watcher?.observe(node);
    $('more').hidden = list.length <= shown;
    const mine = data.mine.length;
    $('tally').textContent = `연 ${all().length}개가 떠 있어요. ${mine ? `${samples.length}개는 가상 예시, ${mine}개는 내가 날린 연이에요.` : '모두 가상 예시예요.'}`;
    $('again-sky').textContent = mine ? '연 하나 더 날리기' : '나도 연 날리기';
    $('filters').replaceChildren(...[-1, ...DESKS.keys()].map((d) => {
      const n = d < 0 ? all().length : all().filter((t) => t.desk === d).length;
      const b = el('button', { type: 'button', textContent: `${d < 0 ? '전체' : DESKS[d].name} ${n}` });
      b.dataset.desk = d;
      b.setAttribute('aria-pressed', d === filter);
      return b;
    }));
  }
  const focusFilter = () => $('filters').querySelector('[aria-pressed=true]').focus({ preventScroll: true });
  $('filters').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    filter = Number(b.dataset.desk);
    shown = PAGE;
    grow(drawSky);
    focusFilter();
  });
  $('sort').addEventListener('change', () => { shown = PAGE; drawSky(); });
  $('more').addEventListener('click', () => {
    const before = shown;
    const list = listed();
    shown += PAGE;
    if (list.length - shown < 5) shown = list.length;
    const added = list.slice(before, shown).map((t, i) => flown(t, before + i));
    grow(() => {
      $('kites').append(...added);
      $('more').hidden = list.length <= shown;
    });
    for (const node of added) watcher?.observe(node);
    rise(added);
    added[0]?.focus({ preventScroll: true });
  });
  $('kites').addEventListener('click', (e) => {
    const b = e.target.closest('.metoo');
    if (b) return toggleJoin(b.dataset.id);
    const own = e.target.closest('.folds');
    if (own && e.target.closest('.fold, .kite')) toggleOwn(own);
  });
  function remove(t) {
    data.mine = data.mine.filter((x) => x.id !== t.id);
    data.stamps = data.stamps.filter((x) => x !== t.id);
    openId = undefined;
    save();
    if (metId === t.id) { metId = FIRST; drawMeet(); }
    drawSky();
    focusFilter();
    toast('내 연을 지웠어요.');
  }

  /* 연 날리기 */
  let flying = false;
  // 연줄을 가로질러 그으면 끊긴다. 버튼과 같은 동작이다.
  let from = null;
  $('cut').addEventListener('pointerdown', (e) => {
    from = e.clientX;
    try { $('cut').setPointerCapture(e.pointerId); } catch { /* 캡처가 안 돼도 영역 안에서는 동작한다 */ }
  });
  $('cut').addEventListener('pointermove', (e) => {
    if (from === null) return;
    const box = $('cut').getBoundingClientRect(), middle = box.left + box.width / 2;
    if ((from < middle - 6 && e.clientX > middle + 10) || (from > middle + 6 && e.clientX < middle - 10)) {
      from = null;
      $('form').querySelector('.go').click();
    }
  });
  for (const type of ['pointerup', 'pointercancel']) $('cut').addEventListener(type, () => { from = null; });

  $('desks').append(...DESKS.map((d, i) => {
    const label = el('label', { title: d.kite, innerHTML: kiteSVG(i, '0 0 300 400', true) });
    label.style.setProperty('--paper', PAPER[i]);
    label.prepend(el('input', { type: 'radio', name: 'desk', value: i }));
    label.append(el('span', { textContent: d.name }));
    return label;
  }));
  const desk = () => { const v = $('form').elements.desk.value; return v === '' ? -1 : Number(v); };
  function showError(id, message) {
    $(id).textContent = message;
    $(id === 'error' ? 'line' : 'wish').setAttribute('aria-invalid', Boolean(message));
  }
  function count() {
    const n = Rules.length($('line').value);
    $('count').textContent = `${n}/${Rules.MAX}`;
    $('count').classList.toggle('over', n > Rules.MAX);
  }
  // 연 한 장. 입력란은 그대로 두고 뒤의 종이만 바꾼다.
  const headOf = (d) => `<div class="tall">${kiteSVG(d, HEAD)}</div><div class="low">${lowHead(d)}</div>`;
  const skirtOf = (d) => (d === 2 ? kiteSVG(2, SKIRT).replace('<svg ', '<svg preserveAspectRatio="none" ') : '');
  function settle() {
    for (const w of $('big').querySelectorAll('.wipe')) {
      const sheet = w.firstChild;
      for (const a of sheet.getAnimations()) a.cancel();
      sheet.style.left = sheet.style.right = sheet.style.width = '';
      w.replaceWith(sheet);
    }
    const sheets = $('big').querySelectorAll('.sheet');
    for (let i = 0; i < sheets.length - 1; i++) sheets[i].remove();
  }
  function changeSheet(d, duration) {
    const big = $('big');
    settle();
    const sheet = el('div', { className: 'sheet', innerHTML: `<div>${headOf(d)}</div><div class="fill"></div><div>${skirtOf(d)}</div>` });
    sheet.setAttribute('aria-hidden', 'true');
    sheet.style.setProperty('--paper', PAPER[d]);
    big.querySelector('.body').before(sheet);
    const W = big.clientWidth, H = big.clientHeight;
    if (!duration || !W || !canMove()) return settle();
    // 비스듬한 창이 지나가며 새 종이를 드러낸다. 안쪽 종이는 반대로 움직여 제자리에 머문다.
    const TILT = 24, pad = H * Math.tan(TILT * Math.PI / 180) / 2, far = W + pad * 2;
    const wipe = el('div', { className: 'wipe' });
    wipe.style.cssText = `left:${-pad}px;width:${far}px`;
    sheet.replaceWith(wipe);
    wipe.append(sheet);
    sheet.style.cssText += `;left:${pad}px;width:${W}px;right:auto`;
    const time = { duration, easing: 'cubic-bezier(.45, 0, .3, 1)', fill: 'both' };
    sheet.animate([{ transform: `skewX(${TILT}deg) translateX(${far}px)` }, { transform: `skewX(${TILT}deg) translateX(0px)` }], time);
    wipe.animate([{ transform: `translateX(${-far}px) skewX(${-TILT}deg)` }, { transform: `translateX(0px) skewX(${-TILT}deg)` }], time).onfinish = () => {
      if (!wipe.isConnected) return;
      settle();
    };
  }
  const mark = (d) => { [...$('desks').children].forEach((label, i) => label.classList.toggle('now', i === d)); };
  // 연을 고르기 전에는 연을 하나씩 바꿔 보여 준다. 치마연은 줄 길이가 달라지므로 뺀다.
  let parade = 0;
  setInterval(() => {
    if (desk() >= 0 || flying || document.hidden || !canMove() || $('form').hidden || $('form').contains(document.activeElement)) return;
    const d = [3, 0, 1, 4][++parade % 4];
    changeSheet(d, 900);
    mark(d);
  }, 3000);
  function dress() {
    const d = desk();
    $('big').querySelector('.head').innerHTML = headOf(3);
    $('big').querySelector('.skirt').innerHTML = skirtOf(d);
    changeSheet(d < 0 ? 3 : d, $('big').querySelector('.sheet') ? 600 : 0);
    [...$('desks').children].forEach((label, i) => label.classList.toggle('on', i === d));
    $('form').parentElement.classList.toggle('skirted', d === 2);
    mark(-1);
    $('line').placeholder = '직접 적거나 아래에서 골라 주세요';
    // 연을 고르기 전에도 예시를 보여 준다. 누르면 그 분류의 연이 함께 골라진다.
    const picks = d < 0 ? [[0, DESKS[0].examples[0]], [1, DESKS[1].examples[0]]] : DESKS[d].examples.map((text) => [d, text]);
    $('examples').replaceChildren(...picks.map(([kind, text]) => el('button', {
      type: 'button', textContent: text, onclick: () => {
        if (desk() !== kind) { $('form').elements.desk[kind].checked = true; $('desk-error').textContent = ''; dress(); $('line').focus({ preventScroll: true }); }
        $('line').value = text; showError('error', ''); count();
      },
    })));
  }
  $('desks').addEventListener('change', () => { $('desk-error').textContent = ''; dress(); $('form').querySelector('.go').scrollIntoView({ block: 'nearest' }); });
  $('line').addEventListener('input', () => { showError('error', ''); count(); });
  $('wish').addEventListener('input', () => showError('wish-error', ''));
  for (const id of ['line', 'wish']) {
    $(id).addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); e.target.form.querySelector('.go').click(); }
    });
  }

  $('form').addEventListener('submit', (e) => {
    e.preventDefault();
    if (flying) return;
    const message = Rules.check($('line').value);
    showError('error', message);
    $('desk-error').textContent = desk() < 0 ? '날려 보낼 연을 하나 골라 주세요.' : '';
    if (desk() < 0) {
      $('form').elements.desk[0].focus({ preventScroll: true });
      $('desks').scrollIntoView({ block: 'nearest' });
      return;
    }
    if (message) { $('line').focus(); return; }
    const t = {
      id: `u${Date.now()}`, desk: desk(), text: Rules.clean($('line').value), likes: 0, wish: '',
      no: Math.max(...all().map((x) => x.no)) + 1,
    };
    data.mine.push(t);
    lastId = t.id;
    openId = undefined;
    save();
    drawSky();
    flying = true;
    $('said').textContent = t.text;
    $('gone').textContent = t.text;
    $('big').querySelector('.body').style.minHeight = `${$('big').querySelector('.body').offsetHeight}px`;
    $('form').classList.add('away');
    setTimeout(() => {
      flying = false;
      $('form').hidden = true;
      $('form').classList.remove('away');
      $('big').querySelector('.body').style.minHeight = '';
      $('form').reset();
      dress();
      count();
      $('luck').hidden = false;
      $('luck-title').focus({ preventScroll: true });
      $('luck').scrollIntoView({ block: innerWidth > 960 ? 'nearest' : 'start' });
    }, canMove() ? 1700 : 0);
  });
  // 마지막 순서: 친구에게 보내기
  function invite(message) {
    $('luck').hidden = true;
    $('invite').hidden = false;
    $('invite-title').focus({ preventScroll: true });
    $('invite').scrollIntoView({ block: innerWidth > 960 ? 'nearest' : 'start' });
    toast(message);
  }
  function reopen() {
    $('luck').hidden = $('invite').hidden = true;
    $('form').hidden = false;
    $('wish').value = '';
    showError('wish-error', '');
  }
  // 새 연을 날릴 준비. 쓰던 글이 있으면 그대로 두고 자리만 옮긴다.
  function again() {
    if (flying) return;
    if ($('form').hidden) { reopen(); drawSky(); }
    $('form').elements.desk[Math.max(0, desk())].focus({ preventScroll: true });
    $('form').scrollIntoView({ block: 'start' });
    toast('새 연을 준비했어요. 불편에 맞는 연부터 골라 주세요.');
  }
  for (const id of ['again', 'again-sky']) $(id).addEventListener('click', again);
  function finish(message) {
    reopen();
    filter = -1;
    shown = PAGE;
    $('sort').value = 'new';
    landed = lastId;
    drawSky();
    landed = '';
    const node = [...$('kites').children].find((n) => n.dataset.id === lastId);
    if (!node) return;
    node.focus({ preventScroll: true });
    node.scrollIntoView({ block: 'center' });
    toast(message);
  }
  $('luck').addEventListener('submit', (e) => {
    e.preventDefault();
    const text = Rules.clean($('wish').value);
    const message = text ? Rules.check(text) : '바라는 복을 적거나, 그냥 내 연을 보러 가도 괜찮아요.';
    showError('wish-error', message);
    if (message) { $('wish').focus(); return; }
    const t = byId(lastId);
    if (t) { t.wish = text; save(); }
    invite('연에 복을 매달았어요.');
  });
  $('skip').addEventListener('click', () => invite('내 연이 설 하늘에 떴어요.'));
  $('see').addEventListener('click', () => finish('여기 내 연이 떠 있어요.'));

  /* 공유용 세로 이미지 (1080x1920) */
  const picture = (svg, w, h) => new Promise((resolve, reject) => {
    const img = new Image(w, h);
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = `data:image/svg+xml,${encodeURIComponent(svg.replace('<svg ', `<svg width="${w}" height="${h}" `))}`;
  });
  async function saveImage(t) {
    const c = el('canvas', { width: 1080, height: 1920 }), g = c.getContext('2d');
    const display = 'Hahmlet, serif', body = '"IBM Plex Sans KR", sans-serif', ink = '#10233d';
    try {
      await Promise.all([document.fonts.load(`900 70px ${display}`, `${t.text}설맞이, 묵은 불편은 날려요바라는 복당신어떤을보낼래요?`),
        document.fonts.load(`600 44px ${body}`, `${t.wish}내가 바꾸고 싶은 행정 불편 한 줄`)]);
    } catch { /* 글꼴을 못 받으면 기본 글꼴로 그린다 */ }
    const sky = g.createLinearGradient(0, 0, 0, 1920);
    sky.addColorStop(0, '#86abc1'); sky.addColorStop(0.35, '#a9c3cf'); sky.addColorStop(0.7, '#dde1d8'); sky.addColorStop(1, '#f2dcbc');
    g.fillStyle = sky; g.fillRect(0, 0, 1080, 1920);
    g.textAlign = 'center';
    const write = (text, font, y, step, max, color = ink) => {
      g.font = font; g.fillStyle = color;
      const lines = wrap(g, text, max);
      lines.forEach((l, i) => g.fillText(l, 0, y + i * step));
      return y + lines.length * step;
    };
    g.save(); g.translate(540, 0);
    write('설맞이, 묵은 불편은 날려요', `900 66px ${display}`, 210, 80, 960);
    g.restore();
    g.save(); g.translate(540, 330); g.rotate(-0.035);
    const W = 720, headH = W * 182 / 300, bodyH = 420, skirtH = t.desk === 2 ? W * 60 / 300 : 0;
    g.drawImage(await picture(kiteSVG(t.desk, HEAD).replace('fill="#fff" class', `fill="${PAPER[t.desk]}" class`), W, headH), -W / 2, 0, W, headH);
    g.fillStyle = PAPER[t.desk]; g.fillRect(-W / 2, headH - 1, W, bodyH + 1);
    if (skirtH) g.drawImage(await picture(kiteSVG(2, SKIRT), W, skirtH), -W / 2, headH + bodyH, W, skirtH);
    // 가운데가 볼록한 종이처럼 보이는 음영. 구멍은 비운다.
    const shade = g.createLinearGradient(-W / 2, 0, W / 2, 0);
    for (const [at, c1] of [[0, 'rgba(16,35,61,.2)'], [0.3, 'rgba(16,35,61,0)'], [0.62, 'rgba(16,35,61,0)'], [1, 'rgba(16,35,61,.26)']]) shade.addColorStop(at, c1);
    g.fillStyle = shade; g.beginPath(); g.rect(-W / 2, 0, W, headH + bodyH + skirtH); g.arc(0, W * 116 / 300, W / 6, 0, 7); g.fill('evenodd');
    g.strokeStyle = ink; g.lineWidth = 6; g.strokeRect(-W / 2, 0, W, headH + bodyH + skirtH);
    g.strokeStyle = 'rgba(16,35,61,.13)'; g.lineWidth = 5; g.beginPath();
    const hole = W * 116 / 300, foot = headH + bodyH + skirtH;
    for (const [x, y] of [[-W / 2, foot], [0, foot], [W / 2, foot], [-W / 2, hole], [W / 2, hole]]) { g.moveTo(0, hole); g.lineTo(x, y); }
    g.stroke();
    write(t.text, `900 66px ${display}`, headH + 92, 92, W - 90);
    if (t.wish) {
      const y = headH + bodyH + skirtH;
      g.fillStyle = ink; g.fillRect(-2, y, 4, 50);
      g.font = `600 44px ${body}`;
      const rows = wrap(g, t.wish, 540).length;
      g.fillStyle = '#f4e0a8'; g.fillRect(-300, y + 50, 600, 112 + rows * 58);
      ['#b92d20', '#d9a23b', '#457960', '#fff', '#27496f', '#cf8d92'].forEach((s, i) => { for (let x = i; x < 24; x += 6) { g.fillStyle = s; g.fillRect(-300 + x * 25, y + 50, 25, 18); } });
      write('바라는 복', `900 42px ${display}`, y + 122, 60, 560);
      write(t.wish, `600 44px ${body}`, y + 182, 58, 540);
    }
    g.restore();
    g.translate(540, 0);
    write('당신은 어떤 불편을 날려 보낼래요?', `900 46px ${display}`, 1706, 60, 960);
    write(/^http/.test(location.protocol) ? (location.host + location.pathname).replace(/\/(index\.html)?$/, '') : '내가 바꾸고 싶은 행정 불편 한 줄', `600 38px ${body}`, 1766, 50, 1000);
    write('캠페인 체험용 이미지이며 민원 접수가 아닙니다', `600 28px ${body}`, 1846, 40, 960);
    c.toBlob(async (blob) => {
      if (!blob) return toast('이미지를 만들지 못했어요. 화면을 캡처해 주세요.');
      // 아이폰·아이패드는 공유 창에서 바로 사진첩에 저장할 수 있다.
      const file = new File([blob], '설맞이-액막이연.png', { type: 'image/png' });
      if (/iPhone|iPad|Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1 && navigator.canShare?.({ files: [file] })) {
        try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; }
      }
      const url = URL.createObjectURL(blob);
      const a = el('a', { href: url, download: '설맞이-액막이연.png' });
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      toast('내 연을 이미지로 저장했어요.');
    });
  }
  function wrap(g, text, max) {
    const lines = [''];
    const fits = (s) => g.measureText(s).width <= max;
    for (const word of text.split(' ')) {
      const last = lines.length - 1;
      const both = lines[last] ? `${lines[last]} ${word}` : word;
      if (fits(both)) { lines[last] = both; continue; }
      if (lines[last]) lines.push('');
      for (const ch of word) { // 띄어쓰기 없이 긴 글도 넘치지 않게
        if (fits(lines[lines.length - 1] + ch)) lines[lines.length - 1] += ch;
        else lines.push(ch);
      }
    }
    return lines;
  }

  async function share() {
    if (!sheet) return copyLink();
    try {
      await navigator.share({ title: document.title, text: '나는 묵은 행정 불편을 설 연에 실어 날렸어. 너도 한 줄 날려 볼래?', url: pageUrl() });
    } catch (e) {
      if (e.name !== 'AbortError') copyLink();
    }
  }
  const pageUrl = () => location.href.split('#')[0];
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(pageUrl());
      toast('링크를 복사했어요. 카카오톡 대화창에 붙여 넣어 보세요.');
    } catch { toast(`링크를 직접 복사해 주세요: ${pageUrl()}`); }
  }
  // 휴대폰은 카카오톡이 들어 있는 공유 창을 열고, 컴퓨터는 링크를 복사한다.
  const sheet = Boolean(navigator.share) && matchMedia('(pointer: coarse)').matches;
  $('send').textContent = sheet ? '카카오톡 등으로 보내기' : '초대 링크 복사하기';
  $('copy').hidden = !sheet;
  for (const id of ['share', 'share-top', 'send']) $(id).addEventListener('click', share);
  $('copy').addEventListener('click', copyLink);

  // 다른 탭에서 바꾼 내용을 반영한다.
  addEventListener('storage', (e) => {
    if (e.key !== KEY && e.key !== null) return;
    data = store.load();
    if (!byId(metId)) metId = FIRST;
    drawMeet();
    drawSky();
  });

  dress();
  count();
  drawMeet();
  drawSky();
}
