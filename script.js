(function () {
  'use strict';

  var PRICES = { M100: 3500, M200: 4200, M300: 5100, M400: 6200 };
  var GRADE_LABELS = { M100: 'М100', M200: 'М200', M300: 'М300', M400: 'М400' };
  var DISCOUNT_MIN_VOLUME = 50;
  var DISCOUNT_RATE = 0.05;
  var MIN_VOLUME = 3;
  var MAX_VOLUME = 100;
  var HEADER_OFFSET_DESKTOP = 76;
  var MENU_BREAKPOINT = 1100;

  var header = document.getElementById('header');
  var burger = document.getElementById('burger');
  var nav = document.getElementById('nav');
  var navOverlay = document.getElementById('navOverlay');
  var calculatorForm = document.getElementById('calculatorForm');
  var contactForm = document.getElementById('contactForm');
  var scrollProgress = document.getElementById('scrollProgress');
  var backTop = document.getElementById('backTop');
  var toast = document.getElementById('toast');
  var toastShowTimer = null;
  var toastHideTimer = null;
  var heroSection = document.getElementById('hero');
  var heroParallax = document.getElementById('heroParallax');
  var loader = document.getElementById('loader');
  var menuFocusables = [];
  var lenis = null;
  var dock = document.getElementById('dock');

  function formatPrice(num) {
    return num.toLocaleString('ru-RU') + ' ₽';
  }

  function getHeaderOffset() {
    if (window.innerWidth <= 768) return 64;
    if (window.innerWidth <= MENU_BREAKPOINT) return 72;
    return HEADER_OFFSET_DESKTOP;
  }

  function scrollToElement(target) {
    if (!target) return;
    var scrollTop = lenis ? lenis.scroll : window.scrollY;
    var top = target.getBoundingClientRect().top + scrollTop - getHeaderOffset();
    top = Math.max(0, top);
    if (lenis) {
      lenis.scrollTo(top, { duration: 1.35 });
    } else {
      window.scrollTo({ top: top, behavior: 'smooth' });
    }
  }

  /* --- Page load --- */
  function initPageLoad() {
    initMetaUrls();
    var skipLoader = sessionStorage.getItem('bt_visited') === '1';

    function finishLoad() {
      document.body.classList.add('is-loaded');
      sessionStorage.setItem('bt_visited', '1');
    }

    var loaderCount = document.querySelector('.loader__count');
    if (loaderCount && !skipLoader) {
      var tick = 0;
      var countTimer = window.setInterval(function () {
        tick = Math.min(100, tick + Math.floor(Math.random() * 12) + 8);
        loaderCount.textContent = String(tick).padStart(2, '0');
        if (tick >= 100) window.clearInterval(countTimer);
      }, 90);
    }

    if (loader && !skipLoader) {
      window.setTimeout(function () {
        loader.classList.add('is-done');
        finishLoad();
        window.setTimeout(function () {
          if (loader.parentNode) loader.remove();
        }, 700);
      }, 900);
    } else {
      if (loader) {
        loader.classList.add('is-done');
        window.setTimeout(function () {
          if (loader.parentNode) loader.remove();
        }, 0);
      }
      finishLoad();
    }
  }

  function initMetaUrls() {
    if (location.protocol !== 'http:' && location.protocol !== 'https:') return;
    var base = location.origin + location.pathname.replace(/[^/]*$/, '');
    var imageUrl = base + 'images/hero.png';
    var pageUrl = location.href.split('#')[0];

    ['og:image', 'twitter:image'].forEach(function (sel) {
      var el = document.querySelector('meta[property="' + sel + '"], meta[name="' + sel + '"]');
      if (el) el.setAttribute('content', imageUrl);
    });

    var ogUrl = document.querySelector('meta[property="og:url"]');
    if (ogUrl) ogUrl.setAttribute('content', pageUrl);

    var canonical = document.querySelector('link[rel="canonical"]');
    if (canonical) canonical.setAttribute('href', pageUrl);
  }

  /* --- Scroll progress --- */
  function initScrollProgress() {
    if (!scrollProgress) return;

    function update() {
      var scrollTop = lenis ? lenis.scroll : window.scrollY;
      var docHeight = document.documentElement.scrollHeight - window.innerHeight;
      var progress = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
      scrollProgress.style.width = progress + '%';

      if (backTop) {
        var showTop = scrollTop > 500;
        backTop.hidden = !showTop;
        backTop.classList.toggle('is-visible', showTop);
      }

      updateDockVisibility(scrollTop);
    }

    if (lenis) {
      lenis.on('scroll', update);
    } else {
      window.addEventListener('scroll', update, { passive: true });
    }
    update();
  }

  /* --- Header scroll + active nav --- */
  function initHeaderScroll() {
    if (!header) return;

    var navLinks = document.querySelectorAll('[data-nav]');
    var sections = [];

    navLinks.forEach(function (link) {
      var id = link.getAttribute('href');
      if (id && id.startsWith('#')) {
        var section = document.querySelector(id);
        if (section) sections.push({ id: id, el: section, link: link });
      }
    });

    function updateHeaderState() {
      var scrollY = lenis ? lenis.scroll : window.scrollY;
      var pastHero =
        heroSection && heroSection.getBoundingClientRect().bottom <= getHeaderOffset() + 8;

      if (scrollY > 20 || pastHero) {
        header.classList.add('header--scrolled');
      } else {
        header.classList.remove('header--scrolled');
      }
    }

    function setActiveNavLink(link) {
      navLinks.forEach(function (l) {
        l.classList.remove('nav__link--active');
        l.removeAttribute('aria-current');
      });
      if (link) {
        link.classList.add('nav__link--active');
        link.setAttribute('aria-current', 'page');
      }
    }

    function updateActiveNavFallback() {
      if (heroSection) {
        var heroBottom = heroSection.getBoundingClientRect().bottom;
        if (heroBottom > getHeaderOffset() + 48) {
          setActiveNavLink(null);
          return;
        }
      }

      var scrollY = lenis ? lenis.scroll : window.scrollY;
      var scrollPos = scrollY + getHeaderOffset() + 120;
      var current = null;

      sections.forEach(function (s) {
        if (s.el.offsetTop <= scrollPos) current = s;
      });

      if (current) setActiveNavLink(current.link);
    }

    function onScroll() {
      updateHeaderState();
      if (!headerScrollObserver) updateActiveNavFallback();
    }

    var headerScrollObserver = null;
    if ('IntersectionObserver' in window && sections.length) {
      var visibleMap = new Map();
      headerScrollObserver = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            visibleMap.set(entry.target, entry.intersectionRatio);
          });

          if (heroSection) {
            var heroRatio = visibleMap.get(heroSection) || 0;
            if (heroRatio > 0.35) {
              setActiveNavLink(null);
              return;
            }
          }

          var best = null;
          var bestRatio = 0;
          sections.forEach(function (s) {
            var ratio = visibleMap.get(s.el) || 0;
            if (ratio > bestRatio) {
              bestRatio = ratio;
              best = s;
            }
          });

          if (best && bestRatio > 0.12) setActiveNavLink(best.link);
        },
        { rootMargin: '-' + getHeaderOffset() + 'px 0px -55% 0px', threshold: [0, 0.12, 0.35, 0.55] }
      );

      if (heroSection) headerScrollObserver.observe(heroSection);
      sections.forEach(function (s) {
        headerScrollObserver.observe(s.el);
      });
    }

    if (lenis) {
      lenis.on('scroll', onScroll);
    } else {
      window.addEventListener('scroll', onScroll, { passive: true });
    }
    window.addEventListener('resize', onScroll, { passive: true });
    onScroll();
  }

  function updateDockVisibility(scrollTop) {
    if (!dock || window.innerWidth > 768) return;

    var contact = document.getElementById('contact');
    var contactVisible = false;
    if (contact) {
      var rect = contact.getBoundingClientRect();
      contactVisible = rect.top < window.innerHeight * 0.65;
    }

    var menuOpen = nav && nav.classList.contains('nav--open');
    var show = scrollTop > 420 && !contactVisible && !menuOpen;

    dock.hidden = false;
    dock.classList.toggle('is-visible', show);
    document.body.classList.toggle('dock-visible', show);
  }

  /* --- Hero parallax --- */
  function initHeroParallax() {
    if (!heroParallax || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined' && heroSection) {
      gsap.registerPlugin(ScrollTrigger);
      var mobileHero = window.matchMedia('(max-width: 959px)').matches;
      gsap.to(heroParallax, {
        yPercent: mobileHero ? 5 : 8,
        ease: 'none',
        scrollTrigger: {
          trigger: heroSection,
          start: 'top top',
          end: 'bottom top',
          scrub: mobileHero ? 0.8 : 1.5
        }
      });
      return;
    }

    if (window.matchMedia('(max-width: 959px)').matches) return;

    window.addEventListener('scroll', function () {
      var scrolled = window.scrollY;
      if (scrolled < window.innerHeight) {
        heroParallax.style.transform = 'translateY(' + scrolled * 0.1 + 'px)';
      } else {
        heroParallax.style.transform = '';
      }
    }, { passive: true });
  }

  function initLenis() {
    if (typeof Lenis === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    lenis = new Lenis({
      duration: 1.15,
      easing: function (t) {
        return Math.min(1, 1.001 - Math.pow(2, -10 * t));
      },
      smoothWheel: true,
      lerp: 0.1
    });

    document.documentElement.classList.add('lenis');

    function raf(time) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);

    if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
      lenis.on('scroll', ScrollTrigger.update);
    }
  }

  function initPremiumMotion() {
    if (typeof gsap === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    document.documentElement.classList.add('gsap-active');

    if (typeof ScrollTrigger !== 'undefined') {
      gsap.registerPlugin(ScrollTrigger);
    }

    var splits = document.querySelectorAll('.hero__intro .hero__split, .hero__body .hero__split');
    if (splits.length) {
      gsap.set(splits, { y: 16, opacity: 0 });
      gsap.to(splits, {
        y: 0,
        opacity: 1,
        duration: 0.85,
        stagger: 0.05,
        ease: 'power2.out',
        delay: 0.12,
        clearProps: 'transform'
      });
    }

    var heroPanel = document.querySelector('.hero__panel');
    var heroPhoto = document.querySelector('.hero__photo');
    if (heroPanel) {
      gsap.fromTo(
        heroPanel,
        { opacity: 0 },
        {
          opacity: 1,
          duration: 0.9,
          ease: 'power2.out',
          delay: 0.08
        }
      );
    }
    if (heroPhoto && window.matchMedia('(max-width: 959px)').matches) {
      gsap.fromTo(
        heroPhoto,
        { scale: 1.14, opacity: 0.85 },
        {
          scale: 1.08,
          opacity: 1,
          duration: 1.15,
          ease: 'power2.out',
          delay: 0.15,
          clearProps: 'opacity'
        }
      );
    }

    document.querySelectorAll('.grade-panel').forEach(function (panel) {
      panel.addEventListener('mouseenter', function () {
        if (window.matchMedia('(hover: hover)').matches) {
          syncGradePanels(panel.getAttribute('data-grade'));
        }
      });
      panel.addEventListener('mouseleave', function () {
        if (window.matchMedia('(hover: hover)').matches) {
          syncGradePanels(getCurrentGrade());
        }
      });
    });

    var gradePanels = document.querySelectorAll('.grade-panel');
    if (gradePanels.length && typeof ScrollTrigger !== 'undefined') {
      gsap.set(gradePanels, { y: 20, opacity: 0 });
      gsap.to(gradePanels, {
        y: 0,
        opacity: 1,
        duration: 0.65,
        stagger: 0.06,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: '.grade-stack',
          start: 'top 88%',
          toggleActions: 'play none none none'
        }
      });
    }

    var manifestCells = document.querySelectorAll('.manifest__cell');
    if (manifestCells.length && typeof ScrollTrigger !== 'undefined') {
      gsap.set(manifestCells, { y: 32, opacity: 0 });
      gsap.to(manifestCells, {
        y: 0,
        opacity: 1,
        duration: 0.95,
        stagger: 0.09,
        ease: 'power4.out',
        scrollTrigger: {
          trigger: '.manifest__grid',
          start: 'top 82%',
          toggleActions: 'play none none none'
        }
      });
    } else if (manifestCells.length) {
      manifestCells.forEach(function (cell) {
        cell.style.opacity = '1';
      });
    }

    initProcessTrack();

    if (typeof ScrollTrigger !== 'undefined') {
      gsap.utils.toArray('.reveal').forEach(function (el) {
        if (el.closest('.manifest__grid') || el.closest('.grade-catalog')) return;
        gsap.fromTo(
          el,
          { y: 20, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.85,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: el,
              start: 'top 92%',
              toggleActions: 'play none none none'
            }
          }
        );
      });
    }
  }

  function initProcessTrack() {
    var fill = document.getElementById('processTrackFill');
    var wrap = document.querySelector('.process__wrap');
    var steps = document.querySelectorAll('.process__step');
    if (!fill || !wrap || !steps.length) return;

    function setProgress(ratio) {
      var pct = Math.min(100, Math.max(0, ratio * 100));
      fill.style.width = pct + '%';
      var activeIndex = Math.min(steps.length - 1, Math.floor(ratio * steps.length));
      steps.forEach(function (step, i) {
        step.classList.toggle('is-active', i <= activeIndex);
      });
    }

    if (typeof ScrollTrigger !== 'undefined') {
      ScrollTrigger.create({
        trigger: wrap,
        start: 'top 70%',
        end: 'bottom 40%',
        onUpdate: function (self) {
          setProgress(self.progress);
        }
      });
      return;
    }

    window.addEventListener(
      'scroll',
      function () {
        var rect = wrap.getBoundingClientRect();
        var vh = window.innerHeight;
        var progress = 1 - rect.bottom / (rect.height + vh * 0.3);
        setProgress(Math.min(1, Math.max(0, progress)));
      },
      { passive: true }
    );
  }

  function initMagnetic() {
    /* reserved — magnetic hover removed for calmer, premium motion */
  }

  /* --- Smooth scroll (all in-page anchors) --- */
  function initSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(function (el) {
      el.addEventListener('click', function (e) {
        var href = el.getAttribute('href');

        if (!href || href === '#') {
          e.preventDefault();
          closeMobileMenu();
          window.scrollTo({ top: 0, behavior: 'smooth' });
          if (history.pushState) history.pushState(null, '', '#hero');
          return;
        }

        var target = document.querySelector(href);
        if (!target) return;

        e.preventDefault();
        closeMobileMenu();
        scrollToElement(target);

        if (history.pushState) {
          history.pushState(null, '', href);
        }

        var grade = el.getAttribute('data-grade');
        if (grade) {
          setGrade(grade);
          setContactGrade(grade);
        }
      });
    });

    document.querySelectorAll('[data-scroll]').forEach(function (el) {
      el.addEventListener('click', function (e) {
        var targetId = el.getAttribute('data-scroll');
        var target = document.querySelector(targetId);
        if (!target) return;
        e.preventDefault();
        closeMobileMenu();
        scrollToElement(target);

        var grade = el.getAttribute('data-grade');
        if (grade) {
          setGrade(grade);
          setContactGrade(grade);
        }
      });
    });

    if (backTop) {
      backTop.addEventListener('click', function () {
        if (lenis) lenis.scrollTo(0, { duration: 1.4 });
        else window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }

    if (location.hash) {
      var hashTarget = document.querySelector(location.hash);
      if (hashTarget) {
        window.setTimeout(function () {
          scrollToElement(hashTarget);
        }, document.body.classList.contains('is-loaded') ? 100 : 900);
      }
    }
  }

  /* --- Mobile menu --- */
  function getMenuFocusables() {
    if (!nav) return [];
    return Array.prototype.slice.call(
      nav.querySelectorAll('a[href], button:not([disabled])')
    );
  }

  function openMobileMenu() {
    if (!nav || !burger) return;
    nav.classList.add('nav--open');
    if (navOverlay) navOverlay.classList.add('nav-overlay--visible');
    burger.classList.add('burger--active');
    burger.setAttribute('aria-expanded', 'true');
    if (navOverlay) navOverlay.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    if (lenis) lenis.stop();
    updateDockVisibility(lenis ? lenis.scroll : window.scrollY);
    menuFocusables = getMenuFocusables();
    if (menuFocusables[0]) menuFocusables[0].focus();
  }

  function closeMobileMenu() {
    if (!nav || !burger) return;
    nav.classList.remove('nav--open');
    if (navOverlay) {
      navOverlay.classList.remove('nav-overlay--visible');
      navOverlay.setAttribute('aria-hidden', 'true');
    }
    burger.classList.remove('burger--active');
    burger.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
    if (lenis) lenis.start();
    menuFocusables = [];
    updateDockVisibility(lenis ? lenis.scroll : window.scrollY);
  }

  function initMobileMenu() {
    if (!burger || !nav) return;

    burger.addEventListener('click', function () {
      if (nav.classList.contains('nav--open')) closeMobileMenu();
      else openMobileMenu();
    });

    if (navOverlay) {
      navOverlay.addEventListener('click', closeMobileMenu);
    }

    nav.querySelectorAll('.nav__link').forEach(function (link) {
      link.addEventListener('click', closeMobileMenu);
    });

    document.addEventListener('keydown', function (e) {
      if (!nav.classList.contains('nav--open')) return;

      if (e.key === 'Escape') {
        closeMobileMenu();
        burger.focus();
        return;
      }

      if (e.key !== 'Tab' || !menuFocusables.length) return;

      var first = menuFocusables[0];
      var last = menuFocusables[menuFocusables.length - 1];

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > MENU_BREAKPOINT) closeMobileMenu();
    });
  }

  /* --- Grade picker & calculator --- */
  function syncGradePanels(grade) {
    document.querySelectorAll('.grade-panel').forEach(function (panel) {
      var isActive = panel.getAttribute('data-grade') === grade;
      panel.classList.toggle('grade-panel--active', isActive);
      panel.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });
  }

  function setGrade(grade) {
    var select = document.getElementById('grade');
    if (select) select.value = grade;

    document.querySelectorAll('.grade-picker__btn').forEach(function (btn) {
      var isActive = btn.getAttribute('data-grade') === grade;
      btn.classList.toggle('grade-picker__btn--active', isActive);
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });

    syncGradePanels(grade);
    updateCalcPreview();
  }

  function setContactGrade(grade) {
    var field = document.getElementById('contactGradeField');
    var select = document.getElementById('contactGrade');
    if (!select) return;

    if (grade && GRADE_LABELS[grade]) {
      select.value = grade;
      if (field) field.hidden = false;
    } else {
      select.value = '';
      if (field && !select.dataset.userTouched) field.hidden = true;
    }
  }

  function getCurrentGrade() {
    var select = document.getElementById('grade');
    return select ? select.value : 'M300';
  }

  function getCurrentVolume() {
    var input = document.getElementById('volume');
    var val = input ? parseFloat(input.value) : 0;
    return isNaN(val) ? 0 : val;
  }

  function syncVolumeInputs(volume) {
    var volumeInput = document.getElementById('volume');
    var volumeRange = document.getElementById('volumeRange');
    var clamped = Math.min(MAX_VOLUME, Math.max(MIN_VOLUME, volume));

    if (volumeInput) volumeInput.value = String(clamped);
    if (volumeRange) {
      volumeRange.value = String(Math.round(clamped));
      volumeRange.setAttribute('aria-valuenow', String(Math.round(clamped)));
    }

    updateVolumeSteppers();
    updateCalcPreview();
  }

  function updateVolumeSteppers() {
    var volume = getCurrentVolume();
    var down = document.getElementById('volumeDown');
    var up = document.getElementById('volumeUp');
    if (down) down.disabled = volume <= MIN_VOLUME;
    if (up) up.disabled = volume >= MAX_VOLUME;
  }

  function getQuote(grade, volume) {
    var price = PRICES[grade];
    if (!price || volume < MIN_VOLUME) return null;

    var baseTotal = Math.round(volume * price);
    var hasDiscount = volume >= DISCOUNT_MIN_VOLUME;
    var finalTotal = hasDiscount
      ? Math.round(baseTotal * (1 - DISCOUNT_RATE))
      : baseTotal;

    return {
      baseTotal: baseTotal,
      finalTotal: finalTotal,
      discountAmount: hasDiscount ? baseTotal - finalTotal : 0,
      hasDiscount: hasDiscount,
      pricePerM3: price
    };
  }

  function updateCalcPreview() {
    var previewBlock = document.getElementById('calcPreview');
    var previewValue = document.getElementById('calcPreviewValue');
    var previewOld = document.getElementById('calcPreviewOld');
    var previewBadge = document.getElementById('calcPreviewBadge');
    var display = document.getElementById('volumeDisplay');
    var volume = getCurrentVolume();
    var grade = getCurrentGrade();
    var quote = getQuote(grade, volume);

    if (!quote) {
      if (display) display.textContent = String(volume);
      return;
    }

    if (previewValue) {
      previewValue.textContent = formatPrice(quote.finalTotal);
      previewValue.classList.remove('is-updated');
      void previewValue.offsetWidth;
      previewValue.classList.add('is-updated');
    }

    if (previewOld && previewBadge && previewBlock) {
      if (quote.hasDiscount) {
        previewOld.textContent = formatPrice(quote.baseTotal);
        previewOld.hidden = false;
        previewBadge.hidden = false;
        previewBlock.classList.add('control-deck__output--discount');
      } else {
        previewOld.hidden = true;
        previewBadge.hidden = true;
        previewBlock.classList.remove('control-deck__output--discount');
      }
    }

    if (display) display.textContent = String(Math.round(volume * 10) / 10);

    var snapshotGrade = document.getElementById('calcSnapshotGrade');
    var snapshotRate = document.getElementById('calcSnapshotRate');
    var snapshotVolume = document.getElementById('calcSnapshotVolume');
    var snapshotDiscount = document.getElementById('calcSnapshotDiscount');

    if (snapshotGrade) snapshotGrade.textContent = grade;
    if (snapshotRate) {
      snapshotRate.textContent = quote.pricePerM3.toLocaleString('ru-RU') + ' ₽/м³';
    }
    if (snapshotVolume) snapshotVolume.textContent = volume + ' м³';
    if (snapshotDiscount) {
      snapshotDiscount.textContent = quote.hasDiscount
        ? '−' + quote.discountAmount.toLocaleString('ru-RU') + ' ₽'
        : '—';
      snapshotDiscount.classList.toggle('deck__snapshot-discount', quote.hasDiscount);
    }

    document.querySelectorAll('.deck__tier').forEach(function (tier) {
      tier.classList.toggle('deck__tier--active', tier.getAttribute('data-grade-ref') === grade);
    });

    var breakdownLine = document.getElementById('calcBreakdownLine');
    var breakdownRate = document.getElementById('calcBreakdownRate');
    var breakdownDiscountRow = document.getElementById('calcBreakdownDiscountRow');
    var breakdownDiscount = document.getElementById('calcBreakdownDiscount');
    if (breakdownLine) breakdownLine.textContent = grade + ' × ' + volume + ' м³';
    if (breakdownRate) {
      breakdownRate.textContent = quote.pricePerM3.toLocaleString('ru-RU') + ' ₽/м³';
    }
    if (breakdownDiscountRow && breakdownDiscount) {
      if (quote.hasDiscount) {
        breakdownDiscountRow.hidden = false;
        breakdownDiscount.textContent = '−' + quote.discountAmount.toLocaleString('ru-RU') + ' ₽';
      } else {
        breakdownDiscountRow.hidden = true;
      }
    }

    var hint = document.getElementById('volumeHint');
    if (hint && quote) {
      hint.classList.remove('is-discount-near', 'is-discount-active');
      if (quote.hasDiscount) {
        hint.textContent = 'Скидка 5% применена — объём от ' + DISCOUNT_MIN_VOLUME + ' м³';
        hint.classList.add('is-discount-active');
      } else if (volume >= DISCOUNT_MIN_VOLUME - 10) {
        hint.textContent = 'До скидки 5% осталось ' + Math.max(0, DISCOUNT_MIN_VOLUME - volume) + ' м³';
        hint.classList.add('is-discount-near');
      } else {
        hint.textContent = 'Потяните ползунок или используйте +/− · скидка 5% от 50 м³';
      }
    }
  }

  function validateVolume(value) {
    var errorEl = document.getElementById('volumeError');
    var input = document.getElementById('volume');

    if (!errorEl || !input) return false;

    if (value === '' || value === null || value === undefined) {
      errorEl.textContent = 'Укажите объём в кубических метрах';
      errorEl.closest('.control-deck__block') &&
        errorEl.closest('.control-deck__block').classList.add('control-deck__block--error');
      return false;
    }

    var num = parseFloat(value);

    if (isNaN(num)) {
      errorEl.textContent = 'Введите числовое значение';
      errorEl.closest('.control-deck__block') &&
        errorEl.closest('.control-deck__block').classList.add('control-deck__block--error');
      return false;
    }

    if (num < MIN_VOLUME) {
      errorEl.textContent = 'Минимальный заказ — ' + MIN_VOLUME + ' м³';
      errorEl.closest('.control-deck__block') &&
        errorEl.closest('.control-deck__block').classList.add('control-deck__block--error');
      return false;
    }

    if (num > MAX_VOLUME) {
      errorEl.textContent = 'Для объёма свыше ' + MAX_VOLUME + ' м³ позвоните менеджеру';
      errorEl.closest('.control-deck__block') &&
        errorEl.closest('.control-deck__block').classList.add('control-deck__block--error');
      return false;
    }

    errorEl.textContent = '';
    var block = errorEl.closest('.control-deck__block');
    if (block) block.classList.remove('control-deck__block--error');
    return num;
  }

  function initCalculator() {
    if (!calculatorForm) return;

    var volumeInput = document.getElementById('volume');
    var volumeRange = document.getElementById('volumeRange');
    var gradePicker = document.getElementById('gradePicker');

    if (volumeRange) {
      volumeRange.min = String(MIN_VOLUME);
      volumeRange.max = String(MAX_VOLUME);
    }
    if (volumeInput) {
      volumeInput.min = String(MIN_VOLUME);
      volumeInput.max = String(MAX_VOLUME);
    }

    syncVolumeInputs(10);

    if (gradePicker) {
      gradePicker.querySelectorAll('.grade-picker__btn').forEach(function (btn) {
        btn.setAttribute('aria-pressed', btn.classList.contains('grade-picker__btn--active') ? 'true' : 'false');
        btn.addEventListener('click', function () {
          setGrade(btn.getAttribute('data-grade'));
        });
      });
    }

    var volumeDown = document.getElementById('volumeDown');
    var volumeUp = document.getElementById('volumeUp');

    function stepVolume(delta) {
      syncVolumeInputs(getCurrentVolume() + delta);
      var errorEl = document.getElementById('volumeError');
      if (errorEl) errorEl.textContent = '';
      var block = document.getElementById('volumeBlock');
      if (block) block.classList.remove('control-deck__block--error');
    }

    if (volumeDown) {
      volumeDown.addEventListener('click', function () {
        stepVolume(-1);
      });
    }

    if (volumeUp) {
      volumeUp.addEventListener('click', function () {
        stepVolume(1);
      });
    }

    if (volumeRange) {
      volumeRange.addEventListener('input', function () {
        syncVolumeInputs(parseFloat(volumeRange.value));
        var errorEl = document.getElementById('volumeError');
        if (errorEl && errorEl.textContent) validateVolume(volumeRange.value);
      });

      volumeRange.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
          e.preventDefault();
          stepVolume(-1);
        }
        if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
          e.preventDefault();
          stepVolume(1);
        }
      });
    }

    if (volumeInput) {
      volumeInput.addEventListener('change', function () {
        var val = parseFloat(this.value);
        if (!isNaN(val)) syncVolumeInputs(val);
        var errorEl = document.getElementById('volumeError');
        if (errorEl && errorEl.textContent) validateVolume(this.value.trim());
      });
    }

    var calcBtn = document.getElementById('calcSubmitBtn');

    calculatorForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var grade = getCurrentGrade();
      var volume = validateVolume(volumeInput ? volumeInput.value.trim() : '');
      if (volume === false) return;

      syncVolumeInputs(volume);
      setContactGrade(grade);
      setButtonLoading(calcBtn, true);

      window.setTimeout(function () {
        setButtonLoading(calcBtn, false);
        scrollToElement(document.getElementById('contact'));
      }, 320);
    });

    var toContact = document.getElementById('calcToContact');
    if (toContact) {
      toContact.addEventListener('click', function () {
        setContactGrade(getCurrentGrade());
      });
    }

    document.querySelectorAll('.deck__tier').forEach(function (tier) {
      tier.addEventListener('click', function () {
        var g = tier.getAttribute('data-grade-ref');
        if (g) setGrade(g);
      });
    });

    syncGradePanels(getCurrentGrade());
    updateCalcPreview();
  }

  function initGradePanels() {
    document.querySelectorAll('.grade-panel').forEach(function (panel) {
      panel.setAttribute('tabindex', '0');
      panel.setAttribute('aria-label', 'Выбрать марку ' + panel.getAttribute('data-grade') + ' и открыть калькулятор');

      panel.addEventListener('click', function (e) {
        if (e.target.closest('button, a')) return;
        var grade = panel.getAttribute('data-grade');
        setGrade(grade);
        scrollToElement(document.getElementById('calculator'));
      });

      panel.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        var grade = panel.getAttribute('data-grade');
        setGrade(grade);
        scrollToElement(document.getElementById('calculator'));
      });
    });
  }

  function initMobileDock() {
    if (!dock) return;
    dock.hidden = false;
    dock.querySelectorAll('[data-scroll]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        closeMobileMenu();
      });
    });
  }

  function setButtonLoading(btn, loading) {
    if (!btn) return;
    btn.classList.toggle('is-loading', loading);
    btn.disabled = loading;
  }

  function shakeField(input) {
    if (!input) return;
    input.classList.add('inquiry__input--error');
    input.style.animation = 'none';
    void input.offsetWidth;
    input.style.animation = '';
  }

  /* --- Phone mask --- */
  function formatPhoneInput(value) {
    var digits = value.replace(/\D/g, '');
    if (digits.startsWith('8')) digits = '7' + digits.slice(1);
    if (!digits.startsWith('7') && digits.length) digits = '7' + digits;
    digits = digits.slice(0, 11);

    var formatted = '';
    if (digits.length > 0) formatted = '+7';
    if (digits.length > 1) formatted += ' (' + digits.slice(1, 4);
    if (digits.length >= 4) formatted += ') ' + digits.slice(4, 7);
    if (digits.length >= 7) formatted += '-' + digits.slice(7, 9);
    if (digits.length >= 9) formatted += '-' + digits.slice(9, 11);
    return formatted;
  }

  function initPhoneMask() {
    var phoneInput = document.getElementById('phone');
    if (!phoneInput) return;

    phoneInput.addEventListener('input', function () {
      var digitsBefore = this.value.slice(0, this.selectionStart).replace(/\D/g, '').length;
      this.value = formatPhoneInput(this.value);

      var pos = 0;
      var seen = 0;
      for (var i = 0; i < this.value.length && seen < digitsBefore; i++) {
        if (/\d/.test(this.value[i])) seen++;
        pos = i + 1;
      }
      this.setSelectionRange(pos, pos);
    });
  }

  /* --- Contact form --- */
  function validateName(value) {
    var errorEl = document.getElementById('nameError');
    var input = document.getElementById('name');
    if (!errorEl || !input) return false;

    var trimmed = value.trim();

    if (!trimmed) {
      errorEl.textContent = 'Введите ваше имя';
      shakeField(input);
      return false;
    }
    if (trimmed.length < 2) {
      errorEl.textContent = 'Имя слишком короткое';
      shakeField(input);
      return false;
    }

    errorEl.textContent = '';
    input.classList.remove('inquiry__input--error');
    input.style.animation = '';
    return trimmed;
  }

  function validatePhone(value) {
    var errorEl = document.getElementById('phoneError');
    var input = document.getElementById('phone');
    if (!errorEl || !input) return false;

    var digits = value.replace(/\D/g, '');

    if (!digits || digits.length < 11) {
      errorEl.textContent = 'Введите корректный номер телефона';
      shakeField(input);
      return false;
    }

    errorEl.textContent = '';
    input.classList.remove('inquiry__input--error');
    return value.trim();
  }

  function hideToast() {
    if (!toast) return;
    toast.classList.remove('toast--visible');
    if (toastHideTimer) window.clearTimeout(toastHideTimer);
    toastHideTimer = window.setTimeout(function () {
      toast.hidden = true;
      toastHideTimer = null;
    }, 480);
  }

  function showToast(message, type) {
    if (!toast) return;
    if (toastShowTimer) window.clearTimeout(toastShowTimer);
    if (toastHideTimer) window.clearTimeout(toastHideTimer);
    toastShowTimer = null;
    toastHideTimer = null;

    var textEl = toast.querySelector('.toast__text');
    if (textEl) textEl.textContent = message;
    toast.classList.remove('toast--success', 'toast--error', 'toast--visible');
    toast.classList.add(type === 'error' ? 'toast--error' : 'toast--success');
    toast.hidden = false;

    requestAnimationFrame(function () {
      toast.classList.add('toast--visible');
    });

    toastShowTimer = window.setTimeout(function () {
      toastShowTimer = null;
      hideToast();
    }, 3500);
  }

  function initToast() {
    if (!toast) return;
    toast.classList.remove('toast--visible');
    toast.hidden = true;
  }

  function initContactForm() {
    if (!contactForm) return;

    var contactGrade = document.getElementById('contactGrade');
    if (contactGrade) {
      contactGrade.addEventListener('change', function () {
        contactGrade.dataset.userTouched = '1';
        var field = document.getElementById('contactGradeField');
        if (field) field.hidden = !contactGrade.value;
        if (contactGrade.value) setGrade(contactGrade.value);
      });
    }

    var submitBtn = document.getElementById('contactSubmitBtn');

    contactForm.addEventListener('submit', function (e) {
      e.preventDefault();

      var name = validateName(document.getElementById('name').value);
      var phone = validatePhone(document.getElementById('phone').value);

      if (!name || !phone) {
        showToast('Проверьте поля формы', 'error');
        return;
      }

      setButtonLoading(submitBtn, true);

      window.setTimeout(function () {
        setButtonLoading(submitBtn, false);
        showToast('Всё успешно! Перезвоним в течение 15 минут.');
        contactForm.reset();
        setContactGrade(null);
        var field = document.getElementById('contactGradeField');
        if (contactGrade) delete contactGrade.dataset.userTouched;
        if (field) field.hidden = true;
        var nameInput = document.getElementById('name');
        if (nameInput) nameInput.focus();
      }, 650);
    });

    ['name', 'phone'].forEach(function (id) {
      var input = document.getElementById(id);
      if (!input) return;
      input.addEventListener('input', function () {
        if (id === 'name') {
          var err = document.getElementById('nameError');
          if (err && err.textContent) validateName(this.value);
        } else {
          var errP = document.getElementById('phoneError');
          if (errP && errP.textContent) validatePhone(this.value);
        }
      });
    });
  }

  /* --- Scroll reveal --- */
  function initScrollReveal() {
    if (typeof gsap !== 'undefined' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    var reveals = document.querySelectorAll('.reveal');

    if (!('IntersectionObserver' in window)) {
      reveals.forEach(function (el) { el.classList.add('reveal--visible'); });
      return;
    }

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('reveal--visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -50px 0px' }
    );

    reveals.forEach(function (el) { observer.observe(el); });
  }

  /* --- Counters --- */
  function animateCounter(el, target, duration) {
    var start = 0;
    var startTime = null;

    function step(timestamp) {
      if (!startTime) startTime = timestamp;
      var progress = Math.min((timestamp - startTime) / duration, 1);
      var eased = 1 - Math.pow(1 - progress, 4);
      el.textContent = Math.round(start + (target - start) * eased);
      if (progress < 1) requestAnimationFrame(step);
      else el.textContent = target;
    }

    requestAnimationFrame(step);
  }

  function initCounters() {
    var counters = document.querySelectorAll('[data-count]');
    if (!counters.length || !('IntersectionObserver' in window)) return;

    counters.forEach(function (el) {
      var figure = el.closest('.figure');
      var done = false;

      var observer = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting || done) return;
            done = true;
            var target = parseInt(el.getAttribute('data-count'), 10);
            animateCounter(el, target, figure && figure.classList.contains('figure--lead') ? 2200 : 1600);
            if (figure) figure.classList.add('is-counted');
            observer.disconnect();
          });
        },
        { threshold: 0.35 }
      );

      if (figure) observer.observe(figure);
      else observer.observe(el);
    });
  }

  function init() {
    document.documentElement.classList.add('js');
    initLenis();
    initPageLoad();
    initScrollProgress();
    initHeaderScroll();
    initSmoothScroll();
    initMobileMenu();
    initCalculator();
    initGradePanels();
    initMobileDock();
    initPhoneMask();
    initToast();
    initContactForm();
    initMagnetic();
    initHeroParallax();
    initPremiumMotion();
    initScrollReveal();
    initCounters();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
