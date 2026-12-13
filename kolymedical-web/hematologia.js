(() => {
  // 1. Motor 3D de Glóbulos Rojos (Eritrocitos Bicóncavos) en Canvas a 60fps
  function createRbcScene(canvasId, options = {}) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return null;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const count = options.count || 32;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = 0;
    let height = 0;
    let running = options.autoStart !== false;
    let raf = 0;

    const cells = Array.from({ length: count }, () => ({
      x: Math.random(),
      y: Math.random(),
      z: 0.25 + Math.random() * 0.95, // profundidad 0.25 (fondo) .. 1.2 (frente)
      vx: 0.00035 + Math.random() * 0.00065,
      vy: (Math.random() - 0.5) * 0.00028,
      tiltX: Math.random() * Math.PI,
      tiltY: Math.random() * Math.PI,
      vtX: (Math.random() - 0.5) * 0.012,
      vtY: (Math.random() - 0.5) * 0.015,
      baseR: 18 + Math.random() * 28
    }));

    function resize() {
      const rect = canvas.parentElement.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, Math.floor(rect.width * dpr));
      height = Math.max(1, Math.floor(rect.height * dpr));
      canvas.width = width;
      canvas.height = height;
    }

    function drawCell(cell) {
      const px = cell.x * width;
      const py = cell.y * height;
      const r = cell.baseR * cell.z * (Math.min(width, height) / 900 + 0.45);
      const squash = 0.42 + 0.52 * Math.abs(Math.cos(cell.tiltX));
      const rot = cell.tiltY;
      const alpha = Math.min(0.92, 0.24 + cell.z * 0.58);

      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(rot);
      ctx.scale(1, squash);
      ctx.globalAlpha = alpha;

      // Halo exterior sutil de eritrocito
      const outer = ctx.createRadialGradient(0, 0, r * 0.15, 0, 0, r);
      outer.addColorStop(0, '#4f0816');
      outer.addColorStop(0.45, '#a8182e');
      outer.addColorStop(0.78, '#e02843');
      outer.addColorStop(0.94, '#ff6b81');
      outer.addColorStop(1, 'rgba(155, 27, 48, 0)');

      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = outer;
      ctx.fill();

      // Depresión bicóncava central característica del glóbulo rojo
      const inner = ctx.createRadialGradient(r * 0.08, -r * 0.08, 0, 0, 0, r * 0.52);
      inner.addColorStop(0, 'rgba(35, 3, 10, 0.88)');
      inner.addColorStop(0.75, 'rgba(95, 10, 26, 0.45)');
      inner.addColorStop(1, 'rgba(214, 40, 57, 0)');

      ctx.beginPath();
      ctx.arc(0, 0, r * 0.52, 0, Math.PI * 2);
      ctx.fillStyle = inner;
      ctx.fill();

      // Reflejo especular biomédico en el borde
      ctx.beginPath();
      ctx.arc(-r * 0.22, -r * 0.25, r * 0.55, Math.PI * 1.05, Math.PI * 1.65);
      ctx.strokeStyle = 'rgba(255, 190, 200, 0.32)';
      ctx.lineWidth = Math.max(1.2, r * 0.08);
      ctx.lineCap = 'round';
      ctx.stroke();

      ctx.restore();
    }

    function tick() {
      if (!running) return;
      ctx.clearRect(0, 0, width, height);

      // Ordenar por profundidad para superposición realista
      cells.sort((a, b) => a.z - b.z);
      for (const c of cells) {
        if (!reduced) {
          c.x += c.vx * c.z;
          c.y += c.vy + Math.sin(c.tiltY) * 0.00018;
          c.tiltX += c.vtX;
          c.tiltY += c.vtY;
          if (c.x > 1.12) c.x = -0.12;
          if (c.y > 1.12) c.y = -0.12;
          if (c.y < -0.12) c.y = 1.12;
        }
        drawCell(c);
      }

      if (!reduced) {
        raf = requestAnimationFrame(tick);
      }
    }

    resize();
    window.addEventListener('resize', resize, { passive: true });
    if (running) tick();

    return {
      start() {
        if (running) return;
        running = true;
        tick();
      },
      stop() {
        running = false;
        if (raf) cancelAnimationFrame(raf);
      }
    };
  }

  const heroRbc = createRbcScene('rbc-canvas', { count: 34, autoStart: true });
  const contactRbc = createRbcScene('rbc-contact-canvas', { count: 22, autoStart: false });

  if (contactRbc && 'IntersectionObserver' in window) {
    const contactEl = document.getElementById('rbc-contact-canvas');
    if (contactEl) {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((e) => (e.isIntersecting ? contactRbc.start() : contactRbc.stop()));
        },
        { rootMargin: '200px 0px' }
      );
      io.observe(contactEl);
    }
  }

  // 2. Scroll header flotante
  const updateScroll = () => {
    const y = window.scrollY || window.pageYOffset || 0;
    const vh = Math.max(window.innerHeight || 900, 600);
    document.body.classList.toggle('scrolled', y > vh * 0.55);
  };
  window.addEventListener('scroll', updateScroll, { passive: true });
  updateScroll();

  // 3. Menús desplegables verticales (Hero burger y Header burger)
  function bindDropdown(btnId, dropId) {
    const btn = document.getElementById(btnId);
    const drop = document.getElementById(dropId);
    if (!btn || !drop) return;
    const close = () => {
      drop.hidden = true;
      btn.setAttribute('aria-expanded', 'false');
    };
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = drop.hidden;
      drop.hidden = !open;
      btn.setAttribute('aria-expanded', String(open));
    });
    drop.querySelectorAll('a, button').forEach((el) => el.addEventListener('click', close));
    document.addEventListener('click', (e) => {
      if (!drop.hidden && !drop.contains(e.target) && !btn.contains(e.target)) close();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !drop.hidden) close();
    });
  }
  bindDropdown('hema-hero-burger', 'hema-hero-dropdown');
  bindDropdown('hema-header-burger', 'hema-header-dropdown');

  // 4. Pestañas de Patologías Hematológicas
  const tabs = document.querySelectorAll('.hm-tab');
  const panes = document.querySelectorAll('.hm-pane');
  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.tab;
      tabs.forEach((t) => t.classList.toggle('active', t === tab));
      panes.forEach((p) => p.classList.toggle('active', p.id === `hm-pane-${target}`));
    });
  });

  // 5. FAQ Accordion
  document.querySelectorAll('.hm-faq-q').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.hm-faq-item');
      if (item) item.classList.toggle('open');
    });
  });

  // 6. Selector ES / EN
  const langBtn = document.getElementById('btn-hema-lang');
  const DICT = {
    es: {
      bookBtn: 'Reservar Cita',
      heroTitleMain: 'Centro Hematológico',
      heroTitleAccent: 'del Perú.',
      heroSub: 'Diagnóstico y tratamiento especializado de anemias, leucemias, linfomas, plaquetas y trastornos de coagulación en Lima con respaldo integral de KolyMedical.',
      heroCta: 'Agendar Consulta Hematológica'
    },
    en: {
      bookBtn: 'Book Appointment',
      heroTitleMain: 'Hematology Center',
      heroTitleAccent: 'of Peru.',
      heroSub: 'Specialized diagnosis and treatment for anemias, leukemias, lymphomas, platelet and coagulation disorders in Lima, backed by KolyMedical.',
      heroCta: 'Book Hematology Visit'
    }
  };

  if (langBtn) {
    let lang = 'es';
    langBtn.addEventListener('click', () => {
      lang = lang === 'es' ? 'en' : 'es';
      const t = DICT[lang];
      document.documentElement.lang = lang;
      langBtn.querySelectorAll('[data-lang]').forEach((s) => s.classList.toggle('lang-active', s.dataset.lang === lang));
      document.querySelectorAll('[data-i18n]').forEach((el) => {
        const k = el.getAttribute('data-i18n');
        if (t[k]) el.textContent = t[k];
      });
    });
  }

  // 7. Preseleccionar Hematología al abrir #booking-modal desde esta página
  document.querySelectorAll('.open-booking-modal').forEach((btn) => {
    btn.addEventListener('click', () => {
      setTimeout(() => {
        const svc = document.getElementById('booking-service');
        if (svc) {
          const opt = [...svc.options].find((o) => /hematolog/i.test(o.textContent || o.value));
          if (opt) {
            svc.value = opt.value;
            svc.dispatchEvent(new Event('change'));
          }
        }
      }, 120);
    });
  });

  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
})();
