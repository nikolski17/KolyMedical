(() => {
  'use strict';

  // Iconos Lucide
  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }

  // Canvas ECG & pulso de telemetría médica en el Hero
  const canvas = document.getElementById('amb-canvas');
  if (canvas) {
    const ctx = canvas.getContext('2d');
    let w = 0;
    let h = 0;
    let t = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const ecgSample = (phase) => {
      const p = phase % 1;
      if (p > 0.10 && p < 0.18) return -Math.sin((p - 0.10) / 0.08 * Math.PI) * 10;
      if (p > 0.22 && p < 0.25) return 8;
      if (p >= 0.25 && p < 0.29) return -58 * Math.sin((p - 0.25) / 0.04 * Math.PI);
      if (p >= 0.29 && p < 0.33) return 18 * Math.sin((p - 0.29) / 0.04 * Math.PI);
      if (p > 0.42 && p < 0.56) return -Math.sin((p - 0.42) / 0.14 * Math.PI) * 16;
      return 0;
    };

    const draw = () => {
      t += 0.008;
      ctx.clearRect(0, 0, w, h);

      // Cuadrícula clínica sutil
      ctx.strokeStyle = 'rgba(0, 194, 168, 0.045)';
      ctx.lineWidth = 1;
      const step = 48;
      for (let x = 0; x < w; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y < h; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      // Onda ECG continua de telemetría
      const baseY = h * 0.78;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 3) {
        const phase = x / 280 - t * 0.65 + 100;
        const y = baseY + ecgSample(phase);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = 'rgba(0, 194, 168, 0.28)';
      ctx.lineWidth = 2;
      ctx.stroke();

      requestAnimationFrame(draw);
    };
    requestAnimationFrame(draw);
  }

  // Acordeón FAQ
  document.querySelectorAll('.amb-faq-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.amb-faq-item');
      if (item) item.classList.toggle('open');
    });
  });

  // Formulario rápido de despacho hacia WhatsApp
  const form = document.getElementById('amb-dispatch-form');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const msg = [
        'Hola KolyMedical Ambulancias Lima, solicito unidad:',
        `• Paciente / Contacto: ${fd.get('name') || ''}`,
        `• Teléfono: ${fd.get('phone') || ''}`,
        `• Tipo de Ambulancia: ${fd.get('unit_type') || 'Por evaluar'}`,
        `• Distrito de Origen: ${fd.get('origin') || ''}`,
        `• Destino / Clínica: ${fd.get('destination') || 'Por confirmar'}`
      ].join('\n');
      window.open(`https://wa.me/51987346934?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
    });
  }
})();
