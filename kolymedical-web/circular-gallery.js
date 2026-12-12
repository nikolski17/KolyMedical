(() => {
  const ITEMS = [
    {
      title: 'Infiltración Ecoguiada',
      subtitle: 'Hombro y cuello · Tiempo real',
      desc: 'Infiltración articular precisa en hombro y cuello con apoyo ecográfico en tiempo real.',
      img: 'img/img1.jpg'
    },
    {
      title: 'Células Madre de Médula Ósea',
      subtitle: 'Protocolo celular especializado',
      desc: 'Procedimiento especializado para la obtención y aplicación de inductores celulares.',
      img: 'img/img2.jpg'
    },
    {
      title: 'Células Madre en Viales',
      subtitle: 'Trustem · Alta pureza',
      desc: 'Productos de alta pureza e innovación para el restablecimiento de tejidos dañados.',
      img: 'img/img3.jpg'
    },
    {
      title: 'Terapia Intraarticular',
      subtitle: 'Artrosis de rodilla',
      desc: 'Tratamiento regenerativo directo para la artrosis de rodilla y desgaste de cartílago.',
      img: 'img/img4.jpg'
    },
    {
      title: 'Factores de Crecimiento',
      subtitle: 'Plasma rico en plaquetas',
      desc: 'Procedimiento de extracción sanguínea inicial para el procesamiento de plasma rico en plaquetas.',
      img: 'img/img5.jpg'
    },
    {
      title: 'Laboratorio Especializado',
      subtitle: 'Cabina biológica estéril',
      desc: 'Preparación hermética y estéril de fórmulas terapéuticas biológicas.',
      img: 'img/img6.jpg'
    },
    {
      title: 'Solución de Trazabilidad',
      subtitle: 'Fluorescencia clínica',
      desc: 'Células madre con solución de trazabilidad de fluorescencia para precisión clínica.',
      img: 'img/img7.jpg'
    },
    {
      title: 'Gelatina de Wharton',
      subtitle: 'Cordón umbilical',
      desc: 'Células madre de cordón umbilical obtenidas de Gelatina de Wharton.',
      img: 'img/img8.jpg'
    }
  ];

  const stage = document.getElementById('circular-gallery-stage');
  const ring = document.getElementById('circular-gallery-ring');
  const dotsWrap = document.getElementById('circular-dots');
  const btnPrev = document.getElementById('circular-prev');
  const btnNext = document.getElementById('circular-next');
  const galleryVid = document.getElementById('gallery-vid');

  if (!stage || !ring) return;

  // Video ADN difuminado de fondo: reproducir solo cuando #galeria está visible
  if (galleryVid && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const p = galleryVid.play();
            if (p && p.catch) p.catch(() => {});
          } else {
            galleryVid.pause();
          }
        });
      },
      { rootMargin: '240px 0px' }
    );
    io.observe(galleryVid);
  }

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const count = ITEMS.length;
  const anglePerItem = 360 / count;
  const getRadius = () => (window.innerWidth < 768 ? 260 : 520);

  let rotation = 0;
  let targetRotation = null;
  let isScrolling = false;
  let isDragging = false;
  let dragStartX = 0;
  let dragStartRot = 0;
  let scrollTimer = null;
  let lastScrollY = window.scrollY || 0;

  // Renderizar tarjetas 3D
  ring.innerHTML = '';
  const cardEls = ITEMS.map((item, i) => {
    const card = document.createElement('div');
    card.className = 'cg-card';
    card.setAttribute('role', 'group');
    card.setAttribute('aria-label', item.title);

    card.innerHTML = `
      <div class="cg-card-inner">
        <img src="${item.img}" alt="${item.title}" loading="lazy">
        <div class="cg-card-overlay">
          <span class="cg-card-sub">${item.subtitle}</span>
          <h3 class="cg-card-title">${item.title}</h3>
          <p class="cg-card-desc">${item.desc}</p>
        </div>
      </div>
    `;

    card.addEventListener('click', () => {
      if (Math.abs(dragStartX) > 6 && isDragging) return;
      // Girar suavemente hacia esta tarjeta
      const desired = -(i * anglePerItem);
      const diff = ((((desired - rotation) % 360) + 540) % 360) - 180;
      targetRotation = rotation + diff;
    });

    ring.appendChild(card);
    return card;
  });

  // Renderizar dots
  const dotEls = [];
  if (dotsWrap) {
    dotsWrap.innerHTML = '';
    ITEMS.forEach((item, i) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'carousel-dot' + (i === 0 ? ' active' : '');
      dot.setAttribute('aria-label', `Ver ${item.title}`);
      dot.addEventListener('click', () => {
        const desired = -(i * anglePerItem);
        const diff = ((((desired - rotation) % 360) + 540) % 360) - 180;
        targetRotation = rotation + diff;
      });
      dotsWrap.appendChild(dot);
      dotEls.push(dot);
    });
  }

  function updateCards() {
    const radius = getRadius();
    ring.style.transform = `rotateY(${rotation}deg)`;

    let activeIdx = 0;
    let minAngle = 999;

    cardEls.forEach((card, i) => {
      const itemAngle = i * anglePerItem;
      const totalRot = ((rotation % 360) + 360) % 360;
      const rel = (itemAngle + totalRot + 360) % 360;
      const norm = Math.abs(rel > 180 ? 360 - rel : rel);
      const opacity = norm > 85 ? 0 : Math.max(0.38, 1 - norm / 120);

      card.style.transform = `rotateY(${itemAngle}deg) translateZ(${radius}px)`;
      card.style.opacity = opacity.toFixed(3);
      card.style.pointerEvents = norm < 85 ? 'auto' : 'none';

      if (norm < minAngle) {
        minAngle = norm;
        activeIdx = i;
      }
    });

    dotEls.forEach((d, idx) => {
      d.classList.toggle('active', idx === activeIdx);
    });
  }

  // Rotación vinculada sutilmente al scroll vertical (estilo CircularGallery)
  window.addEventListener(
    'scroll',
    () => {
      const curY = window.scrollY || 0;
      const delta = curY - lastScrollY;
      lastScrollY = curY;

      const rect = stage.getBoundingClientRect();
      const nearView = rect.bottom > -200 && rect.top < window.innerHeight + 200;
      if (nearView && !isDragging) {
        isScrolling = true;
        targetRotation = null;
        rotation -= delta * 0.085;
        clearTimeout(scrollTimer);
        scrollTimer = setTimeout(() => {
          isScrolling = false;
        }, 160);
      }
    },
    { passive: true }
  );

  // Arrastre / Swipe horizontal
  stage.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    isDragging = true;
    targetRotation = null;
    dragStartX = e.clientX;
    dragStartRot = rotation;
    stage.style.cursor = 'grabbing';
  });

  window.addEventListener('pointermove', (e) => {
    if (!isDragging) return;
    const dx = e.clientX - dragStartX;
    rotation = dragStartRot + dx * 0.28;
  });

  window.addEventListener('pointerup', () => {
    if (!isDragging) return;
    isDragging = false;
    stage.style.cursor = 'grab';
  });

  if (btnPrev) {
    btnPrev.addEventListener('click', () => {
      targetRotation = (targetRotation !== null ? targetRotation : rotation) + anglePerItem;
    });
  }
  if (btnNext) {
    btnNext.addEventListener('click', () => {
      targetRotation = (targetRotation !== null ? targetRotation : rotation) - anglePerItem;
    });
  }

  window.addEventListener('resize', updateCards, { passive: true });

  // Loop de animación fluido
  function animate() {
    if (targetRotation !== null) {
      const diff = targetRotation - rotation;
      rotation += diff * 0.1;
      if (Math.abs(diff) < 0.08) {
        rotation = targetRotation;
        targetRotation = null;
      }
    } else if (!isScrolling && !isDragging && !reduced) {
      rotation -= 0.065;
    }
    updateCards();
    requestAnimationFrame(animate);
  }

  updateCards();
  requestAnimationFrame(animate);
})();
