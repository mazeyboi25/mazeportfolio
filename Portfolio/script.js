document.documentElement.classList.add('js');

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const hasGSAP = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
const hasLenis = typeof window.Lenis !== 'undefined';
const isMobileViewport = window.matchMedia('(max-width: 820px)').matches;
const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;

document.getElementById('year').textContent = new Date().getFullYear();

function syncPortfolioStats() {
  const sources = {
    flagship: document.querySelectorAll('.project-list .project-card').length,
    small: document.querySelectorAll('.small-builds__grid .small-project').length,
    certificates: document.querySelectorAll('#certificates [data-cert]').length
  };

  document.querySelectorAll('.stat__value[data-stat-source]').forEach((el) => {
    const key = el.dataset.statSource;
    const count = sources[key];

    if (!Number.isFinite(count)) return;

    el.dataset.count = String(count).padStart(2, '0');
  });
}


function initLenis() {
  if (!hasLenis || reduceMotion) return null;

  const lenis = new Lenis({
    lerp: isMobileViewport ? 0.14 : 0.085,
    smoothWheel: true,
    anchors: true,
    wheelMultiplier: isMobileViewport ? 1 : 0.9,
  });

  if (hasGSAP) {
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
  } else {
    const raf = (time) => {
      lenis.raf(time);
      requestAnimationFrame(raf);
    };
    requestAnimationFrame(raf);
  }

  return lenis;
}

const lenis = initLenis();

function forceHeroVisible() {
  document.body.classList.remove('is-loading');
  document.body.classList.add('hero-live');
  const loader = document.querySelector('.loader');
  if (loader) loader.style.display = 'none';

  const visible = [
    '.site-header .brand', '.site-header .nav-link', '.site-header .availability',
    '.hero-line > span', '.hero__meta', '.eyebrow', '.hero__dek',
    '.hero__contact-strip', '.hero__map-card', '.hero__footer .kicker',
    '.hero__statement p', '.hero__footer .scroll-cue', '.hero__motion-field'
  ];
  visible.forEach(selector => {
    document.querySelectorAll(selector).forEach(el => {
      el.style.opacity = '1';
      el.style.transform = 'none';
      el.style.filter = 'none';
      el.style.visibility = 'visible';
    });
  });
  document.querySelector('.site-header')?.style.setProperty('--header-line', '1');
  if (document.querySelector('.hero__footer')) document.querySelector('.hero__footer').style.borderTopColor = 'rgba(255,255,255,.11)';
  document.querySelectorAll('.ph-island').forEach(path => {
    path.style.strokeDasharray = '1';
    path.style.strokeDashoffset = '0';
    path.style.opacity = path.classList.contains('ph-island--mindanao') ? '1' : '.78';
  });
  lenis?.start();
}

function fallbackReveal() {
  forceHeroVisible();
  document.querySelectorAll('.reveal').forEach(el => {
    el.style.opacity = 1;
    el.style.transform = 'none';
  });
  document.querySelectorAll('.split-reveal').forEach(el => el.style.visibility = 'visible');
  document.querySelectorAll('.quote-line > span').forEach(el => {
    el.style.transform = 'none';
    el.style.opacity = '1';
  });
  revealWorkShowcaseFallback();
}

function runIntroSequence() {
  document.body.classList.add('is-loading');
  lenis?.stop();

  const counter = { value: 0 };
  const loaderCounter = document.querySelector('.loader__counter');
  const loader = document.querySelector('.loader');

  // Establish every concealed state before the loader leaves the viewport.
  gsap.set('.site-header .brand, .site-header .nav-link, .site-header .availability', { opacity: 0, y: -14 });
  gsap.set('.site-header', { '--header-line': 0 });
  gsap.set('.hero__meta, .eyebrow, .hero__dek, .hero__contact-strip', { opacity: 0, y: 20 });
  // MAZE / BUILDS begins concealed and is revealed by this same timeline.
  // Keeping the reveal inside GSAP removes the fragile CSS-class handoff.
  gsap.set('.hero-line > span', { visibility: 'visible', opacity: 0, yPercent: 118, rotationX: 9, transformOrigin: '50% 100%' });
  gsap.set('.hero__map-card', { opacity: 0, x: 28, scale: .975 });
  gsap.set('.hero__motion-field', { opacity: 0 });
  gsap.set('.hero__footer .kicker, .hero__statement p, .hero__footer .scroll-cue', { opacity: 0, y: 18 });
  gsap.set('.hero__footer', { borderTopColor: 'rgba(255,255,255,0)' });
  gsap.set('.ph-island', { strokeDasharray: 1, strokeDashoffset: 1, opacity: .12 });

  const heroSafety = window.setTimeout(() => {
    if (document.body.classList.contains('is-loading')) forceHeroVisible();
  }, 7000);

  const tl = gsap.timeline({
    defaults: { ease: 'power3.out' },
    onComplete: () => window.clearTimeout(heroSafety)
  });

  // The loader plays once per browser session; later page loads in the
  // same session go straight to the hero.
  let introSeen = false;
  try {
    introSeen = sessionStorage.getItem('maze_intro_seen') === '1';
    sessionStorage.setItem('maze_intro_seen', '1');
  } catch (error) { /* storage blocked: play the short loader */ }

  if (!introSeen) {
    tl
      .from('.loader__top', { opacity: 0, y: -10, duration: .42 })
      .from('.loader__word', { yPercent: 125, duration: .78, stagger: .10 }, '-=.14')
      .to('.loader__bar span', { width: '100%', duration: 1.0, ease: 'power2.inOut' }, '-=.48')
      .to(counter, {
        value: 100,
        duration: 1.0,
        ease: 'power2.inOut',
        onUpdate: () => {
          if (loaderCounter) loaderCounter.textContent = String(Math.floor(counter.value)).padStart(3, '0');
        }
      }, '<')
      .to('.loader__word', { yPercent: -125, duration: .58, stagger: .06, ease: 'power3.in' }, '+=.04')
      .to('.loader__top, .loader__bar', { opacity: 0, duration: .30 }, '-=.34')
      .to('.loader', { yPercent: -100, duration: .86, ease: 'power4.inOut' });
  }

  tl
    .set('.loader', { display: 'none' })
    .add(() => {
      document.body.classList.remove('is-loading');
      // The name starts revealing with the header instead of after it.
      document.body.classList.add('hero-live');
      lenis?.start();
      if (hasGSAP) {
        requestAnimationFrame(() => ScrollTrigger.refresh());
      }
    })
    // Header and hero now share one uninterrupted timeline. There is no
    // class toggle / CSS keyframe handoff, which removes the refresh-like jump.
    .to('.site-header', { '--header-line': 1, duration: .72, ease: 'power2.out' }, '-=.08')
    .to('.site-header .brand, .site-header .nav-link, .site-header .availability', {
      opacity: 1, y: 0, duration: .62, stagger: .065, ease: 'power3.out'
    }, '-=.62')
    .to('.hero__meta', { opacity: 1, y: 0, duration: .60 }, '-=.47')
    .to('.eyebrow', { opacity: 1, y: 0, duration: .56 }, '-=.42')
    // Hand the title reveal to one native CSS sequence. This avoids competing
    // transforms between GSAP and the stylesheet while preserving the same
    // concealed-first MAZE / BUILDS entrance.
    .to({}, { duration: .5 })
    .to('.hero__motion-field', { opacity: .48, duration: .9, ease: 'power2.out' }, '-=.72')
    .to('.hero__dek', { opacity: 1, y: 0, duration: .68 }, '-=.56')
    .to('.hero__contact-strip', { opacity: 1, y: 0, duration: .70 }, '-=.50')
    .to('.hero__map-card', { opacity: 1, x: 0, scale: 1, duration: .86, ease: 'power4.out' }, '-=.76')
    .to('.hero__footer', { borderTopColor: 'rgba(255,255,255,.11)', duration: .45 }, '-=.30')
    .to('.hero__footer .kicker, .hero__statement p, .hero__footer .scroll-cue', {
      opacity: 1, y: 0, duration: .65, stagger: .11, ease: 'power3.out'
    }, '-=.32')
    .to('.ph-island', {
      strokeDashoffset: 0,
      opacity: (i, target) => target.classList.contains('ph-island--mindanao') ? 1 : .78,
      duration: .85,
      stagger: .025,
      ease: 'power2.out'
    }, '-=.56')
    .add(() => {
      gsap.to('.motion-path--a', { strokeDashoffset: -120, duration: 12, ease: 'none', repeat: -1 });
      gsap.to('.motion-path--b', { strokeDashoffset: 100, duration: 15, ease: 'none', repeat: -1 });
      gsap.to('.motion-path--c', { strokeDashoffset: -80, duration: 18, ease: 'none', repeat: -1 });
    });
}
function initSplitText() {
  document.querySelectorAll('.split-reveal').forEach(el => {
    const html = el.innerHTML;
    const chunks = html.split(/(<br\s*\/?\s*>)/gi).filter(Boolean);
    el.innerHTML = chunks.map(chunk => {
      if (/^<br/i.test(chunk)) return chunk;
      return `<span class="split-line"><span>${chunk}</span></span>`;
    }).join('');
    el.style.visibility = 'visible';
  });
}

function initScrollSequences() {
  gsap.registerPlugin(ScrollTrigger);
  initSplitText();

  // Scroll progress
  gsap.to('.scroll-progress span', {
    scaleX: 1,
    ease: 'none',
    scrollTrigger: { start: 0, end: 'max', scrub: .15 }
  });

  // Soft global background travel. Skip this scrub on phones to reduce
  // continuous compositing while the user is touch-scrolling.
  if (!isMobileViewport) {
    gsap.to('.hero__glow--one', {
      yPercent: 80,
      xPercent: -25,
      ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 1.2 }
    });
  }

  // Standard reveals. Small Builds use their own staged reveal below.
  document.querySelectorAll('.reveal:not(.small-project):not(.principle__note)').forEach(el => {
    gsap.to(el, {
      opacity: 1,
      y: 0,
      duration: .85,
      ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 88%', once: true }
    });
  });

  // Decorative motion system: original graphics inspired by modern interaction
  // libraries and component galleries, kept subtle so the portfolio stays professional.
  gsap.fromTo('.work__graphic .ui-card',
    { y: 26, rotateZ: (i) => i === 0 ? -16 : i === 1 ? 13 : -7, opacity: 0 },
    {
      y: 0, rotateZ: (i) => i === 0 ? -9 : i === 1 ? 7 : -2, opacity: 1,
      duration: .9, stagger: .1, ease: 'power4.out',
      scrollTrigger: { trigger: '.work__graphic', start: 'top 84%', once: true }
    }
  );

  gsap.fromTo('.capability-graphic',
    { scale: .78, rotate: -8, opacity: 0 },
    {
      scale: 1, rotate: 0, opacity: 1, duration: 1, ease: 'power4.out',
      scrollTrigger: { trigger: '.capability-graphic', start: 'top 86%', once: true }
    }
  );


  gsap.fromTo('.profile-signal',
    { x: 22, opacity: 0 },
    {
      x: 0, opacity: 1, duration: .8, ease: 'power3.out',
      scrollTrigger: { trigger: '.profile-signal', start: 'top 88%', once: true }
    }
  );

  // Text lines: each heading gets a sequence, not a single fade.
  document.querySelectorAll('.split-reveal').forEach(el => {
    const lines = el.querySelectorAll('.split-line > span');
    gsap.set(lines, { yPercent: 115, display: 'block' });
    gsap.to(lines, {
      yPercent: 0,
      duration: .95,
      stagger: .09,
      ease: 'power4.out',
      scrollTrigger: { trigger: el, start: 'top 84%', once: true }
    });
  });

  // Intro counters are tied to the same visibility sequence.
  document.querySelectorAll('.stat__value').forEach(el => {
    const target = Number(el.dataset.count);
    const state = { n: 0 };
    gsap.to(state, {
      n: target,
      duration: 1.3,
      ease: 'power2.out',
      onUpdate: () => el.textContent = String(Math.round(state.n)).padStart(2, '0'),
      scrollTrigger: { trigger: el, start: 'top 86%', once: true }
    });
  });

  // Flagship and Small Builds use the dedicated cinematic work-motion system.

  // Principles: establish the hidden start state BEFORE ScrollTrigger can fire.
  // Using explicit set() + to() prevents the text from painting once in its
  // finished state and then snapping back to the beginning of the animation.
  const principle = document.querySelector('.principle');
  const principleQuoteLines = principle
    ? [...principle.querySelectorAll('.principle__quote .quote-line > span')]
    : [];
  const principleNote = principle?.querySelector('.principle__note');

  if (principle && principleQuoteLines.length) {
    gsap.set(principleQuoteLines, {
      yPercent: 115,
      opacity: 0
    });

    if (principleNote) {
      gsap.set(principleNote, {
        opacity: 0,
        y: 20
      });
    }

    const quoteTl = gsap.timeline({
      scrollTrigger: {
        trigger: principle,
        start: 'top 72%',
        once: true
      }
    });

    quoteTl.to(principleQuoteLines, {
      yPercent: 0,
      opacity: 1,
      duration: .92,
      stagger: .1,
      ease: 'power4.out'
    });

    if (principleNote) {
      quoteTl.to(principleNote, {
        opacity: 1,
        y: 0,
        duration: .58,
        ease: 'power3.out'
      }, '-=.32');
    }
  }

  // Contact orb and heading drift at different rates for depth.
  gsap.fromTo('.contact__orb',
    { xPercent: 18, scale: .8, opacity: .15 },
    {
      xPercent: -5, scale: 1.12, opacity: 1, ease: 'none',
      scrollTrigger: { trigger: '.contact', start: 'top bottom', end: 'bottom bottom', scrub: 1.2 }
    }
  );
}


/* ============================================================
   WORK SHOWCASE MOTION
   Cinematic reveals for Flagship Systems + Small Builds.
   Desktop gets depth / directional movement; mobile keeps the
   same sequencing with lighter transforms for smooth scrolling.
   ============================================================ */
function initWorkShowcaseMotion() {
  if (!hasGSAP || reduceMotion) return;

  const flagshipCards = [...document.querySelectorAll('.project-list .project-card')];
  const smallCards = [...document.querySelectorAll('.small-builds__grid .small-project')];

  const flagshipStates = new WeakMap();
  const smallStates = new WeakMap();

  /*
   * IMPORTANT:
   * Every card is prepared immediately while the loader is still covering
   * the page. IntersectionObserver only STARTS the animation later.
   * This removes the one-frame "visible -> hidden -> animate" flash.
   */
  const prepareFlagship = (card, index) => {
    if (flagshipStates.has(card)) return flagshipStates.get(card);

    const info = card.querySelector('.project-card__info');
    const visual = card.querySelector('.project-card__visual');
    const screen = visual?.querySelector('.project-screenshot-link');
    const browserBar = visual?.querySelector('.project-browser-bar');
    const number = visual?.querySelector('.project-number');
    const badge = visual?.querySelector('.project-live-badge');
    const link = info?.querySelector('.project-link');

    if (!info || !visual || !screen) {
      const state = { invalid: true };
      flagshipStates.set(card, state);
      card.classList.add('is-work-live');
      return state;
    }

    card.classList.add('has-work-motion');

    let motionLayer = visual.querySelector('.project-motion-layer');
    if (!motionLayer) {
      motionLayer = document.createElement('span');
      motionLayer.className = 'project-motion-layer';
      motionLayer.setAttribute('aria-hidden', 'true');
      motionLayer.innerHTML = `
        <i class="project-motion-wipe"></i>
        <i class="project-motion-scan"></i>
        <i class="project-motion-corner project-motion-corner--tl"></i>
        <i class="project-motion-corner project-motion-corner--tr"></i>
        <i class="project-motion-corner project-motion-corner--bl"></i>
        <i class="project-motion-corner project-motion-corner--br"></i>
      `;
      visual.appendChild(motionLayer);
    }

    const wipe = motionLayer.querySelector('.project-motion-wipe');
    const scan = motionLayer.querySelector('.project-motion-scan');
    const corners = [...motionLayer.querySelectorAll('.project-motion-corner')];
    const infoChildren = [...info.children];
    const direction = index % 2 === 0 ? 1 : -1;

    // Initial state is committed NOW, not when the card enters the viewport.
    gsap.set(infoChildren, {
      opacity: 0,
      y: isMobileViewport ? 18 : 24
    });

    gsap.set(visual, {
      opacity: 0,
      x: isMobileViewport ? 0 : 34 * direction,
      y: isMobileViewport ? 24 : 0,
      scale: .985
    });

    gsap.set(screen, {
      y: 8,
      scale: .992
    });

    if (browserBar) gsap.set(browserBar, { opacity: 0, y: -6 });
    if (number) gsap.set(number, { opacity: 0, scale: .8 });
    if (badge) gsap.set(badge, { opacity: 0, y: 7 });
    if (link) gsap.set(link, { '--project-link-progress': 0 });

    gsap.set(corners, {
      opacity: 0,
      scale: .8
    });

    if (wipe) {
      gsap.set(wipe, {
        scaleX: 1,
        transformOrigin: direction > 0 ? '100% 50%' : '0% 50%'
      });
    }

    if (scan) {
      gsap.set(scan, {
        xPercent: -170,
        opacity: 0
      });
    }

    const state = {
      invalid: false,
      infoChildren,
      visual,
      screen,
      browserBar,
      number,
      badge,
      link,
      wipe,
      scan,
      corners
    };

    flagshipStates.set(card, state);
    return state;
  };

  const playFlagship = (card, index) => {
    if (card.dataset.workAnimated === 'true') return;
    card.dataset.workAnimated = 'true';

    const state = prepareFlagship(card, index);
    if (!state || state.invalid) return;

    const {
      infoChildren,
      visual,
      screen,
      browserBar,
      number,
      badge,
      link,
      wipe,
      scan,
      corners
    } = state;

    const tl = gsap.timeline({
      defaults: { ease: 'power3.out' },
      onComplete: () => {
        card.classList.add('is-work-live');
      }
    });

    // Description starts first, then the preview follows smoothly.
    tl.to(infoChildren, {
      opacity: 1,
      y: 0,
      duration: .5,
      stagger: .055
    })
    .to(visual, {
      opacity: 1,
      x: 0,
      y: 0,
      scale: 1,
      duration: .64,
      ease: 'power4.out'
    }, '-=.25')
    .to(screen, {
      y: 0,
      scale: 1,
      duration: .5
    }, '-=.4');

    if (wipe) {
      tl.to(wipe, {
        scaleX: 0,
        duration: .58,
        ease: 'power4.inOut'
      }, '-=.48');
    }

    tl.to(corners, {
      opacity: 1,
      scale: 1,
      duration: .25,
      stagger: .025
    }, '-=.34');

    if (browserBar) tl.to(browserBar, { opacity: 1, y: 0, duration: .26 }, '-=.28');
    if (number) tl.to(number, { opacity: 1, scale: 1, duration: .28 }, '-=.24');
    if (badge) tl.to(badge, { opacity: 1, y: 0, duration: .28 }, '-=.22');
    if (link) tl.to(link, { '--project-link-progress': 1, duration: .34 }, '-=.24');

    if (scan) {
      tl.to(scan, { opacity: .58, duration: .04 }, '-=.12')
        .to(scan, {
          xPercent: 650,
          opacity: 0,
          duration: .52,
          ease: 'power2.inOut'
        }, '<');
    }
  };

  const prepareSmall = (card) => {
    if (smallStates.has(card)) return smallStates.get(card);

    const preview = card.querySelector('.small-project__preview');
    const screen = card.querySelector('.small-project__screen');
    const top = card.querySelector('.small-project__top');
    const visit = card.querySelector('.small-project__visit');
    const content = card.querySelector('.small-project__content');
    const tags = [...card.querySelectorAll('.small-project__tags span')];

    if (!preview || !screen || !content) {
      const state = { invalid: true };
      smallStates.set(card, state);
      card.classList.add('is-work-live');
      return state;
    }

    card.classList.add('has-work-motion');
    gsap.set(card, { opacity: 1, y: 0 });

    let scan = preview.querySelector('.small-project__scan-beam');
    if (!scan) {
      scan = document.createElement('span');
      scan.className = 'small-project__scan-beam';
      scan.setAttribute('aria-hidden', 'true');
      preview.appendChild(scan);
    }

    const contentParts = [...content.children].filter(
      el => !el.classList.contains('small-project__tags')
    );

    // Same pre-staging rule as flagship cards: hide before observation.
    gsap.set(preview, {
      opacity: 0,
      y: isMobileViewport ? 22 : 34,
      scale: .985
    });

    gsap.set(screen, {
      opacity: .68,
      scale: .994
    });

    if (top) gsap.set(top, { opacity: 0, y: -7 });
    if (visit) gsap.set(visit, { opacity: 0, y: 7 });
    gsap.set(contentParts, { opacity: 0, y: 16 });
    gsap.set(tags, { opacity: 0, y: 7 });
    gsap.set(scan, { xPercent: -210, opacity: 0 });

    const state = {
      invalid: false,
      preview,
      screen,
      top,
      visit,
      contentParts,
      tags,
      scan
    };

    smallStates.set(card, state);
    return state;
  };

  const playSmall = (card) => {
    if (card.dataset.workAnimated === 'true') return;
    card.dataset.workAnimated = 'true';

    const state = prepareSmall(card);
    if (!state || state.invalid) return;

    const {
      preview,
      screen,
      top,
      visit,
      contentParts,
      tags,
      scan
    } = state;

    const tl = gsap.timeline({
      defaults: { ease: 'power3.out' },
      onComplete: () => {
        card.classList.add('is-work-live');
      }
    });

    tl.to(preview, {
      opacity: 1,
      y: 0,
      scale: 1,
      duration: .56,
      ease: 'power4.out'
    })
    .to(screen, {
      opacity: 1,
      scale: 1,
      duration: .4
    }, '-=.34');

    if (top) tl.to(top, { opacity: 1, y: 0, duration: .24 }, '-=.28');
    if (visit) tl.to(visit, { opacity: 1, y: 0, duration: .24 }, '-=.24');

    tl.to(scan, { opacity: .46, duration: .04 }, '-=.2')
      .to(scan, {
        xPercent: 610,
        opacity: 0,
        duration: .48,
        ease: 'power2.inOut'
      }, '<')
      .to(contentParts, {
        opacity: 1,
        y: 0,
        duration: .38,
        stagger: .045
      }, '-=.34')
      .to(tags, {
        opacity: 1,
        y: 0,
        duration: .26,
        stagger: .025
      }, '-=.18');
  };

  // Pre-stage ALL cards immediately. This is the key anti-flash fix.
  flagshipCards.forEach(prepareFlagship);
  smallCards.forEach(prepareSmall);

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;

          const card = entry.target;
          const flagshipIndex = flagshipCards.indexOf(card);

          if (flagshipIndex >= 0) {
            playFlagship(card, flagshipIndex);
          } else {
            playSmall(card);
          }

          observer.unobserve(card);
        });
      },
      {
        threshold: isMobileViewport ? .08 : .12,
        rootMargin: '8% 0px -6% 0px'
      }
    );

    [...flagshipCards, ...smallCards].forEach(card => observer.observe(card));
  } else {
    flagshipCards.forEach(playFlagship);
    smallCards.forEach(playSmall);
  }
}

function revealWorkShowcaseFallback() {
  document.querySelectorAll('.project-list .project-card').forEach(card => {
    card.classList.add('is-work-live');
    card.querySelectorAll('.project-card__info > *, .project-card__visual, .project-screenshot-link, .project-browser-bar, .project-number, .project-live-badge').forEach(el => {
      el.style.opacity = '1';
      el.style.transform = 'none';
      el.style.filter = 'none';
      el.style.visibility = 'visible';
    });
  });

  document.querySelectorAll('.small-builds__grid .small-project').forEach(card => {
    card.classList.add('has-work-motion', 'is-work-live');
    card.style.opacity = '1';
    card.style.transform = 'none';
    card.querySelectorAll('.small-project__preview, .small-project__screen, .small-project__top, .small-project__visit, .small-project__content > *, .small-project__tags span').forEach(el => {
      el.style.opacity = '1';
      el.style.transform = 'none';
      el.style.filter = 'none';
      el.style.visibility = 'visible';
    });
  });
}

function initPointerLayer() {
  if (window.matchMedia('(pointer: coarse)').matches) return;

  const dot = document.querySelector('.cursor-dot');
  const ring = document.querySelector('.cursor-ring');
  if (!dot || !ring) return;

  let mouseX = innerWidth / 2;
  let mouseY = innerHeight / 2;
  let ringX = mouseX;
  let ringY = mouseY;
  let cursorFrame = 0;

  const draw = () => {
    const dx = mouseX - ringX;
    const dy = mouseY - ringY;

    ringX += dx * .2;
    ringY += dy * .2;

    ring.style.transform =
      `translate(${ringX}px, ${ringY}px) translate(-50%, -50%)`;

    if (Math.abs(dx) > .12 || Math.abs(dy) > .12) {
      cursorFrame = requestAnimationFrame(draw);
    } else {
      cursorFrame = 0;
    }
  };

  window.addEventListener(
    'mousemove',
    (event) => {
      mouseX = event.clientX;
      mouseY = event.clientY;

      dot.style.transform =
        `translate(${mouseX}px, ${mouseY}px) translate(-50%, -50%)`;

      if (!cursorFrame) {
        cursorFrame = requestAnimationFrame(draw);
      }
    },
    { passive: true }
  );

  document.querySelectorAll('a, button, .project-card__visual').forEach(el => {
    el.addEventListener('mouseenter', () => ring.classList.add('is-hovering'));
    el.addEventListener('mouseleave', () => ring.classList.remove('is-hovering'));
  });

  document.querySelectorAll('.magnetic').forEach(el => {
    el.addEventListener('mousemove', event => {
      const rect = el.getBoundingClientRect();
      const x = event.clientX - rect.left - rect.width / 2;
      const y = event.clientY - rect.top - rect.height / 2;

      gsap.to(el, {
        x: x * .13,
        y: y * .17,
        duration: .24,
        ease: 'power2.out',
        overwrite: 'auto'
      });
    });

    el.addEventListener('mouseleave', () => {
      gsap.to(el, {
        x: 0,
        y: 0,
        duration: .38,
        ease: 'power3.out',
        overwrite: 'auto'
      });
    });
  });
}

function initHeroMapPointer() {
  const card = document.querySelector('.hero__map-card');
  const map = document.querySelector('.philippines-map');
  if (!card || !map || reduceMotion || window.matchMedia('(pointer: coarse)').matches) return;

  card.addEventListener('mousemove', e => {
    const r = card.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width - .5;
    const ny = (e.clientY - r.top) / r.height - .5;
    gsap.to(map, {
      x: nx * 7,
      y: ny * 5,
      rotateZ: nx * .35,
      duration: .9,
      ease: 'power3.out'
    });
  });

  card.addEventListener('mouseleave', () => {
    gsap.to(map, { x: 0, y: 0, rotateZ: 0, duration: 1.1, ease: 'power3.out' });
  });
}

function initProjectTilt() {
  if (window.matchMedia('(pointer: coarse)').matches || reduceMotion) return;

  document.querySelectorAll('.project-card__visual').forEach((visual, index) => {
    const screen = visual.querySelector('.project-screenshot-link');

    // Screenshot projects behave like physical display panels: they keep a
    // permanent perspective angle, then subtly track the pointer around it.
    if (screen) {
      const baseY = index % 2 === 0 ? -5 : 5;
      const baseX = 2.5;

      visual.addEventListener('mousemove', e => {
        const r = visual.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width - .5;
        const ny = (e.clientY - r.top) / r.height - .5;
        gsap.to(screen, {
          rotateY: baseY + nx * 5.5,
          rotateX: baseX - ny * 4.5,
          z: 24,
          duration: .5,
          transformPerspective: 1500,
          transformOrigin: '50% 50%',
          ease: 'power2.out'
        });
      });

      visual.addEventListener('mouseleave', () => {
        gsap.to(screen, {
          rotateY: baseY,
          rotateX: baseX,
          z: 16,
          duration: .85,
          transformPerspective: 1500,
          ease: 'power3.out'
        });
      });
      return;
    }

    visual.addEventListener('mousemove', e => {
      const r = visual.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - .5;
      const ny = (e.clientY - r.top) / r.height - .5;
      gsap.to(visual, { rotateY: nx * 2.5, rotateX: ny * -2.5, duration: .55, transformPerspective: 900, ease: 'power2.out' });
    });
    visual.addEventListener('mouseleave', () => gsap.to(visual, { rotateY: 0, rotateX: 0, duration: .8, ease: 'power3.out' }));
  });
}

function initSystemDemos() {
  const demos = [...document.querySelectorAll('[data-system-demo]')];
  if (!demos.length) return;

  const animateCounters = (demo) => {
    demo.querySelectorAll('[data-demo-count]').forEach(el => {
      const target = Number(el.dataset.demoCount || 0);
      if (!Number.isFinite(target) || el.dataset.demoCounted === 'true') return;
      el.dataset.demoCounted = 'true';
      if (reduceMotion || target === 0) {
        el.textContent = String(target);
        return;
      }
      const started = performance.now();
      const duration = 1100 + Math.min(target, 240) * 1.4;
      const tick = (now) => {
        const t = Math.min(1, (now - started) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        el.textContent = String(Math.round(target * eased));
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  };

  const activate = (demo) => {
    if (demo.classList.contains('is-active')) return;
    demo.classList.add('is-active');
    animateCounters(demo);
  };

  if ('IntersectionObserver' in window && !reduceMotion) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        activate(entry.target);
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.06, rootMargin: '18% 0px 18% 0px' });
    demos.forEach(demo => observer.observe(demo));

    // Short-viewport safety: if an oversized project panel never satisfies the
    // observer threshold, activate it as soon as any meaningful part is visible.
    const visibilityCheck = () => {
      demos.forEach(demo => {
        if (demo.classList.contains('is-active')) return;
        const rect = demo.getBoundingClientRect();
        const visibleY = Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0);
        const visibleX = Math.min(rect.right, window.innerWidth) - Math.max(rect.left, 0);
        if (visibleY > Math.min(90, rect.height * .08) && visibleX > Math.min(120, rect.width * .08)) activate(demo);
      });
    };
    visibilityCheck();
    window.addEventListener('scroll', visibilityCheck, { passive: true });
    window.addEventListener('resize', visibilityCheck, { passive: true });
  } else {
    demos.forEach(activate);
  }

  if (!window.matchMedia('(pointer: fine)').matches || reduceMotion) return;
  demos.forEach(demo => {
    demo.addEventListener('pointermove', event => {
      const rect = demo.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * 100;
      const y = ((event.clientY - rect.top) / rect.height) * 100;
      demo.style.setProperty('--mx', `${Math.max(0, Math.min(100, x))}%`);
      demo.style.setProperty('--my', `${Math.max(0, Math.min(100, y))}%`);
    });
    demo.addEventListener('pointerleave', () => {
      demo.style.setProperty('--mx', '50%');
      demo.style.setProperty('--my', '40%');
    });
  });
}

function initCopyActions() {
  const toast = document.querySelector('.copy-toast');
  let toastTimer = null;

  const fallbackCopy = (text) => {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    area.style.pointerEvents = 'none';
    document.body.appendChild(area);
    area.select();
    area.setSelectionRange(0, area.value.length);
    const copied = document.execCommand('copy');
    area.remove();
    return copied;
  };

  const copyText = async (text) => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
      return fallbackCopy(text);
    } catch (error) {
      return fallbackCopy(text);
    }
  };

  document.querySelectorAll('.copy-trigger').forEach(button => {
    button.addEventListener('click', async () => {
      const value = button.dataset.copy || '';
      if (!value) return;
      const ok = await copyText(value);
      const state = button.querySelector('.copy-state');
      const original = state?.dataset.original || state?.textContent || 'COPY';
      if (state && !state.dataset.original) state.dataset.original = original;

      if (state && ok) state.textContent = 'COPIED';
      button.classList.toggle('is-copied', ok);

      if (toast) {
        const label = button.dataset.copyLabel || 'Text';
        toast.textContent = ok ? `${label} copied: ${value}` : `Couldn't copy. ${label}: ${value}`;
        toast.classList.add('is-visible');
        window.clearTimeout(toastTimer);
        toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), ok ? 1700 : 6000);
      }

      window.setTimeout(() => {
        if (state) state.textContent = original;
        button.classList.remove('is-copied');
      }, 1700);
    });
  });
}

function initMobileMenu() {
  const button = document.querySelector('.menu-button');
  const menu = document.querySelector('.mobile-menu');
  if (!button || !menu) return;

  const links = Array.from(menu.querySelectorAll('a[href^="#"]'));

  const setMenu = (open) => {
    button.setAttribute('aria-expanded', String(open));
    button.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    button.classList.toggle('is-open', open);

    menu.setAttribute('aria-hidden', String(!open));
    menu.classList.toggle('is-open', open);
    document.body.classList.toggle('menu-open', open);

    if (open) {
      lenis?.stop();
      const firstLink = links[0];
      if (firstLink) window.setTimeout(() => firstLink.focus({ preventScroll: true }), 180);
    } else {
      lenis?.start();
    }
  };

  button.addEventListener('click', () => {
    const open = button.getAttribute('aria-expanded') !== 'true';
    setMenu(open);
  });

  links.forEach(link => {
    link.addEventListener('click', () => setMenu(false));
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && button.getAttribute('aria-expanded') === 'true') {
      setMenu(false);
      button.focus();
    }
  });

  // If the viewport grows back to desktop size, never leave the overlay open.
  const desktopMq = window.matchMedia('(min-width: 1041px)');
  const closeOnDesktop = (event) => {
    if (event.matches) setMenu(false);
  };
  if (desktopMq.addEventListener) desktopMq.addEventListener('change', closeOnDesktop);
  else desktopMq.addListener(closeOnDesktop);
}

async function bootPortfolio() {
  // Finish font metrics while the loader is still covering the page. This
  // prevents the layout shift that can feel like a page refresh at reveal.
  if (document.fonts && document.fonts.ready) {
    await Promise.race([
      document.fonts.ready,
      new Promise(resolve => window.setTimeout(resolve, 1400))
    ]);
  }

  try {
    syncPortfolioStats();
    initCopyActions();
    initSystemDemos();
    initMobileMenu();
    if (reduceMotion || !hasGSAP) {
      fallbackReveal();
      return;
    }

    initScrollSequences();
    initWorkShowcaseMotion();
    initPointerLayer();
    initHeroMapPointer();
    runIntroSequence();
  } catch (error) {
    console.error('Portfolio animation fallback:', error);
    fallbackReveal();
  }
}

bootPortfolio();

// Final safety guard only intervenes if the loader is genuinely stuck.
window.setTimeout(() => {
  if (document.body.classList.contains('is-loading')) forceHeroVisible();
}, 7600);

// Independent hero integrity guard: if a browser interrupts the intro timeline,
// restore the title and current-focus content without reopening the loader.
window.setTimeout(() => {
  if (reduceMotion || document.body.classList.contains('is-loading')) return;
  document.body.classList.add('hero-live');

  const lines = [...document.querySelectorAll('.hero-line > span')];
  const offscreen = lines.some(el => {
    const rect = el.getBoundingClientRect();
    const style = getComputedStyle(el);
    return Number(style.opacity) < .5 || rect.height === 0 || rect.bottom < 0;
  });
  if (offscreen) {
    lines.forEach(el => {
      el.style.transform = 'translate3d(0,0,0) rotateX(0deg)';
      el.style.opacity = '1';
      el.style.filter = 'none';
      el.style.visibility = 'visible';
    });
  }

  document.querySelectorAll('.hero__footer .kicker, .hero__statement p, .hero__footer .scroll-cue').forEach(el => {
    if (Number(getComputedStyle(el).opacity) < .5) {
      el.style.opacity = '1';
      el.style.transform = 'none';
    }
  });
  const footer = document.querySelector('.hero__footer');
  if (footer) footer.style.borderTopColor = 'rgba(255,255,255,.11)';
}, 5200);

/* Real screenshots stay intact; one project-specific graphic accumulates in
   layers as the user scrolls through each case study. */
function initProjectAccumulation() {
  const graphics = [...document.querySelectorAll('[data-accum-graphic]')];
  if (!graphics.length || reduceMotion || !hasGSAP) return;

  graphics.forEach((graphic, graphicIndex) => {
    const card = graphic.closest('.project-card');
    const pieces = [...graphic.querySelectorAll('.accum-piece')];
    const image = card?.querySelector('.system-shot > img');
    if (!card || !pieces.length) return;

    pieces.forEach((piece, i) => {
      gsap.set(piece, {
        x: Number(piece.dataset.x || 0),
        y: Number(piece.dataset.y || 0),
        rotation: Number(piece.dataset.r || 0),
        scale: Number(piece.dataset.s || .6),
        opacity: 0,
        transformOrigin: '50% 50%'
      });
    });

    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: card,
        start: 'top 88%',
        end: 'center 42%',
        scrub: 0.85,
        invalidateOnRefresh: true
      }
    });

    if (image) {
      tl.fromTo(image,
        { scale: 1.055, filter: 'saturate(.72) brightness(.76) contrast(1.04)' },
        { scale: 1.002, filter: 'saturate(.92) brightness(.93) contrast(1.02)', duration: 1.15 },
        0
      );
    }

    pieces.forEach((piece, i) => {
      tl.to(piece, {
        x: 0,
        y: 0,
        rotation: 0,
        scale: 1,
        opacity: 1,
        duration: .8
      }, .14 + i * .13);
    });

    // Once assembled, retain a very subtle depth drift rather than replacing
    // the screenshot with another interface.
    gsap.to(graphic, {
      y: graphicIndex % 2 ? -10 : 10,
      rotation: graphicIndex % 2 ? -.7 : .7,
      ease: 'none',
      scrollTrigger: {
        trigger: card,
        start: 'center 50%',
        end: 'bottom top',
        scrub: 1.2
      }
    });
  });
}


/* =========================================
   PORTFOLIO COMMEND
========================================= */

const SUPABASE_URL = "https://uqqcfaxtnsfpclyxobtn.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_k7L7JDe-W6VZvWH2F5bGZQ_DMM0kwaw";

const commendButton = document.getElementById("commendButton");
const commendCount = document.getElementById("commendCount");
const commendStatus = document.getElementById("commendStatus");

const hasCommended =
  localStorage.getItem("maze_portfolio_commended") === "true";


async function loadCommendCount() {
  try {
    const response = await fetch(
      `${SUPABASE_URL}/rest/v1/portfolio_commends?id=eq.1&select=count`,
      {
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`
        }
      }
    );

    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    if (data?.[0]?.count === undefined) throw new Error("No count in response");

    commendCount.textContent = data[0].count;
    commendButton.closest(".commend-wrap").hidden = false;
  } catch (error) {
    // Backend unreachable: keep the widget hidden rather than show a fake 0 and a button that always fails.
    console.warn("Commend widget hidden, count unavailable:", error);
  }
}


function showAlreadyCommended() {
  commendButton.classList.add("is-commended");

  commendButton.querySelector(
    ".commend-copy strong"
  ).textContent = "COMMENDED";

  commendButton.querySelector(
    ".commend-copy small"
  ).textContent = "Thanks for the support";

  commendStatus.textContent =
    "YOU'VE ALREADY COMMENDED THIS PORTFOLIO";
}


async function commendPortfolio() {

  if (
    localStorage.getItem("maze_portfolio_commended") === "true"
  ) {
    showAlreadyCommended();
    return;
  }

  commendButton.disabled = true;

  commendStatus.textContent = "ADDING COMMEND...";

  try {

    const response = await fetch(
      `${SUPABASE_URL}/rest/v1/rpc/increment_portfolio_commend`,
      {
        method: "POST",

        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
          "Content-Type": "application/json"
        },

        body: "{}"
      }
    );

    if (!response.ok) {
      throw new Error("Commend request failed");
    }

    const newCount = await response.json();

    commendCount.textContent = newCount;

    localStorage.setItem(
      "maze_portfolio_commended",
      "true"
    );

    commendButton.classList.add("is-commended");

    commendCount.classList.remove("commend-pop");

    void commendCount.offsetWidth;

    commendCount.classList.add("commend-pop");

    commendButton.querySelector(
      ".commend-copy strong"
    ).textContent = "COMMENDED";

    commendButton.querySelector(
      ".commend-copy small"
    ).textContent = "Thanks for the support";

    commendStatus.textContent =
      "COMMEND ADDED ✦";

  } catch (error) {

    console.error(error);

    commendStatus.textContent =
      "COULDN'T ADD COMMEND — TRY AGAIN";

    commendButton.disabled = false;

  }
}


if (commendButton) {

  loadCommendCount();

  if (hasCommended) {
    showAlreadyCommended();
  }

  commendButton.addEventListener(
    "click",
    commendPortfolio
  );
}

/* =========================================
   NAVIGATION SCROLL ALIGNMENT
========================================= */

const navigationLinks = document.querySelectorAll(
  '.desktop-nav a[href^="#"], .mobile-menu a[href^="#"]'
);

navigationLinks.forEach((link) => {

  link.addEventListener("click", (event) => {

    const targetId = link.getAttribute("href");

    if (!targetId || targetId === "#") return;

    const target = document.querySelector(targetId);

    if (!target) return;

    event.preventDefault();


    /* Header offset */
    const header = document.querySelector(".site-header");

    const headerHeight =
      header ? header.offsetHeight : 70;

    const offset =
      -(headerHeight + 28);


    /*
     * Use Lenis if your portfolio
     * already initialized it.
     */
    if (
      typeof lenis !== "undefined" &&
      lenis
    ) {

      lenis.scrollTo(target, {
        offset: offset,
        duration: 1.15
      });

    }

    /*
     * Browser fallback
     */
    else {

      const position =
        target.getBoundingClientRect().top +
        window.scrollY +
        offset;

      window.scrollTo({
        top: position,
        behavior: "smooth"
      });

    }

  });

});

/* =========================================
   SMALL BUILD CARDS
   Cursor spotlight + subtle 3D response
========================================= */

const experimentCards =
  document.querySelectorAll(
    "[data-experiment-card]"
  );

/*
 * Small Builds now use CSS-only hover feedback.
 * This avoids layout reads and transform writes on every pointermove.
 */
experimentCards.forEach((card) => {
  const preview =
    card.querySelector(
      ".small-project__preview"
    );

  if (!preview) return;

  preview.style.setProperty(
    "--pointer-x",
    "50%"
  );

  preview.style.setProperty(
    "--pointer-y",
    "50%"
  );
});


// Certificate list: hovering or focusing a row shows that certificate in the preview panel.
(() => {
  const list = document.querySelector('#certificates .certs__list');
  const previews = document.querySelectorAll('#certificates [data-cert-preview]');
  if (!list || !previews.length) return;
  const show = (link) => {
    if (!link || link.classList.contains('is-previewed')) return;
    list.querySelectorAll('.is-previewed').forEach((el) => el.classList.remove('is-previewed'));
    link.classList.add('is-previewed');
    previews.forEach((img) => img.classList.toggle('is-active', img.dataset.certPreview === link.dataset.cert));
  };
  list.addEventListener('pointerover', (e) => show(e.target.closest('a[data-cert]')));
  list.addEventListener('focusin', (e) => show(e.target.closest('a[data-cert]')));
  show(list.querySelector('a[data-cert]'));
})();

// Header backing appears once the page has scrolled.
(() => {
  const header = document.querySelector('.site-header');
  if (!header) return;
  const sync = () => header.classList.toggle('is-scrolled', window.scrollY > 40);
  window.addEventListener('scroll', sync, { passive: true });
  sync();
})();

// Scrollspy: mark the menu link whose section crosses the upper third of the screen.
(() => {
  const links = [...document.querySelectorAll('.desktop-nav a[href^="#"], .mobile-menu a[href^="#"]')];
  const targets = [...new Set(links.map((a) => a.getAttribute('href')))]
    .map((id) => document.querySelector(id)).filter(Boolean);
  if (!targets.length) return;
  let current = null, queued = false;
  const update = () => {
    queued = false;
    const line = window.innerHeight * 0.35;
    // Last match wins, so a nested target (Certificates inside About) beats its parent.
    const hit = targets.filter((t) => { const r = t.getBoundingClientRect(); return r.top <= line && r.bottom > line; }).pop();
    const id = hit ? '#' + hit.id : null;
    if (id === current) return;
    current = id;
    links.forEach((a) => {
      if (a.getAttribute('href') === id) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  };
  window.addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(update); } }, { passive: true });
  window.addEventListener('resize', update);
  update();
})();
