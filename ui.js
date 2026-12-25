const drawer = document.getElementById('drawer');
const tabs = [...document.querySelectorAll('[role="tab"]')];
const genInput = document.getElementById('site-input');
const domainPreview = document.getElementById('domain-preview');

// Элементы вкладки "Сохранённые"
const savedWrap = document.querySelector('.saved-wrap');
const savedBar = document.getElementById('saved-bar');
const savedCount = document.getElementById('saved-count');
const savedList = document.getElementById('saved-list');
const savedEmpty = document.getElementById('saved-empty');
const editToggle = document.getElementById('edit-toggle');

// Элементы модальных окон и диалогов
const pinModal = document.getElementById('pin-modal');
const pinSite = document.getElementById('pin-site');
const pinDots = document.getElementById('pin-dots');
const pinOk = document.getElementById('pin-ok');
const saveDialog = document.getElementById('save-dialog');
const saveDialogText = document.getElementById('save-dialog-text');
const settingsModal = document.getElementById('settings-modal');
const lengthRange = document.getElementById('length-range');
const lengthVal = document.getElementById('length-val');
const toast = document.getElementById('toast');

let page = 0;
let currentSiteKey = '';
let pendingSaveKey = '';
let pin = '';
let toastTimer;

// Инициализация сохранённой длины пароля в настройках
if (lengthRange && lengthVal) {
  const savedLength = App.getLength();
  lengthRange.value = savedLength;
  lengthVal.textContent = savedLength;

  lengthRange.oninput = () => {
    const val = Number(lengthRange.value);
    lengthVal.textContent = val;
    if (App.setLength) App.setLength(val);
    else localStorage.setItem('pwd_length', String(val));
  };
}

const settingsClose = document.getElementById('settings-close');
if (settingsClose && settingsModal) {
  settingsClose.onclick = () => {
    settingsModal.hidden = true;
  };
}

// Отрисовка списка закладок на вкладке "Сохранённые"
function renderBookmarks() {
  const list = App.getBookmarks();
  savedBar.hidden = list.length === 0;
  savedEmpty.hidden = list.length > 0;
  savedCount.textContent = `Закладок: ${list.length}`;

  if (list.length === 0) {
    editToggle.checked = false;
    savedWrap.classList.remove('editing');
  }

  savedList.innerHTML = list.map(key => {
    const title = App.formatTitle(key);
    const badge = App.getBadgeStyle(key);
    return `
      <div class="saved-item" data-saved-site="${key}">
        <div class="saved-info">
          <span class="brand-dot" style="background: ${badge.bg};">${badge.text}</span>
          <span class="saved-name">${title}</span>
        </div>
        <button type="button" class="del-btn" data-del-site="${key}" aria-label="Удалить ${title}">
          <svg><use href="#trash"/></svg>
        </button>
      </div>
    `;
  }).join('');
}

// Переключатель режима редактирования (показ корзин для удаления)
editToggle.onchange = () => {
  savedWrap.classList.toggle('editing', editToggle.checked);
};

// Всплывающее уведомление
function showToast(duration = 3500) {
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), duration);
}

// Динамическая подсказка под полем ввода
function updatePreview() {
  const key = App.extractDomain(genInput.value);
  domainPreview.textContent = key ? `Ключ пароля: ${key}` : '';
}

genInput.addEventListener('input', updatePreview);

// Переключение вкладок по индексу (0 или 1)
function setPage(index) {
  const next = Math.max(0, Math.min(tabs.length - 1, index));
  if (next === page) return;
  page = next;
  document.body.dataset.page = page;
  tabs.forEach((t, i) => t.setAttribute('aria-selected', i === page));

  if (page === 0 && editToggle.checked) {
    editToggle.checked = false;
    savedWrap.classList.remove('editing');
  }
}

// Меню: открытие и единая обработка пунктов
document.getElementById('menu-btn').onclick = () => drawer.classList.add('open');

drawer.onclick = (e) => {
  const link = e.target.closest('a');
  if (link) {
    e.preventDefault();
    drawer.classList.remove('open');

    const hash = link.getAttribute('href');
    if (hash === '#settings' && settingsModal) {
      settingsModal.hidden = false;
    }
    return;
  }

  if (e.target === drawer) {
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
  const isModalOpen = !pinModal.hidden || !saveDialog.hidden || (settingsModal && !settingsModal.hidden);
  if (ignoreSwipe || isModalOpen) return;

  const touch = e.changedTouches[0];
  const dx = touch.clientX - startX;
  const dy = touch.clientY - startY;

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

// Диалог добавления в закладки
function openSaveDialog(key) {
  pendingSaveKey = key;
  saveDialogText.innerHTML = `Сервиса <strong>«${App.formatTitle(key)}»</strong> ещё нет в закладках. Добавить?`;
  saveDialog.hidden = false;
}

document.getElementById('save-no').onclick = () => {
  saveDialog.hidden = true;
  pendingSaveKey = '';
};

document.getElementById('save-yes').onclick = () => {
  if (pendingSaveKey) {
    App.addBookmark(pendingSaveKey);
    renderBookmarks();
  }
  saveDialog.hidden = true;
  pendingSaveKey = '';
};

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

// Клики на вкладке "Сохранённые"
savedList.addEventListener('click', (e) => {
  const delBtn = e.target.closest('.del-btn');
  if (delBtn) {
    App.removeBookmark(delBtn.dataset.delSite);
    renderBookmarks();
    return;
  }

  if (savedWrap.classList.contains('editing')) return;

  const item = e.target.closest('.saved-item');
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
    const siteKey = currentSiteKey;
    pinOk.disabled = true;

    try {
      const password = await App.generatePassword(siteKey, salt);
      await App.copyText(password);
      closePinModal();
      showToast();

      if (!App.hasBookmark(siteKey)) {
        openSaveDialog(siteKey);
      }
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

// Первичная отрисовка сохранённых закладок при запуске
renderBookmarks();
