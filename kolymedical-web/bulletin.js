import { submitBulletinLead } from './bulletin-leads.mjs?v=20260830b1';

const SUPABASE_URL = 'https://tounxohlvyjcwcyeddlg.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRvdW54b2hsdnlqY3djeWVkZGxnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODM3OTMzNTAsImV4cCI6MjA5OTM2OTM1MH0.IZtNzjH7gF4fW27dGy1R6vy-uIEFV8iOwduXYRGY03M';
const client = window.supabase?.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });

const FALLBACK_IMAGES = {
  'Medicina Regenerativa': 'editorial-regenerativa.jpg',
  'Oncología e Inmunoterapia': 'editorial-oncologia.jpg',
  'Hepatología y Cirrosis': 'editorial-hepatologia.jpg',
  'Hematología Clínica': 'editorial-hematologia.jpg'
};

function resolveArticleImage(item) {
  return item?.image || FALLBACK_IMAGES[item?.category] || 'editorial-regenerativa.jpg';
}

// 1. Formulario simple de suscripción semanal (3 datos + opcional)
document.querySelectorAll('.bulletin-interest-form').forEach((form) => {
  const status = form.querySelector('[data-form-status]');
  const success = form.querySelector('[data-form-success]');
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = form.querySelector('button[type="submit"]');
    const raw = Object.fromEntries([...form.querySelectorAll('[data-field]')].map((field) => [
      field.dataset.field.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase()),
      field.type === 'checkbox' ? field.checked : field.value
    ]));

    // Adaptar nombre completo simple a firstNames + lastNames para bulletin_medical_leads
    const fullName = String(raw.fullName || '').trim();
    const parts = fullName.split(/\s+/).filter(Boolean);
    const firstNames = raw.firstNames || (parts[0] || '');
    const lastNames = raw.lastNames || (parts.slice(1).join(' ') || 'Médico');
    const medicalLicense = String(raw.medicalLicense || '').trim() || 'MED-PE';

    const payload = {
      firstNames,
      lastNames,
      medicalLicense,
      specialty: raw.specialty || '',
      phone: raw.phone || '',
      email: raw.email || '',
      consent: raw.consent === true,
      website: raw.website || ''
    };

    button.disabled = true;
    status.classList.remove('is-error');
    status.textContent = 'Registrando tu suscripción gratuita…';
    try {
      if (!client) throw new Error('No hay conexión disponible.');
      const result = await submitBulletinLead(client, payload);
      if (typeof window.fbq === 'function') window.fbq('track', 'Lead');
      status.textContent = result.alreadyRegistered
        ? 'Ya estabas suscrito con este correo. Te seguiremos enviando los estudios semanales.'
        : '¡Listo! Suscripción confirmada. Recibirás 2 estudios nuevos cada semana.';
      success.hidden = false;
      const message = encodeURIComponent(
        `Hola KolyMedical, soy ${result.value.firstNames} ${result.value.lastNames}. Me suscribí a la Editorial Científica y deseo información sobre los sistemas médicos KolyMedical.`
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

// 2. Biblioteca Editorial Abierta (Opción A: 100% gratis y completa en Español o Inglés)
(async function initEditorialCatalog() {
  const host = document.getElementById('weekly-science-card');
  const modal = document.getElementById('editorial-reader-modal');
  const modalBody = document.getElementById('ed-modal-body');
  const modalClose = document.getElementById('ed-modal-close');
  if (!host) return;

  let allArticles = [];
  let activeFilter = 'ALL';
  let readerLang = 'es';

  function closeModal() {
    if (modal) modal.hidden = true;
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
    const langBlock = (readerLang === 'en' ? article.en : article.es) || {};
    const titleText = langBlock.title || article.title;
    const fullBody = langBlock.full_body || langBlock.summary || article.summary || '';
    const points = langBlock.clinical_points || article.clinical_points || [];
    const adaptation = langBlock.kolymedical_adaptation || article.kolymedical_adaptation || '';

    modalBody.innerHTML = '';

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
    h2.style.cssText = 'margin:0.35rem 0 0.65rem; padding-right:2.75rem; font-size:1.42rem; color:#0f172a; line-height:1.3;';
    h2.textContent = titleText;

    const meta = document.createElement('p');
    meta.style.cssText = 'font-size:0.84rem; color:#475569; margin:0 0 1.1rem;';
    meta.textContent = `${readerLang === 'en' ? 'Authors' : 'Autores'}: ${article.authors || 'KolyMedical Editorial'} · ${article.reference_citation || ''}`;

    const img = document.createElement('img');
    img.src = resolveArticleImage(article);
    img.alt = article.topic || 'Publicación KolyMedical';
    img.onerror = () => { img.onerror = null; img.src = 'editorial-regenerativa.jpg'; };
    img.style.cssText = 'width:100%; max-height:270px; object-fit:cover; border-radius:14px; margin-bottom:1.25rem;';

    const sections = Array.isArray(langBlock.sections) && langBlock.sections.length
      ? langBlock.sections
      : [{
          heading: readerLang === 'en' ? 'Full Scientific Article & Overview' : 'Desarrollo del Artículo Científico',
          body: fullBody
        }];

    const sectionsFragment = document.createDocumentFragment();
    sections.forEach((sec) => {
      const sh = document.createElement('h3');
      sh.style.cssText = 'font-size:1.08rem; color:#0f172a; margin:1.15rem 0 0.45rem; border-bottom:1px solid #e2e8f0; padding-bottom:0.3rem;';
      sh.textContent = sec.heading;

      const sp = document.createElement('p');
      sp.style.cssText = 'font-size:0.95rem; line-height:1.72; color:#334155; margin:0 0 0.9rem; white-space:pre-line;';
      sp.textContent = sec.body;

      sectionsFragment.append(sh, sp);
    });

    const secPointsTitle = document.createElement('h3');
    secPointsTitle.style.cssText = 'font-size:1.06rem; color:#0f172a; margin:0 0 0.45rem;';
    secPointsTitle.textContent = readerLang === 'en' ? 'Key Clinical Takeaways' : 'Puntos Clave para la Práctica Médica';

    const ul = document.createElement('ul');
    ul.style.cssText = 'margin:0 0 1.25rem; padding-left:1.25rem; color:#334155; line-height:1.65; font-size:0.93rem;';
    points.forEach((pt) => {
      const li = document.createElement('li');
      li.textContent = pt;
      ul.appendChild(li);
    });

    const adaptBox = document.createElement('div');
    adaptBox.style.cssText = 'background:#f0fdfa; border-left:4px solid #00a896; padding:0.95rem 1.1rem; border-radius:8px; margin-bottom:1.35rem; color:#115e59; font-size:0.92rem; line-height:1.55;';
    adaptBox.textContent = `${readerLang === 'en' ? 'KolyMedical Clinical Approach' : 'Adaptación Clínica KolyMedical'}: ${adaptation}`;

    const actions = document.createElement('div');
    actions.className = 'ed-no-print';
    actions.style.cssText = 'display:flex; flex-wrap:wrap; gap:0.75rem; padding-top:0.85rem; border-top:1px solid #e2e8f0;';

    const printBtn = document.createElement('button');
    printBtn.type = 'button';
    printBtn.className = 'btn btn-primary';
    printBtn.textContent = readerLang === 'en' ? 'Print / Save PDF' : 'Imprimir / Guardar PDF';
    printBtn.addEventListener('click', () => window.print());

    const subBtn = document.createElement('a');
    subBtn.href = '#registro-medicos';
    subBtn.className = 'btn btn-accent';
    subBtn.textContent = readerLang === 'en' ? 'Subscribe to Weekly Studies (Free)' : 'Recibir 2 Estudios Semanales (Gratis)';
    subBtn.addEventListener('click', closeModal);

    const demoBtn = document.createElement('a');
    demoBtn.href = `https://wa.me/51987346934?text=${encodeURIComponent(`Hola KolyMedical, leí el estudio "${titleText}" en su Editorial Científica y deseo información sobre sus sistemas médicos.`)}`;
    demoBtn.target = '_blank';
    demoBtn.rel = 'noopener noreferrer';
    demoBtn.className = 'btn btn-secondary';
    demoBtn.textContent = readerLang === 'en' ? 'KolyMedical Systems Demo' : 'Consultar Sistemas KolyMedical';

    actions.append(printBtn, subBtn, demoBtn);
    modalBody.append(topBar, h2, meta, img, sectionsFragment, secPointsTitle, ul, adaptBox, actions);
    modal.hidden = false;
  }

  function renderArticles() {
    host.innerHTML = '';
    const filtered = activeFilter === 'ALL'
      ? allArticles
      : allArticles.filter((a) => (a.category || '').toLowerCase() === activeFilter.toLowerCase());

    if (!filtered.length) {
      host.innerHTML = '<p style="color:#5A6B7C;">No hay publicaciones en esta categoría por el momento.</p>';
      return;
    }

    const grid = document.createElement('div');
    grid.style.cssText = 'display:grid; grid-template-columns:repeat(auto-fit, minmax(300px, 1fr)); gap:1.5rem;';

    filtered.forEach((item) => {
      const card = document.createElement('article');
      card.className = 'ed-article-card';

      const img = document.createElement('img');
      img.src = resolveArticleImage(item);
      img.alt = item.topic || 'Editorial KolyMedical';
      img.onerror = () => { img.onerror = null; img.src = 'editorial-regenerativa.jpg'; };
      img.style.cssText = 'width:100%; height:205px; object-fit:cover; border-radius:12px;';

      const body = document.createElement('div');
      body.style.cssText = 'display:flex; flex-direction:column; flex:1;';

      const kicker = document.createElement('span');
      kicker.className = 'bulletin-kicker';
      kicker.textContent = `${item.category || 'Editorial'} · ${item.published_label || ''}`;

      const h3 = document.createElement('h3');
      h3.style.cssText = 'margin:0.45rem 0; font-size:1.12rem; color:#0f172a; line-height:1.34;';
      h3.textContent = item.es?.title || item.title;

      const meta = document.createElement('p');
      meta.style.cssText = 'font-size:0.79rem; color:#64748b; margin:0 0 0.6rem;';
      meta.textContent = `${item.journal || ''} (${item.year || ''}) · ${item.authors || ''}`;

      const sum = document.createElement('p');
      sum.style.cssText = 'font-size:0.88rem; color:#334155; line-height:1.58; margin:0 0 1rem;';
      sum.textContent = item.es?.summary || item.summary || '';

      const actions = document.createElement('div');
      actions.style.cssText = 'display:flex; flex-wrap:wrap; gap:0.55rem; margin-top:auto;';

      const readEsBtn = document.createElement('button');
      readEsBtn.type = 'button';
      readEsBtn.className = 'btn btn-primary';
      readEsBtn.textContent = 'Leer Completo (ES / EN)';
      readEsBtn.addEventListener('click', () => {
        readerLang = 'es';
        renderModalContent(item);
      });

      const subBtn = document.createElement('a');
      subBtn.href = '#registro-medicos';
      subBtn.className = 'btn btn-secondary';
      subBtn.textContent = 'Suscribirse Gratis';

      actions.append(readEsBtn, subBtn);
      body.append(kicker, h3, meta, sum, actions);
      card.append(img, body);
      grid.appendChild(card);
    });

    host.appendChild(grid);
  }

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
