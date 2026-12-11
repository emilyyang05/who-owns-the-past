
(() => {
  // 1. Header: Change style when scrolling
  const header = document.querySelector('.site-header');
  const toggle = document.querySelector('.menu-toggle');
  const mobile = document.querySelector('.mobile-nav');

  const onScroll = () => {
    header?.classList.toggle('scrolled', window.scrollY > 24);
  };

  onScroll();

  window.addEventListener('scroll', onScroll, {
    passive: true
  });

  // 2. Mobile Navigation
  if (toggle && mobile) {
    toggle.addEventListener('click', () => {
      const opened = mobile.classList.toggle('open');

      toggle.setAttribute('aria-expanded', String(opened));

      toggle.setAttribute(
        'aria-label',
        opened ? 'Close navigation' : 'Open navigation'
      );

      toggle.textContent = opened ? '×' : '☰';

      header?.classList.toggle('menu-open', opened);
    });

    mobile.querySelectorAll('a').forEach(a => {
      a.addEventListener('click', () => {
        mobile.classList.remove('open');

        toggle.setAttribute('aria-expanded', 'false');
        toggle.textContent = '☰';

        header?.classList.remove('menu-open');
      });
    });
  }

  // 3. Reveal elements when scrolling
  const revealNodes = document.querySelectorAll('.reveal');

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      entries => entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          io.unobserve(entry.target);
        }
      }),
      { threshold: 0.1 }
    );

    revealNodes.forEach(node => io.observe(node));
  } else {
    revealNodes.forEach(node => node.classList.add('visible'));
  }

  // 4. Animated Statistics Counter
  const counters = document.querySelectorAll('[data-count]');

  const prefersReduced = matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;

  const animateCount = el => {
    const target = Number(el.dataset.count);

    if (!Number.isFinite(target)) return;

    if (prefersReduced) {
      el.textContent = target.toLocaleString();
      return;
    }

    const start = performance.now();
    const duration = 1250;

    const tick = now => {
      const progress = Math.min(
        (now - start) / duration,
        1
      );

      const eased = 1 - Math.pow(1 - progress, 3);

      el.textContent = Math.round(
        target * eased
      ).toLocaleString();

      if (progress < 1) {
        requestAnimationFrame(tick);
      }
    };

    requestAnimationFrame(tick);
  };

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      entries => entries.forEach(entry => {
        if (entry.isIntersecting) {
          animateCount(entry.target);
          io.unobserve(entry.target);
        }
      }),
      { threshold: 0.5 }
    );

    counters.forEach(el => io.observe(el));
  } else {
    counters.forEach(animateCount);
  }

  // 5. Automatically update copyright year
  document.querySelectorAll('[data-year]').forEach(el => {
    el.textContent = new Date().getFullYear();
  });

})();
