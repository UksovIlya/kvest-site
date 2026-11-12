/* ============================================================
   reviews.js — ОТЗЫВЫ

   Карточки отзывов, список на странице «Отзывы», блок отзывов
   на странице квеста и «мастер отзывов» — окно из 4 шагов:
   квест и оценка → текст → фото → проверка и публикация.
   ============================================================ */

const RATING_WORDS = ['Ужасно', 'Плохо', 'Нормально', 'Хорошо', 'Отлично'];
const WIZARD_STEPS = ['квест и оценка', 'ваш отзыв', 'фотографии', 'проверка'];
const MAX_PHOTOS = 3;

// Что сделать после публикации отзыва (страница сама задаёт, как обновить список)
let onReviewPublished = () => {};

/* ---------- Помощники ---------- */

// Звёзды: заполнено столько, какая оценка (1–5)
const starsHtml = (rating) =>
  `<span class="stars" aria-label="Оценка ${rating} из 5">${'★'.repeat(rating)}<span class="stars-off">${'★'.repeat(5 - rating)}</span></span>`;

const averageRating = (list) =>
  list.length ? list.reduce((sum, review) => sum + review.rating, 0) / list.length : 0;

const formatRating = (value) => value.toFixed(1).replace('.', ',');

const formatReviewDate = (iso) =>
  new Date(iso + 'T12:00:00').toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });

// «1 отзыв», «2 отзыва», «5 отзывов»
function reviewsWord(n) {
  const last = n % 10, lastTwo = n % 100;
  if (lastTwo >= 11 && lastTwo <= 14) return `${n} отзывов`;
  if (last === 1) return `${n} отзыв`;
  if (last >= 2 && last <= 4) return `${n} отзыва`;
  return `${n} отзывов`;
}

// Пропускаем только свои картинки: из папки images/ или data:image (загруженные фото)
const isSafePhoto = (src) => /^(data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+|images\/[\w.-]+)$/.test(src);

/* ---------- Карточка отзыва ---------- */

// showQuest — показывать ли название квеста (на странице самого квеста не нужно)
function reviewCard(review, showQuest = true) {
  const quest = findQuest(review.questId);
  const photos = review.photos.filter(isSafePhoto)
    .map((src) => `<img class="photo-thumb" src="${src}" alt="Фото к отзыву" data-photo="${src}">`)
    .join('');

  return `
    <div class="col">
      <article class="card h-100 p-4 gap-2">
        <div class="d-flex justify-content-between align-items-center">
          ${starsHtml(review.rating)}
          <small class="text-body-secondary">${formatReviewDate(review.date)}</small>
        </div>
        ${showQuest && quest ? `<a class="small" href="quest.html?id=${quest.id}">«${quest.title}»</a>` : ''}
        <p class="mb-0">${escapeHtml(review.text)}</p>
        ${photos ? `<div class="d-flex flex-wrap gap-2">${photos}</div>` : ''}
        <div class="mt-auto small text-body-secondary">${escapeHtml(review.name)}</div>
      </article>
    </div>
  `;
}

// Просмотр фото крупно (клик по любой миниатюре с data-photo)
document.addEventListener('click', (event) => {
  const thumb = event.target.closest('[data-photo]');
  if (!thumb) return;
  if (!$('#lb')) {
    document.body.insertAdjacentHTML('beforeend', `
      <div class="modal fade" id="lb" tabindex="-1" aria-label="Фото">
        <div class="modal-dialog modal-dialog-centered modal-lg">
          <div class="modal-content">
            <button type="button" class="btn-close m-3 ms-auto" data-bs-dismiss="modal" aria-label="Закрыть"></button>
            <img class="w-100 p-3 pt-0" id="lbImg" alt="Фото к отзыву">
          </div>
        </div>
      </div>`);
  }
  $('#lbImg').src = thumb.dataset.photo;
  bootstrap.Modal.getOrCreateInstance($('#lb')).show();
});

/* ============================================================
   БЛОК ОТЗЫВОВ НА СТРАНИЦЕ КВЕСТА
   ============================================================ */

function renderQuestReviews(quest) {
  const list = reviewsStore.forQuest(quest.id);
  const average = averageRating(list);

  $('#qrev').innerHTML = `
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
      <div>
        <h2 class="h3 mb-1">Отзывы об этом квесте</h2>
        <div>${list.length
          ? `${starsHtml(Math.round(average))} <b>${formatRating(average)}</b> (${reviewsWord(list.length)})`
          : 'Пока нет отзывов'}</div>
      </div>
      <button type="button" class="btn btn-gold" id="qrevNew">Оставить отзыв</button>
    </div>
    <div class="row row-cols-1 row-cols-md-2 g-4">
      ${list.map((review) => reviewCard(review, false)).join('') ||
        '<div class="col-12 text-body-secondary">Будьте первым, кто расскажет об этом квесте!</div>'}
    </div>
  `;
  $('#qrevNew').onclick = () => openReviewWizard(quest.id);
  onReviewPublished = () => renderQuestReviews(quest);
}

/* ============================================================
   СТРАНИЦА «ОТЗЫВЫ» (reviews.html)
   ============================================================ */

function initReviews() {
  const filter = $('#revFilter');
  filter.insertAdjacentHTML('beforeend', QUESTS
    .map((quest) => `<option value="${quest.id}">${quest.title}</option>`)
    .join(''));
  filter.value = urlParams.get('quest') || '';
  if (!filter.value) filter.value = '';

  function showReviews() {
    const list = filter.value ? reviewsStore.forQuest(Number(filter.value)) : reviewsStore.all();
    $('#revSummary').textContent = list.length
      ? `${reviewsWord(list.length)}, средняя оценка ${formatRating(averageRating(list))} из 5`
      : 'Отзывов пока нет';
    $('#revList').innerHTML = list.map((review) => reviewCard(review)).join('') ||
      '<div class="col-12 text-body-secondary">По этому квесту отзывов пока нет. Станьте первым!</div>';
  }

  filter.onchange = showReviews;
  $('#revNew').onclick = () => openReviewWizard(Number(filter.value) || '');
  onReviewPublished = showReviews;
  showReviews();
}

/* ============================================================
   МАСТЕР ОТЗЫВОВ (окно из 4 шагов)
   ============================================================ */

let wizard;              // состояние: шаг, квест, оценка, имя, текст, фото
let wizardPending = 0;   // сколько фото ещё обрабатывается

const WIZARD_HTML = `
<div class="modal fade" id="rw" tabindex="-1" aria-labelledby="rwTitle" aria-hidden="true">
  <div class="modal-dialog modal-dialog-centered modal-dialog-scrollable">
    <div class="modal-content">
      <div class="modal-header">
        <h2 class="modal-title h5" id="rwTitle">Оставить отзыв</h2>
        <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Закрыть"></button>
      </div>

      <div class="modal-body">
        <div class="progress mb-2" style="height: 6px" role="progressbar" aria-label="Прогресс">
          <div class="progress-bar" id="rwBar"></div>
        </div>
        <div class="small text-body-secondary mb-3" id="rwStepLabel"></div>

        <!-- Шаг 1: квест и оценка -->
        <div data-step="1">
          <label class="form-label" for="rwQuest">Квест</label>
          <select class="form-select mb-3" id="rwQuest">
            <option value="">Выберите квест</option>
            ${QUESTS.map((quest) => `<option value="${quest.id}">${quest.title}</option>`).join('')}
          </select>
          <div class="form-label">Оценка</div>
          <div id="rwStars" role="group" aria-label="Оценка от 1 до 5">
            ${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="star-btn" data-rate="${n}" aria-label="${n} из 5">★</button>`).join('')}
          </div>
          <div class="small text-body-secondary" id="rwWord">&nbsp;</div>
        </div>

        <!-- Шаг 2: имя и текст -->
        <div data-step="2" hidden>
          <label class="form-label" for="rwName">Ваше имя</label>
          <input class="form-control mb-3" id="rwName" maxlength="40" autocomplete="given-name">
          <label class="form-label" for="rwText">Отзыв</label>
          <textarea class="form-control" id="rwText" rows="5" maxlength="600"
                    placeholder="Что понравилось, что можно улучшить?"></textarea>
        </div>

        <!-- Шаг 3: фото -->
        <div data-step="3" hidden>
          <label class="form-label" for="rwFiles">Фотографии (необязательно, до ${MAX_PHOTOS} штук)</label>
          <input class="form-control mb-3" type="file" id="rwFiles" accept="image/*" multiple>
          <div class="d-flex flex-wrap gap-2" id="rwThumbs"></div>
        </div>

        <!-- Шаг 4: проверка -->
        <div data-step="4" hidden>
          <div class="row row-cols-1" id="rwPreview"></div>
        </div>

        <div class="text-danger small mt-3" id="rwError" role="alert"></div>
      </div>

      <div class="modal-footer justify-content-between">
        <button type="button" class="btn btn-ghost" id="rwBack">Назад</button>
        <button type="button" class="btn btn-gold" id="rwNext">Далее</button>
      </div>
    </div>
  </div>
</div>`;

function setWizardError(text) {
  $('#rwError').textContent = text;
}

// Подсвечивает звёзды до выбранной оценки
function paintStars() {
  $$('#rwStars [data-rate]').forEach((star) => star.classList.toggle('is-on', Number(star.dataset.rate) <= wizard.rating));
  $('#rwWord').textContent = wizard.rating ? RATING_WORDS[wizard.rating - 1] : '\u00a0';
}

function goStep(step) {
  wizard.step = step;
  $$('#rw [data-step]').forEach((box) => (box.hidden = Number(box.dataset.step) !== step));
  $('#rwBar').style.width = step * 25 + '%';
  $('#rwStepLabel').textContent = `Шаг ${step} из 4: ${WIZARD_STEPS[step - 1]}`;
  $('#rwBack').style.visibility = step === 1 ? 'hidden' : 'visible';
  $('#rwNext').textContent = step === 4 ? 'Опубликовать' : 'Далее';
  setWizardError('');

  if (step === 4) {
    $('#rwPreview').innerHTML = reviewCard({ ...wizard, questId: Number(wizard.questId), date: todayKey() });
  }
}

// Проверка текущего шага: возвращает текст ошибки или пустую строку
function validateStep(step) {
  if (step === 1) {
    if (!wizard.questId) return 'Выберите квест';
    if (!wizard.rating) return 'Поставьте оценку от 1 до 5';
  }
  if (step === 2) {
    if (wizard.name.length < 2) return 'Введите имя (минимум 2 символа)';
    if (wizard.text.length < 10) return 'Напишите отзыв — хотя бы 10 символов';
  }
  if (step === 3 && wizardPending) return 'Подождите, фото ещё обрабатываются';
  return '';
}

function nextStep() {
  // Забираем значения из полей
  wizard.questId = $('#rwQuest').value;
  wizard.name = $('#rwName').value.trim();
  wizard.text = $('#rwText').value.trim();

  const error = validateStep(wizard.step);
  if (error) return setWizardError(error);

  if (wizard.step < 4) return goStep(wizard.step + 1);
  publishReview();
}

function publishReview() {
  const review = {
    id: 'u' + Date.now(),
    questId: Number(wizard.questId),
    name: wizard.name,
    rating: wizard.rating,
    text: wizard.text,
    photos: wizard.photos,
    date: todayKey(),
  };

  if (!reviewsStore.add(review)) {
    return setWizardError('Не удалось сохранить: в браузере не хватает места. Уберите фото и попробуйте снова.');
  }
  bootstrap.Modal.getInstance($('#rw')).hide();
  showNotice('Спасибо! Ваш отзыв опубликован.');
  onReviewPublished();
}

/* ---------- Фото ---------- */

// Уменьшает фото до 800 px и переводит в JPEG, чтобы оно поместилось в localStorage
function shrinkImage(file, maxSize = 800) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const url = URL.createObjectURL(file);
    image.onload = () => {
      const scale = Math.min(1, maxSize / Math.max(image.width, image.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(image.width * scale);
      canvas.height = Math.round(image.height * scale);
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', 0.8));
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('bad image'));
    };
    image.src = url;
  });
}

function renderThumbs() {
  $('#rwThumbs').innerHTML = wizard.photos.map((src, index) => `
    <div class="position-relative">
      <img class="photo-thumb" src="${src}" alt="Выбранное фото">
      <button type="button" class="thumb-x" data-remove="${index}" aria-label="Убрать фото">×</button>
    </div>
  `).join('');
}

function handleFiles(event) {
  const files = [...event.target.files].filter((file) => file.type.startsWith('image/'));
  event.target.value = '';   // чтобы можно было выбрать тот же файл ещё раз
  setWizardError('');

  for (const file of files) {
    if (wizard.photos.length + wizardPending >= MAX_PHOTOS) {
      setWizardError(`Можно прикрепить не больше ${MAX_PHOTOS} фото`);
      break;
    }
    wizardPending++;
    shrinkImage(file)
      .then((dataUrl) => wizard.photos.push(dataUrl))
      .catch(() => setWizardError('Не удалось прочитать одно из фото'))
      .finally(() => {
        wizardPending--;
        renderThumbs();
      });
  }
}

/* ---------- Открытие мастера ---------- */

// Создаёт окно один раз и навешивает обработчики
function ensureWizard() {
  if ($('#rw')) return $('#rw');
  document.body.insertAdjacentHTML('beforeend', WIZARD_HTML);

  $('#rwStars').onclick = (event) => {
    const star = event.target.closest('[data-rate]');
    if (star) {
      wizard.rating = Number(star.dataset.rate);
      paintStars();
    }
  };
  $('#rwFiles').onchange = handleFiles;
  $('#rwThumbs').onclick = (event) => {
    const remove = event.target.closest('[data-remove]');
    if (remove) {
      wizard.photos.splice(Number(remove.dataset.remove), 1);
      renderThumbs();
    }
  };
  $('#rwBack').onclick = () => goStep(wizard.step - 1);
  $('#rwNext').onclick = nextStep;
  return $('#rw');
}

// questId — какой квест выбрать заранее (можно пустую строку)
function openReviewWizard(questId = '') {
  const modal = ensureWizard();
  wizard = { step: 1, questId: String(questId), rating: 0, name: '', text: '', photos: [] };

  $('#rwQuest').value = wizard.questId;
  $('#rwName').value = '';
  $('#rwText').value = '';
  paintStars();
  renderThumbs();
  goStep(1);
  bootstrap.Modal.getOrCreateInstance(modal).show();
}
