const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

const CAPACITY = 20;
const PRICE = 10000;
const SHEET_URL = 'https://script.google.com/macros/s/AKfycbwzqBI6CbTfnSaGhoG0BGaHiuQUGe2em8Z4rxHpL5xJIPouQ8CXOvFcVr9xTsLmjWCK/exec';
const MAIL = 'abrau-mail-v1';
const dates = [
  { id: '12-06', label: '12 июня 2027, суббота', day: 12, month: 'июня' },
  { id: '19-06', label: '19 июня 2027, суббота', day: 19, month: 'июня' },
  { id: '26-06', label: '26 июня 2027, суббота', day: 26, month: 'июня' },
  { id: '03-07', label: '3 июля 2027, суббота', day: 3, month: 'июля' },
  { id: '10-07', label: '10 июля 2027, суббота', day: 10, month: 'июля' },
  { id: '17-07', label: '17 июля 2027, суббота', day: 17, month: 'июля' }
];

const money = (n) => new Intl.NumberFormat('ru-RU').format(n) + ' ₽';
const arrow = '<svg class="arrow" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 12 12 4M7 4h5v5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

function guestsWord(n) {
  const n10 = n % 10;
  const n100 = n % 100;
  if (n10 === 1 && n100 !== 11) return n + ' гость';
  if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return n + ' гостя';
  return n + ' гостей';
}

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

let rowsCache = [];

function loadRows() {
  return rowsCache;
}

function dateKey(value) {
  const s = String(value ?? '').trim();
  const tagged = s.match(/^id(\d{2})_(\d{2})$/);
  if (tagged) return tagged[1] + '-' + tagged[2];
  if (/^\d{2}-\d{2}$/.test(s)) return s;
  const dt = new Date(s);
  if (s && !Number.isNaN(dt.getTime())) {
    const msk = new Date(dt.getTime() + 3 * 60 * 60 * 1000);
    const id = String(msk.getUTCDate()).padStart(2, '0') + '-' + String(msk.getUTCMonth() + 1).padStart(2, '0');
    if (dates.some((d) => d.id === id)) return id;
  }
  return s;
}

function normalizeRow(row) {
  let pairs = row && row.pairs;
  if (typeof pairs === 'string') {
    try { pairs = JSON.parse(pairs); } catch (err) { pairs = []; }
  }
  if (!Array.isArray(pairs)) pairs = [];
  return {
    code: String((row && row.code) || '').trim(),
    dateId: dateKey(row && row.dateId),
    name: String((row && row.name) || '').trim(),
    email: String((row && row.email) || '').trim(),
    notes: String((row && row.notes) || '').trim(),
    guests: Number(row && row.guests) || 0,
    pairs: pairs.filter((item) => item === 'wine' || item === 'soft'),
    total: Number(row && row.total) || 0,
    status: row && row.status === 'active' ? 'active' : 'cancelled',
    created: (row && row.created) || ''
  };
}

function rememberMail(code, email) {
  try {
    const map = JSON.parse(localStorage.getItem(MAIL) || '{}');
    map[code] = email;
    localStorage.setItem(MAIL, JSON.stringify(map));
  } catch (err) {}
}

function recallMail(code) {
  try {
    return (JSON.parse(localStorage.getItem(MAIL) || '{}'))[code] || '';
  } catch (err) {
    return '';
  }
}

async function refreshRows() {
  const res = await fetch(SHEET_URL, { method: 'GET', redirect: 'follow', cache: 'no-store' });
  if (!res.ok) throw new Error('sheet');
  const data = await res.json();
  const rows = Array.isArray(data.rows) ? data.rows : [];
  rowsCache = rows.map(normalizeRow).filter((row) => row.code && row.code !== 'AB-TEST');
  return rowsCache;
}

async function postRow(row) {
  const payload = {
    code: row.code,
    dateId: 'id' + String(row.dateId).replace('-', '_'),
    name: row.name,
    email: row.email || '',
    notes: row.notes || '',
    guests: Number(row.guests) || 0,
    pairs: row.pairs || [],
    total: Number(row.total) || 0,
    status: row.status === 'active' ? 'active' : 'cancelled',
    created: row.created || Date.now()
  };
  try {
    await fetch(SHEET_URL, {
      method: 'POST',
      redirect: 'follow',
      body: JSON.stringify(payload),
      headers: { 'Content-Type': 'text/plain;charset=utf-8' }
    });
  } catch (err) {
    // The table accepts the row, then the browser may be unable to read the reply.
  }
}

async function confirmSaved(row) {
  await postRow(row);
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const fresh = await refreshRows();
    const found = fresh.find((item) => item.code === row.code && item.status === row.status && item.dateId === row.dateId && Number(item.guests) === Number(row.guests));
    if (found) return true;
    await new Promise((resolve) => setTimeout(resolve, 700));
  }
  return false;
}

function seatsLeft(dateId, exceptCode) {
  const used = loadRows()
    .filter((row) => row.status === 'active' && row.dateId === dateId && row.code !== exceptCode)
    .reduce((sum, row) => sum + Number(row.guests || 0), 0);
  return Math.max(0, CAPACITY - used);
}

function pairText(pairs) {
  const list = pairs || [];
  const wine = list.filter((item) => item === 'wine').length;
  const soft = list.length - wine;
  if (!list.length) return 'Не выбрано';
  if (!soft) return 'Винное всем';
  if (!wine) return 'Безалкогольное всем';
  return 'Винное: ' + wine + ' · безалкогольное: ' + soft;
}

function hasWine(pairs) {
  return (pairs || []).includes('wine');
}

function initNav() {
  const toggle = $('.nav-toggle');
  if (!toggle) return;
  const links = $('.links');
  const setOpen = (open) => {
    links.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
  };
  toggle.addEventListener('click', () => setOpen(!links.classList.contains('open')));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') setOpen(false);
  });
}

function renderDates() {
  const grid = $('#dates-grid');
  if (!grid) return;
  grid.innerHTML = dates.map((d) => {
    const left = seatsLeft(d.id);
    const open = left > 0;
    return `<article class="date-card ${open ? '' : 'sold'}"><span class="kicker">Суббота · 19:00</span><div><span class="day">${d.day}</span> <span class="month">${d.month}</span></div><p>Ресторан 1870 · 2027</p><p>${open ? 'Свободно мест: ' + left + ' из ' + CAPACITY : 'Все места заняты'}</p><strong>${money(PRICE)} / гость</strong>${open ? `<a class="btn" href="booking.html?date=${d.id}">Выбрать вечер ${arrow}</a>` : '<button class="btn outline" disabled>Нет мест</button>'}</article>`;
  }).join('');
}

function renderLedger() {
  const host = $('#ledger-rows');
  if (!host) return;
  const rows = loadRows();
  const empty = $('#ledger-empty');
  if (empty) empty.hidden = rows.length > 0;
  if (!rows.length) {
    host.innerHTML = '';
    return;
  }
  host.innerHTML = `<table class="ledger"><thead><tr><th>Код</th><th>Дата</th><th>Имя</th><th>Гости</th><th>Сопровождение</th><th>Статус</th><th></th></tr></thead><tbody>${rows.map((row) => {
    const date = dates.find((d) => d.id === row.dateId);
    const status = row.status === 'active' ? 'Активна' : 'Отменена';
    return `<tr><td data-label="Код">${esc(row.code)}</td><td data-label="Дата">${esc(date ? date.label.split(',')[0] : row.dateId)}</td><td data-label="Имя">${esc(row.name)}</td><td data-label="Гости">${esc(row.guests)}</td><td data-label="Сопровождение">${esc(pairText(row.pairs))}</td><td data-label="Статус">${status}</td><td data-label=""><a href="invitation.html?code=${esc(row.code)}">Открыть</a></td></tr>`;
  }).join('')}</tbody></table>`;
}

function booking() {
  const params = new URLSearchParams(location.search);
  const editCode = params.get('code');
  const existing = editCode ? loadRows().find((row) => row.code === editCode) : null;
  const partyTwo = params.get('party') === '2';
  let count = existing ? existing.guests : (partyTwo ? 2 : 1);
  let pairs = existing ? existing.pairs.slice() : (partyTwo ? ['wine', 'soft'] : ['wine']);
  let selectedId = existing ? existing.dateId : (params.get('date') || '');

  const form = $('#booking-form');
  const select = $('#date-select');
  select.innerHTML = '<option value="">Выберите дату</option>' + dates.map((d) => {
    const left = seatsLeft(d.id, existing && existing.code);
    const shown = seatsLeft(d.id);
    return `<option value="${d.id}" ${left ? '' : 'disabled'}>${d.label} · ${shown ? 'свободно ' + shown : (left ? 'места в этой заявке' : 'нет мест')}</option>`;
  }).join('');
  if (selectedId && [...select.options].some((opt) => opt.value === selectedId && !opt.disabled)) select.value = selectedId;

  if (existing) {
    $('#guest-name').value = existing.name || '';
    $('#guest-email').value = existing.email || recallMail(existing.code) || '';
    $('#guest-notes').value = existing.notes || '';
    $('#booking-title').textContent = 'Изменить бронь';
  }

  const selected = () => dates.find((d) => d.id === select.value) || null;
  const maxGuests = () => {
    const date = selected();
    if (!date) return 6;
    return Math.max(1, Math.min(6, seatsLeft(date.id, existing && existing.code)));
  };

  function paintStay() {
    const date = selected();
    const limit = maxGuests();
    count = Math.min(Math.max(count, 1), limit);
    pairs = Array.from({ length: count }, (_, i) => pairs[i] || 'wine');
    $('#guest-count').textContent = count;
    $('#minus').disabled = count <= 1;
    $('#plus').disabled = count >= limit;
    const freeForEdit = date ? seatsLeft(date.id, existing && existing.code) : 0;
    const shownFree = date ? seatsLeft(date.id) : 0;
    const held = date && existing && existing.status === 'active' && existing.dateId === date.id ? existing.guests : 0;
    $('#guest-limit').textContent = date
      ? (held ? `Свободно ${shownFree} из ${CAPACITY}. Эта заявка держит ещё ${held}. За раз — до ${limit}.` : `Свободно ${freeForEdit} из ${CAPACITY}. За одну заявку — до ${limit}.`)
      : 'Сначала выберите дату: места берутся из таблицы заявок.';
    $('#stay-date').textContent = date ? date.label + ' · 19:00' : 'Дата не выбрана';
    $('#stay-guests').textContent = guestsWord(count);
    $('#stay-pairs').textContent = pairText(pairs);
    $('#stay-count').textContent = count;
    $('#stay-sum').textContent = money(count * PRICE);
    $('#stay-total').textContent = money(count * PRICE);
  }

  function renderPairs() {
    paintStay();
    $('#pairs').innerHTML = pairs.map((value, i) => `
      <div class="pair-row">
        <span>Гость ${i + 1}</span>
        <div class="pair-choices">
          <label class="choice"><input type="radio" name="p${i}" value="wine" ${value === 'wine' ? 'checked' : ''}> Винное</label>
          <label class="choice"><input type="radio" name="p${i}" value="soft" ${value === 'soft' ? 'checked' : ''}> Безалкогольное</label>
        </div>
      </div>`).join('');
  }

  function setErr(input, id, msg) {
    const err = $(id);
    err.textContent = msg || '';
    if (!input) return;
    input.classList.toggle('bad', Boolean(msg));
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
  }

  function checkDate() {
    setErr(select, '#err-date', select.value ? '' : 'Выберите дату вечера.');
  }
  function checkName() {
    setErr($('#guest-name'), '#err-name', $('#guest-name').value.trim() ? '' : 'Напишите имя.');
  }
  function checkEmail() {
    const email = $('#guest-email').value.trim();
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    setErr($('#guest-email'), '#err-email', emailOk ? '' : 'Нужна почта в виде имя@почта.ru. Письмо не отправляем.');
  }
  function validate() {
    checkDate();
    checkName();
    checkEmail();
    const firstBad = [select, $('#guest-name'), $('#guest-email')].find((el) => el.getAttribute('aria-invalid') === 'true');
    if (firstBad) firstBad.focus();
    return !firstBad;
  }

  function showAge() {
    $('#form-screen').hidden = true;
    $('#age-screen').hidden = false;
    $('#age-title').focus();
    $('#booking-title').scrollIntoView({ block: 'start' });
  }

  function showForm() {
    $('#age-screen').hidden = true;
    $('#form-screen').hidden = false;
    $('#booking-title').scrollIntoView({ block: 'start' });
  }

  let saving = false;
  function saveNote(msg) {
    const el = $('#save-error');
    if (el) el.textContent = msg || '';
  }
  async function saveAndGo() {
    if (saving) return;
    paintStay();
    const date = selected();
    if (!date) return;
    const used = new Set(loadRows().map((item) => item.code));
    let code = existing ? existing.code : '';
    while (!code || (!existing && used.has(code))) {
      code = 'AB-' + Math.random().toString(36).slice(2, 6).toUpperCase();
    }
    const row = {
      code,
      dateId: date.id,
      name: $('#guest-name').value.trim(),
      email: $('#guest-email').value.trim(),
      notes: $('#guest-notes').value.trim(),
      guests: count,
      pairs: pairs.slice(),
      total: count * PRICE,
      status: 'active',
      created: existing ? existing.created : Date.now()
    };
    saving = true;
    saveNote('');
    const submit = form.querySelector('[type=submit]');
    const confirm = $('#age-confirm');
    if (submit) submit.disabled = true;
    if (confirm) confirm.disabled = true;
    let done = false;
    try {
      await refreshRows();
      if (seatsLeft(date.id, existing && existing.code) < count) {
        saveNote('На эту дату уже не хватает мест. Выберите другую.');
        select.focus();
        renderPairs();
        return;
      }
      rememberMail(row.code, row.email);
      const ok = await confirmSaved(row);
      if (!ok) {
        saveNote('Таблица не подтвердила запись. Проверьте интернет и повторите.');
        return;
      }
      done = true;
      location.href = 'invitation.html?code=' + encodeURIComponent(row.code);
    } catch (err) {
      saveNote('Таблица заявок сейчас недоступна. Повторите через минуту.');
    } finally {
      if (!done) {
        saving = false;
        if (submit) submit.disabled = false;
        if (confirm) confirm.disabled = false;
      }
    }
  }

  $('#pairs').addEventListener('change', (e) => {
    const match = e.target.name && e.target.name.match(/^p(\d+)$/);
    if (!match) return;
    pairs[Number(match[1])] = e.target.value;
    paintStay();
  });
  select.addEventListener('change', () => {
    checkDate();
    renderPairs();
  });
  $('#guest-name').addEventListener('blur', checkName);
  $('#guest-email').addEventListener('blur', checkEmail);
  $('#guest-name').addEventListener('input', () => setErr($('#guest-name'), '#err-name', ''));
  $('#guest-email').addEventListener('input', () => setErr($('#guest-email'), '#err-email', ''));
  $('#minus').addEventListener('click', () => { count -= 1; renderPairs(); });
  $('#plus').addEventListener('click', () => { count += 1; renderPairs(); });
  $('#age-back').addEventListener('click', showForm);
  $('#age-confirm').addEventListener('click', () => {
    if (!$('#age-yes').checked) {
      setErr($('#age-yes'), '#err-age', 'Подтвердите возраст гостей, которым нальют вино.');
      $('#age-yes').focus();
      return;
    }
    setErr($('#age-yes'), '#err-age', '');
    saveAndGo();
  });
  $('#age-yes').addEventListener('change', () => setErr($('#age-yes'), '#err-age', ''));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!$('#age-screen').hidden) {
      $('#age-confirm').click();
      return;
    }
    if (!validate()) return;
    if (hasWine(pairs)) showAge();
    else saveAndGo();
  });
  renderPairs();
}

function showInvitation() {
  const params = new URLSearchParams(location.search);
  const code = params.get('code');
  const rows = loadRows();
  const row = rows.find((item) => item.code === code) || rows.find((item) => item.status === 'active') || rows[0];
  if (!row) {
    $('#inv-missing').hidden = false;
    $('#inv-content').hidden = true;
    return;
  }
  if (!code) {
    location.replace('invitation.html?code=' + encodeURIComponent(row.code));
    return;
  }
  $('#inv-missing').hidden = true;
  $('#inv-content').hidden = false;
  const date = dates.find((d) => d.id === row.dateId);
  $('#inv-code').textContent = row.code;
  $('#inv-name').textContent = row.name;
  $('#inv-date').textContent = date ? date.label + ' · 19:00' : '';
  $('#inv-guests').textContent = guestsWord(row.guests);
  $('#inv-pairs').textContent = pairText(row.pairs);
  $('#inv-total').textContent = money(row.total || row.guests * PRICE);
  $('#inv-notes').textContent = row.notes || 'Не указаны';
  const active = row.status === 'active';
  $('#inv-status').textContent = active ? 'Заявка в таблице · место учтено' : 'Бронь отменена · места возвращены в таблицу';
  $('#inv-status').classList.toggle('is-off', !active);
  $('#inv-edit').hidden = !active;
  $('#inv-cancel').hidden = !active;
  $('#cancel-ask').hidden = true;
  $('#inv-edit').href = 'booking.html?code=' + encodeURIComponent(row.code);
  $('#inv-cancel').onclick = () => { $('#cancel-ask').hidden = false; $('#cancel-yes').focus(); };
  $('#cancel-no').onclick = () => { $('#cancel-ask').hidden = true; };
  $('#cancel-yes').onclick = async () => {
    const btn = $('#cancel-yes');
    btn.disabled = true;
    const next = { ...row, email: row.email || recallMail(row.code), status: 'cancelled' };
    try {
      const ok = await confirmSaved(next);
      if (!ok) {
        btn.disabled = false;
        $('#inv-status').textContent = 'Не удалось записать отмену. Повторите.';
        return;
      }
      location.href = 'invitation.html?code=' + encodeURIComponent(row.code);
    } catch (err) {
      btn.disabled = false;
      $('#inv-status').textContent = 'Таблица заявок сейчас недоступна. Повторите.';
    }
  };
  const others = rows.filter((item) => item.code !== row.code);
  const list = $('#inv-others');
  list.hidden = !others.length;
  list.innerHTML = others.length ? '<p>Другие заявки</p>' + others.map((item) => `<a href="invitation.html?code=${esc(item.code)}">${esc(item.code)} · ${esc(item.name)}</a>`).join('') : '';
}

async function init() {
  initNav();
  const grid = $('#dates-grid');
  const submit = $('#booking-form [type=submit]');
  if (grid) grid.innerHTML = '<p class="note">Считаем свободные места…</p>';
  if (submit) submit.disabled = true;
  try {
    await refreshRows();
  } catch (err) {
    if (grid) grid.innerHTML = '<p class="note">Таблица заявок сейчас не открывается. Обновите страницу.</p>';
    const empty = $('#ledger-empty');
    if (empty) {
      empty.hidden = false;
      empty.textContent = 'Не удалось прочитать общую таблицу.';
    }
    const limit = $('#guest-limit');
    if (limit) limit.textContent = 'Таблица заявок сейчас недоступна. Обновите страницу.';
    const missing = $('#inv-missing');
    if (missing && $('#inv-title')) {
      missing.hidden = false;
      missing.querySelector('p').textContent = 'Таблица заявок сейчас недоступна. Обновите страницу.';
    }
    return;
  }
  renderDates();
  renderLedger();
  if ($('#booking-form')) booking();
  if ($('#inv-title')) showInvitation();
  if (submit) submit.disabled = false;
}

init();
