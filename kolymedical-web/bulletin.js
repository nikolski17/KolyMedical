import { submitBulletinLead } from './bulletin-leads.mjs?v=20260830b1';

const SUPABASE_URL = 'https://tounxohlvyjcwcyeddlg.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRvdW54b2hsdnlqY3djeWVkZGxnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODM3OTMzNTAsImV4cCI6MjA5OTM2OTM1MH0.IZtNzjH7gF4fW27dGy1R6vy-uIEFV8iOwduXYRGY03M';
const client = window.supabase?.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });

document.querySelectorAll('.bulletin-interest-form').forEach((form) => {
  const status = form.querySelector('[data-form-status]');
  const success = form.querySelector('[data-form-success]');
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = form.querySelector('button[type="submit"]');
    const value = Object.fromEntries([...form.querySelectorAll('[data-field]')].map((field) => [field.dataset.field.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase()), field.type === 'checkbox' ? field.checked : field.value]));
    button.disabled = true;
    status.textContent = 'Guardando tus datos de forma segura…';
    try {
      if (!client) throw new Error('No hay conexión disponible.');
      const result = await submitBulletinLead(client, value);
      if (typeof window.fbq === 'function') window.fbq('track', 'Lead');
      status.textContent = result.alreadyRegistered ? 'Ya tenemos una solicitud activa con este correo.' : 'Datos recibidos. Un asesor de KolyMedical podrá contactarte.';
      success.hidden = false;
      const message = encodeURIComponent(`Hola KolyMedical, soy Dr(a). ${result.value.firstNames} ${result.value.lastNames}, colegiatura ${result.value.medicalLicense}. Dejé mis datos en el boletín y deseo información del Workshop Médico de Terapia Celular.`);
      success.querySelector('[data-live-advisor]').href = `https://wa.me/51987346934?text=${message}`;
      form.querySelector('fieldset').disabled = true;
    } catch (error) {
      status.textContent = error.message || 'No se pudo enviar la información.';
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

// Cargar artículo científico semanal generado por scripts/weekly_boletin_bot.mjs
(async function loadWeeklyPaper() {
  const host = document.getElementById('weekly-science-card');
  if (!host) return;
  try {
    const res = await fetch('data/boletin-weekly.json?v=' + Date.now(), { cache: 'no-store' });
    if (!res.ok) return;
    const item = await res.json();
    if (!item || !item.title) return;

    const card = document.createElement('div');
    card.style.cssText = 'display:grid; grid-template-columns:repeat(auto-fit, minmax(260px, 1fr)); gap:1.5rem; align-items:center; background:#ffffff; border:1px solid #E0E8EC; border-radius:18px; padding:1.5rem; box-shadow:0 16px 40px rgba(39,58,76,0.08);';

    const img = document.createElement('img');
    img.src = item.image || 'img/tratamiento_celulas_madre.jpg';
    img.alt = item.topic || 'Investigación KolyMedical';
    img.style.cssText = 'width:100%; height:240px; object-fit:cover; border-radius:12px;';

    const body = document.createElement('div');
    const kicker = document.createElement('span');
    kicker.className = 'bulletin-kicker';
    kicker.textContent = `Artículo Científico Semanal · ${item.topic || 'Medicina Regenerativa'}`;

    const h2 = document.createElement('h2');
    h2.style.cssText = 'margin:0.5rem 0; font-size:1.35rem; color:#273A4C; line-height:1.3;';
    h2.textContent = item.title;

    const meta = document.createElement('p');
    meta.style.cssText = 'font-size:0.82rem; color:#5A6B7C; margin:0 0 0.75rem;';
    meta.textContent = `${item.journal || ''} (${item.year || ''}) · ${item.authors || ''}`;

    const sum = document.createElement('p');
    sum.style.cssText = 'font-size:0.92rem; color:#1E2E3D; line-height:1.55; margin:0 0 1rem;';
    sum.textContent = item.summary || '';

    const actions = document.createElement('div');
    actions.style.cssText = 'display:flex; flex-wrap:wrap; gap:0.65rem;';

    if (item.doi && /^https?:\/\//i.test(item.doi)) {
      const doiBtn = document.createElement('a');
      doiBtn.href = item.doi;
      doiBtn.target = '_blank';
      doiBtn.rel = 'noopener noreferrer';
      doiBtn.className = 'btn btn-primary';
      doiBtn.textContent = 'Ver publicación (DOI)';
      actions.appendChild(doiBtn);
    }

    if (item.scihub_ref && /^https?:\/\//i.test(item.scihub_ref)) {
      const sciBtn = document.createElement('a');
      sciBtn.href = item.scihub_ref;
      sciBtn.target = '_blank';
      sciBtn.rel = 'noopener noreferrer';
      sciBtn.className = 'btn btn-secondary';
      sciBtn.textContent = 'Referencia Sci-Hub (DOI)';
      actions.appendChild(sciBtn);
    }

    body.append(kicker, h2, meta, sum, actions);
    card.append(img, body);
    host.appendChild(card);
  } catch (err) {
    console.warn('[Boletin] No se pudo cargar el artículo semanal:', err);
  }
})();
