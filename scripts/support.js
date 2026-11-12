/* ============================================================
   support.js — КОНСУЛЬТАНТ ИГОРЬ

   Плавающая кнопка в правом нижнем углу открывает форму связи
   с технической поддержкой. Сервера нет, поэтому обращение
   сохраняется в браузере (store.get('support')), а Игорь
   «отвечает» подтверждением.
   Открыть окно с любой кнопки можно атрибутом data-support-open.
   ============================================================ */

const SUPPORT_TOPICS = [
  'Бронирование',
  'Оплата и промокоды',
  'Проблема с сайтом (техподдержка)',
  'Другое',
];

function initSupport() {
  document.body.insertAdjacentHTML('beforeend', `
    <button type="button" class="support-fab" id="supportFab" aria-expanded="false" aria-controls="supportPanel">
      <span class="support-avatar">И</span>
      <span>Консультант Игорь</span>
    </button>

    <section class="support-panel d-none" id="supportPanel" role="dialog" aria-label="Связь с консультантом Игорем">
      <header class="support-head">
        <span class="support-avatar">И</span>
        <div>
          <strong>Игорь</strong>
          <div class="small text-body-secondary">консультант, онлайн</div>
        </div>
        <button type="button" class="btn-close ms-auto" id="supportClose" aria-label="Закрыть"></button>
      </header>
      <div class="p-3" id="supportBody"></div>
    </section>
  `);

  const fab = $('#supportFab');
  const panel = $('#supportPanel');
  const body = $('#supportBody');

  // Показывает форму с приветствием
  function renderForm() {
    body.innerHTML = `
      <div class="support-bubble">
        Здравствуйте! Я Игорь. Помогу с бронированием, оплатой и проблемами на сайте.
        Опишите вопрос — отвечу в течение 15 минут.
      </div>
      <form id="supportForm">
        <label class="form-label" for="sfTopic">Тема</label>
        <select class="form-select mb-2" id="sfTopic">
          ${SUPPORT_TOPICS.map((topic) => `<option>${topic}</option>`).join('')}
        </select>

        <label class="form-label" for="sfName">Ваше имя</label>
        <input class="form-control mb-2" id="sfName" required value="${escapeHtml(store.get('supportName', ''))}">

        <label class="form-label" for="sfContact">Телефон или e-mail</label>
        <input class="form-control mb-2" id="sfContact" required>

        <label class="form-label" for="sfMessage">Сообщение</label>
        <textarea class="form-control mb-3" id="sfMessage" rows="3" minlength="5" required></textarea>

        <button class="btn btn-gold w-100">Отправить Игорю</button>
      </form>
    `;
    $('#supportForm').onsubmit = sendMessage;
  }

  // Сохраняет обращение и показывает ответ Игоря
  function sendMessage(event) {
    event.preventDefault();
    const ticket = {
      id: Math.floor(10000 + Math.random() * 90000),
      topic: $('#sfTopic').value,
      name: $('#sfName').value.trim(),
      contact: $('#sfContact').value.trim(),
      message: $('#sfMessage').value.trim(),
      date: new Date().toISOString(),
    };
    store.set('support', [...store.get('support', []), ticket]);
    store.set('supportName', ticket.name);

    body.innerHTML = `
      <div class="support-bubble">
        Спасибо, ${escapeHtml(ticket.name)}! Обращение №${ticket.id} принято.
        Отвечу на ${escapeHtml(ticket.contact)} в течение 15 минут (ежедневно с 10:00 до 23:00).
      </div>
      <button type="button" class="btn btn-ghost w-100" id="supportAgain">Написать ещё</button>
    `;
    $('#supportAgain').onclick = renderForm;
  }

  function setOpen(isOpen) {
    panel.classList.toggle('d-none', !isOpen);
    fab.setAttribute('aria-expanded', isOpen);
    if (isOpen) $('input, textarea', panel)?.focus();
  }

  fab.onclick = () => setOpen(panel.classList.contains('d-none'));
  $('#supportClose').onclick = () => setOpen(false);
  document.addEventListener('keydown', (event) => event.key === 'Escape' && setOpen(false));
  document.addEventListener('click', (event) => {
    if (event.target.closest('[data-support-open]')) setOpen(true);
  });

  renderForm();
}

initSupport();
