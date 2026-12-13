import { submitBulletinLead } from './bulletin-leads.mjs?v=20260830b1';

const SUPABASE_URL = 'https://tounxohlvyjcwcyeddlg.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRvdW54b2hsdnlqY3djeWVkZGxnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODM3OTMzNTAsImV4cCI6MjA5OTM2OTM1MH0.IZtNzjH7gF4fW27dGy1R6vy-uIEFV8iOwduXYRGY03M';
const client = window.supabase?.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });
const SUBSCRIBED_KEY = 'koly_editorial_subscribed_v1';

const isSubscribed = () => localStorage.getItem(SUBSCRIBED_KEY) === '1';

let refreshEditorialUI = () => {};

// 1. Formulario de Suscripción de Médicos + Desbloqueo Completo + Contacto Comercial
document.querySelectorAll('.bulletin-interest-form').forEach((form) => {
  const status = form.querySelector('[data-form-status]');
  const success = form.querySelector('[data-form-success]');
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = form.querySelector('button[type="submit"]');
    const value = Object.fromEntries([...form.querySelectorAll('[data-field]')].map((field) => [
      field.dataset.field.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase()),
      field.type === 'checkbox' ? field.checked : field.value
    ]));
    button.disabled = true;
    status.textContent = 'Registrando tu suscripción médica…';
    try {
      if (!client) throw new Error('No hay conexión disponible.');
      const result = await submitBulletinLead(client, value);
      localStorage.setItem(SUBSCRIBED_KEY, '1');
      refreshEditorialUI();
      if (typeof window.fbq === 'function') window.fbq('track', 'Lead');
      status.textContent = result.alreadyRegistered
        ? 'Suscripción verificada. Ya tienes acceso completo a todos los artículos en Español e Inglés.'
        : '¡Suscripción confirmada! Ya puedes leer todos los artículos completos en Español o Inglés.';
      success.hidden = false;
      const message = encodeURIComponent(
        `Hola KolyMedical, soy Dr(a). ${result.value.firstNames} ${result.value.lastNames}, colegiatura ${result.value.medicalLicense}. Me suscribí a la Editorial Científica y deseo conocer los sistemas médicos KolyMedical.`
      );
      success.querySelector('[data-live-advisor]').href = `https://wa.me/51987346934?text=${message}`;
      form.querySelector('fieldset').disabled = true;
    } catch (error) {
      status.textContent = error.message || 'No se pudo completar la suscripción.';
      status.classList.add('is-error');
      button.disabled = false;
    }
  });
  form.querySelector('[data-close-form]').addEventListener('click', () => {
    form.reset();
    form.querySelector('fieldset').disabled = false;
    success.hidden = true;
    status.textContent = '';
    status.classList.remove('is-error');
    form.querySelector('button[type="submit"]').disabled = false;
  });
});

// 2. Biblioteca Editorial KolyMedical + Lector Interno Bilingüe (ES / EN) + Desbloqueo al Suscribirse
(async function initEditorialCatalog() {
  const host = document.getElementById('weekly-science-card');
  const modal = document.getElementById('editorial-reader-modal');
  const modalBody = document.getElementById('ed-modal-body');
  const modalClose = document.getElementById('ed-modal-close');
  if (!host) return;

  let allArticles = [];
  let activeFilter = 'ALL';
  let currentModalArticle = null;
  let readerLang = 'es';

  function closeModal() {
    if (modal) modal.hidden = true;
    currentModalArticle = null;
  }

  if (modal && modalClose) {
    modalClose.addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !modal.hidden) closeModal();
    });
  }

  function renderModalContent(article) {
    if (!modal || !modalBody || !article) return;
    currentModalArticle = article;
    const unlocked = isSubscribed();
    const langBlock = (readerLang === 'en' ? article.en : article.es) || {};
    const titleText = langBlock.title || article.title;
    const summaryText = langBlock.summary || article.summary || '';
    const fullBody = langBlock.full_body || summaryText;
    const points = langBlock.clinical_points || article.clinical_points || [];
    const adaptation = langBlock.kolymedical_adaptation || article.kolymedical_adaptation || '';

    modalBody.innerHTML = '';

    // Cabecera con selector ES / EN
    const topBar = document.createElement('div');
    topBar.className = 'ed-no-print';
    topBar.style.cssText = 'display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:0.75rem; margin-bottom:0.75rem; padding-right:2.5rem;';

    const badge = document.createElement('span');
    badge.className = 'bulletin-kicker';
    badge.textContent = `${article.category || 'Editorial KolyMedical'} · ${article.published_label || ''}`;

    const langWrap = document.createElement('div');
    langWrap.style.cssText = 'display:inline-flex; gap:4px; background:#f1f5f9; padding:4px; border-radius:999px;';

    ['es', 'en'].forEach((code) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = code === 'es' ? 'Leer en Español' : 'Read in English';
      const isActive = readerLang === code;
      btn.style.cssText = `padding:0.35rem 0.85rem; border-radius:999px; border:none; font-size:0.78rem; font-weight:700; cursor:pointer; background:${isActive ? '#00a896' : 'transparent'}; color:${isActive ? '#ffffff' : '#334155'};`;
      btn.addEventListener('click', () => {
        readerLang = code;
        renderModalContent(article);
      });
      langWrap.appendChild(btn);
    });

    topBar.append(badge, langWrap);

    const h2 = document.createElement('h2');
    h2.id = 'ed-modal-title';
    h2.style.cssText = 'margin:0.35rem 0 0.65rem; font-size:1.42rem; color:#0f172a; line-height:1.3;';
    h2.textContent = titleText;

    const meta = document.createElement('p');
    meta.style.cssText = 'font-size:0.84rem; color:#475569; margin:0 0 1.1rem;';
    meta.textContent = `${readerLang === 'en' ? 'Authors' : 'Autores'}: ${article.authors || 'KolyMedical Editorial'} · ${article.reference_citation || ''}`;

    const img = document.createElement('img');
    img.src = article.image || 'editorial-regenerativa.jpg';
    img.alt = article.topic || 'Publicación KolyMedical';
    img.style.cssText = 'width:100%; max-height:260px; object-fit:cover; border-radius:14px; margin-bottom:1.2rem;';

    const secSummaryTitle = document.createElement('h3');
    secSummaryTitle.style.cssText = 'font-size:1.05rem; color:#0f172a; margin:0 0 0.45rem;';
    secSummaryTitle.textContent = readerLang === 'en' ? 'Clinical Overview' : 'Síntesis Editorial';

    const secSummary = document.createElement('p');
    secSummary.style.cssText = 'font-size:0.95rem; line-height:1.68; color:#334155; margin:0 0 1.2rem; white-space:pre-line;';
    secSummary.textContent = unlocked ? fullBody : summaryText;

    modalBody.append(topBar, h2, meta, img, secSummaryTitle, secSummary);

    if (unlocked) {
      const secPointsTitle = document.createElement('h3');
      secPointsTitle.style.cssText = 'font-size:1.05rem; color:#0f172a; margin:0 0 0.45rem;';
      secPointsTitle.textContent = readerLang === 'en' ? 'Key Clinical Takeaways' : 'Puntos Clave para la Práctica Médica';

      const ul = document.createElement('ul');
      ul.style.cssText = 'margin:0 0 1.25rem; padding-left:1.25rem; color:#334155; line-height:1.65; font-size:0.93rem;';
      points.forEach((pt) => {
        const li = document.createElement('li');
        li.textContent = pt;
        ul.appendChild(li);
      });

      const adaptBox = document.createElement('div');
      adaptBox.style.cssText = 'background:#f0fdfa; border-left:4px solid #00a896; padding:0.9rem 1.05rem; border-radius:8px; margin-bottom:1.35rem; color:#115e59; font-size:0.92rem; line-height:1.55;';
      adaptBox.textContent = `${readerLang === 'en' ? 'KolyMedical Clinical Approach' : 'Adaptación Clínica KolyMedical'}: ${adaptation}`;

      const actions = document.createElement('div');
      actions.className = 'ed-no-print';
      actions.style.cssText = 'display:flex; flex-wrap:wrap; gap:0.75rem; padding-top:0.75rem; border-top:1px solid #e2e8f0;';

      const printBtn = document.createElement('button');
      printBtn.type = 'button';
      printBtn.className = 'btn btn-primary';
      printBtn.textContent = readerLang === 'en' ? 'Print / Save PDF' : 'Imprimir / Guardar PDF';
      printBtn.addEventListener('click', () => window.print());

      const demoBtn = document.createElement('a');
      demoBtn.href = `https://wa.me/51987346934?text=${encodeURIComponent(`Hola KolyMedical, leí el estudio "${titleText}" en su Editorial Científica y deseo información sobre sus sistemas médicos.`)}`;
      demoBtn.target = '_blank';
      demoBtn.rel = 'noopener noreferrer';
      demoBtn.className = 'btn btn-accent';
      demoBtn.textContent = readerLang === 'en' ? 'Request KolyMedical Systems Demo' : 'Solicitar Sistemas KolyMedical';

      actions.append(printBtn, demoBtn);
      modalBody.append(secPointsTitle, ul, adaptBox, actions);
    } else {
      const gateBox = document.createElement('div');
      gateBox.style.cssText = 'background:linear-gradient(135deg, #0d1d2f 0%, #16304b 100%); color:#f8fafc; border-radius:16px; padding:1.45rem; margin-top:0.5rem;';
      gateBox.innerHTML = `
        <div style="font-size:0.75rem; font-weight:800; letter-spacing:0.1em; text-transform:uppercase; color:#5eead4; margin-bottom:0.4rem;">
          ${readerLang === 'en' ? 'Full Article Locked · Medical Access' : 'Artículo Completo · Acceso para Médicos Suscritos'}
        </div>
        <h3 style="margin:0 0 0.45rem; font-size:1.15rem; color:#ffffff;">
          ${readerLang === 'en' ? 'Subscribe to unlock the complete study in English & Spanish' : 'Suscríbete al Boletín para desbloquear el artículo completo'}
        </h3>
        <p style="margin:0 0 1rem; font-size:0.9rem; color:#cbd5e1; line-height:1.55;">
          ${readerLang === 'en'
            ? 'Get full clinical protocols, key takeaways, PDF download, and weekly KolyMedical medical updates.'
            : 'Accede gratis al desarrollo completo en Español e Inglés, puntos clínicos clave, descarga en PDF y envío semanal de nuevos estudios.'}
        </p>
      `;

      const unlockBtn = document.createElement('a');
      unlockBtn.href = '#registro-medicos';
      unlockBtn.className = 'btn btn-accent';
      unlockBtn.textContent = readerLang === 'en' ? 'Subscribe Now to Unlock' : 'Suscribirme y Desbloquear Completo';
      unlockBtn.addEventListener('click', closeModal);
      gateBox.appendChild(unlockBtn);
      modalBody.appendChild(gateBox);
    }

    modal.hidden = false;
  }

  function renderArticles() {
    host.innerHTML = '';
    const unlocked = isSubscribed();
    const filtered = activeFilter === 'ALL'
      ? allArticles
      : allArticles.filter((a) => (a.category || '').toLowerCase() === activeFilter.toLowerCase());

    if (!filtered.length) {
      host.innerHTML = '<p style="color:#5A6B7C;">No hay publicaciones en esta categoría por el momento.</p>';
      return;
    }

    const grid = document.createElement('div');
    grid.style.cssText = 'display:grid; grid-template-columns:repeat(auto-fit, minmax(310px, 1fr)); gap:1.5rem;';

    filtered.forEach((item) => {
      const card = document.createElement('article');
      card.style.cssText = 'display:flex; flex-direction:column; gap:0.9rem; background:#ffffff; border:1px solid #E0E8EC; border-radius:18px; padding:1.35rem; box-shadow:0 16px 40px rgba(39,58,76,0.08);';

      const img = document.createElement('img');
      img.src = item.image || 'editorial-regenerativa.jpg';
      img.alt = item.topic || 'Editorial KolyMedical';
      img.style.cssText = 'width:100%; height:205px; object-fit:cover; border-radius:12px;';

      const body = document.createElement('div');
      body.style.cssText = 'display:flex; flex-direction:column; flex:1;';

      const kicker = document.createElement('span');
      kicker.className = 'bulletin-kicker';
      kicker.textContent = `${item.category || 'Editorial'} · ${item.published_label || ''}`;

      const h3 = document.createElement('h3');
      h3.style.cssText = 'margin:0.45rem 0; font-size:1.14rem; color:#273A4C; line-height:1.32;';
      h3.textContent = item.es?.title || item.title;

      const meta = document.createElement('p');
      meta.style.cssText = 'font-size:0.8rem; color:#5A6B7C; margin:0 0 0.6rem;';
      meta.textContent = `${item.journal || ''} (${item.year || ''}) · ${item.authors || ''}`;

      const sum = document.createElement('p');
      sum.style.cssText = 'font-size:0.88rem; color:#1E2E3D; line-height:1.55; margin:0 0 0.9rem;';
      sum.textContent = item.es?.summary || item.summary || '';

      const actions = document.createElement('div');
      actions.style.cssText = 'display:flex; flex-wrap:wrap; gap:0.55rem; margin-top:auto;';

      const readEsBtn = document.createElement('button');
      readEsBtn.type = 'button';
      readEsBtn.className = 'btn btn-primary';
      readEsBtn.textContent = unlocked ? 'Leer Completo (ES / EN)' : 'Vista Previa · Desbloquear';
      readEsBtn.addEventListener('click', () => {
        readerLang = 'es';
        renderModalContent(item);
      });

      const subBtn = document.createElement('a');
      subBtn.href = '#registro-medicos';
      subBtn.className = 'btn btn-secondary';
      subBtn.textContent = unlocked ? 'Suscrito ✓' : 'Suscribirse';

      actions.append(readEsBtn, subBtn);
      body.append(kicker, h3, meta, sum, actions);
      card.append(img, body);
      grid.appendChild(card);
    });

    host.appendChild(grid);
  }

  refreshEditorialUI = () => {
    renderArticles();
    if (currentModalArticle && modal && !modal.hidden) {
      renderModalContent(currentModalArticle);
    }
  };

  document.querySelectorAll('[data-ed-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeFilter = btn.dataset.edFilter || 'ALL';
      document.querySelectorAll('[data-ed-filter]').forEach((b) => b.classList.toggle('active', b === btn));
      renderArticles();
    });
  });

  try {
    const res = await fetch('data/boletin-weekly.json?v=' + Date.now(), { cache: 'no-store' });
    if (!res.ok) return;
    const data = await res.json();
    allArticles = Array.isArray(data?.articles) ? data.articles : [];
    renderArticles();
  } catch (err) {
    console.warn('[Editorial] No se pudo cargar el catálogo editorial:', err);
  }
})();
