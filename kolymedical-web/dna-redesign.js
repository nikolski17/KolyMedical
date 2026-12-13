(() => {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const loader = document.querySelector(".loader");
  const vid = document.getElementById("vid");
  const vid2 = document.getElementById("vid2");
  const contactVid = document.getElementById("contact-vid");

  // Mostrar header sticky y FAB solo al bajar del Hero
  const updateScroll = () => {
    const y = window.scrollY || window.pageYOffset || 0;
    const vh = Math.max(window.innerHeight || 900, 600);
    document.body.classList.toggle("scrolled", y > vh * 0.62);
  };

  window.addEventListener("scroll", updateScroll, { passive: true });
  window.addEventListener("resize", updateScroll, { passive: true });
  updateScroll();

  // Menú vertical desplegable en el botón hamburguesa del Hero
  const heroBurger = document.getElementById("hero-burger");
  const heroDropdown = document.getElementById("hero-nav-dropdown");
  if (heroBurger && heroDropdown) {
    const closeMenu = () => {
      heroDropdown.hidden = true;
      heroBurger.setAttribute("aria-expanded", "false");
    };
    const toggleMenu = (e) => {
      e.stopPropagation();
      const willOpen = heroDropdown.hidden;
      heroDropdown.hidden = !willOpen;
      heroBurger.setAttribute("aria-expanded", String(willOpen));
    };
    heroBurger.addEventListener("click", toggleMenu);
    heroDropdown.querySelectorAll("a, button").forEach((el) => {
      el.addEventListener("click", closeMenu);
    });
    document.addEventListener("click", (e) => {
      if (!heroDropdown.hidden && !heroDropdown.contains(e.target) && !heroBurger.contains(e.target)) {
        closeMenu();
      }
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !heroDropdown.hidden) closeMenu();
    });
  }

  // Menú vertical desplegable del Header flotante al hacer scroll
  const headerBurger = document.getElementById("header-burger");
  const headerDropdown = document.getElementById("header-nav-dropdown");
  if (headerBurger && headerDropdown) {
    const closeHeaderMenu = () => {
      headerDropdown.hidden = true;
      headerBurger.setAttribute("aria-expanded", "false");
    };
    headerBurger.addEventListener("click", (e) => {
      e.stopPropagation();
      const willOpen = headerDropdown.hidden;
      headerDropdown.hidden = !willOpen;
      headerBurger.setAttribute("aria-expanded", String(willOpen));
    });
    headerDropdown.querySelectorAll("a, button").forEach((el) => {
      el.addEventListener("click", closeHeaderMenu);
    });
    document.addEventListener("click", (e) => {
      if (!headerDropdown.hidden && !headerDropdown.contains(e.target) && !headerBurger.contains(e.target)) {
        closeHeaderMenu();
      }
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !headerDropdown.hidden) closeHeaderMenu();
    });
  }

  // Selector de Idioma ES / EN
  const langBtn = document.getElementById("btn-lang-toggle");
  const DICT = {
    es: {
      bookBtn: "Reservar Cita",
      navHome: "Inicio",
      navMethod: "El Método KOLY",
      navStaff: "Staff Médico",
      navServices: "Servicios y Tratamientos",
      navGallery: "Galería 3D",
      navPricing: "Tarifario",
      navBulletin: "Boletín Médico",
      navContact: "Contacto",
      navPanel: "Panel Médico",
      heroSub: "Terapia celular con células madre y diagnóstico no invasivo FibroScan con especialistas en Lima y consultas virtuales en todo el Perú.",
      heroExplore: "Explorar",
      heroCta: "Agendar Cita",
      methodTitle: "El Método KOLY",
      staffTitle: "Nuestro Staff Médico",
      servicesTitle: "Servicios y Tratamientos",
      galleryTitle: "Galería de Procedimientos",
      pricingTitle: "Consultas y Servicios",
      contactTitle: "Inicia tu evaluación en KolyMedical"
    },
    en: {
      bookBtn: "Book Appointment",
      navHome: "Home",
      navMethod: "The KOLY Method",
      navStaff: "Medical Staff",
      navServices: "Services & Treatments",
      navGallery: "3D Gallery",
      navPricing: "Pricing",
      navBulletin: "Medical Bulletin",
      navContact: "Contact",
      navPanel: "Medical Portal",
      heroSub: "Cellular stem cell therapy and non-invasive FibroScan diagnostics with specialists in Lima and virtual consultations nationwide.",
      heroExplore: "Explore",
      heroCta: "Book Now",
      methodTitle: "The KOLY Method",
      staffTitle: "Our Medical Staff",
      servicesTitle: "Services & Treatments",
      galleryTitle: "Procedures Gallery",
      pricingTitle: "Consultations & Services",
      contactTitle: "Start your evaluation at KolyMedical"
    }
  };

  function applyLanguage(lang) {
    const t = DICT[lang] || DICT.es;
    document.documentElement.lang = lang;
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const k = el.getAttribute("data-i18n");
      if (t[k]) el.textContent = t[k];
    });
    const heroSub = document.querySelector(".dna-hero .hero-sub");
    if (heroSub) heroSub.textContent = t.heroSub;
    const heroExplore = document.querySelector(".hero-scroll-cue span:last-child");
    if (heroExplore) heroExplore.textContent = t.heroExplore;
    const heroCta = document.querySelector(".dna-hero .cta > span:first-child");
    if (heroCta) heroCta.textContent = t.heroCta;
    const mapTitles = [
      ["#metodo .section-title", t.methodTitle],
      ["#staff .section-title", t.staffTitle],
      ["#servicios .section-title", t.servicesTitle],
      ["#galeria .section-title", t.galleryTitle],
      ["#tarifario .section-title", t.pricingTitle],
      ["#contacto h2", t.contactTitle]
    ];
    mapTitles.forEach(([sel, val]) => {
      const node = document.querySelector(sel);
      if (node) node.textContent = val;
    });
    if (langBtn) {
      langBtn.querySelectorAll("[data-lang]").forEach((s) => {
        s.classList.toggle("lang-active", s.getAttribute("data-lang") === lang);
      });
    }
    try { localStorage.setItem("koly_public_lang", lang); } catch (_) {}
  }

  if (langBtn) {
    let currentLang = "es";
    try {
      const saved = localStorage.getItem("koly_public_lang");
      if (saved === "en" || saved === "es") currentLang = saved;
    } catch (_) {}
    if (currentLang === "en") applyLanguage("en");

    langBtn.addEventListener("click", () => {
      currentLang = currentLang === "es" ? "en" : "es";
      applyLanguage(currentLang);
    });
  }

  // Scroll suave hacia arriba para enlaces #inicio
  document.querySelectorAll('a[href="#inicio"]').forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });

  if (reduced) {
    if (loader) loader.remove();
    document.documentElement.classList.remove("js-intro");
    return;
  }

  document.documentElement.classList.add("js-intro");

  // Reproducir video de Contáctanos solo cuando la sección está cerca de la vista
  if (contactVid && "IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const p = contactVid.play();
            if (p && p.catch) p.catch(() => {});
          } else {
            contactVid.pause();
          }
        });
      },
      { rootMargin: "200px 0px" }
    );
    io.observe(contactVid);
  }

  if (vid) {
    const showVid = () => vid.classList.add("on");
    if (vid.readyState >= 2) showVid();
    else vid.addEventListener("loadeddata", showVid, { once: true });
  }

  if (vid2) vid2.style.transition = "none";

  const EASE = "cubic-bezier(.16,1,.3,1)";
  const EASE_IO = "cubic-bezier(.65,0,.35,1)";
  const anims = [];

  const push = (el, keyframes, options) => {
    const a = el.animate(keyframes, Object.assign({ fill: "forwards" }, options));
    a.pause();
    anims.push(a);
    return a;
  };

  if (loader) {
    const loaderAnim = push(
      loader,
      [{ clipPath: "inset(0 0 0 0)" }, { clipPath: "inset(100% 0 0 0)" }],
      { delay: 850, duration: 560, easing: EASE_IO }
    );
    loaderAnim.finished.then(() => loader.remove()).catch(() => {});
  }

  const wordDelays = [1200, 1440, 1640, 1820, 2000, 2160];
  document.querySelectorAll(".dna-hero .w > span").forEach((el, i) => {
    push(
      el,
      [{ transform: "translateY(112%)" }, { transform: "translateY(0)" }],
      { delay: wordDelays[i] ?? 2160, duration: 680, easing: EASE }
    );
  });

  document.querySelectorAll(".dna-hero .fade").forEach((el, i) => {
    push(
      el,
      [
        { opacity: 0, transform: "translateY(14px)" },
        { opacity: 1, transform: "translateY(0)" }
      ],
      { delay: 1450 + i * 100, duration: 760, easing: EASE }
    );
  });

  // Loop continuo con crossfade de 1.2s en el Hero
  const FADE = 1.2;
  let cur = vid;
  let nxt = vid2;
  let busy = false;
  let looping = false;

  const tick = () => {
    if (!busy && cur && cur.duration && isFinite(cur.duration) && cur.currentTime >= cur.duration - FADE) {
      busy = true;
      nxt.getAnimations().forEach((a) => a.cancel());
      nxt.style.opacity = "0";
      nxt.currentTime = 0;
      nxt.style.zIndex = "2";
      cur.style.zIndex = "1";

      const p = nxt.play();
      (p && p.then ? p : Promise.resolve())
        .then(() => {
          const fadeAnim = nxt.animate(
            [{ opacity: 0 }, { opacity: 1 }],
            { duration: FADE * 1000, easing: "ease-in-out", fill: "forwards" }
          );
          return fadeAnim.finished.then(() => {
            nxt.style.opacity = "1";
            fadeAnim.cancel();
            cur.pause();
            const tmp = cur;
            cur = nxt;
            nxt = tmp;
            busy = false;
          });
        })
        .catch(() => { busy = false; });
    }
    requestAnimationFrame(tick);
  };

  const startVideo = () => {
    if (!vid || !vid2) return;
    vid.style.zIndex = "1";
    vid2.style.zIndex = "0";
    const p = vid.play();
    (p && p.then ? p : Promise.resolve())
      .then(() => {
        if (!looping) {
          looping = true;
          requestAnimationFrame(tick);
        }
      })
      .catch(() => {});
  };

  let started = false;
  const start = () => {
    if (started) return;
    started = true;
    anims.forEach((a) => a.play());
    setTimeout(startVideo, 850);
    Promise.all(anims.map((a) => a.finished))
      .then(() => {
        document.documentElement.classList.remove("js-intro");
        anims.forEach((a) => a.cancel());
      })
      .catch(() => {
        document.documentElement.classList.remove("js-intro");
      });
  };

  const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
  Promise.race([
    fontsReady,
    new Promise((resolve) => setTimeout(resolve, 1200))
  ]).then(start);

  // Spotlight interactivo en #servicios (21st.dev style)
  const servicesSection = document.getElementById("servicios");
  if (servicesSection) {
    servicesSection.addEventListener("pointermove", (e) => {
      const activePane = servicesSection.querySelector(".protocol-content.active");
      if (!activePane) return;
      const r = activePane.getBoundingClientRect();
      activePane.style.setProperty("--mx", `${e.clientX - r.left}px`);
      activePane.style.setProperty("--my", `${e.clientY - r.top}px`);
    });
  }

  setTimeout(start, 2400);
})();
