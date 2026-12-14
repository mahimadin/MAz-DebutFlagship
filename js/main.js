/**
 * MAz 4.29oz - Launch Page Interactions
 * Clean, dependency-free vanilla JS covering scroll choreography,
 * unit switching, configurator state, accessible validation, and top-layer modal.
 */

const STORAGE_KEY = 'maz_demo_reservation';
const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
let isMotionPaused = false;

function shouldAnimate() {
  return !isMotionPaused;
}

function motionScale() {
  return reducedMotionQuery.matches ? 0.65 : 1;
}

/* --------------------------------------------------------------------------
   1. Split-Character Hover Roll-Up ([data-hover-text])
   -------------------------------------------------------------------------- */
function initHoverTextLinks() {
  const links = document.querySelectorAll('[data-hover-text]');
  links.forEach((link) => {
    const label = link.dataset.hoverText || link.textContent.trim();
    link.setAttribute('aria-label', label);
    link.textContent = '';

    const wrapper = document.createElement('span');
    wrapper.className = 'hover-text';
    wrapper.setAttribute('aria-hidden', 'true');

    [...label].forEach((char, index) => {
      const charWrap = document.createElement('span');
      charWrap.className = 'hover-char-wrap';
      charWrap.style.setProperty('--char-i', index);

      const safeChar = char === ' ' ? '\u00A0' : char;

      const orig = document.createElement('span');
      orig.className = 'hover-char-orig';
      orig.textContent = safeChar;

      const clone = document.createElement('span');
      clone.className = 'hover-char-clone';
      clone.textContent = safeChar;

      charWrap.append(orig, clone);
      wrapper.append(charWrap);
    });

    link.append(wrapper);
  });
}

/* --------------------------------------------------------------------------
   2. Ambient Starfield Canvas & Accessible Motion Pause Toggle (WCAG 2.2.2)
   -------------------------------------------------------------------------- */
function initStarfieldAndMotionToggle() {
  const canvas = document.getElementById('starfield');
  const toggleBtn = document.getElementById('motion-toggle');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const layers = [
    { count: 50, vyMin: 14, vyMax: 22, vxMax: 4, rMin: 0.7, rMax: 1.1, baseAlpha: 0.34, depth: 0.12, violetChance: 0.15 },
    { count: 38, vyMin: 26, vyMax: 42, vxMax: 7, rMin: 1.1, rMax: 1.7, baseAlpha: 0.56, depth: 0.28, violetChance: 0.3 },
    { count: 22, vyMin: 48, vyMax: 72, vxMax: 11, rMin: 1.6, rMax: 2.4, baseAlpha: 0.8, depth: 0.5, violetChance: 0.48 },
  ];

  const stars = [];
  layers.forEach((layer) => {
    for (let i = 0; i < layer.count; i++) {
      stars.push({
        x: Math.random(),
        y: Math.random(),
        vy: layer.vyMin + Math.random() * (layer.vyMax - layer.vyMin),
        vx: (Math.random() - 0.35) * layer.vxMax,
        r: layer.rMin + Math.random() * (layer.rMax - layer.rMin),
        baseAlpha: layer.baseAlpha * (0.75 + Math.random() * 0.45),
        phase: Math.random() * Math.PI * 2,
        twinkleSpeed: 0.6 + Math.random() * 0.8,
        depth: layer.depth,
        isViolet: Math.random() < layer.violetChance,
        hasHalo: layer.depth >= 0.45,
      });
    }
  });

  let rafId = null;
  let lastTime = 0;
  let elapsed = 0;
  let pointerX = 0;
  let pointerY = 0;
  let smoothPX = 0;
  let smoothPY = 0;

  window.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    pointerX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 28;
    pointerY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 20;
  }, { passive: true });

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function renderFrame(dt, advance) {
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    const scale = motionScale();
    ctx.clearRect(0, 0, w, h);

    if (advance) {
      elapsed += dt * scale;
      smoothPX += (pointerX * scale - smoothPX) * Math.min(1, dt * 4);
      smoothPY += (pointerY * scale - smoothPY) * Math.min(1, dt * 4);
    }

    const scrollShift = window.scrollY;

    for (const s of stars) {
      if (advance) {
        s.y -= (s.vy * scale * dt) / h;
        s.x += (s.vx * scale * dt) / w;

        if (s.y < -0.04) {
          s.y = 1.04;
          s.x = Math.random();
        } else if (s.y > 1.04) {
          s.y = -0.04;
        }

        if (s.x < -0.03) s.x = 1.03;
        else if (s.x > 1.03) s.x = -0.03;
      }

      const px = ((s.x * w - smoothPX * s.depth) % w + w) % w;
      const rawPy = s.y * h - scrollShift * s.depth * 0.25 - smoothPY * s.depth;
      const py = ((rawPy % h) + h) % h;

      const twinkle = 0.55 + 0.45 * Math.sin(elapsed * s.twinkleSpeed + s.phase);
      const alpha = Math.min(1, s.baseAlpha * twinkle);

      if (s.hasHalo) {
        ctx.beginPath();
        ctx.arc(px, py, s.r * 2.8, 0, Math.PI * 2);
        ctx.fillStyle = s.isViolet
          ? `rgba(151, 128, 255, ${(alpha * 0.24).toFixed(3)})`
          : `rgba(220, 214, 255, ${(alpha * 0.16).toFixed(3)})`;
        ctx.fill();
      }

      ctx.beginPath();
      ctx.arc(px, py, s.r, 0, Math.PI * 2);
      ctx.fillStyle = s.isViolet
        ? `rgba(176, 158, 255, ${alpha.toFixed(3)})`
        : `rgba(235, 230, 255, ${alpha.toFixed(3)})`;
      ctx.fill();
    }
  }

  function loop(now) {
    if (!shouldAnimate()) {
      rafId = null;
      lastTime = 0;
      return;
    }
    const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 0.016;
    lastTime = now;
    renderFrame(dt, true);
    rafId = requestAnimationFrame(loop);
  }

  function syncCanvasLoop() {
    if (shouldAnimate()) {
      if (!rafId) {
        lastTime = 0;
        rafId = requestAnimationFrame(loop);
      }
    } else {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      renderFrame(0, false);
    }
  }

  resizeCanvas();
  window.addEventListener('resize', () => {
    resizeCanvas();
    if (!shouldAnimate()) renderFrame(0, false);
  });

  reducedMotionQuery.addEventListener('change', syncCanvasLoop);

  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      isMotionPaused = !isMotionPaused;
      if (isMotionPaused) {
        document.documentElement.setAttribute('data-motion', 'paused');
        toggleBtn.textContent = 'Play Motion';
      } else {
        document.documentElement.removeAttribute('data-motion');
        toggleBtn.textContent = 'Pause Motion';
      }
      syncCanvasLoop();
    });
  }

  syncCanvasLoop();
}

/* --------------------------------------------------------------------------
   3. Scroll Effects, Reveal Choreography, Progress & Mobile Nav
   -------------------------------------------------------------------------- */
function initScrollEffects() {
  const emblem = document.querySelector('.brand-emblem');
  const navPill = document.querySelector('.nav-pill');
  const menuToggle = document.getElementById('menu-toggle');
  const mobileNav = document.getElementById('mobile-nav');
  const supportsScrollTimeline = CSS.supports('(animation-timeline: scroll()) and (animation-range: 0% 100%)');

  // Rotate brand emblem subtly on scroll + fallback scroll progress & shrinking header
  let scrollTicking = false;
  const onScrollUpdate = () => {
    scrollTicking = false;
    const scrollY = window.scrollY;

    if (emblem && shouldAnimate()) {
      emblem.style.transform = `rotate(${(scrollY * 0.16).toFixed(1)}deg)`;
    }

    if (!supportsScrollTimeline) {
      if (navPill) navPill.classList.toggle('is-scrolled', scrollY > 80);
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const pct = maxScroll > 0 ? Math.min(1, Math.max(0, scrollY / maxScroll)) : 0;
      document.documentElement.style.setProperty('--scroll-progress', pct.toFixed(4));
    }
  };

  window.addEventListener('scroll', () => {
    if (!scrollTicking) {
      scrollTicking = true;
      requestAnimationFrame(onScrollUpdate);
    }
  }, { passive: true });
  onScrollUpdate();

  // Reliable staggered scroll reveal choreography (.anim-reveal)
  const reveals = document.querySelectorAll('.anim-reveal');
  if (reveals.length) {
    document.documentElement.classList.add('js-anim-ready');
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-inview');
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -36px 0px' }
    );
    reveals.forEach((el) => revealObserver.observe(el));
  }

  // Highlight active section link in floating pill nav
  const navLinks = Array.from(document.querySelectorAll('.primary-nav .nav-link'));
  const sections = navLinks
    .map((link) => document.querySelector(link.getAttribute('href')))
    .filter(Boolean);

  if (sections.length) {
    const navObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = `#${entry.target.id}`;
          navLinks.forEach((link) => {
            link.classList.toggle('is-active', link.getAttribute('href') === id);
          });
        });
      },
      { rootMargin: '-35% 0px -50% 0px' }
    );
    sections.forEach((sec) => navObserver.observe(sec));
  }

  // Mobile menu toggle
  if (menuToggle && mobileNav) {
    const closeMenu = () => {
      menuToggle.setAttribute('aria-expanded', 'false');
      mobileNav.hidden = true;
    };

    menuToggle.addEventListener('click', () => {
      const nextOpen = menuToggle.getAttribute('aria-expanded') !== 'true';
      menuToggle.setAttribute('aria-expanded', String(nextOpen));
      mobileNav.hidden = !nextOpen;
    });

    mobileNav.querySelectorAll('a').forEach((anchor) => {
      anchor.addEventListener('click', closeMenu);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !mobileNav.hidden) {
        closeMenu();
        menuToggle.focus();
      }
    });
  }
}

/* --------------------------------------------------------------------------
   3b. Interactive 360° 3D Smartphone Hardware Viewer & Telemetry Counters
   -------------------------------------------------------------------------- */
function initPhone3DViewer() {
  const hero = document.getElementById('hero');
  const stage = document.getElementById('phone-3d-stage');
  const bodyEl = document.getElementById('phone-3d-body');
  const slicesWrap = document.getElementById('phone-chassis-slices');
  const viewButtons = Array.from(document.querySelectorAll('.view-btn[data-view]'));
  const autoSpinBtn = document.getElementById('auto-spin-btn');
  const timeEl = document.getElementById('oled-time');
  const dateEl = document.getElementById('oled-date');

  if (!stage || !bodyEl) return;

  // 1. Build 29 solid rounded titanium extrusion slices (-7px..+7px at 0.5px step)
  if (slicesWrap && !slicesWrap.children.length) {
    const colors = ['#bcc2d0', '#a6acb9', '#9096a5', '#7a808f', '#646978', '#525663', '#464a56'];
    for (let i = -14; i <= 14; i += 1) {
      const z = i * 0.5;
      const slice = document.createElement('span');
      slice.className = 'chassis-slice';
      const edgeDist = Math.min(14 - i, i + 14);
      const color = colors[Math.min(Math.floor(edgeDist / 2), colors.length - 1)];
      slice.style.transform = `translateZ(${z}px)`;
      slice.style.setProperty('--slice-color', color);
      slicesWrap.append(slice);
    }
  }

  // 2. Live local time & date on front Micro-OLED screen
  const updateClock = () => {
    const now = new Date();
    if (timeEl) {
      timeEl.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
    }
    if (dateEl) {
      dateEl.textContent = now.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
    }
  };
  updateClock();
  setInterval(updateClock, 30000);

  // 3. 360° Orbit & Momentum Physics State
  const presets = {
    back: { x: 6, y: -22, z: 14 },
    edge: { x: 0, y: -90, z: 0 },
    front: { x: 4, y: 180, z: 0 },
  };

  const introStart = { x: 10, y: presets.back.y - 360, z: 2 };
  const introDuration = 1350;
  let introActive = shouldAnimate();
  let introStartTime = 0;

  let curX = introActive ? introStart.x : presets.back.x;
  let curY = introActive ? introStart.y : presets.back.y;
  let curZ = introActive ? introStart.z : presets.back.z;
  let targetX = presets.back.x;
  let targetY = presets.back.y;
  let targetZ = presets.back.z;
  let hoverX = 0;
  let hoverY = 0;
  let velX = 0;
  let velY = 0;

  let isDragging = false;
  let isAutoSpin = false;
  let lastPointerX = 0;
  let lastPointerY = 0;
  let rafId = null;
  let lastTick = 0;

  const clamp = (val, min, max) => Math.max(min, Math.min(max, val));

  const setActiveViewBtn = (viewName) => {
    viewButtons.forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.view === viewName);
    });
  };

  const applyTransform = () => {
    const rx = curX + hoverX;
    const ry = curY + hoverY;
    bodyEl.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotateZ(${curZ.toFixed(2)}deg)`;

    const radY = (ry * Math.PI) / 180;
    const radX = (rx * Math.PI) / 180;
    const gx = 50 + Math.sin(radY) * 28;
    const gy = 34 - Math.sin(radX) * 24;
    bodyEl.style.setProperty('--glare-x', `${gx.toFixed(1)}%`);
    bodyEl.style.setProperty('--glare-y', `${gy.toFixed(1)}%`);
  };

  const tick = (now) => {
    const dt = lastTick ? Math.min(0.05, (now - lastTick) / 1000) : 0.016;
    lastTick = now;

    if (introActive) {
      if (!shouldAnimate()) {
        introActive = false;
        curX = targetX = presets.back.x;
        curY = targetY = presets.back.y;
        curZ = targetZ = presets.back.z;
      } else {
        if (!introStartTime) introStartTime = now;
        const t = Math.min(1, (now - introStartTime) / introDuration);
        const easeOut = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
        curX = introStart.x + (presets.back.x - introStart.x) * easeOut;
        curY = introStart.y + (presets.back.y - introStart.y) * easeOut;
        curZ = introStart.z + (presets.back.z - introStart.z) * easeOut;
        targetX = curX;
        targetY = curY;
        targetZ = curZ;
        if (t >= 1) {
          introActive = false;
          curX = targetX = presets.back.x;
          curY = targetY = presets.back.y;
          curZ = targetZ = presets.back.z;
        }
      }
    } else {
      if (isAutoSpin && !isDragging && shouldAnimate()) {
        targetY += 26 * motionScale() * dt;
        targetZ += (0 - targetZ) * 0.06;
      } else if (!isDragging && (Math.abs(velX) > 0.02 || Math.abs(velY) > 0.02)) {
        targetY += velY;
        targetX = clamp(targetX + velX, -60, 60);
        velX *= 0.92;
        velY *= 0.92;
      }

      const ease = isDragging ? 0.38 : 0.12;
      curX += (targetX - curX) * ease;
      curY += (targetY - curY) * ease;
      curZ += (targetZ - curZ) * ease;
    }

    applyTransform();

    const settled =
      !introActive &&
      !isDragging &&
      (!isAutoSpin || !shouldAnimate()) &&
      Math.abs(targetX - curX) < 0.04 &&
      Math.abs(targetY - curY) < 0.04 &&
      Math.abs(targetZ - curZ) < 0.04 &&
      Math.abs(velX) < 0.03 &&
      Math.abs(velY) < 0.03;

    if (!settled) {
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = null;
      lastTick = 0;
    }
  };

  const ensureLoop = () => {
    if (!rafId) {
      lastTick = 0;
      rafId = requestAnimationFrame(tick);
    }
  };

  const cancelIntroSpin = () => {
    if (!introActive) return;
    introActive = false;
    targetX = curX;
    targetY = curY;
    targetZ = curZ;
  };

  const stopAutoSpin = () => {
    if (!isAutoSpin) return;
    isAutoSpin = false;
    if (autoSpinBtn) autoSpinBtn.setAttribute('aria-pressed', 'false');
  };

  // Mouse & Touch 360° Drag
  stage.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    cancelIntroSpin();
    isDragging = true;
    stopAutoSpin();
    setActiveViewBtn('');
    velX = 0;
    velY = 0;
    hoverX = 0;
    hoverY = 0;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    stage.classList.add('is-dragging');
    stage.setPointerCapture(e.pointerId);
    ensureLoop();
  });

  stage.addEventListener('pointermove', (e) => {
    if (!isDragging) return;
    const dx = e.clientX - lastPointerX;
    const dy = e.clientY - lastPointerY;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;

    const deltaY = dx * 0.62;
    const deltaX = -dy * 0.45;
    targetY += deltaY;
    targetX = clamp(targetX + deltaX, -60, 60);
    targetZ *= 0.9;
    velY = deltaY * 0.55;
    velX = deltaX * 0.55;
    ensureLoop();
  });

  const endDrag = (e) => {
    if (!isDragging) return;
    isDragging = false;
    stage.classList.remove('is-dragging');
    if (e && stage.hasPointerCapture?.(e.pointerId)) {
      stage.releasePointerCapture(e.pointerId);
    }
    ensureLoop();
  };

  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);

  // Subtle ambient mouse hover tilt when idle over #hero
  if (hero) {
    hero.addEventListener('pointermove', (e) => {
      if (isDragging || isAutoSpin || introActive || !shouldAnimate() || e.pointerType === 'touch') return;
      const rect = hero.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      const scale = motionScale();
      hoverY = nx * 10 * scale;
      hoverX = -ny * 7 * scale;
      applyTransform();
    });

    hero.addEventListener('pointerleave', () => {
      hoverX = 0;
      hoverY = 0;
      if (!isDragging) ensureLoop();
    });
  }

  // Keyboard 360° rotation support
  stage.addEventListener('keydown', (e) => {
    let handled = true;
    if (e.key === 'ArrowRight') {
      cancelIntroSpin();
      stopAutoSpin();
      targetY += 25;
      targetZ = 0;
    } else if (e.key === 'ArrowLeft') {
      cancelIntroSpin();
      stopAutoSpin();
      targetY -= 25;
      targetZ = 0;
    } else if (e.key === 'ArrowUp') {
      cancelIntroSpin();
      stopAutoSpin();
      targetX = clamp(targetX + 14, -60, 60);
    } else if (e.key === 'ArrowDown') {
      cancelIntroSpin();
      stopAutoSpin();
      targetX = clamp(targetX - 14, -60, 60);
    } else if (e.key === 'r' || e.key === 'R') {
      cancelIntroSpin();
      stopAutoSpin();
      targetX = presets.back.x;
      targetY = presets.back.y;
      targetZ = presets.back.z;
      setActiveViewBtn('back');
    } else {
      handled = false;
    }
    if (handled) {
      e.preventDefault();
      ensureLoop();
    }
  });

  // Quick-view preset buttons (Back / 5.4mm Edge / Front)
  viewButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = presets[btn.dataset.view];
      if (!p) return;
      cancelIntroSpin();
      stopAutoSpin();
      velX = 0;
      velY = 0;
      // Rotate via shortest-equivalent turn when coming from large 360° spins
      const nearestBase = Math.round((targetY - p.y) / 360) * 360;
      targetY = nearestBase + p.y;
      targetX = p.x;
      targetZ = p.z;
      setActiveViewBtn(btn.dataset.view);
      ensureLoop();
    });
  });

  if (autoSpinBtn) {
    autoSpinBtn.addEventListener('click', () => {
      cancelIntroSpin();
      isAutoSpin = !isAutoSpin;
      autoSpinBtn.setAttribute('aria-pressed', String(isAutoSpin));
      if (isAutoSpin) {
        setActiveViewBtn('');
        targetX = 4;
        targetZ = 0;
        ensureLoop();
      }
    });
  }

  applyTransform();

  // Trigger quick 360° intro spin shortly after hero entrance
  if (introActive) {
    setTimeout(() => {
      if (introActive && shouldAnimate()) ensureLoop();
    }, 180);
  }
}

function initAnimatedCounters() {
  const counters = document.querySelectorAll('[data-count-to]');
  if (!counters.length || !shouldAnimate()) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        observer.unobserve(el);

        const target = parseFloat(el.dataset.countTo);
        const decimals = parseInt(el.dataset.countDecimals || '0', 10);
        const prefix = el.dataset.countPrefix || '';
        const suffix = el.dataset.countSuffix || '';
        const duration = 900;
        const start = performance.now();

        const step = (now) => {
          const t = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - t, 3);
          const val = (target * eased).toFixed(decimals);
          el.textContent = `${prefix}${val}${suffix}`;
          if (t < 1) requestAnimationFrame(step);
          else el.textContent = `${prefix}${target.toFixed(decimals)}${suffix}`;
        };
        requestAnimationFrame(step);
      });
    },
    { threshold: 0.4 }
  );

  counters.forEach((el) => observer.observe(el));
}

function pulseValue(el) {
  if (!el || !shouldAnimate()) return;
  el.classList.remove('value-updated');
  void el.offsetWidth;
  el.classList.add('value-updated');
}

/* --------------------------------------------------------------------------
   4. Mass Unit Switcher (oz <-> g) & Comparator Animation
   -------------------------------------------------------------------------- */
function initMassInteractive() {
  const unitButtons = document.querySelectorAll('.unit-btn');
  const massNodes = document.querySelectorAll('[data-oz][data-g]');

  function setUnit(unit) {
    unitButtons.forEach((btn) => {
      const active = btn.dataset.unit === unit;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    massNodes.forEach((node) => {
      node.textContent = unit === 'g' ? node.dataset.g : node.dataset.oz;
      pulseValue(node);
    });
  }

  unitButtons.forEach((btn) => {
    btn.addEventListener('click', () => setUnit(btn.dataset.unit));
  });

  // Animate comparator bars smoothly on entry
  const comparator = document.getElementById('mass-comparator');
  if (comparator && shouldAnimate()) {
    const fills = comparator.querySelectorAll('.bar-fill');
    fills.forEach((f) => { f.style.transform = 'scaleX(0)'; });

    const barObserver = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          fills.forEach((f) => { f.style.transform = 'scaleX(1)'; });
          barObserver.disconnect();
        }
      },
      { threshold: 0.25 }
    );
    barObserver.observe(comparator);
  }
}

/* --------------------------------------------------------------------------
   5. Accessible Specification Tabs
   -------------------------------------------------------------------------- */
function initSpecTabs() {
  const tabs = Array.from(document.querySelectorAll('.spec-tab'));
  const panels = Array.from(document.querySelectorAll('.spec-panel'));
  if (!tabs.length) return;

  function activateTab(targetTab) {
    tabs.forEach((tab) => {
      const active = tab === targetTab;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
    });

    panels.forEach((panel) => {
      panel.hidden = panel.id !== targetTab.getAttribute('aria-controls');
    });
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => activateTab(tab));
    tab.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const dir = e.key === 'ArrowRight' ? 1 : -1;
        const next = tabs[(index + dir + tabs.length) % tabs.length];
        activateTab(next);
        next.focus();
      }
    });
  });
}

/* --------------------------------------------------------------------------
   6. Live Pre-Order Configurator & Saved Reservation Lookup
   -------------------------------------------------------------------------- */
function initConfigurator(openModalWithReservation) {
  const shell = document.querySelector('.preorder-shell');
  const finishInputs = document.querySelectorAll('input[name="finish"]');
  const storageInputs = document.querySelectorAll('input[name="storage"]');
  const summaryConfig = document.getElementById('summary-config');
  const summaryPrice = document.getElementById('summary-price');
  const viewSavedBtn = document.getElementById('view-saved-btn');

  function getSelection() {
    const finishEl = document.querySelector('input[name="finish"]:checked');
    const storageEl = document.querySelector('input[name="storage"]:checked');
    return {
      finish: finishEl ? finishEl.value : 'Obsidian Void',
      theme: finishEl ? finishEl.dataset.theme : 'obsidian',
      storage: storageEl ? storageEl.value : '256GB',
      price: storageEl ? storageEl.dataset.price : '$899',
    };
  }

  const phoneBody = document.getElementById('phone-3d-body');

  function syncSummary() {
    const sel = getSelection();
    if (shell) shell.setAttribute('data-finish', sel.theme);
    if (phoneBody) phoneBody.setAttribute('data-finish', sel.theme);
    if (summaryConfig) {
      summaryConfig.textContent = `${sel.finish} · ${sel.storage}`;
      pulseValue(summaryConfig);
    }
    if (summaryPrice) {
      summaryPrice.textContent = sel.price;
      pulseValue(summaryPrice);
    }
  }

  finishInputs.forEach((el) => el.addEventListener('change', syncSummary));
  storageInputs.forEach((el) => el.addEventListener('change', syncSummary));
  syncSummary();

  function refreshSavedButton() {
    if (!viewSavedBtn) return;
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      viewSavedBtn.hidden = !saved;
    } catch {
      viewSavedBtn.hidden = true;
    }
  }

  if (viewSavedBtn) {
    viewSavedBtn.addEventListener('click', () => {
      try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
        if (saved) openModalWithReservation(saved);
      } catch {
        // Ignore corrupted storage
      }
    });
  }

  refreshSavedButton();
  return { getSelection, refreshSavedButton };
}

/* --------------------------------------------------------------------------
   7. Accessible Form Validation (:user-invalid + ARIA Sync + Polite Announcer)
   -------------------------------------------------------------------------- */
function initFormValidation(configurator, openModalWithReservation) {
  const form = document.getElementById('preorder-form');
  if (!form) return;

  const supportsUserInvalid = CSS.supports('selector(:user-invalid)');
  const dirtyState = new WeakMap();
  const flagged = new WeakSet();
  const announced = new WeakSet();

  const announcer = document.createElement('div');
  announcer.setAttribute('aria-live', 'polite');
  announcer.classList.add('visually-hidden');
  document.body.append(announcer);
  let announceTimer;
  let announcedField;

  const linkError = (el, shown) => {
    const errorId = el.dataset.error;
    if (!errorId) return;
    const ids = (el.getAttribute('aria-describedby') || '')
      .split(/\s+/)
      .filter((id) => id && id !== errorId);
    if (shown) ids.push(errorId);
    if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
    else el.removeAttribute('aria-describedby');
  };

  const spokenText = (node) => {
    const copy = node.cloneNode(true);
    copy.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
    copy.querySelectorAll('[role="img"][aria-label]').forEach((n) => {
      n.replaceWith(`${n.getAttribute('aria-label')}: `);
    });
    return copy.textContent.replace(/\s+/g, ' ').trim();
  };

  const announceError = (el) => {
    const errorEl = document.getElementById(el.dataset.error);
    if (!errorEl) return;
    const label = el.labels?.[0] ? `${spokenText(el.labels[0])}: ` : '';
    clearTimeout(announceTimer);
    announcer.textContent = '';
    announcedField = el;
    announceTimer = setTimeout(() => {
      announcer.textContent = label + spokenText(errorEl);
    }, 500);
  };

  const syncAria = (el, announce = false) => {
    if (!el.matches?.('input, select, textarea')) return;
    const invalid = supportsUserInvalid
      ? el.matches(':user-invalid')
      : el.classList.contains('user-invalid-fallback');

    if (invalid) {
      if (announce && !announced.has(el)) {
        announceError(el);
        announced.add(el);
      }
      el.setAttribute('aria-invalid', 'true');
      linkError(el, true);
      flagged.add(el);
    } else if (flagged.has(el) || el.getAttribute('aria-invalid') !== 'true') {
      el.setAttribute('aria-invalid', 'false');
      linkError(el, false);
      flagged.delete(el);
      announced.delete(el);
      if (announcedField === el) {
        clearTimeout(announceTimer);
        announcer.textContent = '';
      }
    }
  };

  const fields = form.querySelectorAll('input, select, textarea');
  fields.forEach((el) => syncAria(el));

  if (!supportsUserInvalid) {
    const updateFallback = (input) => {
      const valid = input.validity.valid;
      input.classList.toggle('user-invalid-fallback', !valid);
      input.classList.toggle('user-valid-fallback', valid);
      syncAria(input, true);
    };

    form.addEventListener('blur', (e) => {
      const st = dirtyState.get(e.target) || { hasInteracted: false, hasBlurred: false };
      st.hasBlurred = true;
      dirtyState.set(e.target, st);
      if (st.hasInteracted) updateFallback(e.target);
    }, true);

    form.addEventListener('input', (e) => {
      const st = dirtyState.get(e.target) || { hasInteracted: false, hasBlurred: false };
      st.hasInteracted = true;
      dirtyState.set(e.target, st);
      if (st.hasBlurred) updateFallback(e.target);
    });

    form.addEventListener('change', (e) => {
      const st = dirtyState.get(e.target) || { hasInteracted: false, hasBlurred: false };
      st.hasInteracted = true;
      dirtyState.set(e.target, st);
      if (st.hasBlurred) updateFallback(e.target);
    });
  } else {
    form.addEventListener('blur', (e) => syncAria(e.target, true), true);
    form.addEventListener('input', (e) => {
      if (e.target.hasAttribute('aria-invalid')) syncAria(e.target);
    });
    form.addEventListener('change', (e) => syncAria(e.target, true), true);
  }

  form.addEventListener('invalid', (e) => {
    if (!supportsUserInvalid) {
      dirtyState.set(e.target, { hasInteracted: true, hasBlurred: true });
      e.target.classList.add('user-invalid-fallback');
      e.target.classList.remove('user-valid-fallback');
    }
    announced.add(e.target);
    syncAria(e.target);
  }, true);

  form.addEventListener('reset', () => {
    setTimeout(() => {
      fields.forEach((el) => {
        dirtyState.delete(el);
        el.classList.remove('user-invalid-fallback', 'user-valid-fallback');
        syncAria(el);
      });
    });
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    if (!form.checkValidity()) {
      const firstInvalid = form.querySelector(':invalid');
      if (firstInvalid) firstInvalid.focus();
      return;
    }

    const selection = configurator.getSelection();
    const name = document.getElementById('buyer-name').value.trim();
    const email = document.getElementById('buyer-email').value.trim();
    const region = document.getElementById('buyer-region').value;
    const code = Math.random().toString(36).slice(2, 6).toUpperCase();

    const reservation = {
      id: `MAZ-429-${code}`,
      finish: selection.finish,
      storage: selection.storage,
      price: selection.price,
      name,
      email,
      region,
    };

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(reservation));
    } catch {
      // Safe no-op if storage unavailable
    }

    configurator.refreshSavedButton();
    openModalWithReservation(reservation);
  });
}

/* --------------------------------------------------------------------------
   8. Native Top-Layer Confirmation Modal (<dialog>)
   -------------------------------------------------------------------------- */
function initOrderModal() {
  const dialog = document.getElementById('order-modal');
  const closeXBtn = document.getElementById('modal-close-x');
  if (!dialog) return () => {};

  let supportsDisplayTransition;
  function canTransitionDisplay() {
    if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
    if (!window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) {
      return false;
    }
    const probe = document.createElement('div');
    probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
    document.body.appendChild(probe);
    getComputedStyle(probe).display;
    probe.style.display = 'none';
    supportsDisplayTransition = getComputedStyle(probe).display === 'block';
    probe.remove();
    return supportsDisplayTransition;
  }

  function supportsTopLayerExit() {
    return window.CSS?.supports?.('overlay', 'auto') && canTransitionDisplay();
  }

  async function closeTopLayer(target) {
    if (!supportsTopLayerExit()) {
      target.setAttribute('data-closing', '');
      const animations = target.getAnimations({ subtree: true });
      if (animations.length > 0) {
        await Promise.race([
          Promise.allSettled(animations.map((a) => a.finished)),
          new Promise((r) => setTimeout(r, 2000)),
        ]);
      }
      if (!target.hasAttribute('data-closing')) return;
      target.removeAttribute('data-closing');
    }
    target.close();
  }

  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    closeTopLayer(dialog);
  });

  dialog.addEventListener('close', () => {
    dialog.returnValue = '';
  });

  if (closeXBtn) {
    closeXBtn.addEventListener('click', () => closeTopLayer(dialog));
  }

  // Fallback light-dismiss for browsers without <dialog closedby="any">
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const outside = (e) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let pressedOutside = false;
    dialog.addEventListener('pointerdown', (e) => { pressedOutside = outside(e); });
    dialog.addEventListener('pointerup', (e) => {
      if (pressedOutside && outside(e)) closeTopLayer(dialog);
    });
  }

  return function openModalWithReservation(res) {
    document.getElementById('modal-id').textContent = res.id;
    document.getElementById('modal-device').textContent = `MAz 4.29oz · ${res.finish} · ${res.storage}`;
    document.getElementById('modal-recipient').textContent = `${res.name} (${res.email})`;
    document.getElementById('modal-region').textContent = res.region;
    document.getElementById('modal-price').textContent = res.price;
    if (!dialog.open) dialog.showModal();
  };
}

/* --------------------------------------------------------------------------
   Bootstrap
   -------------------------------------------------------------------------- */
document.addEventListener('DOMContentLoaded', () => {
  initHoverTextLinks();
  initStarfieldAndMotionToggle();
  initScrollEffects();
  initPhone3DViewer();
  initAnimatedCounters();
  initMassInteractive();
  initSpecTabs();
  const openModal = initOrderModal();
  const configurator = initConfigurator(openModal);
  initFormValidation(configurator, openModal);
});
