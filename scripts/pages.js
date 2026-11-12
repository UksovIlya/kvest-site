/* ============================================================
   pages.js — ЛОГИКА СТРАНИЦ

   Общие шаблоны (карточка квеста) и по одной функции на каждую
   страницу: initHome, initQuests, initQuest, initBooking,
   initAbout. Нужная функция запускается в самом конце файла.
   ============================================================ */

/* ---------- Общие шаблоны ---------- */

// «2–5» или просто «2», если минимум и максимум совпадают
const playersText = (quest) =>
  quest.players[0] === quest.players[1] ? quest.players[0] : quest.players.join('–');

// Точки сложности: заполнены столько, какой уровень
function difficultyDots(level) {
  const dots = [1, 2, 3, 4, 5]
    .map((n) => `<i class="${n <= level ? 'f' : ''}"></i>`)
    .join('');
  return `<span class="dots">${dots}</span>`;
}

// Карточка квеста (главная, каталог, избранное, «Похожие квесты»).
// Вся карточка кликабельна за счёт stretched-link на названии,
// а сердечко лежит поверх и не открывает квест.
function questCard(quest) {
  return `
    <div class="col">
      <div class="card quest-card h-100">
        <div class="position-relative">
          <img class="card-img-top" src="images/${quest.image}" alt="${quest.title}" loading="lazy">
          <span class="badge tag position-absolute top-0 start-0 m-3">${CATEGORIES[quest.category]}</span>
          ${favoriteButton(quest.id)}
        </div>

        <div class="card-body d-flex flex-column gap-2">
          <h3 class="h6"><a class="stretched-link text-reset" href="quest.html?id=${quest.id}">${quest.title}</a></h3>
          <p class="small text-body-secondary mb-0">${quest.description}</p>

          <div class="mt-auto pt-2 d-flex flex-wrap gap-2 align-items-center">
            <span class="badge rounded-pill border text-body">${quest.minutes} мин</span>
            <span class="badge rounded-pill border text-body">${playersText(quest)} игр.</span>
            <span class="ms-auto fw-bold">от ${formatPrice(quest.price)}</span>
          </div>
        </div>
      </div>
    </div>
  `;
}

// Рисует карточки в контейнере; emptyHtml — что показать, если квестов нет
function showCards(container, quests, emptyHtml = '') {
  container.innerHTML = quests.map(questCard).join('') || emptyHtml;
  syncFavorites();
}

/* ============================================================
   ГЛАВНАЯ (index.html)
   ============================================================ */

// Номера квестов, которые показываются на главной
const FEATURED_IDS = [4, 3, 2, 6];

function initHome() {
  // Кнопки категорий
  $('#cats').innerHTML = Object.entries(CATEGORIES)
    .map(([key, title]) =>
      `<a class="btn btn-ghost rounded-pill" href="quests.html?cat=${key}">${title}</a>`)
    .join('');

  // Подборка квестов
  showCards($('#feat'), FEATURED_IDS.map(findQuest));

  // Счётчики: число берётся из data-n, суффикс (например «+») из data-f
  $$('[data-n]').forEach(animateCounter);
}

// Плавно «накручивает» число от 0 до значения за 1,2 секунды
function animateCounter(element) {
  const target = Number(element.dataset.n);
  const suffix = element.dataset.f || '';
  const duration = 1200;
  let startTime;

  function step(time) {
    if (startTime === undefined) startTime = time;
    const progress = Math.min((time - startTime) / duration, 1);
    element.textContent = Math.round(target * progress).toLocaleString('ru-RU') + suffix;
    if (progress < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

/* ============================================================
   КАТАЛОГ (quests.html)
   ============================================================ */

function initQuests() {
  const categorySelect = $('#cat');
  const actorsSwitch = $('#act');
  const timeRange = $('#tm');

  // Список категорий; если пришли с главной (?cat=scary) — выбираем её сразу
  categorySelect.innerHTML = '<option value="">Все категории</option>' +
    Object.entries(CATEGORIES)
      .map(([key, title]) => `<option value="${key}">${title}</option>`)
      .join('');
  categorySelect.value = urlParams.get('cat') || '';

  // Показывает только квесты, подходящие под фильтры
  function showQuests() {
    $('#tmv').textContent = 'до ' + timeRange.value + ' мин';

    const found = QUESTS.filter((quest) =>
      (!categorySelect.value || quest.category === categorySelect.value) &&
      (!actorsSwitch.checked || quest.actors) &&
      quest.minutes <= Number(timeRange.value));

    showCards($('#list'), found,
      '<div class="col-12 text-body-secondary">Ничего не найдено. Попробуйте изменить фильтры.</div>');
    $('#cnt').textContent = 'Найдено: ' + found.length;
  }

  // Любое изменение фильтров сразу обновляет список
  [categorySelect, actorsSwitch, timeRange].forEach((input) => (input.oninput = showQuests));

  // Кнопка «Сбросить»
  $('#rs').onclick = () => {
    categorySelect.value = '';
    actorsSwitch.checked = false;
    timeRange.value = 120;
    showQuests();
  };

  showQuests();
}

/* ============================================================
   СТРАНИЦА КВЕСТА (quest.html?id=N)
   ============================================================ */

function initQuest() {
  // Квест берём из адреса; если номер неверный — показываем первый
  const quest = findQuest(urlParams.get('id')) || QUESTS[0];

  document.title = quest.title + ' — Поиграем?';
  renderBreadcrumbs([['Главная', 'index.html'], ['Квесты', 'quests.html'], [quest.title]]);

  // Плитки с характеристиками: [подпись, значение]
  const facts = [
    ['Категория', CATEGORIES[quest.category]],
    ['Время', quest.minutes + ' минут'],
    ['Игроков', playersText(quest)],
    ['Актёры', quest.actors ? 'Есть' : 'Нет'],
    ['Сложность', difficultyDots(quest.difficulty)],
    ['Стоимость', 'от ' + formatPrice(quest.price)],
  ].map(([label, value]) => `
    <div class="col">
      <div class="border rounded-3 p-3 h-100">
        <small class="d-block text-body-secondary">${label}</small>
        ${value}
      </div>
    </div>
  `).join('');

  $('#qd').innerHTML = `
    <div class="row g-5 align-items-center">
      <div class="col-lg-6">
        <img class="w-100 rounded-4" style="aspect-ratio: 3/2; object-fit: cover"
             src="images/${quest.image}" alt="${quest.title}">
      </div>
      <div class="col-lg-6">
        <h1 class="h2">${quest.title}</h1>
        <p class="lead text-body-secondary my-3">${quest.description}</p>
        <div class="row row-cols-2 g-3 my-3">${facts}</div>
        <div class="d-flex flex-wrap gap-2">
          <a class="btn btn-gold btn-lg" href="booking.html?quest=${quest.id}">Забронировать</a>
          ${favoriteButton(quest.id, true)}
        </div>
      </div>
    </div>
  `;

  // «Похожие квесты»: сначала из той же категории, потом остальные, всего 3
  showCards($('#sim'), QUESTS
    .filter((other) => other.id !== quest.id)
    .sort((a, b) => (b.category === quest.category) - (a.category === quest.category))
    .slice(0, 3));

  // Отзывы об этом квесте и кнопка «Оставить отзыв» (reviews.js)
  renderQuestReviews(quest);
}

/* ============================================================
   О НАС (about.html)
   ============================================================ */

// Частые вопросы: [вопрос, ответ]
const FAQ = [
  ['Сколько длится квест?', 'Игра занимает от 45 до 120 минут, плюс 15 минут на инструктаж и фото на память.'],
  ['Сколько человек может играть?', 'От 2 до 6 человек в обычной комнате. Для больших компаний есть квесты до 12 игроков.'],
  ['Нужен ли опыт?', 'Нет. Подсказки доступны в любой момент, а для новичков есть простые квесты.'],
  ['Можно ли прийти с детьми?', 'Да, в категории «Семейные» собраны квесты для детей от 6 лет в сопровождении взрослых.'],
  ['Как перенести бронь?', 'Напишите или позвоните не позднее чем за 24 часа до игры — перенесём без штрафа.'],
];

function initAbout() {
  // Аккордеон Bootstrap: по одному вопросу открыто
  $('#faq').innerHTML = FAQ.map(([question, answer], i) => `
    <div class="accordion-item">
      <h3 class="accordion-header">
        <button class="accordion-button collapsed" data-bs-toggle="collapse" data-bs-target="#f${i}">${question}</button>
      </h3>
      <div id="f${i}" class="accordion-collapse collapse" data-bs-parent="#faq">
        <div class="accordion-body">${answer}</div>
      </div>
    </div>
  `).join('');

  // Форма обратной связи: сервера нет, поэтому показываем только благодарность
  $('#feedback').onsubmit = (event) => {
    event.preventDefault();
    event.target.innerHTML =
      '<div class="alert alert-success mb-0">Спасибо! Сообщение отправлено, ответим в течение дня.</div>';
  };
}

/* ============================================================
   ИЗБРАННОЕ (favorites.html)
   ============================================================ */

function initFavorites() {
  function showFavorites() {
    const quests = favorites.ids().map(findQuest).filter(Boolean);
    showCards($('#favList'), quests, `
      <div class="col-12">
        <div class="card p-5 text-center">
          <h2 class="h5">Здесь пока пусто</h2>
          <p class="text-body-secondary">Нажмите ♡ на карточке квеста, чтобы сохранить его здесь.</p>
          <div><a class="btn btn-gold" href="quests.html">Выбрать квест</a></div>
        </div>
      </div>`);
    $('#favClear').hidden = quests.length === 0;
  }

  $('#favClear').onclick = () => {
    favorites.clear();
    showFavorites();
  };
  // Убрали квест сердечком — он исчезает из списка
  document.addEventListener('favorites:changed', showFavorites);
  showFavorites();
}

/* ---------- Запуск нужной страницы ---------- */

// Функции initBooking и initReviews лежат в booking.js и reviews.js
// (подключены только на своих страницах), поэтому вызываем их через стрелки.
const PAGE_INITS = {
  index:     () => initHome(),
  quests:    () => initQuests(),
  quest:     () => initQuest(),
  booking:   () => initBooking(),
  reviews:   () => initReviews(),
  favorites: () => initFavorites(),
  about:     () => initAbout(),
};

if (PAGE_INITS[currentPage]) PAGE_INITS[currentPage]();
