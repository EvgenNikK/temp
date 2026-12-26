const $ = (sel, root = document) => root.querySelector(sel);

const drawer = $('#drawer');
const tabs = [...document.querySelectorAll('[role="tab"]')];
const genInput = $('#site-input');
const domainPreview = $('#domain-preview');
const presetsGrid = $('#presets-grid');

const savedWrap = $('.saved-wrap');
const savedBar = $('#saved-bar');
const savedCount = $('#saved-count');
const savedList = $('#saved-list');
const savedEmpty = $('#saved-empty');
const editToggle = $('#edit-toggle');

const pinModal = $('#pin-modal');
const pinSite = $('#pin-site');
const pinDots = $('#pin-dots');
const pinOk = $('#pin-ok');
const saveDialog = $('#save-dialog');
const saveDialogText = $('#save-dialog-text');
const settingsModal = $('#settings-modal');
const lengthRange = $('#length-range');
const lengthVal = $('#length-val');
const syncModal = $('#sync-modal');
const importInput = $('#import-input');
const aboutModal = $('#about-modal');
const toast = $('#toast');
const toastText = $('span', toast);

let page = 0;
let currentSiteKey = '';
let pendingSaveKey = '';
let pin = '';
let toastTimer;

// Синхронизация ползунка длины пароля
function syncLengthUI() {
  const len = App.getLength();
  lengthRange.value = len;
  lengthVal.textContent = len;
}

syncLengthUI();

lengthRange.oninput = () => {
  const val = Number(lengthRange.value);
  lengthVal.textContent = val;
  App.setLength(val);
};

// Отрисовка кнопок популярных сервисов из App.KNOWN_BRANDS
function renderPresets() {
  presetsGrid.innerHTML = Object.entries(App.KNOWN_BRANDS).map(([key, badge]) => {
    const title = App.formatTitle(key);
    return `
      <button type="button" class="preset-btn" data-name="${title}">
        <span class="brand-dot" style="background: ${badge.bg};">${badge.text}</span>
        <span>${title}</span>
      </button>
    `;
  }).join('');
}

// Отрисовка списка закладок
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
          <svg><use href="icons.svg#trash"/></svg>
        </button>
      </div>
    `;
  }).join('');
}

// Единое закрытие всех модальных окон
document.addEventListener('click', (e) => {
  if (e.target.closest('[id$="-close"]')) {
    const modal = e.target.closest('.pin-modal');
    if (modal) modal.hidden = true;
    pin = '';
  }
});

// Синхронизация (экспорт / импорт)
$('#export-btn').onclick = async () => {
  await App.copyText(App.exportData());
  showToast('Код закладок скопирован — отправьте его на другое устройство');
};

$('#import-btn').onclick = () => {
  try {
    const added = App.importData(importInput.value);
    renderBookmarks();
    syncLengthUI();
    importInput.value = '';
    syncModal.hidden = true;
    showToast(added > 0 ? `Добавлено закладок: ${added}` : 'Все закладки из кода уже есть в списке');
  } catch (err) {
    alert(err.message);
  }
};

// Переключатель режима удаления
editToggle.onchange = () => {
  savedWrap.classList.toggle('editing', editToggle.checked);
};

// Всплывающее уведомление
function showToast(message = 'Пароль скопирован — можно вставить его в поле с паролем', duration = 3500) {
  toastText.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), duration);
}

// Подсказка ключа под полем ввода
function updatePreview() {
  const key = App.extractDomain(genInput.value);
  domainPreview.textContent = key ? `Ключ пароля: ${key}` : '';
}

genInput.addEventListener('input', updatePreview);

// Переключение вкладок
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

tabs.forEach((tab, i) => (tab.onclick = () => setPage(i)));

// Боковое меню
$('#menu-btn').onclick = () => drawer.classList.add('open');

const modalsMap = {
  '#settings': settingsModal,
  '#sync': syncModal,
  '#about': aboutModal
};

drawer.onclick = (e) => {
  const link = e.target.closest('a');
  if (link) {
    e.preventDefault();
    drawer.classList.remove('open');
    const targetModal = modalsMap[link.getAttribute('href')];
    if (targetModal) {
      if (targetModal === syncModal) importInput.value = '';
      targetModal.hidden = false;
    }
    return;
  }
  if (e.target === drawer) drawer.classList.remove('open');
};

// Свайпы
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
  const isModalOpen = Boolean($('.pin-modal:not([hidden]), .dialog-backdrop:not([hidden])'));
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

// ПИН-код и диалог закладок
function openPinModal(rawSite) {
  const key = App.extractDomain(rawSite);
  if (!key) return genInput.focus();

  currentSiteKey = key;
  pin = '';
  pinSite.textContent = App.formatTitle(key);
  pinDots.innerHTML = '';
  pinOk.disabled = true;
  pinModal.hidden = false;
  genInput.blur();
}

function openSaveDialog(key) {
  pendingSaveKey = key;
  saveDialogText.innerHTML = `Сервиса <strong>«${App.formatTitle(key)}»</strong> ещё нет в закладках. Добавить?`;
  saveDialog.hidden = false;
}

$('#save-no').onclick = () => {
  saveDialog.hidden = true;
  pendingSaveKey = '';
};

$('#save-yes').onclick = () => {
  if (pendingSaveKey) {
    App.addBookmark(pendingSaveKey);
    renderBookmarks();
  }
  saveDialog.hidden = true;
  pendingSaveKey = '';
};

// События на первой и второй вкладках
$('#gen').addEventListener('click', (e) => {
  const preset = e.target.closest('.preset-btn');
  if (preset) {
    genInput.value = preset.dataset.name;
    updatePreview();
    openPinModal(preset.dataset.name);
    return;
  }
  if (e.target.closest('.btn')) openPinModal(genInput.value);
});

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

// Цифровая клавиатура
$('#keypad').onclick = async (e) => {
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
      pinModal.hidden = true;
      pin = '';
      showToast();

      if (!App.hasBookmark(siteKey)) openSaveDialog(siteKey);
    } catch (err) {
      pinModal.hidden = true;
      pin = '';
      alert('Не удалось создать пароль: ' + err.message);
    }
    return;
  } else {
    pin += btn.textContent;
  }

  pinDots.innerHTML = '<span></span>'.repeat(pin.length);
  pinOk.disabled = !pin.length;
};

// Инициализация
renderPresets();
renderBookmarks();

// Показ "О программе" при первом посещении
if (!localStorage.getItem('first_visit_done')) {
  localStorage.setItem('first_visit_done', '1');
  aboutModal.hidden = false;
}

// Регистрация Service Worker
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

// Перехват установки PWA для кнопки в меню и на странице "О программе"
let deferredPrompt;
const installBtns = [$('#install-link'), $('#install-about-btn')].filter(Boolean);

const setInstallVisible = (visible) => {
  installBtns.forEach(btn => (btn.hidden = !visible));
};

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  setInstallVisible(true);
});

installBtns.forEach(btn => {
  btn.onclick = async (e) => {
    e.preventDefault();
    drawer.classList.remove('open');
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') setInstallVisible(false);
    deferredPrompt = null;
  };
});

window.addEventListener('appinstalled', () => {
  setInstallVisible(false);
  deferredPrompt = null;
});
