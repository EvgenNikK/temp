const App = {
  STORAGE_KEY: 'saved_bookmarks',

  KNOWN_BRANDS: {
    'госуслуги': { bg: '#0d4cd3', text: 'Г' },
    'google':    { bg: '#ea4335', text: 'G' },
    'яндекс':    { bg: '#fc3f1d', text: 'Я' },
    'mail.ru':   { bg: '#005ff9', text: '@' },
    'вконтакте': { bg: '#0077ff', text: 'VK' },
    'сбербанк':  { bg: '#21a038', text: 'С' }
  },

  getLength() {
    return Number(localStorage.getItem('pwd_length')) || 17;
  },

  setLength(len) {
    localStorage.setItem('pwd_length', String(len));
  },

  extractDomain(input) {
    let str = input.trim().toLowerCase();
    if (!str) return '';

    if (str.includes('@') && !str.includes('/')) {
      return str.replace(/\s+/g, '');
    }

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

    return str.replace(/\s+/g, ' ');
  },

  formatTitle(key) {
    return key ? key.charAt(0).toUpperCase() + key.slice(1) : '';
  },

  getBadgeStyle(key) {
    if (this.KNOWN_BRANDS[key]) return this.KNOWN_BRANDS[key];

    const palette = ['#0070ff', '#0d9488', '#7c3aed', '#db2777', '#ea580c', '#2563eb', '#059669'];
    let hash = 0;
    for (let i = 0; i < key.length; i++) {
      hash = key.charCodeAt(i) + ((hash << 5) - hash);
    }
    return {
      bg: palette[Math.abs(hash) % palette.length],
      text: key.charAt(0).toUpperCase()
    };
  },

  getBookmarks() {
    try {
      const raw = localStorage.getItem(this.STORAGE_KEY);
      const list = raw ? JSON.parse(raw) : [];
      return list.sort((a, b) => a.localeCompare(b, 'ru'));
    } catch {
      return [];
    }
  },

  hasBookmark(key) {
    return this.getBookmarks().includes(key);
  },

  addBookmark(key) {
    const list = this.getBookmarks();
    if (!list.includes(key)) {
      list.push(key);
      list.sort((a, b) => a.localeCompare(b, 'ru'));
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(list));
    }
  },

  removeBookmark(key) {
    const list = this.getBookmarks().filter(item => item !== key);
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(list));
  },

  exportData() {
    const payload = { v: 1, len: this.getLength(), items: this.getBookmarks() };
    const bytes = new TextEncoder().encode(JSON.stringify(payload));
    return btoa(String.fromCharCode(...bytes));
  },

  importData(code) {
    const clean = code.trim();
    if (!clean) throw new Error('Вставьте код для загрузки');

    let parsed;
    try {
      const bytes = Uint8Array.from(atob(clean), c => c.charCodeAt(0));
      parsed = JSON.parse(new TextDecoder().decode(bytes));
    } catch {
      throw new Error('Неверный формат кода');
    }

    if (!parsed || !Array.isArray(parsed.items)) {
      throw new Error('В коде не найдены закладки');
    }

    let addedCount = 0;
    parsed.items.forEach(raw => {
      if (typeof raw === 'string') {
        const key = this.extractDomain(raw);
        if (key && !this.hasBookmark(key)) {
          this.addBookmark(key);
          addedCount++;
        }
      }
    });

    const len = Number(parsed.len);
    if (len >= 8 && len <= 32) {
      this.setLength(len);
    }

    return addedCount;
  },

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

    for (let i = chars.length - 1; i > 0; i--) {
      const j = bytes[i + length] % (i + 1);
      [chars[i], chars[j]] = [chars[j], chars[i]];
    }

    return chars.join('');
  },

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
