// scripts/weekly_boletin_bot.mjs
// Bot semanal de Editorial Científica KolyMedical
// Extrae 2 artículos científicos revisados por pares cada semana rotando entre 4 pilares clínicos:
// 1) Medicina Regenerativa & Células Madre
// 2) Oncología e Inmunoterapia Celular / Autoinmunoterapia
// 3) Hepatología, Cirrosis Hepática & Células Madre
// 4) Hematología Clínica (Anemias, Leucemias, Plaquetas)
// Los estructura en formato bilingüe (ES / EN) dentro de la plataforma KolyMedical (sin enlaces externos).

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_FILE = path.join(ROOT, 'data', 'boletin-weekly.json');

const PILLAR_TOPICS = [
  {
    category: 'Medicina Regenerativa',
    query: 'mesenchymal stem cells exosomes regenerative medicine clinical',
    label: 'Células Madre & Exosomas',
    mustMatch: /mesenchymal|stem cell|exosome|extracellular vesicle|regenerat/i,
    image: 'editorial-regenerativa.jpg',
    titleEsPrefix: 'Evidencia en Terapia Celular y Exosomas',
    summaryEs: 'Revisión científica sobre la seguridad biológica, modulación inmunológica y capacidad regenerativa de las células madre mesenquimales y sus vesículas extracelulares en protocolos clínicos modernos.',
    pointsEs: [
      'Evaluación de seguridad biológica y respuesta tisular en protocolos con células madre mesenquimales.',
      'Estandarización de dosis, pureza celular y criterios clínicos de selección del paciente.',
      'Seguimiento longitudinal de evolución clínica dentro de la historia médica electrónica.'
    ],
    pointsEn: [
      'Biological safety and tissue-repair assessment in mesenchymal stem cell clinical protocols.',
      'Standardized dosing, cellular purity, and patient selection criteria.',
      'Longitudinal clinical outcome tracking inside specialized electronic health records.'
    ],
    kolyFocusEs: 'Protocolos KolyMedical de medicina regenerativa con trazabilidad digital de dosis, evolución clínica y control post-procedimiento.',
    kolyFocusEn: 'KolyMedical regenerative medicine protocols featuring digital dose traceability, clinical progression, and post-procedure monitoring.'
  },
  {
    category: 'Oncología e Inmunoterapia',
    query: 'dendritic cell vaccine cancer immunotherapy clinical trial',
    label: 'Autoinmunoterapia & Inmunología Oncológica',
    mustMatch: /dendritic|immunotherapy|vaccine|tumor|cancer|oncolog/i,
    image: 'editorial-oncologia.jpg',
    titleEsPrefix: 'Avances en Inmunoterapia Celular Oncológica',
    summaryEs: 'Análisis clínico sobre vacunas de células dendríticas autólogas y autoinmunoterapia celular orientadas a reactivar la respuesta inmunitaria antitumoral y complementar esquemas oncológicos.',
    pointsEs: [
      'Presentación antigénica mediante células dendríticas activadas para potenciar respuesta linfocitaria T.',
      'Perfil de seguridad y tolerabilidad como terapia complementaria en tumores sólidos.',
      'Importancia del monitoreo inmunológico y registro de respuesta clínica.'
    ],
    pointsEn: [
      'Antigen presentation via activated dendritic cells to boost tumor-specific T-cell responses.',
      'Safety and tolerability profile as complementary therapy in solid tumors.',
      'Immunological monitoring and structured clinical response documentation.'
    ],
    kolyFocusEs: 'Soporte KolyMedical en inmunoterapia celular de autovacunas y seguimiento multidisciplinario del paciente oncológico.',
    kolyFocusEn: 'KolyMedical support in autologous cellular immunotherapy and multidisciplinary oncology follow-up.'
  },
  {
    category: 'Hepatología y Cirrosis',
    query: 'mesenchymal stem cells liver cirrhosis fibrosis therapy',
    label: 'Cirrosis Hepática & Terapia Celular',
    mustMatch: /cirrhosis|liver|hepatic|fibrosis|steatosis|hepatolog/i,
    image: 'editorial-hepatologia.jpg',
    titleEsPrefix: 'Terapia Celular y Diagnóstico en Cirrosis Hepática',
    summaryEs: 'Estudio clínico sobre el rol antifibrótico y regenerativo de las células madre mesenquimales en cirrosis hepática, junto con la evaluación no invasiva de rigidez hepática mediante elastografía.',
    pointsEs: [
      'Reducción de inflamación hepática y modulación de fibrosis mediante terapia celular mesenquimal.',
      'Monitoreo cuantitativo no invasivo de fibrosis y esteatosis (FibroScan / elastografía de transición).',
      'Control seriado de función hepática, albúmina, bilirrubina e índice MELD.'
    ],
    pointsEn: [
      'Reduction of hepatic inflammation and fibrosis modulation via mesenchymal stem cell therapy.',
      'Non-invasive quantitative monitoring of liver stiffness and steatosis (FibroScan / transient elastography).',
      'Serial tracking of liver function, albumin, bilirubin, and MELD score.'
    ],
    kolyFocusEs: 'Integración KolyMedical entre diagnóstico no invasivo FibroScan y protocolos regenerativos hepáticos.',
    kolyFocusEn: 'KolyMedical integration between non-invasive FibroScan elastography and hepatic regenerative protocols.'
  },
  {
    category: 'Hematología Clínica',
    query: 'primary immune thrombocytopenia ITP iron deficiency anemia hematology',
    label: 'Hematología · Anemias, Plaquetas y Médula Ósea',
    mustMatch: /thrombocytopenia|platelet|anemia|leukemia|hematolog|iron|ferritin/i,
    image: 'editorial-hematologia.jpg',
    titleEsPrefix: 'Actualización Clínica en Hematología',
    summaryEs: 'Guía hematológica contemporánea sobre diagnóstico diferencial de citopenias, trombocitopenia inmune (PTI), metabolismo del hierro y criterios oportunos de estudio de médula ósea.',
    pointsEs: [
      'Criterios diagnósticos y umbrales terapéuticos en trombocitopenia inmune (PTI) y anemias complejas.',
      'Interpretación de hemograma completo, frotis de sangre periférica, ferritina y reticulocitos.',
      'Seguimiento ambulatorio seguro y alertas tempranas ante recuentos críticos.'
    ],
    pointsEn: [
      'Diagnostic criteria and treatment thresholds in immune thrombocytopenia (ITP) and complex anemias.',
      'Interpretation of complete blood count, peripheral blood smear, ferritin, and reticulocytes.',
      'Safe outpatient follow-up and early clinical alerts for critical blood counts.'
    ],
    kolyFocusEs: 'Protocolos del Centro Hematológico del Perú (KolyMedical) para evaluación integral de anemias, plaquetas y médula ósea.',
    kolyFocusEn: 'Centro Hematológico del Perú (KolyMedical) protocols for comprehensive anemia, platelet, and bone marrow evaluation.'
  }
];

function reconstructAbstract(invertedIndex) {
  if (!invertedIndex || typeof invertedIndex !== 'object') return '';
  const words = [];
  for (const [word, positions] of Object.entries(invertedIndex)) {
    for (const pos of positions) {
      words[pos] = word;
    }
  }
  return words.filter(Boolean).join(' ');
}

function getIsoWeekNumber(date = new Date()) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
}

async function translateToSpanish(text) {
  const cleanText = String(text || '').trim();
  if (!cleanText) return '';
  try {
    const chunks = [];
    for (let i = 0; i < cleanText.length; i += 1400) {
      chunks.push(cleanText.slice(i, i + 1400));
    }
    const translated = [];
    for (const chunk of chunks) {
      const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=es&dt=t&q=${encodeURIComponent(chunk)}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Translate HTTP ${res.status}`);
      const json = await res.json();
      const segs = Array.isArray(json?.[0]) ? json[0].map((s) => s?.[0] || '').join('') : '';
      translated.push(segs || chunk);
    }
    return translated
      .join(' ')
      .replace(/\s+/g, ' ')
      .replace(/\bvehículos eléctricos\b/gi, 'vesículas extracelulares')
      .replace(/\bvehículo eléctrico\b/gi, 'vesícula extracelular')
      .trim();
  } catch (err) {
    console.warn('[BoletinBot] Fallback traducción:', err.message);
    return cleanText;
  }
}

async function fetchTopicArticle(topic, weekNum, excludeIds = new Set()) {
  const url = `https://api.openalex.org/works?search=${encodeURIComponent(topic.query)}&filter=has_doi:true,has_abstract:true&sort=cited_by_count:desc&per-page=15&mailto=kolymedical26@gmail.com`;
  console.log(`[BoletinBot] Consultando literatura científica para: ${topic.label}...`);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`OpenAlex HTTP ${res.status}`);
  const json = await res.json();
  const works = Array.isArray(json.results) ? json.results : [];
  const chosen = works.find((w) => {
    const cleanDoi = String(w.doi || '').replace(/^https?:\/\/doi\.org\//i, '');
    const titleStr = String(w.title || '');
    const matchTopic = !topic.mustMatch || topic.mustMatch.test(titleStr);
    return cleanDoi && matchTopic && !excludeIds.has(cleanDoi);
  }) || works.find((w) => !topic.mustMatch || topic.mustMatch.test(String(w.title || ''))) || works[0];
  if (!chosen) throw new Error(`Sin resultados para ${topic.label}`);

  const cleanDoi = String(chosen.doi || '').replace(/^https?:\/\/doi\.org\//i, '');
  const abstractFull = reconstructAbstract(chosen.abstract_inverted_index).trim();
  const previewEn = abstractFull.length > 260 ? abstractFull.slice(0, 257).trim() + '...' : abstractFull;
  const fullEn = abstractFull;
  const [titleEsTranslated, fullEsTranslated] = await Promise.all([
    translateToSpanish(chosen.title),
    translateToSpanish(fullEn)
  ]);
  const authors = (chosen.authorships || []).slice(0, 4).map((a) => a.author?.display_name).filter(Boolean).join(', ');
  const journal = chosen.primary_location?.source?.display_name || 'Publicación Científica Indexada';
  const year = chosen.publication_year || new Date().getFullYear();

  return {
    id: `km-ed-${weekNum}-${cleanDoi.replace(/[^a-z0-9]+/gi, '-').toLowerCase().slice(0, 32)}`,
    ref_code: cleanDoi,
    week: weekNum,
    published_label: `Semana ${weekNum} · ${new Date().getFullYear()}`,
    category: topic.category,
    topic: topic.label,
    image: topic.image,
    authors,
    journal,
    year,
    cited_by_count: chosen.cited_by_count || 0,
    reference_citation: `${journal} (${year}) · Ref. editorial: ${cleanDoi}`,
    title: titleEsTranslated || chosen.title,
    summary: topic.summaryEs,
    es: {
      title: titleEsTranslated || `${topic.titleEsPrefix}: ${chosen.title}`,
      summary: topic.summaryEs,
      full_body: `${topic.summaryEs}\n\nDesarrollo completo del estudio (${journal}, ${year}):\n${fullEsTranslated}`,
      clinical_points: topic.pointsEs,
      kolymedical_adaptation: topic.kolyFocusEs
    },
    en: {
      title: chosen.title,
      summary: previewEn,
      full_body: fullEn,
      clinical_points: topic.pointsEn,
      kolymedical_adaptation: topic.kolyFocusEn
    },
    clinical_points: topic.pointsEs,
    kolymedical_adaptation: topic.kolyFocusEs
  };
}

async function run() {
  const weekNum = getIsoWeekNumber();
  const seedAll = process.argv.includes('--seed-all');

  let previousArticles = [];
  const exclude = new Set();
  if (fs.existsSync(OUT_FILE) && !seedAll) {
    try {
      const prev = JSON.parse(fs.readFileSync(OUT_FILE, 'utf8'));
      if (Array.isArray(prev.articles)) {
        previousArticles = prev.articles.filter((a) => a && a.ref_code);
        previousArticles.forEach((a) => exclude.add(a.ref_code));
      }
    } catch (_) {}
  }

  let selectedTopics;
  if (seedAll || previousArticles.length === 0) {
    selectedTopics = PILLAR_TOPICS;
  } else {
    const idxA = (weekNum * 2) % PILLAR_TOPICS.length;
    const idxB = (weekNum * 2 + 1) % PILLAR_TOPICS.length;
    selectedTopics = [PILLAR_TOPICS[idxA], PILLAR_TOPICS[idxB]];
  }

  const newArticles = await Promise.all(
    selectedTopics.map((topic) => fetchTopicArticle(topic, weekNum, exclude))
  );

  const newIds = new Set(newArticles.map((a) => a.ref_code));
  const combined = [...newArticles, ...previousArticles.filter((a) => !newIds.has(a.ref_code))].slice(0, 16);

  const payload = {
    updated_at: new Date().toISOString(),
    week: weekNum,
    editorial: 'Editorial Científica KolyMedical',
    articles: combined
  };

  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, JSON.stringify(payload, null, 2), 'utf8');
  console.log(`[BoletinBot] Semana ${weekNum} actualizada (${combined.length} artículos en archivo):`);
  newArticles.forEach((a, i) => console.log(`  ${i + 1}) [${a.category}] ${a.title}`));
}

run().catch((err) => {
  console.error('[BoletinBot] Error:', err);
  process.exit(1);
});
