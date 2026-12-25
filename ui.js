const drawer = document.getElementById('drawer');
const tabs = [...document.querySelectorAll('[role="tab"]')];
const genInput = document.getElementById('site-input');
const domainPreview = document.getElementById('domain-preview');
const pinModal = document.getElementById('pin-modal');
const pinSite = document.getElementById('pin-site');
const pinDots = document.getElementById('pin-dots');
const pinOk = document.getElementById('pin-ok');
const toast = document.getElementById('toast');

let page = 0;
let currentSiteKey = '';
let pin = '';
let toastTimer;

// Блокировка портретной ориентации при первом касании (для PWA)
document.addEventListener('pointerdown', () => {
  if (screen.orientation && screen.orientation.lock) {
    screen.orientation.lock('portrait').catch(() => {});
  }
}, { once: true });

// Всплывающее уведомление
function showToast(duration = 3500) {
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), duration);
}

// Динамическая подсказка под полем ввода
function updatePreview() {
  const key = App.extractDomain(genInput.value);
  domainPreview.textContent = key ? `Сохранится как: ${key}` : '';
}

genInput.addEventListener('input', updatePreview);

// Переключение вкладок по индексу (0 или 1)
function setPage(index) {
  const next = Math.max(0, Math.min(tabs.length - 1, index));
  if (next === page) return;
  page = next;
  document.body.dataset.page = page;
  tabs.forEach((t, i) => t.setAttribute('aria-selected', i === page));
}

// Меню: открытие и закрытие
document.getElementById('menu-btn').onclick = () => drawer.classList.add('open');

drawer.onclick = (e) => {
  const link = e.target.closest('a');
  if (link) e.preventDefault();
  if (e.target === drawer || link) {
    drawer.classList.remove('open');
  }
};

// Клик по табам
tabs.forEach((tab, i) => (tab.onclick = () => setPage(i)));

// Свайпы пальцем
let startX = 0;
let startY = 0;
let ignoreSwipe = false;

document.addEventListener('touchstart', (e) => {
  const touch = e.touches[0];
  startX = touch.clientX;
  startY = touch.clientY;
  ignoreSwipe = Boolean(e.target.closest('input[type="range"]'));
}, { passive: true });

document.addEventListener('touchend', (e) => {
  if (ignoreSwipe || !pinModal.hidden) return;

  const dx = e.changedTouches[0].clientX - startX;
  const dy = e.changedTouches[0].clientY - startY;

  if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;

  if (drawer.classList.contains('open')) {
    if (dx < 0) drawer.classList.remove('open');
  } else if (dx > 0 && startX < 35) {
    drawer.classList.add('open');
  } else {
    setPage(page + (dx < 0 ? 1 : -1));
  }
}, { passive: true });

// Модальное окно ПИН-кода
function openPinModal(rawSite) {
  const key = App.extractDomain(rawSite);
  if (!key) {
    genInput.focus();
    return;
  }
  currentSiteKey = key;
  pin = '';
  pinSite.textContent = App.formatTitle(key);
  pinDots.innerHTML = '';
  pinOk.disabled = true;
  pinModal.hidden = false;
  genInput.blur();
}

function closePinModal() {
  pinModal.hidden = true;
  pin = '';
}

// Клик по популярным сервисам или кнопке "Сгенерировать"
document.getElementById('gen').addEventListener('click', (e) => {
  const preset = e.target.closest('.preset-btn');
  if (preset) {
    genInput.value = preset.dataset.name;
    updatePreview();
    openPinModal(preset.dataset.name);
    return;
  }

  if (e.target.closest('.btn')) {
    openPinModal(genInput.value);
  }
});

// Клик по сохранённому сайту на второй вкладке
document.getElementById('saved').addEventListener('click', (e) => {
  const item = e.target.closest('[data-saved-site]');
  if (item) openPinModal(item.dataset.savedSite);
});

// Управление цифровой клавиатурой и генерация пароля
document.getElementById('pin-close').onclick = closePinModal;

document.getElementById('keypad').onclick = async (e) => {
  const btn = e.target.closest('button');
  if (!btn) return;

  if (btn.classList.contains('del')) {
    pin = pin.slice(0, -1);
  } else if (btn.classList.contains('ok')) {
    const salt = pin;
    pinOk.disabled = true; // Защита от двойного нажатия во время расчёта PBKDF2
    try {
      const password = await App.generatePassword(currentSiteKey, salt);
      await App.copyText(password);
      closePinModal();
      showToast();
    } catch (err) {
      closePinModal();
      alert('Не удалось создать пароль: ' + err.message);
    }
    return;
  } else {
    pin += btn.textContent;
  }

  pinDots.innerHTML = '<span></span>'.repeat(pin.length);
  pinOk.disabled = !pin.length;
};
