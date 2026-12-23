const drawer = document.getElementById('drawer');
const tabs = [...document.querySelectorAll('[role="tab"]')];
let page = 0;

// Переключение вкладок по индексу (0 или 1)
function setPage(index) {
  page = Math.max(0, Math.min(tabs.length - 1, index));
  document.body.dataset.page = page;
  tabs.forEach((t, i) => t.setAttribute('aria-selected', i === page));
}

// Меню: открытие и закрытие
document.getElementById('menu-btn').onclick = () => drawer.classList.add('open');

drawer.onclick = (e) => {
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
  // Не перехватываем свайп, если пользователь тянет ползунок
  ignoreSwipe = Boolean(e.target.closest('input[type="range"]'));
}, { passive: true });

document.addEventListener('touchend', (e) => {
  if (ignoreSwipe) return;

  const dx = e.changedTouches[0].clientX - startX;
  const dy = e.changedTouches[0].clientY - startY;

  // Срабатывает только если жест явно горизонтальный и длиннее 50px
  if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;

  if (drawer.classList.contains('open')) {
    if (dx < 0) drawer.classList.remove('open'); // Свайп влево закрывает меню
  } else if (dx > 0 && startX < 35) {
    drawer.classList.add('open'); // Свайп вправо от левого края открывает меню
  } else {
    setPage(page + (dx < 0 ? 1 : -1)); // Листание вкладок
  }
}, { passive: true });