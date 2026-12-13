import { submitBulletinLead } from './bulletin-leads.mjs?v=20260830b1';

const SUPABASE_URL = 'https://tounxohlvyjcwcyeddlg.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRvdW54b2hsdnlqY3djeWVkZGxnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODM3OTMzNTAsImV4cCI6MjA5OTM2OTM1MH0.IZtNzjH7gF4fW27dGy1R6vy-uIEFV8iOwduXYRGY03M';
const client = window.supabase?.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });

// 1. Formulario de Suscripción de Médicos + Contacto Comercial Sistemas KolyMedical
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
      if (typeof window.fbq === 'function') window.fbq('track', 'Lead');
      status.textContent = result.alreadyRegistered
        ? 'Ya estás suscrito con este correo. Nuestro equipo comercial te enviará las ediciones.'
        : 'Suscripción confirmada. Recibirás nuestros estudios semanales y contacto comercial de KolyMedical.';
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

// 2. Biblioteca Editorial KolyMedical + Lector Interno (100% dentro de la plataforma, sin enlaces a Sci-Hub)
(async function initEditorialCatalog() {
  const host = document.getElementById('weekly-science-card');
  const modal = document.getElementById('editorial-reader-modal');
  const modalBody = document.getElementById('ed-modal-body');
  const modalClose = document.getElementById('ed-modal-close');
  if (!host) return;

  let allArticles = [];
  let activeFilter = 'ALL';

  function closeModal() {
    if (modal) modal.hidden = true;
    document.body.style.overflow = '';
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

  function openReader(article) {
    if (!modal || !modalBody) return;
    modalBody.innerHTML = '';

    const badge = document.createElement('span');
    badge.className = 'bulletin-kicker';
    badge.textContent = `${article.category || 'Editorial KolyMedical'} · ${article.published_label || ''}`;

    const h2 = document.createElement('h2');
    h2.id = 'ed-modal-title';
    h2.style.cssText = 'margin:0.55rem 0 0.75rem; font-size:1.45rem; color:#0f172a; line-height:1.3;';
    h2.textContent = article.title;

    const meta = document.createElement('p');
    meta.style.cssText = 'font-size:0.85rem; color:#475569; margin:0 0 1.15rem;';
    meta.textContent = `Autores: ${article.authors || 'Equipo de Investigación'} · ${article.reference_citation || ''}`;

    const img = document.createElement('img');
    img.src = article.image || 'img/tratamiento_celulas_madre.jpg';
    img.alt = article.topic || 'Publicación KolyMedical';
    img.style.cssText = 'width:100%; max-height:260px; object-fit:cover; border-radius:14px; margin-bottom:1.25rem;';

    const secSummaryTitle = document.createElement('h3');
    secSummaryTitle.style.cssText = 'font-size:1.05rem; color:#0f172a; margin:0 0 0.45rem;';
    secSummaryTitle.textContent = 'Síntesis Científica';

    const secSummary = document.createElement('p');
    secSummary.style.cssText = 'font-size:0.95rem; line-height:1.68; color:#334155; margin:0 0 1.2rem;';
    secSummary.textContent = article.summary || '';

    const secPointsTitle = document.createElement('h3');
    secPointsTitle.style.cssText = 'font-size:1.05rem; color:#0f172a; margin:0 0 0.45rem;';
    secPointsTitle.textContent = 'Puntos Clave para la Práctica Médica';

    const ul = document.createElement('ul');
    ul.style.cssText = 'margin:0 0 1.25rem; padding-left:1.25rem; color:#334155; line-height:1.65; font-size:0.93rem;';
    (article.clinical_points || []).forEach((pt) => {
      const li = document.createElement('li');
      li.textContent = pt;
      ul.appendChild(li);
    });

    const adaptBox = document.createElement('div');
    adaptBox.style.cssText = 'background:#f0fdfa; border-left:4px solid #00a896; padding:0.9rem 1.05rem; border-radius:8px; margin-bottom:1.35rem; color:#115e59; font-size:0.92rem; line-height:1.55;';
    adaptBox.textContent = `Adaptación Clínica KolyMedical: ${article.kolymedical_adaptation || ''}`;

    const actions = document.createElement('div');
    actions.className = 'ed-no-print';
    actions.style.cssText = 'display:flex; flex-wrap:wrap; gap:0.75rem; padding-top:0.5rem; border-top:1px solid #e2e8f0;';

    const printBtn = document.createElement('button');
    printBtn.type = 'button';
    printBtn.className = 'btn btn-primary';
    printBtn.textContent = 'Imprimir / Guardar PDF';
    printBtn.addEventListener('click', () => window.print());

    const subBtn = document.createElement('a');
    subBtn.href = '#registro-medicos';
    subBtn.className = 'btn btn-accent';
    subBtn.textContent = 'Suscribirme para recibir estudios';
    subBtn.addEventListener('click', closeModal);

    const demoBtn = document.createElement('a');
    demoBtn.href = `https://wa.me/51987346934?text=${encodeURIComponent(`Hola KolyMedical, leí el estudio "${article.title}" en su Editorial Científica y deseo información sobre sus sistemas médicos.`)}`;
    demoBtn.target = '_blank';
    demoBtn.rel = 'noopener noreferrer';
    demoBtn.className = 'btn btn-secondary';
    demoBtn.textContent = 'Consultar Sistemas KolyMedical';

    actions.append(printBtn, subBtn, demoBtn);
    modalBody.append(badge, h2, meta, img, secSummaryTitle, secSummary, secPointsTitle, ul, adaptBox, actions);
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
    grid.style.cssText = 'display:grid; grid-template-columns:repeat(auto-fit, minmax(310px, 1fr)); gap:1.5rem;';

    filtered.forEach((item) => {
      const card = document.createElement('article');
      card.style.cssText = 'display:flex; flex-direction:column; gap:0.9rem; background:#ffffff; border:1px solid #E0E8EC; border-radius:18px; padding:1.35rem; box-shadow:0 16px 40px rgba(39,58,76,0.08);';

      const img = document.createElement('img');
      img.src = item.image || 'img/tratamiento_celulas_madre.jpg';
      img.alt = item.topic || 'Editorial KolyMedical';
      img.style.cssText = 'width:100%; height:200px; object-fit:cover; border-radius:12px;';

      const body = document.createElement('div');
      body.style.cssText = 'display:flex; flex-direction:column; flex:1;';

      const kicker = document.createElement('span');
      kicker.className = 'bulletin-kicker';
      kicker.textContent = `${item.category || 'Editorial'} · ${item.published_label || ''}`;

      const h3 = document.createElement('h3');
      h3.style.cssText = 'margin:0.45rem 0; font-size:1.15rem; color:#273A4C; line-height:1.32;';
      h3.textContent = item.title;

      const meta = document.createElement('p');
      meta.style.cssText = 'font-size:0.8rem; color:#5A6B7C; margin:0 0 0.6rem;';
      meta.textContent = `${item.journal || ''} (${item.year || ''}) · ${item.authors || ''}`;

      const sum = document.createElement('p');
      sum.style.cssText = 'font-size:0.88rem; color:#1E2E3D; line-height:1.55; margin:0 0 0.85rem;';
      sum.textContent = (item.summary || '').slice(0, 220) + ((item.summary || '').length > 220 ? '…' : '');

      const adapt = document.createElement('p');
      adapt.style.cssText = 'font-size:0.83rem; color:#0f766e; background:#f0fdfa; border-left:3px solid #00a896; padding:0.5rem 0.7rem; border-radius:6px; margin:0 0 1rem;';
      adapt.textContent = `Enfoque KolyMedical: ${item.kolymedical_adaptation || ''}`;

      const actions = document.createElement('div');
      actions.style.cssText = 'display:flex; flex-wrap:wrap; gap:0.55rem; margin-top:auto;';

      const readBtn = document.createElement('button');
      readBtn.type = 'button';
      readBtn.className = 'btn btn-primary';
      readBtn.textContent = 'Leer Artículo Completo';
      readBtn.addEventListener('click', () => openReader(item));

      const subBtn = document.createElement('a');
      subBtn.href = '#registro-medicos';
      subBtn.className = 'btn btn-secondary';
      subBtn.textContent = 'Suscribirse';

      actions.append(readBtn, subBtn);
      body.append(kicker, h3, meta, sum, adapt, actions);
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
