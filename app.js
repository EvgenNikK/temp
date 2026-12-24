const drawer = document.getElementById('drawer');
const tabs = [...document.querySelectorAll('[role="tab"]')];
let page = 0;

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
  // Закрытие при клике на затемнение справа от меню или на пункт ссылки
  if (e.target === drawer || e.target.closest('a')) {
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
  if (ignoreSwipe) return;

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
const genInput = document.querySelector('#gen input');

document.getElementById('gen').addEventListener('click', (e) => {
  const preset = e.target.closest('.preset-btn');
  if (!preset) return;
  genInput.value = preset.dataset.domain;
  genInput.focus();
});
