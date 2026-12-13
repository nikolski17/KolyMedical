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
      const message = encodeURIComponent(`Hola KolyMedical, soy Dr(a). ${result.value.firstNames} ${result.value.lastNames}, colegiatura ${result.value.medicalLicense}. Me suscribí al Boletín Médico para recibir los estudios semanales y conocer los sistemas médicos KolyMedical.`);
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

// Cargar 2 artículos científicos semanales generados por scripts/weekly_boletin_bot.mjs
(async function loadWeeklyPaper() {
  const host = document.getElementById('weekly-science-card');
  if (!host) return;
  try {
    const res = await fetch('data/boletin-weekly.json?v=' + Date.now(), { cache: 'no-store' });
    if (!res.ok) return;
    const data = await res.json();
    const articles = Array.isArray(data?.articles) && data.articles.length ? data.articles : (data?.title ? [data] : []);
    if (!articles.length) return;

    const header = document.createElement('div');
    header.style.cssText = 'display:flex; flex-wrap:wrap; justify-content:space-between; align-items:flex-end; gap:1rem; margin-bottom:1.25rem;';
    header.innerHTML = `
      <div>
        <span class="bulletin-kicker">Actualización Científica Semanal · Semana ${data.week || ''}</span>
        <h2 style="margin:0.35rem 0 0; font-size:1.65rem; color:#273A4C;">Estudios Adaptados para Médicos KolyMedical</h2>
      </div>
      <a href="#registro-medicos" class="btn btn-accent">Suscribirse al Boletín</a>
    `;
    host.appendChild(header);

    const grid = document.createElement('div');
    grid.style.cssText = 'display:grid; grid-template-columns:repeat(auto-fit, minmax(300px, 1fr)); gap:1.5rem;';

    articles.forEach((item) => {
      const card = document.createElement('article');
      card.style.cssText = 'display:flex; flex-direction:column; gap:1rem; background:#ffffff; border:1px solid #E0E8EC; border-radius:18px; padding:1.35rem; box-shadow:0 16px 40px rgba(39,58,76,0.08);';

      const img = document.createElement('img');
      img.src = item.image || 'img/tratamiento_celulas_madre.jpg';
      img.alt = item.topic || 'Investigación KolyMedical';
      img.style.cssText = 'width:100%; height:200px; object-fit:cover; border-radius:12px;';

      const body = document.createElement('div');
      body.style.cssText = 'display:flex; flex-direction:column; flex:1;';

      const kicker = document.createElement('span');
      kicker.className = 'bulletin-kicker';
      kicker.textContent = item.topic || 'Medicina Regenerativa';

      const h3 = document.createElement('h3');
      h3.style.cssText = 'margin:0.45rem 0; font-size:1.18rem; color:#273A4C; line-height:1.3;';
      h3.textContent = item.title;

      const meta = document.createElement('p');
      meta.style.cssText = 'font-size:0.8rem; color:#5A6B7C; margin:0 0 0.65rem;';
      meta.textContent = `${item.journal || ''} (${item.year || ''}) · ${item.authors || ''}`;

      const sum = document.createElement('p');
      sum.style.cssText = 'font-size:0.88rem; color:#1E2E3D; line-height:1.55; margin:0 0 0.75rem;';
      sum.textContent = item.summary || '';

      const adapt = document.createElement('p');
      adapt.style.cssText = 'font-size:0.84rem; color:#0f766e; background:#f0fdfa; border-left:3px solid #00a896; padding:0.55rem 0.75rem; border-radius:6px; margin:0 0 1rem;';
      adapt.textContent = `Adaptación KolyMedical: ${item.kolymedical_adaptation || 'Aplicación clínica con seguimiento digital integrado.'}`;

      const actions = document.createElement('div');
      actions.style.cssText = 'display:flex; flex-wrap:wrap; gap:0.55rem; margin-top:auto;';

      if (item.doi && /^https?:\/\//i.test(item.doi)) {
        const doiBtn = document.createElement('a');
        doiBtn.href = item.doi;
        doiBtn.target = '_blank';
        doiBtn.rel = 'noopener noreferrer';
        doiBtn.className = 'btn btn-primary';
        doiBtn.textContent = 'Ver estudio (DOI)';
        actions.appendChild(doiBtn);
      }

      if (item.scihub_ref && /^https?:\/\//i.test(item.scihub_ref)) {
        const sciBtn = document.createElement('a');
        sciBtn.href = item.scihub_ref;
        sciBtn.target = '_blank';
        sciBtn.rel = 'noopener noreferrer';
        sciBtn.className = 'btn btn-secondary';
        sciBtn.textContent = 'Abrir en Sci-Hub';
        actions.appendChild(sciBtn);
      }

      body.append(kicker, h3, meta, sum, adapt, actions);
      card.append(img, body);
      grid.appendChild(card);
    });

    host.appendChild(grid);
  } catch (err) {
    console.warn('[Boletin] No se pudo cargar el artículo semanal:', err);
  }
})();
