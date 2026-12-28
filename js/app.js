{
  const $ = (id) => document.getElementById(id);
  const PAGE = 12;

  // 저장소. 실제 운영 때는 이 객체만 서버 API로 바꾼다 (docs/decisions.md D-03).
  const KEY = 'rolling-paper-2027';
  const store = {
    load() {
      try {
        const d = JSON.parse(localStorage.getItem(KEY)) || {};
        return {
          mine: (Array.isArray(d.mine) ? d.mine : []).filter((t) => t && DESKS[t.desk] && Number.isInteger(t.no) && !Rules.check(t.text)),
          stamps: Array.isArray(d.stamps) ? d.stamps.map(String) : [],
        };
      } catch { return { mine: [], stamps: [] }; }
    },
    save(d) {
      try { localStorage.setItem(KEY, JSON.stringify(d)); return true; } catch { return false; }
    },
  };

  const samples = SAMPLES.map(([desk, text, likes], i) => ({ id: `s${i + 1}`, no: i + 1, desk, text, likes }));
  let data = store.load();
  let draft = null;
  let filter = -1;
  let shown = PAGE;
  let calledId = 's7';
  let landed = '';

  const all = () => [...samples, ...data.mine];
  const byId = (id) => all().find((t) => t.id === id);
  const isStamped = (t) => data.stamps.includes(t.id);
  const likes = (t) => t.likes + (isStamped(t) ? 1 : 0);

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

  /* 공감 도장 */
  function paintStamp(button, t) {
    const on = isStamped(t);
    button.setAttribute('aria-pressed', on);
    button.setAttribute('aria-label', `${t.no}번에 공감 도장, 지금 ${likes(t)}명`);
    button.innerHTML = '<svg aria-hidden="true"><use href="#sheep"/></svg><span></span>';
    button.lastChild.textContent = `나도요 ${likes(t)}`;
  }
  function toggleStamp(id) {
    const t = byId(id);
    if (!t) return;
    const on = !isStamped(t);
    data.stamps = on ? [...data.stamps, id] : data.stamps.filter((x) => x !== id);
    save();
    for (const b of document.querySelectorAll('.metoo')) {
      if (b.dataset.id !== id) continue;
      paintStamp(b, t);
      b.classList.toggle('stamped', on);
    }
  }

  /* 번호표 */
  function ticket(t, preview) {
    const mine = t.id[0] === 'u';
    const node = el('article', { className: `ticket${mine ? ' mine' : ''}` },
      el('header', {}, el('b', { textContent: t.no }), el('span', { textContent: `${DESKS[t.desk].name} 창구` })),
      el('blockquote', { textContent: t.text }));
    if (preview) return node;
    node.dataset.id = t.id;
    node.tabIndex = -1;
    const stamp = el('button', { type: 'button', className: 'metoo' });
    stamp.dataset.id = t.id;
    paintStamp(stamp, t);
    node.append(stamp);
    if (mine) {
      node.append(el('div', { className: 'own' },
        el('button', { type: 'button', textContent: '이미지로 저장', onclick: () => saveImage(t) }),
        el('button', { type: 'button', textContent: '벽에서 떼기', onclick: () => detach(t) })));
    }
    if (t.id === landed) node.classList.add('landed');
    return node;
  }

  /* 벽 */
  const columns = () => (innerWidth < 600 ? 1 : innerWidth < 960 ? 2 : 3);
  let drawnColumns = 0;
  function drawWall() {
    const list = all()
      .filter((t) => filter < 0 || t.desk === filter)
      .sort((a, b) => ($('sort').value === 'top' ? likes(b) - likes(a) : 0) || b.no - a.no);
    drawnColumns = columns();
    const strips = Array.from({ length: Math.min(drawnColumns, list.length) }, () => el('div', { className: 'strip' }));
    list.slice(0, shown).forEach((t, i) => strips[i % strips.length].append(ticket(t)));
    $('strips').replaceChildren(...strips);
    $('more').hidden = list.length <= shown;

    const mine = data.mine.length;
    $('tally').textContent = `번호표 ${all().length}장이 붙어 있어요. ${mine ? `${samples.length}장은 가상 예시, ${mine}장은 내가 붙인 것이에요.` : '모두 가상 예시예요.'}`;
    $('filters').replaceChildren(...[-1, ...DESKS.keys()].map((d) => {
      const n = d < 0 ? all().length : all().filter((t) => t.desk === d).length;
      const b = el('button', { type: 'button', textContent: `${d < 0 ? '전체' : DESKS[d].name} ${n}` });
      b.dataset.desk = d;
      b.setAttribute('aria-pressed', d === filter);
      return b;
    }));
  }
  $('filters').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    filter = Number(b.dataset.desk);
    shown = PAGE;
    drawWall();
    $('filters').querySelector('[aria-pressed=true]').focus();
  });
  $('sort').addEventListener('change', () => { shown = PAGE; drawWall(); });
  $('more').addEventListener('click', () => {
    const seen = new Set([...document.querySelectorAll('.strips .ticket')].map((n) => n.dataset.id));
    shown += PAGE;
    drawWall();
    [...document.querySelectorAll('.strips .ticket')].find((n) => !seen.has(n.dataset.id))?.focus({ preventScroll: true });
  });
  $('strips').addEventListener('click', (e) => {
    const b = e.target.closest('.metoo');
    if (b) toggleStamp(b.dataset.id);
  });
  addEventListener('resize', () => { if (columns() !== drawnColumns) drawWall(); });

  function detach(t) {
    data.mine = data.mine.filter((x) => x.id !== t.id);
    data.stamps = data.stamps.filter((x) => x !== t.id);
    save();
    if (calledId === t.id) { calledId = 's7'; drawCall(); }
    drawWall();
    $('filters').querySelector('[aria-pressed=true]').focus();
    toast(`${t.no}번 번호표를 뗐어요.`);
  }

  /* 호출판 */
  let audio;
  function dingdong() {
    if (!$('sound').checked) return;
    try {
      audio ||= new AudioContext();
      audio.resume();
      [[784, 0], [622, 0.42]].forEach(([hz, at]) => {
        const osc = audio.createOscillator(), gain = audio.createGain(), t0 = audio.currentTime + at;
        osc.frequency.value = hz;
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.exponentialRampToValueAtTime(0.16, t0 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.9);
        osc.connect(gain).connect(audio.destination);
        osc.start(t0);
        osc.stop(t0 + 1);
      });
    } catch { /* 소리가 없어도 참여에는 지장이 없다 */ }
  }
  function drawCall() {
    const t = byId(calledId);
    $('called').replaceChildren(el('b', { textContent: t.no }),
      el('p', {}, el('small', { textContent: `${DESKS[t.desk].name} 창구` }), t.text));
    $('me-too').dataset.id = t.id;
    $('me-too').classList.remove('stamped');
    paintStamp($('me-too'), t);
  }
  let queue = [];
  $('next').addEventListener('click', () => {
    queue = queue.filter((id) => byId(id));
    if (!queue.length) {
      queue = all().map((t) => t.id).filter((id) => id !== calledId);
      for (let i = queue.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [queue[i], queue[j]] = [queue[j], queue[i]];
      }
    }
    calledId = queue.pop();
    drawCall();
    dingdong();
  });
  $('me-too').addEventListener('click', () => toggleStamp(calledId));

  /* 발급기 */
  $('desks').append(...DESKS.map((d, i) => el('label', {},
    el('input', { type: 'radio', name: 'desk', value: i, checked: i === 0 }), el('span', { textContent: d.name }))));
  const desk = () => Number($('form').elements.desk.value);
  const hint = () => { $('line').placeholder = DESKS[desk()].hint; };
  function showError(message) {
    $('error').textContent = message;
    $('line').setAttribute('aria-invalid', Boolean(message));
  }
  function count() {
    const n = Rules.length($('line').value);
    $('count').textContent = `${n}/${Rules.MAX}`;
    $('count').classList.toggle('over', n > Rules.MAX);
  }
  $('desks').addEventListener('change', hint);
  $('line').addEventListener('input', () => { showError(''); count(); });
  $('line').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); $('form').requestSubmit(); }
  });

  $('form').addEventListener('submit', (e) => {
    e.preventDefault();
    const message = Rules.check($('line').value);
    showError(message);
    if (message) { $('line').focus(); return; }
    draft = {
      id: `u${Date.now()}`, desk: desk(), text: Rules.clean($('line').value), likes: 0,
      no: Math.max(...all().map((t) => t.no)) + 1,
    };
    $('fresh').replaceChildren(ticket(draft, true));
    $('form').hidden = true;
    $('out').hidden = false;
    $('out').classList.add('printing');
    $('attach').focus({ preventScroll: true });
    $('out').scrollIntoView({ block: 'center' });
    toast(`${draft.no}번 번호표가 나왔어요.`);
  });
  function resetKiosk() {
    $('out').hidden = true;
    $('out').classList.remove('printing');
    $('form').hidden = false;
    draft = null;
  }
  $('redo').addEventListener('click', () => { resetKiosk(); $('line').focus(); });
  $('attach').addEventListener('click', () => {
    if (!draft) return;
    const t = draft;
    data.mine.push(t);
    save();
    landed = t.id;
    filter = -1;
    shown = PAGE;
    $('sort').value = 'new';
    $('line').value = '';
    count();
    resetKiosk();
    drawWall();
    landed = '';
    const node = document.querySelector(`.strips [data-id="${t.id}"]`);
    node.focus({ preventScroll: true });
    node.scrollIntoView({ block: 'center' });
    toast(`${t.no}번 번호표를 붙였어요.`);
  });

  /* 이미지 저장 */
  async function saveImage(t) {
    const W = 1080, H = 1080;
    const c = el('canvas', { width: W, height: H }), g = c.getContext('2d');
    const display = '"Gasoek One", sans-serif', hand = '"Nanum Pen Script", cursive', body = '"IBM Plex Sans KR", sans-serif';
    try {
      await Promise.all([
        document.fonts.load(`150px ${display}`, `${t.no}`), document.fonts.load(`104px ${hand}`, t.text),
        document.fonts.load(`600 36px ${body}`, '내가 바꾸고 싶은 행정 불편 한 줄 창구'),
      ]);
    } catch { /* 글꼴을 못 받으면 기본 글꼴로 그린다 */ }
    g.fillStyle = '#93cdbc'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#0d4742'; g.fillRect(90, 90, 900, 36);
    g.fillStyle = '#fff';
    g.beginPath(); g.moveTo(130, 108); g.lineTo(950, 108); g.lineTo(950, 960);
    for (let x = 950, i = 0; i < 20; i++, x -= 41) { g.lineTo(x - 20.5, 990); g.lineTo(x - 41, 960); }
    g.closePath(); g.fill();
    g.fillStyle = '#132a28'; g.textBaseline = 'alphabetic';
    g.font = `150px ${display}`; g.fillText(t.no, 185, 310);
    g.font = `600 38px ${body}`; g.textAlign = 'right'; g.fillText(`${DESKS[t.desk].name} 창구`, 895, 300); g.textAlign = 'left';
    g.font = `104px ${hand}`;
    const lines = wrap(g, t.text, 710);
    lines.forEach((l, i) => g.fillText(l, 185, 450 + i * 108));
    g.font = `600 32px ${body}`; g.fillText('내가 바꾸고 싶은 행정 불편 한 줄', 185, 900);
    c.toBlob((blob) => {
      if (!blob) return toast('이미지를 만들지 못했어요. 화면을 캡처해 주세요.');
      const url = URL.createObjectURL(blob);
      const a = el('a', { href: url, download: `번호표-${t.no}.png` });
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      toast('번호표 이미지를 저장했어요.');
    });
  }
  function wrap(g, text, max) {
    const lines = [''];
    const fits = (s) => g.measureText(s).width <= max;
    for (const word of text.split(' ')) {
      const last = lines.length - 1;
      const joined = lines[last] ? `${lines[last]} ${word}` : word;
      if (fits(joined)) { lines[last] = joined; continue; }
      if (lines[last]) lines.push('');
      for (const ch of word) { // 띄어쓰기 없이 긴 글도 넘치지 않게
        if (fits(lines[lines.length - 1] + ch)) lines[lines.length - 1] += ch;
        else lines.push(ch);
      }
    }
    return lines;
  }

  $('share').addEventListener('click', async () => {
    const url = location.href.split('#')[0];
    try {
      if (navigator.share) await navigator.share({ title: document.title, text: '내가 바꾸고 싶은 행정 불편 한 줄, 번호표를 뽑아 보세요.', url });
      else { await navigator.clipboard.writeText(url); toast('링크를 복사했어요.'); }
    } catch (e) {
      if (e.name !== 'AbortError') toast(`링크를 직접 복사해 주세요: ${url}`);
    }
  });

  // 다른 탭에서 바꾼 내용을 반영한다.
  addEventListener('storage', (e) => {
    if (e.key !== KEY && e.key !== null) return;
    data = store.load();
    if (!byId(calledId)) calledId = 's7';
    drawCall();
    drawWall();
  });

  hint();
  count();
  drawCall();
  drawWall();
}
