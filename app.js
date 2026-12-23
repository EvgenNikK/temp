const drawer = document.getElementById('drawer');
const tabs = document.querySelectorAll('[role="tab"]');
const panels = document.querySelectorAll('main > section');

// Открытие и закрытие бокового меню
document.getElementById('menu-btn').onclick = () => drawer.classList.add('open');

drawer.onclick = (e) => {
  // Закрываем при клике по затемнённой области или пункту меню
  if (e.target === drawer || e.target.closest('a')) {
    drawer.classList.remove('open');
  }
};

// Переключение табов
tabs.forEach((tab) => {
  tab.onclick = () => {
    tabs.forEach((t) => t.setAttribute('aria-selected', t === tab));
    panels.forEach((p) => (p.hidden = p.id !== tab.dataset.tab));
  };
});
