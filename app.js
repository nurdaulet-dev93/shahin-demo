(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /* ---------- Mobile navigation ---------- */

  var burger = $('#burger');
  var mobileNav = $('#mobile-nav');

  if (burger && mobileNav) {
    var setNavOpen = function (open) {
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
      mobileNav.hidden = !open;
    };

    burger.addEventListener('click', function () {
      setNavOpen(burger.getAttribute('aria-expanded') !== 'true');
    });

    mobileNav.addEventListener('click', function (event) {
      if (event.target.closest('a')) setNavOpen(false);
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && burger.getAttribute('aria-expanded') === 'true') {
        setNavOpen(false);
        burger.focus();
      }
    });

    var desktopQuery = window.matchMedia('(min-width: 1081px)');
    var onDesktopChange = function (event) {
      if (event.matches) setNavOpen(false);
    };
    if (typeof desktopQuery.addEventListener === 'function') {
      desktopQuery.addEventListener('change', onDesktopChange);
    } else if (typeof desktopQuery.addListener === 'function') {
      desktopQuery.addListener(onDesktopChange);
    }
  }

  /* ---------- Menu tabs ---------- */

  var tablist = $('.menu__tabs');

  if (tablist) {
    var tabs = $$('[role="tab"]', tablist);

    var selectTab = function (index, moveFocus) {
      tabs.forEach(function (tab, i) {
        var active = i === index;
        tab.setAttribute('aria-selected', String(active));
        tab.tabIndex = active ? 0 : -1;
        var panel = document.getElementById(tab.getAttribute('aria-controls'));
        if (panel) panel.hidden = !active;
      });
      if (moveFocus && tabs[index]) tabs[index].focus();
    };

    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () {
        selectTab(i, false);
      });

      tab.addEventListener('keydown', function (event) {
        var next = null;
        if (event.key === 'ArrowRight') next = (i + 1) % tabs.length;
        else if (event.key === 'ArrowLeft') next = (i - 1 + tabs.length) % tabs.length;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = tabs.length - 1;
        if (next === null) return;
        event.preventDefault();
        selectTab(next, true);
      });
    });

    var initial = 0;
    tabs.forEach(function (tab, i) {
      if (tab.getAttribute('aria-selected') === 'true') initial = i;
    });
    selectTab(initial, false);
  }

  /* ---------- Booking form: compose a WhatsApp message ---------- */

  var form = $('#booking-form');

  if (form) {
    var status = $('#booking-status');
    var dateInput = $('#bk-date');
    var pad = function (n) { return String(n).padStart(2, '0'); };
    var now = new Date();
    var today = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate());

    if (dateInput) {
      dateInput.min = today;
      if (!dateInput.value) dateInput.value = today;
    }

    var formatDate = function (value) {
      if (!value) return '';
      var parts = value.split('-').map(Number);
      if (!parts[0] || !parts[1] || !parts[2]) return value;
      return new Intl.DateTimeFormat('ru-RU', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      }).format(new Date(parts[0], parts[1] - 1, parts[2]));
    };

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (typeof form.reportValidity === 'function' && !form.reportValidity()) return;

      var data = new FormData(form);
      var name = String(data.get('name') || '').trim();
      var phone = String(data.get('phone') || '').trim();
      var date = String(data.get('date') || '');
      var time = String(data.get('time') || '');
      var guests = String(data.get('guests') || '').trim();
      var occasion = String(data.get('occasion') || '').trim();

      var lines = [
        'Здравствуйте! Хочу забронировать стол в кафе «Шахин».',
        'Имя: ' + name,
        'Телефон: ' + phone,
        'Дата: ' + formatDate(date),
        'Время: ' + time,
        'Гостей: ' + guests
      ];
      if (occasion) lines.push('Повод: ' + occasion);

      var url = 'https://wa.me/77056802265?text=' + encodeURIComponent(lines.join('\n'));
      var opened = null;
      try {
        opened = window.open(url, '_blank');
      } catch (err) {
        opened = null;
      }
      if (opened) {
        try { opened.opener = null; } catch (err) { /* ignore */ }
      }

      if (status) {
        status.textContent = '';
        if (opened) {
          status.textContent = 'WhatsApp открыт в новой вкладке. Проверьте текст заявки и отправьте его.';
        } else {
          status.appendChild(document.createTextNode('Не удалось открыть WhatsApp автоматически. '));
          var fallback = document.createElement('a');
          fallback.href = url;
          fallback.target = '_blank';
          fallback.rel = 'noopener';
          fallback.textContent = 'Открыть чат вручную';
          status.appendChild(fallback);
          status.appendChild(document.createTextNode(' или позвоните по номеру +7 707 680 22 65.'));
        }
      } else {
        window.location.href = url;
      }
    });
  }

  /* ---------- Current section in navigation ---------- */

  var navLinks = $$('[data-nav-link]');
  var spySections = ['menu', 'kitchen', 'about', 'booking', 'contacts']
    .map(function (id) { return document.getElementById(id); })
    .filter(Boolean);

  if (navLinks.length && spySections.length && 'IntersectionObserver' in window) {
    var setCurrent = function (id) {
      navLinks.forEach(function (link) {
        if (id && link.getAttribute('href') === '#' + id) {
          link.setAttribute('aria-current', 'location');
        } else {
          link.removeAttribute('aria-current');
        }
      });
    };

    var inView = {};
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        inView[entry.target.id] = entry.isIntersecting;
      });
      var current = null;
      spySections.forEach(function (section) {
        if (!current && inView[section.id]) current = section.id;
      });
      setCurrent(current);
    }, { rootMargin: '-40% 0px -55% 0px' });

    spySections.forEach(function (section) { observer.observe(section); });
  }
})();
