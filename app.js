const App = {
  // Длина пароля по умолчанию (потом свяжем с настройками)
  getLength() {
    return Number(localStorage.getItem('pwd_length')) || 17;
  },

  // Извлечение домена / e-mail / названия приложения в нижнем регистре
  extractDomain(input) {
    let str = input.trim().toLowerCase();
    if (!str) return '';

    // Если это e-mail (содержит @ и нет слешей), убираем случайные пробелы
    if (str.includes('@') && !str.includes('/')) {
      return str.replace(/\s+/g, '');
    }

    // Если это URL или домен (есть протокол, слеш или точка без пробелов)
    if (str.includes('://') || str.includes('/') || (str.includes('.') && !str.includes(' '))) {
      str = str
        .replace(/\s+/g, '')
        .replace(/^https?:\/\//, '')
        .replace(/^www\./, '')
        .replace(/[/?#].*$/, '')
        .split(':')[0];

      const parts = str.split('.').filter(Boolean);
      if (parts.length < 2) return str;

      const doubleZones = ['co.uk', 'org.uk', 'com.ua', 'com.ru', 'net.ru', 'org.ru', 'msk.ru', 'spb.ru'];
      const lastTwo = parts.slice(-2).join('.');

      if (parts.length >= 3 && doubleZones.includes(lastTwo)) {
        return parts.slice(-3).join('.');
      }
      return lastTwo;
    }

    // Обычное название приложения (схлопываем двойные пробелы)
    return str.replace(/\s+/g, ' ');
  },

  // Форматирование ключа с заглавной буквы для отображения в UI
  formatTitle(key) {
    return key ? key.charAt(0).toUpperCase() + key.slice(1) : '';
  },

  // Чистый криптографический генератор (PBKDF2 + SHA-256)
  async generatePassword(domain, salt, length = this.getLength()) {
    const enc = new TextEncoder();

    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      enc.encode(salt),
      { name: 'PBKDF2' },
      false,
      ['deriveBits']
    );

    const derivedBits = await crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt: enc.encode(domain),
        iterations: 100000,
        hash: 'SHA-256'
      },
      keyMaterial,
      512
    );

    const bytes = new Uint8Array(derivedBits);

    const upper   = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const lower   = 'abcdefghijklmnopqrstuvwxyz';
    const digits  = '0123456789';
    const special = '~}{^[]@?>=<:-+)(&%"!';
    const all     = upper + lower + digits + special;

    const chars = [
      upper[bytes[0] % upper.length],
      lower[bytes[1] % lower.length],
      digits[bytes[2] % digits.length],
      special[bytes[3] % special.length]
    ];

    for (let i = 4; i < length; i++) {
      chars.push(all[bytes[i] % all.length]);
    }

    // Детерминированное перемешивание Фишера — Йетса
    for (let i = chars.length - 1; i > 0; i--) {
      const j = bytes[i + length] % (i + 1);
      [chars[i], chars[j]] = [chars[j], chars[i]];
    }

    return chars.join('');
  },

  // Копирование пароля в буфер обмена
  async copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return;
    }
    const area = document.createElement('textarea');
    area.value = text;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    document.execCommand('copy');
    area.remove();
  }
};
