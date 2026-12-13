(() => {
  // 1. Motor WebGL2 3D Raymarching de Glóbulos Rojos (Eritrocitos Bicóncavos con Subsurface Scattering y Onda de Renovación)
  function initWebGL3DRbc(canvasId, isBlurredBg = false) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return null;

    const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
    if (!gl) return null;

    const vertSrc = `#version 300 es
      in vec2 aPos;
      void main() {
        gl_Position = vec4(aPos, 0.0, 1.0);
      }
    `;

    const fragSrc = `#version 300 es
      precision highp float;
      uniform vec2 uRes;
      uniform float uTime;
      uniform float uBlur;
      out vec4 outCol;

      mat2 rot(float a) {
        float c = cos(a), s = sin(a);
        return mat2(c, -s, s, c);
      }

      float smin(float a, float b, float k) {
        float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
        return mix(b, a, h) - k * h * (1.0 - h);
      }

      // SDF anatómico suave de un eritrocito bicóncavo 3D (torus + membrana central delgada con smin)
      float sdRBC(vec3 p, float R) {
        float rad = length(p.xz);
        // Anillo periférico grueso del eritrocito
        float dTorus = length(vec2(rad - 0.58 * R, p.y)) - 0.255 * R;
        // Membrana central bicóncava delgada
        float dCenter = length(vec2(max(rad - 0.52 * R, 0.0), p.y)) - 0.058 * R;
        return smin(dTorus, dCenter, 0.13 * R);
      }

      // Escena 3D: 1 eritrocito protagonista grande a la derecha + eritrocitos secundarios en profundidad
      vec2 mapScene(vec3 p) {
        // Glóbulo rojo protagonista (lado derecho del Hero, inclinado 3/4 para mostrar la concavidad central)
        vec3 p0 = p - vec3(1.02, 0.04 + sin(uTime * 0.7) * 0.09, 0.25);
        p0.xy *= rot(-0.38 + sin(uTime * 0.42) * 0.10);
        p0.yz *= rot(0.78 + sin(uTime * 0.35) * 0.18);
        p0.xz *= rot(uTime * 0.16);
        float d0 = sdRBC(p0, 0.84);
        float id = 0.0;

        // Eritrocito secundario superior izquierdo/fondo
        vec3 p1 = p - vec3(-1.85 + sin(uTime * 0.3) * 0.15, 1.25 + cos(uTime * 0.4) * 0.12, 2.3);
        p1.xy *= rot(-0.7 + uTime * 0.22);
        p1.yz *= rot(0.9 + uTime * 0.3);
        float d1 = sdRBC(p1, 0.72);
        if (d1 < d0) { d0 = d1; id = 1.0; }

        // Eritrocito secundario inferior
        vec3 p2 = p - vec3(-0.35 + cos(uTime * 0.35) * 0.12, -1.45 + sin(uTime * 0.5) * 0.1, 1.8);
        p2.xy *= rot(1.1 - uTime * 0.2);
        p2.xz *= rot(0.6 + uTime * 0.28);
        float d2 = sdRBC(p2, 0.58);
        if (d2 < d0) { d0 = d2; id = 2.0; }

        // Eritrocito lejano derecha arriba
        vec3 p3 = p - vec3(2.4, 1.55 + sin(uTime * 0.4) * 0.15, 3.2);
        p3.yz *= rot(0.4 + uTime * 0.35);
        p3.xy *= rot(-0.5);
        float d3 = sdRBC(p3, 0.85);
        if (d3 < d0) { d0 = d3; id = 3.0; }

        // Eritrocito lejano abajo derecha
        vec3 p4 = p - vec3(2.1, -1.65 + cos(uTime * 0.45) * 0.12, 2.8);
        p4.xz *= rot(0.8 - uTime * 0.25);
        p4.xy *= rot(0.7);
        float d4 = sdRBC(p4, 0.65);
        if (d4 < d0) { d0 = d4; id = 4.0; }

        return vec2(d0, id);
      }

      vec3 calcNormal(vec3 p) {
        vec2 e = vec2(0.0025, 0.0);
        return normalize(vec3(
          mapScene(p + e.xyy).x - mapScene(p - e.xyy).x,
          mapScene(p + e.yxy).x - mapScene(p - e.yxy).x,
          mapScene(p + e.yyx).x - mapScene(p - e.yyx).x
        ));
      }

      void main() {
        vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / min(uRes.x, uRes.y);
        vec3 ro = vec3(0.0, 0.0, -4.2);
        vec3 rd = normalize(vec3(uv, 1.45));

        // Fondo plasma volumétrico profundo
        vec3 bg = mix(vec3(0.035, 0.006, 0.014), vec3(0.14, 0.015, 0.038), smoothstep(-0.8, 0.9, uv.x - uv.y * 0.3));
        // Halo atmosférico detrás del glóbulo protagonista
        float halo = exp(-length(uv - vec2(0.42, -0.02)) * 2.1);
        bg += vec3(0.32, 0.03, 0.07) * halo * 0.75;

        // Torrente sanguíneo con filamentos helicoidales bio-regenerativos (esencia ADN en el plasma)
        float streamX = uv.x * 2.2 - uTime * 0.45;
        float helixA = 0.22 * sin(streamX * 1.85 + 0.4) - 0.08 * uv.x;
        float helixB = -0.22 * sin(streamX * 1.85 + 0.4) - 0.08 * uv.x;
        float dStreamA = abs(uv.y - helixA);
        float dStreamB = abs(uv.y - helixB);
        float strandGlowA = exp(-dStreamA * 22.0) * (0.45 + 0.55 * sin(streamX * 3.5 - uTime * 1.2));
        float strandGlowB = exp(-dStreamB * 22.0) * (0.45 + 0.55 * cos(streamX * 3.5 - uTime * 1.2));
        // Puentes luminosos sutiles entre filamentos (efecto reconstrucción celular)
        float bridgeMask = smoothstep(0.92, 0.99, cos(streamX * 7.4)) * smoothstep(0.26, 0.02, abs(uv.y + 0.08 * uv.x));
        bg += vec3(0.88, 0.16, 0.30) * max(strandGlowA, 0.0) * 0.24;
        bg += vec3(1.00, 0.45, 0.42) * max(strandGlowB, 0.0) * 0.18;
        bg += vec3(1.00, 0.70, 0.60) * bridgeMask * 0.14;

        // Micro-partículas celulares luminosas fluyendo en el torrente sanguíneo
        for (int i = 0; i < 18; i++) {
          float fi = float(i);
          float px = fract(sin(fi * 12.9898) * 43758.5453 + uTime * (0.032 + fi * 0.0025)) * 2.6 - 1.3;
          float py = 0.24 * sin(px * 3.2 - uTime * 0.65 + fi) + (fract(cos(fi * 78.233) * 19341.123) - 0.5) * 0.55;
          float dP = length(uv - vec2(px, py));
          float pulseP = 0.6 + 0.4 * sin(uTime * 2.5 + fi);
          bg += vec3(1.0, 0.38, 0.46) * smoothstep(0.024, 0.0, dP) * 0.42 * pulseP;
        }

        float t = 0.0;
        float hitId = -1.0;
        for (int i = 0; i < 88; i++) {
          vec3 p = ro + rd * t;
          vec2 res = mapScene(p);
          if (res.x < 0.002) {
            hitId = res.y;
            break;
          }
          if (t > 10.0) break;
          t += res.x * 0.65;
        }

        vec3 col = bg;
        if (hitId >= 0.0) {
          vec3 p = ro + rd * t;
          vec3 n = calcNormal(p);
          vec3 v = -rd;

          // Iluminación principal + contra-luz cálida biomédica
          vec3 l1 = normalize(vec3(-0.6, 0.8, -0.7));
          vec3 l2 = normalize(vec3(0.8, -0.4, 0.5));

          float diff = max(dot(n, l1), 0.0);
          float rim = pow(1.0 - max(dot(n, v), 0.0), 3.0);
          vec3 h1 = normalize(l1 + v);
          float spec = pow(max(dot(n, h1), 0.0), 42.0);

          // Subsurface Scattering (luz atravesando el centro delgado del eritrocito)
          float sss = pow(max(0.0, dot(v, -l1) * 0.5 + 0.5), 2.0) * 0.85;
          float thicknessCue = clamp(mapScene(p - n * 0.14).x * 6.0, 0.20, 1.0);
          float centerGlow = exp(-dot(p.xy - vec2(1.02, 0.04), p.xy - vec2(1.02, 0.04)) * 2.2);

          // Efecto de "Glóbulo Rojo Renovándose": onda bio-regenerativa luminosa + filamento de reconstrucción
          float wavePos = sin(p.x * 3.4 - uTime * 1.75 + p.y * 2.2);
          float renewalBand = smoothstep(0.48, 0.96, wavePos);
          float microFilament = smoothstep(0.86, 0.99, sin(p.x * 16.0 + p.y * 14.0 - uTime * 2.4)) * renewalBand;
          float membranePulse = 0.5 + 0.5 * sin(uTime * 2.2 + length(p) * 3.6);

          vec3 baseBlood = mix(vec3(0.22, 0.012, 0.038), vec3(0.78, 0.068, 0.155), diff);
          vec3 sssCol = vec3(1.0, 0.22, 0.32) * sss * thicknessCue;
          vec3 coreCol = vec3(1.0, 0.42, 0.48) * centerGlow * 0.36 * (0.82 + 0.18 * membranePulse);
          vec3 rimCol = vec3(1.0, 0.48, 0.58) * rim * 1.15;
          vec3 renewCol = vec3(1.0, 0.72, 0.52) * renewalBand * (0.35 + 0.55 * rim) * (0.8 + 0.2 * membranePulse);
          vec3 filamentCol = vec3(1.0, 0.86, 0.74) * microFilament * 0.42;
          vec3 specCol = vec3(1.0, 0.90, 0.92) * spec * 0.52;

          col = baseBlood + sssCol + coreCol + rimCol + renewCol + filamentCol + specCol;

          // Niebla atmosférica por profundidad (eritrocitos lejanos se funden con el plasma)
          float fog = smoothstep(3.0, 8.8, t);
          col = mix(col, bg, fog * (uBlur > 0.5 ? 0.72 : 0.55));
        }

        // Vignette cinematográfica sutil
        col *= 1.0 - 0.22 * dot(uv, uv);
        outCol = vec4(pow(max(col, 0.0), vec3(0.92)), 1.0);
      }
    `;

    function compile(type, src) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        console.warn('[RBC WebGL]', gl.getShaderInfoLog(s));
        return null;
      }
      return s;
    }

    const vs = compile(gl.VERTEX_SHADER, vertSrc);
    const fs = compile(gl.FRAGMENT_SHADER, fragSrc);
    if (!vs || !fs) return null;

    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const locPos = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(locPos);
    gl.vertexAttribPointer(locPos, 2, gl.FLOAT, false, 0, 0);

    const locRes = gl.getUniformLocation(prog, 'uRes');
    const locTime = gl.getUniformLocation(prog, 'uTime');
    const locBlur = gl.getUniformLocation(prog, 'uBlur');

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let running = !isBlurredBg;
    let raf = 0;
    const tStart = performance.now();

    function resize() {
      const rect = canvas.parentElement.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, isBlurredBg ? 0.75 : 1.35);
      canvas.width = Math.max(2, Math.floor(rect.width * dpr));
      canvas.height = Math.max(2, Math.floor(rect.height * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    }

    function render() {
      const elapsed = reduced ? 1.5 : (performance.now() - tStart) * 0.001;
      gl.useProgram(prog);
      gl.uniform2f(locRes, canvas.width, canvas.height);
      gl.uniform1f(locTime, elapsed);
      gl.uniform1f(locBlur, isBlurredBg ? 1.0 : 0.0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (running && !reduced) {
        raf = requestAnimationFrame(render);
      }
    }

    resize();
    window.addEventListener('resize', resize, { passive: true });
    if (running) render();

    return {
      start() {
        if (running) return;
        running = true;
        render();
      },
      stop() {
        running = false;
        if (raf) cancelAnimationFrame(raf);
      }
    };
  }

  initWebGL3DRbc('rbc-canvas', false);
  const contactRbc = initWebGL3DRbc('rbc-contact-canvas', true);

  if (contactRbc && 'IntersectionObserver' in window) {
    const contactEl = document.getElementById('rbc-contact-canvas');
    if (contactEl) {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((e) => (e.isIntersecting ? contactRbc.start() : contactRbc.stop()));
        },
        { rootMargin: '240px 0px' }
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

  // 7. En Centro Hematológico: mostrar SOLO Hematología al reservar y preseleccionarla
  function filterOnlyHematology() {
    const svc = document.getElementById('booking-service');
    if (!svc) return;
    const opts = [...svc.options];
    const hemaOpts = opts.filter((o) => /hematolog/i.test(o.textContent || o.value));
    if (hemaOpts.length) {
      svc.innerHTML = '';
      hemaOpts.forEach((o) => svc.appendChild(o));
      svc.value = hemaOpts[0].value;
      svc.dispatchEvent(new Event('change'));
    }
  }

  if (typeof window.populateBookingServices === 'function') {
    const origPopulate = window.populateBookingServices;
    window.populateBookingServices = function () {
      origPopulate.apply(this, arguments);
      filterOnlyHematology();
    };
  }
  filterOnlyHematology();

  document.querySelectorAll('.open-booking-modal').forEach((btn) => {
    btn.addEventListener('click', () => {
      setTimeout(filterOnlyHematology, 60);
    });
  });

  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
})();
