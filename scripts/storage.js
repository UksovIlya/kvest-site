/* ============================================================
   storage.js — ХРАНЕНИЕ ДАННЫХ В БРАУЗЕРЕ

   У сайта нет сервера, поэтому избранное, брони, отзывы и
   обращения в поддержку сохраняются в localStorage браузера.
   Данные остаются после перезагрузки, но видны только на этом
   устройстве. Чтобы очистить всё: DevTools → Application →
   Local Storage → удалить ключи «poigraem:…».
   ============================================================ */

const store = {
  get(key, fallback) {
    try {
      const raw = localStorage.getItem('poigraem:' + key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (error) {
      return fallback;
    }
  },
  // Возвращает true, если сохранилось (false — нет места или хранилище закрыто)
  set(key, value) {
    try {
      localStorage.setItem('poigraem:' + key, JSON.stringify(value));
      return true;
    } catch (error) {
      return false;
    }
  },
};

/* ---------- Избранное ---------- */
const favorites = {
  ids: () => store.get('favorites', []),
  toggle(id) {
    const ids = favorites.ids();
    const next = ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id];
    store.set('favorites', next);
  },
  clear: () => store.set('favorites', []),
};

/* ---------- Брони (занятые слоты) ---------- */
const bookings = {
  all: () => store.get('bookings', []),
  add: (booking) => store.set('bookings', [...bookings.all(), booking]),
  isTaken: (questId, date, hour) =>
    bookings.all().some((b) => b.questId === questId && b.date === date && b.hour === hour),
};

/* ---------- Отзывы ---------- */
const reviewsStore = {
  // Отзывы посетителей (из браузера)
  user: () => store.get('reviews', []),
  add: (review) => store.set('reviews', [review, ...reviewsStore.user()]),
  // Все отзывы: свои + стартовые из data.js, новые сверху
  all: () => [...reviewsStore.user(), ...SEED_REVIEWS].sort((a, b) => b.date.localeCompare(a.date)),
  forQuest: (questId) => reviewsStore.all().filter((r) => r.questId === questId),
};
