/* ============================================================
   booking.js — БРОНИРОВАНИЕ (booking.html)

   Календарь со свободными слотами, выбор числа игроков,
   промокоды и автоматический пересчёт стоимости.
   ============================================================ */

// Часы, в которые начинаются игры
const TIME_SLOTS = [10, 12, 14, 16, 18, 20];

/* ---------- Слоты ---------- */

// Слот занят, если: время уже прошло, он забронирован на этом сайте
// или (для демонстрации) «занят кем-то ещё».
function isSlotBusy(quest, date, hour, index) {
  if (date === todayKey() && hour <= new Date().getHours()) return true;
  if (bookings.isTaken(quest.id, date, hour)) return true;

  // Демо-занятость зависит от даты и квеста. В настоящем проекте
  // эти данные приходили бы с сервера.
  const seed = [...(date + quest.id)].reduce((hash, char) => (hash * 31 + char.charCodeAt(0)) | 0, 7);
  return Math.abs(seed >> index) % 3 === 0;
}

// Список свободных часов квеста на дату
const freeSlots = (quest, date) =>
  TIME_SLOTS.filter((hour, index) => !isSlotBusy(quest, date, hour, index));

/* ---------- Промокоды и цена ---------- */

// Ищет промокод в PROMO_CODES (data.js), регистр не важен
function findPromo(code) {
  const key = code.trim().toUpperCase();
  return PROMO_CODES[key] ? { code: key, ...PROMO_CODES[key] } : null;
}

// Считает стоимость: цена квеста + доплата за игроков − скидка по промокоду
function calcPrice(quest, players, promo) {
  const base = quest.price;
  const extra = Math.max(0, players - quest.players[0]) * EXTRA_PLAYER_PRICE;
  const subtotal = base + extra;

  let discount = 0;
  if (promo) {
    discount = promo.percent
      ? Math.round((subtotal * promo.percent) / 100)
      : Math.min(promo.amount, subtotal);
  }
  return { base, extra, discount, subtotal, total: subtotal - discount };
}

/* ---------- Страница ---------- */

function initBooking() {
  // Элементы страницы
  const form = $('#bf');
  const questSelect = $('#bq');
  const calendarBox = $('#cal');
  const dateInput = $('#bd');
  const slotsBox = $('#sl');
  const slotsInfo = $('#sli');
  const playersInput = $('#bp');
  const summaryBox = $('#sum');
  const promoInput = $('#promo');
  const promoButton = $('#promoBtn');
  const promoMessage = $('#promoMsg');

  // Состояние формы
  const today = new Date();
  let viewYear = today.getFullYear();   // какой месяц показан в календаре
  let viewMonth = today.getMonth();
  let selectedDate = todayKey();        // выбранная дата
  let selectedHour = null;              // выбранное время (час) или null
  let promo = null;                     // применённый промокод или null

  const selectedQuest = () => findQuest(questSelect.value);

  /* --- Квест: список и выбор из адреса --- */

  // Пункт «Выберите квест» уже есть в booking.html, добавляем остальные
  questSelect.insertAdjacentHTML('beforeend', QUESTS
    .map((quest) => `<option value="${quest.id}">${quest.title}</option>`)
    .join(''));

  // Пришли со страницы квеста (?quest=3) — выбираем его, иначе «Выберите квест»
  questSelect.value = urlParams.get('quest') || '';
  if (!questSelect.value) questSelect.value = '';

  /* --- Игроки: допустимое число зависит от квеста --- */

  function updatePlayers() {
    const quest = selectedQuest();
    playersInput.disabled = !quest;
    if (!quest) {
      playersInput.value = '';
      return;
    }
    playersInput.min = quest.players[0];
    playersInput.max = quest.players[1];
    playersInput.value = Math.min(
      Math.max(Number(playersInput.value) || quest.players[0], quest.players[0]),
      quest.players[1]
    );
  }

  /* --- Календарь --- */

  function renderCalendar() {
    const quest = selectedQuest();
    const firstDay = new Date(viewYear, viewMonth, 1);
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const offset = (firstDay.getDay() + 6) % 7;   // пустые клетки до 1-го числа (неделя с понедельника)
    const monthsAhead = (viewYear - today.getFullYear()) * 12 + viewMonth - today.getMonth();
    const monthTitle = firstDay.toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' });

    const weekdays = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']
      .map((name) => `<div class="cal-wd">${name}</div>`)
      .join('');

    let days = '<div></div>'.repeat(offset);
    for (let day = 1; day <= daysInMonth; day++) {
      const key = dateKey(viewYear, viewMonth, day);
      const isPast = key < todayKey();
      const free = quest && !isPast ? freeSlots(quest, key).length : null;

      // Цвет точки: нет мест — красный, 1–2 — жёлтый, больше — зелёный
      const status = free === null ? '' : free === 0 ? 'cal-day--full' : free <= 2 ? 'cal-day--few' : 'cal-day--free';
      const disabled = isPast || free === 0;

      days += `
        <button type="button" class="cal-day ${status} ${key === selectedDate ? 'is-selected' : ''}"
                data-date="${key}" ${disabled ? 'disabled' : ''}>${day}</button>`;
    }

    calendarBox.classList.toggle('is-locked', !quest);
    calendarBox.innerHTML = `
      <div class="cal-head">
        <button type="button" class="btn btn-ghost btn-sm" data-nav="-1" aria-label="Предыдущий месяц"
                ${monthsAhead <= 0 ? 'disabled' : ''}>‹</button>
        <div class="cal-title">${monthTitle}</div>
        <button type="button" class="btn btn-ghost btn-sm" data-nav="1" aria-label="Следующий месяц"
                ${monthsAhead >= 5 ? 'disabled' : ''}>›</button>
      </div>
      <div class="cal-grid">${weekdays}${days}</div>
      ${quest ? '' : '<div class="small text-body-secondary text-center mt-2">Выберите квест, чтобы увидеть свободные дни</div>'}
    `;
  }

  /* --- Время: слоты выбранного дня --- */

  function renderSlots() {
    const quest = selectedQuest();
    dateInput.value = selectedDate;

    if (!quest) {
      selectedHour = null;
      slotsInfo.textContent = '';
      slotsBox.innerHTML = '<div class="text-body-secondary">Сначала выберите квест</div>';
      return;
    }

    const free = freeSlots(quest, selectedDate);
    if (!free.includes(selectedHour)) selectedHour = null;   // выбранное время уже занято
    slotsInfo.textContent = `${dayLabel(selectedDate)}: свободно ${free.length} из ${TIME_SLOTS.length}`;

    slotsBox.innerHTML = TIME_SLOTS.map((hour, index) => {
      const busy = isSlotBusy(quest, selectedDate, hour, index);
      return `
        <input type="radio" class="btn-check" name="t" id="s${hour}" value="${hour}" required
               ${busy ? 'disabled' : ''} ${hour === selectedHour ? 'checked' : ''}>
        <label class="btn btn-ghost" for="s${hour}" ${busy ? 'title="Занято"' : ''}>${hour}:00</label>`;
    }).join('');
  }

  /* --- Итог: список строк и сумма --- */

  function renderSummary() {
    const quest = selectedQuest();
    const players = Number(playersInput.value) || 0;
    const time = quest && selectedHour !== null ? `${dayLabel(selectedDate)}, ${selectedHour}:00` : '—';

    const rows = [
      ['Квест', quest ? quest.title : '—'],
      ['Дата и время', time],
      ['Игроков', quest ? players : '—'],
    ];
    let total = '—';

    if (quest && players) {
      const price = calcPrice(quest, players, promo);
      rows.push(['Стоимость квеста', formatPrice(price.base)]);
      if (price.extra) rows.push([`Доплата за игроков (${players - quest.players[0]})`, '+ ' + formatPrice(price.extra)]);
      if (price.discount) rows.push([`Скидка (${promo.code})`, '− ' + formatPrice(price.discount)]);

      // Если есть скидка — показываем старую цену зачёркнутой
      const oldPrice = price.discount ? `<s class="text-body-secondary fw-normal me-2">${formatPrice(price.subtotal)}</s>` : '';
      total = oldPrice + formatPrice(price.total);
    }

    summaryBox.innerHTML = rows.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('');
    $('#tot').innerHTML = total;
  }

  /* --- Промокод --- */

  function showPromoMessage(text, ok) {
    promoMessage.className = 'small mt-2 ' + (ok ? 'text-success' : 'text-danger');
    promoMessage.textContent = text;
  }

  // Одна кнопка: «Применить» → «Убрать»
  function togglePromo() {
    if (promo) {
      promo = null;
      promoInput.value = '';
      promoInput.disabled = false;
      promoButton.textContent = 'Применить';
      showPromoMessage('', true);
    } else {
      if (!promoInput.value.trim()) return showPromoMessage('Введите промокод', false);
      promo = findPromo(promoInput.value);
      if (!promo) return showPromoMessage('Такого промокода нет', false);

      promoInput.value = promo.code;
      promoInput.disabled = true;
      promoButton.textContent = 'Убрать';
      showPromoMessage('Промокод применён: ' + promo.title, true);
    }
    renderSummary();
  }

  /* --- Обновить всё сразу --- */

  function updateAll() {
    updatePlayers();
    renderCalendar();
    renderSlots();
    renderSummary();
  }

  /* --- События --- */

  questSelect.onchange = updateAll;
  playersInput.oninput = renderSummary;

  // Календарь: стрелки меняют месяц, клик по дню выбирает дату
  calendarBox.onclick = (event) => {
    const nav = event.target.closest('[data-nav]');
    if (nav) {
      viewMonth += Number(nav.dataset.nav);
      if (viewMonth < 0) { viewMonth = 11; viewYear--; }
      if (viewMonth > 11) { viewMonth = 0; viewYear++; }
      renderCalendar();
      return;
    }
    const day = event.target.closest('[data-date]');
    if (day && !day.disabled) {
      selectedDate = day.dataset.date;
      renderCalendar();
      renderSlots();
      renderSummary();
    }
  };

  // Выбор времени
  slotsBox.onchange = (event) => {
    selectedHour = Number(event.target.value);
    renderSummary();
  };

  promoButton.onclick = togglePromo;
  promoInput.onkeydown = (event) => {
    if (event.key === 'Enter') {   // Enter в поле промокода не должен отправлять форму
      event.preventDefault();
      togglePromo();
    }
  };

  // Кнопка «Отмена»: назад, а если истории нет — в каталог
  $('#cn').onclick = () => (history.length > 1 ? history.back() : (location.href = 'quests.html'));

  // Отправка заявки
  form.onsubmit = (event) => {
    event.preventDefault();

    if (selectedHour === null) {
      slotsInfo.innerHTML = '<span class="text-danger">Выберите время</span>';
      return;
    }

    const quest = selectedQuest();
    const players = Number(playersInput.value);
    const price = calcPrice(quest, players, promo);
    const booking = {
      id: Math.floor(1000 + Math.random() * 9000),
      questId: quest.id,
      date: selectedDate,
      hour: selectedHour,
      players,
      name: $('#bn').value.trim(),
      phone: $('#bt').value.trim(),
      promo: promo ? promo.code : null,
      total: price.total,
    };
    bookings.add(booking);   // слот теперь занят

    $('#okb').textContent =
      `Спасибо, ${booking.name}! Заявка №${booking.id}: «${quest.title}», ${dayLabel(selectedDate)}, ` +
      `${selectedHour}:00, игроков: ${players}. К оплате: ${formatPrice(price.total)}. ` +
      `Мы позвоним вам для подтверждения.`;
    new bootstrap.Modal('#ok').show();

    // Очищаем выбор времени, контакты и промокод; слот в календаре уже занят
    selectedHour = null;
    $('#bn').value = '';
    $('#bt').value = '';
    if (promo) togglePromo();
    updateAll();
  };

  updateAll();
}
