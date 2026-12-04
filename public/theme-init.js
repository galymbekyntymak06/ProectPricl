/* global document, localStorage */
(function () {
  try {
    var savedTheme = localStorage.getItem('privacy_twin_theme');
    var root = document.documentElement;
    if (savedTheme === 'light') {
      root.classList.remove('dark');
      root.classList.add('light');
    } else {
      root.classList.remove('light');
      root.classList.add('dark');
    }
    var savedLang = localStorage.getItem('privacy_twin_lang');
    if (savedLang === 'en' || savedLang === 'ru') {
      root.lang = savedLang;
    }
  } catch {
    // Игнорируем ошибку доступа к localStorage
  }
})();
