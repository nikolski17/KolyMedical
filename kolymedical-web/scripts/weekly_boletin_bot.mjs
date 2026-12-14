// scripts/weekly_boletin_bot.mjs
// Bot semanal de Editorial Científica KolyMedical
// Extrae 2 artículos Open Access con texto completo real (Introducción, Métodos, Resultados, Discusión)
// desde Europe PMC Full-Text XML rotando entre los 4 pilares clínicos de KolyMedical,
// los traduce al español manteniendo la versión en inglés y actualiza data/boletin-weekly.json.

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_FILE = path.join(ROOT, 'data', 'boletin-weekly.json');

const PILLAR_TOPICS = [
  {
    category: 'Medicina Regenerativa',
    query: '("mesenchymal stem cells" OR "exosomes") AND ("regenerative medicine" OR "tissue repair")',
    label: 'Células Madre & Exosomas',
    mustMatch: /mesenchymal|stem cell|exosome|extracellular vesicle|regenerat/i,
    image: 'editorial-regenerativa.jpg',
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
    query: '("dendritic cell" OR "cancer immunotherapy" OR "autologous") AND ("tumor" OR "oncology")',
    label: 'Autoinmunoterapia & Inmunología Oncológica',
    mustMatch: /dendritic|immunotherapy|vaccine|tumor|cancer|oncolog/i,
    image: 'editorial-oncologia.jpg',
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
    query: '("liver cirrhosis" OR "hepatic fibrosis") AND ("stem cells" OR "mesenchymal" OR "elastography")',
    label: 'Cirrosis Hepática & Terapia Celular',
    mustMatch: /cirrhosis|liver|hepatic|fibrosis|steatosis|hepatolog/i,
    image: 'editorial-hepatologia.jpg',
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
    query: '("immune thrombocytopenia" OR "iron deficiency anemia" OR "leukemia") AND "hematology"',
    label: 'Hematología · Anemias, Plaquetas y Médula Ósea',
    mustMatch: /thrombocytopenia|platelet|anemia|leukemia|hematolog|iron|ferritin/i,
    image: 'editorial-hematologia.jpg',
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

function stripXml(xml) {
  return String(xml || '')
    .replace(/<xref[^>]*>.*?<\/xref>/gs, '')
    .replace(/<table-wrap[\s\S]*?<\/table-wrap>/gi, '')
    .replace(/<fig[\s\S]*?<\/fig>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractXmlSections(xml, fallbackAbstract) {
  const bodyMatch = /<body\b[^>]*>([\s\S]*?)<\/body>/i.exec(xml);
  const bodyXml = bodyMatch ? bodyMatch[1] : xml;
  const sections = [];

  // Dividir por secciones de primer nivel o encabezados <title>...</title> seguidos de <p>...</p>
  const parts = bodyXml.split(/<sec\b[^>]*>/i).slice(1);
  for (const part of parts) {
    const titleMatch = /^\s*<title[^>]*>([\s\S]*?)<\/title>/i.exec(part);
    if (!titleMatch) continue;
    const heading = stripXml(titleMatch[1]);
    if (!heading || /acknowledg|conflict|funding|author|reference|ethics|competing|abbreviations|supplementary|data availability/i.test(heading)) continue;

    // Extraer párrafos <p>...</p> de la sección
    const paragraphs = [];
    const pRegex = /<p\b[^>]*>([\s\S]*?)<\/p>/gi;
    let pMatch;
    while ((pMatch = pRegex.exec(part)) !== null) {
      const pText = stripXml(pMatch[1]);
      if (pText.length > 40) paragraphs.push(pText);
      if (paragraphs.join(' ').length > 1800) break;
    }

    const body = paragraphs.join('\n\n');
    if (body.length < 120) continue;

    // Evitar duplicar si un sub-sec ya fue incluido en su padre
    const alreadyCovered = sections.some((s) => s.body.includes(body.slice(0, 80)));
    if (!alreadyCovered) {
      sections.push({ heading, body });
    }
    if (sections.length >= 5) break;
  }

  if (!sections.length && fallbackAbstract) {
    sections.push({ heading: 'Overview', body: stripXml(fallbackAbstract) });
  }
  return sections;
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

function getIsoWeekNumber(date = new Date()) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
}

async function fetchFullArticle(topic, weekNum, excludeIds = new Set()) {
  const q = `(${topic.query}) AND OPEN_ACCESS:Y AND HAS_FT:Y`;
  const searchUrl = `https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=${encodeURIComponent(q)}&resultType=core&sort_cited=y&pageSize=12&format=json`;
  console.log(`[BoletinBot] Buscando texto completo Open Access para: ${topic.label}...`);

  const res = await fetch(searchUrl);
  if (!res.ok) throw new Error(`EuropePMC HTTP ${res.status}`);
  const json = await res.json();
  const results = Array.isArray(json?.resultList?.result) ? json.resultList.result : [];

  const chosen = results.find((r) => {
    const id = r.pmcid || r.doi || r.id;
    const titleStr = String(r.title || '');
    return r.pmcid && (!topic.mustMatch || topic.mustMatch.test(titleStr)) && !excludeIds.has(id);
  }) || results.find((r) => r.pmcid) || results[0];

  if (!chosen) throw new Error(`Sin resultados Open Access para ${topic.label}`);

  const refCode = chosen.pmcid || chosen.doi || chosen.id;
  const abstractEn = stripXml(chosen.abstractText || '');
  let sectionsEn = [];

  if (chosen.pmcid) {
    try {
      const xmlRes = await fetch(`https://www.ebi.ac.uk/europepmc/webservices/rest/${chosen.pmcid}/fullTextXML`);
      if (xmlRes.ok) {
        const xmlText = await xmlRes.text();
        sectionsEn = extractXmlSections(xmlText, abstractEn);
      }
    } catch (err) {
      console.warn(`[BoletinBot] No se pudo descargar XML de ${chosen.pmcid}:`, err.message);
    }
  }
  if (!sectionsEn.length) {
    sectionsEn = [{ heading: 'Clinical Abstract', body: abstractEn }];
  }

  const titleEn = stripXml(chosen.title || '');
  const summaryEn = abstractEn.length > 260 ? abstractEn.slice(0, 257).trim() + '...' : abstractEn;
  const [titleEs, summaryEs] = await Promise.all([
    translateToSpanish(titleEn),
    translateToSpanish(abstractEn || summaryEn)
  ]);

  const sectionsEs = [];
  for (const sec of sectionsEn) {
    const [hEs, bEs] = await Promise.all([
      translateToSpanish(sec.heading),
      translateToSpanish(sec.body)
    ]);
    sectionsEs.push({ heading: hEs, body: bEs });
  }

  const authors = String(chosen.authorString || '').split(',').slice(0, 4).join(', ').replace(/\.$/, '');
  const journal = chosen.journalTitle || 'Publicación Científica Indexada';
  const year = chosen.pubYear || new Date().getFullYear();

  return {
    id: `km-ed-${weekNum}-${String(refCode).replace(/[^a-z0-9]+/gi, '-').toLowerCase()}`,
    ref_code: refCode,
    week: weekNum,
    published_label: `Semana ${weekNum} · ${new Date().getFullYear()}`,
    category: topic.category,
    topic: topic.label,
    image: topic.image,
    authors,
    journal,
    year,
    cited_by_count: chosen.citedByCount || 0,
    reference_citation: `${journal} (${year}) · Ref. editorial: ${chosen.doi || refCode}`,
    title: titleEs || titleEn,
    summary: summaryEs,
    es: {
      title: titleEs || titleEn,
      summary: summaryEs.length > 280 ? summaryEs.slice(0, 277).trim() + '...' : summaryEs,
      sections: sectionsEs,
      clinical_points: topic.pointsEs,
      kolymedical_adaptation: topic.kolyFocusEs
    },
    en: {
      title: titleEn,
      summary: summaryEn,
      sections: sectionsEn,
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

  const newArticles = [];
  for (const topic of selectedTopics) {
    const art = await fetchFullArticle(topic, weekNum, exclude);
    newArticles.push(art);
  }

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
  console.log(`[BoletinBot] Semana ${weekNum} actualizada (${combined.length} artículos completos):`);
  newArticles.forEach((a, i) => console.log(`  ${i + 1}) [${a.category}] (${a.es.sections.length} secciones) ${a.title}`));
}

run().catch((err) => {
  console.error('[BoletinBot] Error:', err);
  process.exit(1);
});
