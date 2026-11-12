/* ============================================================
   layout.js — ОБЩЕЕ ДЛЯ ВСЕХ СТРАНИЦ

   Помощники, шапка, подвал, хлебные крошки и кнопка «Наверх».
   Меняете меню или контакты здесь — они меняются на всех
   страницах сразу.
   ============================================================ */

/* ---------- Помощники ---------- */

// Короткие функции для поиска элементов на странице
const $  = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

// Какая это страница: берётся из <body data-p="...">
const currentPage = document.body.dataset.p;

// Параметры из адреса, например ?id=3
const urlParams = new URLSearchParams(location.search);

// 3200 → «3 200 ₽»
const formatPrice = (number) => number.toLocaleString('ru-RU') + ' ₽';

/* ---------- Даты ---------- */

const pad = (n) => String(n).padStart(2, '0');

// Ключ даты вида «2026-11-12» (month: 0–11, как в Date)
const dateKey = (year, month, day) => `${year}-${pad(month + 1)}-${pad(day)}`;

const todayKey = () => {
  const now = new Date();
  return dateKey(now.getFullYear(), now.getMonth(), now.getDate());
};

// «2026-11-12» → «12 ноября»
const dayLabel = (key) =>
  new Date(key + 'T12:00:00').toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });

/* ---------- Меню ---------- */

// [имя файла без .html, название в меню]
const MENU = [
  ['index',  'Главная'],
  ['quests', 'Квесты'],
  ['events', 'Мероприятия'],
  ['reviews', 'Отзывы'],
  ['about',  'О нас'],
];

// На странице отдельного квеста подсвечиваем пункт «Квесты»
const activeMenuItem = currentPage === 'quest' ? 'quests' : currentPage;

/* ---------- Шапка ---------- */

function renderHeader() {
  const menuItems = MENU.map(([page, title]) => `
    <li class="nav-item">
      <a class="nav-link ${page === activeMenuItem ? 'active' : ''}" href="${page}.html">${title}</a>
    </li>
  `).join('');

  document.body.insertAdjacentHTML('afterbegin', `
    <nav class="navbar navbar-expand-lg sticky-top">
      <div class="container">
        <a class="navbar-brand" href="index.html" aria-label="Поиграем? — на главную"><img class="site-logo" src="images/logo.svg" alt="Поиграем?"></a>

        <button class="navbar-toggler" data-bs-toggle="collapse" data-bs-target="#nv" aria-label="Меню">
          <span class="navbar-toggler-icon"></span>
        </button>

        <div class="collapse navbar-collapse" id="nv">
          <ul class="navbar-nav mx-auto">${menuItems}</ul>
          <div class="d-flex align-items-center gap-2">
            <a class="btn btn-ghost fav-link" href="favorites.html" aria-label="Избранное">
              <span class="heart">♥</span><span class="badge fav-count" id="favCount" hidden></span>
            </a>
            <a class="btn btn-gold" href="booking.html">Забронировать</a>
          </div>
        </div>
      </div>
    </nav>
  `);
}

/* ---------- Подвал ---------- */

function renderFooter() {
const footerLinks = MENU
    .filter(([page]) => page !== 'index')   // «Главная» есть в логотипе, в подвале не нужна
    .map(([page, title]) => `<li><a href="${page}.html">${title}</a></li>`)
    .join('');

  document.body.insertAdjacentHTML('beforeend', `
    <footer class="ft py-5 mt-5">
      <div class="container">
        <div class="row g-4">
          <div class="col-md-5">
            <a class="navbar-brand" href="index.html" aria-label="Поиграем? — на главную"><img class="site-logo site-logo--footer" src="images/logo.svg" alt="Поиграем?"></a>
            <p class="text-body-secondary mt-2">
              Квесты в реальности для друзей, семьи и коллег.
            </p>
          </div>

          <div class="col-6 col-md-3">
            <h4 class="h6">Разделы</h4>
            <ul class="list-unstyled">${footerLinks}</ul>
          </div>

          <div class="col-6 col-md-4">
            <h4 class="h6">Контакты</h4>
            <ul class="list-unstyled">
              <li>Москва, ул. Лесная, 14</li>
              <li><a href="tel:88005550142">8 800 555-01-42</a> (с 10:00 до 23:00)</li>
              <li><a href="mailto:hello@poigraem.ru">hello@poigraem.ru</a></li>
            </ul>
            <a class="btn btn-gold" href="booking.html" style="color:#000">Забронировать</a>
          </div>
        </div>

        <p class="small text-body-secondary mb-0 mt-3">© 2026 Поиграем? Все права защищены.</p>
      </div>
    </footer>

    <button class="btn btn-gold rounded-circle position-fixed end-0 m-3 d-none"
            id="up" style="width: 48px; height: 48px; bottom: 4.5rem" aria-label="Наверх">↑</button>
  `);
}

/* ---------- Кнопка «Наверх» ---------- */

function initScrollTopButton() {
  const button = $('#up');
  // Показываем кнопку, когда страница прокручена вниз
  addEventListener('scroll', () => button.classList.toggle('d-none', scrollY < 400));
  button.onclick = () => scrollTo({ top: 0, behavior: 'smooth' });
}

/* ---------- Хлебные крошки ---------- */

// items — список пар [название, ссылка]; у последней крошки ссылки нет
function renderBreadcrumbs(items) {
  const crumbs = items.map(([title, href]) => href
    ? `<li class="breadcrumb-item"><a href="${href}">${title}</a></li>`
    : `<li class="breadcrumb-item active" aria-current="page">${title}</li>`
  ).join('');

  $('main').insertAdjacentHTML('afterbegin', `
    <nav aria-label="breadcrumb"><ol class="breadcrumb">${crumbs}</ol></nav>
  `);
}

// Названия страниц для крошек (на главной крошек нет)
const PAGE_TITLES = {
  quests:  'Квесты',
  events:  'Мероприятия',
  about:   'О нас',
  booking: 'Бронирование',
  reviews: 'Отзывы',
  favorites: 'Избранное',
};

/* ---------- Текст пользователя в HTML ---------- */

// Всё, что ввёл посетитель (отзывы, обращения), нужно экранировать перед вставкой в страницу
const escapeHtml = (text) => String(text).replace(/[&<>"']/g, (char) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));

/* ---------- Короткое уведомление ---------- */

function showNotice(text) {
  const notice = document.createElement('div');
  notice.className = 'alert alert-success shadow position-fixed start-50 translate-middle-x';
  notice.style.cssText = 'bottom: 6rem; z-index: 2000';
  notice.textContent = text;
  document.body.append(notice);
  setTimeout(() => notice.remove(), 3500);
}

/* ---------- Избранное: сердечко на карточках и счётчик в шапке ---------- */

// withLabel — кнопка с текстом (на странице квеста), без — маленькая на карточке
function favoriteButton(questId, withLabel = false) {
  return `
    <button type="button" class="fav-btn ${withLabel ? '' : 'fav-btn--card'}" data-fav="${questId}"
            aria-pressed="false" aria-label="Добавить в избранное">
      <span class="fav-icon">♡</span>${withLabel ? '<span class="fav-label"></span>' : ''}
    </button>`;
}

// Подгоняет все сердечки и счётчик под сохранённый список
function syncFavorites() {
  const ids = favorites.ids();
  $$('[data-fav]').forEach((button) => {
    const isOn = ids.includes(Number(button.dataset.fav));
    button.setAttribute('aria-pressed', isOn);
    button.setAttribute('aria-label', isOn ? 'Убрать из избранного' : 'Добавить в избранное');
    $('.fav-icon', button).textContent = isOn ? '♥' : '♡';
    const label = $('.fav-label', button);
    if (label) label.textContent = isOn ? 'В избранном' : 'В избранное';
  });
  const counter = $('#favCount');
  if (counter) {
    counter.textContent = ids.length;
    counter.hidden = ids.length === 0;
  }
}

// Клик по любому сердечку на странице (карточки рисуются скриптами, поэтому слушаем весь документ)
document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-fav]');
  if (!button) return;
  event.preventDefault();
  favorites.toggle(Number(button.dataset.fav));
  syncFavorites();
  document.dispatchEvent(new Event('favorites:changed'));
});

/* ---------- Запуск ---------- */

renderHeader();
renderFooter();
initScrollTopButton();
syncFavorites();

if (PAGE_TITLES[currentPage]) {
  renderBreadcrumbs([['Главная', 'index.html'], [PAGE_TITLES[currentPage]]]);
}
