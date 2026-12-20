/* ═══════════════════════════════════════════════
   Лендинг «Косметология с 0»
   ═══════════════════════════════════════════════ */

/* ──────────────────────────────────────────────
   НАСТРОЙКА: замените на реальный ник Telegram
   ────────────────────────────────────────────── */
const TG_USERNAME = 'dr_shanicosm';
const TG_TEXT = 'Добрый день! Хочу записаться на обучение';

const TG_LINK = `https://t.me/${TG_USERNAME}?text=${encodeURIComponent(TG_TEXT)}`;

document.querySelectorAll('.js-tg').forEach(el => {
  el.href = TG_LINK;
  el.target = '_blank';
  el.rel = 'noopener';
});

/* ── Дата ближайшего потока: следующее 7-е число ── */
(() => {
  const MONTHS = ['января','февраля','марта','апреля','мая','июня',
                  'июля','августа','сентября','октября','ноября','декабря'];
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth(), 7);

  // если 7-е уже прошло — берём следующий месяц
  if (d < new Date(now.getFullYear(), now.getMonth(), now.getDate())) {
    d.setMonth(d.getMonth() + 1);
  }

  const label = `7 ${MONTHS[d.getMonth()]}`;
  document.querySelectorAll('.js-stream').forEach(el => { el.textContent = label; });
})();

/* Меню на небольших экранах */
(() => {
  const toggle = document.querySelector('.hdr__toggle');
  if (!toggle) return;
  const menu = document.getElementById(toggle.getAttribute('aria-controls'));
  const close = () => toggle.setAttribute('aria-expanded', 'false');
  toggle.hidden = false;
  toggle.addEventListener('click', () => {
    toggle.setAttribute('aria-expanded', String(toggle.getAttribute('aria-expanded') !== 'true'));
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      close();
      toggle.focus();
    }
  });
  document.addEventListener('click', event => {
    if (!toggle.contains(event.target)) close();
  });
  document.addEventListener('focusin', event => {
    if (event.target !== toggle && !menu.contains(event.target)) close();
  });
  matchMedia('(max-width: 1080px)').addEventListener('change', close);
})();

/* Прогресс и текущий раздел, включая изменение высоты при раскрытии уроков. */
(() => {
  const bar = document.getElementById('progress');
  if (!bar) return;

  const links = [...document.querySelectorAll('.hdr__nav a[href^="#"]')];
  const sections = links.map(link => document.getElementById(link.hash.slice(1)));
  const nativeScrollAnimation = CSS.supports('animation-timeline: scroll(root block)')
    && CSS.supports('animation-range: 0px 180px');
  const mobileCover = nativeScrollAnimation ? null : document.querySelector('.mini-course .hero');
  const mobileMotion = matchMedia('(max-width: 640px) and (prefers-reduced-motion: no-preference)');
  let frame = 0;
  let active;
  let coverOffset;
  const update = () => {
    frame = 0;
    const max = document.documentElement.scrollHeight - innerHeight;
    const progress = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
    const line = Math.max(90, innerHeight * .36);
    const current = sections.findIndex(section => {
      if (!section) return false;
      const {top, bottom} = section.getBoundingClientRect();
      return top <= line && bottom > line;
    });
    bar.style.transform = 'scaleX(' + progress + ')';
    if (mobileCover && mobileMotion.matches) {
      const offset = -Math.min(180, Math.max(0, scrollY));
      if (offset !== coverOffset) {
        mobileCover.style.setProperty('--mobile-cover-offset', offset + 'ms');
        coverOffset = offset;
      }
    }
    if (current === active) return;
    active = current;
    links.forEach((link, index) => {
      if (index === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  };
  const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', schedule);
  if (mobileCover) mobileMotion.addEventListener('change', schedule);
  if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(document.body);
  update();
})();

/* ── Появление блоков при скролле ──
   Важно: анимация здесь — украшение, а не условие видимости.
   Если наблюдатель не сработает, всё раскрывается по таймеру. */
(() => {
  // первый экран анимируется на загрузке (CSS), наблюдатель ему не нужен
  const items = [...document.querySelectorAll('.reveal:not(.hero .reveal)')];
  if (!items.length) return;
  const show = el => el.classList.add('is-in');
  const showAll = () => items.forEach(show);

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced || !('IntersectionObserver' in window)) { showAll(); return; }

  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      show(entry.target);
      io.unobserve(entry.target);
    });
  }, { rootMargin: '200px 0px 0px 0px', threshold: 0 });

  items.forEach(el => io.observe(el));

  // всё, что уже в зоне видимости на момент загрузки — показываем сразу
  const sweep = () => {
    const limit = innerHeight + 200;
    items.forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.top < limit && r.bottom > -200) show(el);
    });
  };
  addEventListener('load', sweep);
  requestAnimationFrame(sweep);

  // страховка: что бы ни случилось, через 2 секунды контент виден
  setTimeout(showAll, 2000);
})();

/* ── Sticky-кнопка: появляется после первого экрана ── */
(() => {
  const sticky = document.getElementById('sticky');
  const hero = document.querySelector('.hero');
  if (!sticky || !hero || !('IntersectionObserver' in window)) return;

  new IntersectionObserver(([entry]) => {
    sticky.classList.toggle('is-on', !entry.isIntersecting);
  }, { threshold: 0 }).observe(hero);
})();

/* ── Аккордеон модулей: плавное раскрытие, открыт только один пункт ──
   <details> по умолчанию переключается мгновенно — высоту анимируем
   вручную (Web Animations API), сам браузер отвечает только за то,
   что доступ к контенту закрытого модуля скрыт от скринридеров/поиска. */
(() => {
  const modules = [...document.querySelectorAll('#modules .mod')].flatMap(item => {
    const head = item.querySelector('.mod__head');
    const content = item.querySelector('.mod__in');
    if (!head || !content) return [];

    const panel = document.createElement('div');
    panel.style.display = 'flow-root'; // Верхний отступ входит в высоту панели.
    content.before(panel);
    panel.append(content);
    return [{ item, head, panel, opening: item.open, animation: null }];
  });

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const restoreAnchoring = () => {
    if (!modules.some(module => module.animation)) {
      document.documentElement.classList.remove('switching-lesson');
    }
  };

  const setOpen = (module, open, instant = false) => {
    const { item, panel } = module;
    const from = item.open ? panel.getBoundingClientRect().height : 0;
    module.animation?.cancel();
    module.animation = null;
    module.opening = open;

    if (instant || motion.matches || typeof panel.animate !== 'function') {
      item.open = open;
      panel.style.overflow = '';
      return;
    }

    item.open = true;
    const to = open ? panel.getBoundingClientRect().height : 0;
    panel.style.overflow = 'hidden';
    const animation = panel.animate(
      [{ height: `${from}px` }, { height: `${to}px` }],
      { duration: 280, easing: 'cubic-bezier(.22,.68,.24,1)', fill: 'both' }
    );
    module.animation = animation;
    animation.onfinish = () => {
      if (module.animation !== animation) return;
      item.open = open;
      animation.cancel();
      module.animation = null;
      panel.style.overflow = '';
      restoreAnchoring();
    };
  };

  modules.forEach(module => {
    module.head.addEventListener('click', event => {
      event.preventDefault();
      document.documentElement.classList.add('switching-lesson');
      const open = !module.opening;
      if (open) {
        // Сворачиваем предыдущие панели до отрисовки кадра, чтобы выбранный
        // урок на телефоне не уехал вверх за пределы экрана.
        modules.forEach(other => {
          if (other === module || !other.item.open) return;
          const above = other.item.offsetTop < module.item.offsetTop;
          setOpen(other, false, above);
        });
      }
      setOpen(module, open);
      if (open) {
        const top = module.item.getBoundingClientRect().top;
        const limit = (document.querySelector('.hdr')?.offsetHeight || 0) + 12;
        if (top < limit) window.scrollBy({ top: top - limit, behavior: 'instant' });
      }
      restoreAnchoring();
    });
  });
})();

/* Подгружаем сразу обе пары фотографий при приближении к программе,
   в том числе снимок из пока закрытого урока. */
(() => {
  const program = document.getElementById('program');
  if (!program || !('IntersectionObserver' in window)) return;
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    program.querySelectorAll('.result-zoom img').forEach(img => { img.loading = 'eager'; });
    observer.disconnect();
  }, { rootMargin: '900px 0px' });
  observer.observe(program);
})();

/* Отзывы и увеличение снимков до/после. */
(() => {
  const lb = document.getElementById('lightbox');
  if (!lb || typeof lb.showModal !== 'function') return;
  const items = [...document.querySelectorAll('#revs .ph__zoom img')];
  const img = lb.querySelector('.lb__img');
  const count = lb.querySelector('.lb__count');
  const labels = lb.querySelector('figcaption');
  const frame = lb.querySelector('.lb__frame');
  const btnClose = lb.querySelector('.lb__x');
  let index = 0;
  let trigger;
  let review = false;

  const show = i => {
    index = (i + items.length) % items.length;
    const src = items[index];
    img.classList.toggle('lb__img--trim', Boolean(src.closest('.mini-course__review--trim')));
    img.src = src.currentSrc || src.src;
    img.alt = src.alt;
    if (src.dataset.fullSrc) {
      const full = new Image();
      full.src = src.dataset.fullSrc;
      full.decode().then(() => {
        if (review && items[index] === src) img.src = full.src;
      }).catch(() => { /* Оставляем миниатюру. */ });
    }
    count.textContent = `${index + 1} / ${items.length}`;
  };

  function open(button, i) {
    trigger = button;
    review = i !== undefined;
    lb.classList.toggle('lb--result', !review);
    if (labels) labels.hidden = review;
    if (review) {
      lb.setAttribute('aria-label', 'Отзывы учениц');
      show(i);
    } else {
      const source = button.querySelector('img');
      lb.setAttribute('aria-label', source.alt);
      img.classList.remove('lb__img--trim');
      img.alt = source.alt;
      img.src = source.currentSrc || source.src;
    }
    document.documentElement.classList.add('lb-open');
    lb.showModal();
  }

  items.forEach((image, i) => {
    const button = image.closest('.ph__zoom');
    button.setAttribute('aria-label', `Открыть отзыв ${i + 1} из ${items.length}. ${image.alt}`);
    button.setAttribute('aria-haspopup', 'dialog');
    button.addEventListener('click', () => open(button, i));
  });
  document.querySelectorAll('.result-zoom').forEach(button => {
    button.setAttribute('aria-haspopup', 'dialog');
    button.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      open(button);
    });
  });

  btnClose.addEventListener('click', () => lb.close());
  lb.querySelector('.lb__prev').addEventListener('click', () => show(index - 1));
  lb.querySelector('.lb__next').addEventListener('click', () => show(index + 1));
  lb.addEventListener('click', event => { if (event.target === lb) lb.close(); });
  lb.addEventListener('close', () => {
    document.documentElement.classList.remove('lb-open');
    trigger?.focus({ preventScroll: true });
  });
  lb.addEventListener('keydown', event => {
    if (!review) return;
    if (event.key === 'ArrowLeft') show(index - 1);
    if (event.key === 'ArrowRight') show(index + 1);
  });

  let start;
  frame.addEventListener('touchstart', event => {
    start = review && event.touches.length === 1 ? event.touches[0] : null;
  }, { passive: true });
  frame.addEventListener('touchend', event => {
    if (!start) return;
    const dx = event.changedTouches[0].clientX - start.clientX;
    const dy = event.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > Math.max(40, Math.abs(dy))) show(index + (dx < 0 ? 1 : -1));
    start = null;
  });
})();

/* ── Выбор отдельного урока на телефоне ── */
(() => {
  const track = document.querySelector('.mini-course__single-offers');
  const picker = document.querySelector('.mini-course__offer-picker');
  if (!track || !picker) return;

  const buttons = [...picker.querySelectorAll('button')];
  const updateSelection = () => {
    const midpoint = (track.scrollWidth - track.clientWidth) / 2;
    const active = track.scrollLeft > midpoint ? 1 : 0;
    buttons.forEach((button, index) => {
      const pressed = String(index === active);
      if (button.getAttribute('aria-pressed') !== pressed) {
        button.setAttribute('aria-pressed', pressed);
      }
    });
  };

  const select = (index, behavior = 'auto') => {
    track.scrollTo({ left: index === 0 ? 0 : track.scrollWidth - track.clientWidth, behavior });
  };
  buttons.forEach((button, index) => {
    button.addEventListener('click', () => select(index));
  });
  document.querySelector('.mini-course__program-link')?.addEventListener('click', () => {
    const lesson = document.querySelector('#modules [open][data-offer]');
    if (!lesson || track.scrollWidth <= track.clientWidth) return;
    const index = buttons.findIndex(button => button.getAttribute('aria-controls') === 'offer-' + lesson.dataset.offer);
    if (index >= 0) select(index, 'instant');
  });
  track.addEventListener('scroll', updateSelection, { passive: true });
  window.addEventListener('resize', updateSelection);
  window.addEventListener('pageshow', updateSelection);
  picker.hidden = false;
  updateSelection();
})();
