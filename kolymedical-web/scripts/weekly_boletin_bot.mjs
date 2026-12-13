// scripts/weekly_boletin_bot.mjs
// Bot semanal de Editorial Científica KolyMedical
// Extrae 2 artículos científicos revisados por pares cada semana (1 Medicina Regenerativa/Células Madre + 1 Hematología Clínica),
// los estructura en formato bilingüe (ES / EN) dentro de la plataforma KolyMedical (sin enlaces externos a Sci-Hub)
// y mantiene archivo en data/boletin-weekly.json.

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_FILE = path.join(ROOT, 'data', 'boletin-weekly.json');

const REGENERATIVE_TOPICS = [
  {
    category: 'Medicina Regenerativa',
    query: 'mesenchymal stem cells regenerative medicine clinical trial',
    label: 'Células Madre & Medicina Regenerativa',
    image: 'editorial-regenerativa.jpg',
    titleEsPrefix: 'Revisión Clínica en Terapia Celular Mesenquimal',
    summaryEs: 'Estudio clínico de referencia sobre la seguridad biológica, capacidad inmunomoduladora y reparación tisular mediante células madre mesenquimales y sus mediadores paracrinos en medicina regenerativa moderna.',
    pointsEs: [
      'Evaluación de seguridad biológica y respuesta tisular en protocolos con células madre mesenquimales.',
      'Importancia de la trazabilidad celular, dosis estandarizada y criterios de selección del paciente.',
      'Integración de seguimiento clínico longitudinal mediante historia clínica electrónica especializada.'
    ],
    pointsEn: [
      'Biological safety and tissue-repair assessment in mesenchymal stem cell clinical protocols.',
      'Standardized dosing, cellular traceability, and patient selection criteria.',
      'Longitudinal clinical outcome tracking inside specialized electronic health records.'
    ],
    kolyFocusEs: 'Protocolos KolyMedical de terapia celular con trazabilidad digital de dosis, evolución clínica y control post-procedimiento.',
    kolyFocusEn: 'KolyMedical cellular therapy protocols featuring digital dose traceability, clinical progression, and post-procedure monitoring.'
  },
  {
    category: 'Medicina Regenerativa',
    query: 'Wharton jelly mesenchymal stromal cells knee osteoarthritis',
    label: 'Terapia Celular Osteoarticular',
    image: 'editorial-regenerativa.jpg',
    titleEsPrefix: 'Evidencia en Terapia Celular Osteoarticular',
    summaryEs: 'Análisis de eficacia clínica en regeneración condral, reducción de inflamación sinovial y mejora funcional articular mediante células estromales mesenquimales en pacientes con artrosis.',
    pointsEs: [
      'Reducción del dolor articular y modulación inflamatoria en artrosis de rodilla y lesiones condrales.',
      'Comparación clínica frente a terapias convencionales y necesidad de seguimiento funcional.',
      'Registro estructurado de escalas de dolor, movilidad e imágenes diagnósticas.'
    ],
    pointsEn: [
      'Joint pain reduction and inflammatory modulation in knee osteoarthritis and chondral lesions.',
      'Clinical comparison against conventional therapies and structured functional follow-up.',
      'Structured tracking of pain scores, mobility metrics, and diagnostic imaging.'
    ],
    kolyFocusEs: 'Aplicación clínica guiada en patología articular con registro automatizado de evolución en el sistema KolyMedical.',
    kolyFocusEn: 'Guided clinical application in joint pathology with automated outcome tracking in KolyMedical EHR.'
  },
  {
    category: 'Medicina Regenerativa',
    query: 'exosomes extracellular vesicles mesenchymal stem cells regeneration',
    label: 'Exosomas y Vesículas Extracelulares',
    image: 'editorial-regenerativa.jpg',
    titleEsPrefix: 'Consenso Científico en Exosomas y Vesículas Extracelulares',
    summaryEs: 'Guía internacional sobre caracterización, pureza, mecanismo paracrino y estándares de calidad para el estudio y aplicación clínica responsable de vesículas extracelulares y exosomas en regeneración tisular.',
    pointsEs: [
      'Potencial paracrino de vesículas extracelulares y exosomas en reparación tisular libre de células.',
      'Estándares internacionales de caracterización, pureza y bioseguridad clínica.',
      'Documentación clínica y consentimiento informado trazable en plataforma médica.'
    ],
    pointsEn: [
      'Paracrine potential of extracellular vesicles and exosomes in cell-free tissue repair.',
      'International standards for characterization, purity, and clinical biosafety.',
      'Traceable clinical documentation and informed consent within the medical platform.'
    ],
    kolyFocusEs: 'Estandarización de terapias biológicas avanzadas y control de calidad dentro del flujo asistencial KolyMedical.',
    kolyFocusEn: 'Standardization of advanced biologic therapies and quality control inside the KolyMedical clinical workflow.'
  }
];

const HEMATOLOGY_TOPICS = [
  {
    category: 'Hematología Clínica',
    query: 'iron deficiency anemia ferritin hepcidin diagnosis treatment',
    label: 'Hematología · Anemias y Metabolismo del Hierro',
    mustMatch: /anemia|iron|ferritin|hemoglobin|hepcidin|hematolog/i,
    image: 'editorial-hematologia.jpg',
    titleEsPrefix: 'Guía Clínica en Diagnóstico y Manejo de Anemias',
    summaryEs: 'Actualización hematológica sobre interpretación de ferritina, saturación de transferrina y hepcidina para diferenciar anemia ferropénica absoluta de anemia inflamatoria y optimizar su reposición.',
    pointsEs: [
      'Interpretación precisa de ferritina, saturación de transferrina y hepcidina en anemia ferropénica.',
      'Criterios clínicos para diferenciar anemia por déficit absoluto frente a anemia inflamatoria crónica.',
      'Estrategias de reposición intravenosa segura y monitoreo de respuesta hematológica.'
    ],
    pointsEn: [
      'Accurate interpretation of ferritin, transferrin saturation, and hepcidin in iron deficiency anemia.',
      'Clinical criteria to distinguish absolute iron deficiency from anemia of chronic inflammation.',
      'Safe intravenous iron repletion strategies and hematologic response monitoring.'
    ],
    kolyFocusEs: 'Enfoque del Centro Hematológico del Perú (KolyMedical) para diagnóstico diferencial temprano y seguimiento de hemograma.',
    kolyFocusEn: 'Centro Hematológico del Perú (KolyMedical) clinical approach for early differential diagnosis and CBC monitoring.'
  },
  {
    category: 'Hematología Clínica',
    query: 'chronic myeloid leukemia tyrosine kinase inhibitors hematology',
    label: 'Oncohematología · Leucemias y Terapia Dirigida',
    mustMatch: /leukemia|lymphoma|myeloma|hematolog|marrow/i,
    image: 'editorial-hematologia.jpg',
    titleEsPrefix: 'Actualización Oncohematológica en Leucemias',
    summaryEs: 'Revisión especializada sobre monitoreo molecular, respuesta citogenética y manejo integral de pacientes con leucemias crónicas y agudas bajo protocolos hematológicos contemporáneos.',
    pointsEs: [
      'Avances en respuesta molecular profunda y monitoreo citogenético en leucemias crónicas.',
      'Detección oportuna de alteraciones leucocitarias y criterios de derivación al hematólogo.',
      'Seguimiento estructurado de adherencia terapéutica y toxicidad hematológica.'
    ],
    pointsEn: [
      'Advances in deep molecular response and cytogenetic monitoring in chronic leukemias.',
      'Early detection of leukocyte abnormalities and hematology referral criteria.',
      'Structured monitoring of therapeutic adherence and hematologic toxicity.'
    ],
    kolyFocusEs: 'Soporte oncohematológico especializado con control longitudinal de resultados de laboratorio en historia clínica.',
    kolyFocusEn: 'Specialized oncohematology support with longitudinal lab tracking inside the electronic clinical record.'
  },
  {
    category: 'Hematología Clínica',
    query: 'primary immune thrombocytopenia ITP platelets treatment guidelines',
    label: 'Hematología · Plaquetas y Coagulación (PTI)',
    mustMatch: /thrombocytopenia|platelet|itp|coagul|hematolog/i,
    image: 'editorial-hematologia.jpg',
    titleEsPrefix: 'Guía Clínica en Trombocitopenia Inmune y Plaquetas',
    summaryEs: 'Consenso hematológico actualizado sobre criterios diagnósticos, umbrales terapéuticos, manejo del riesgo hemorrágico y seguimiento ambulatorio de pacientes con plaquetas bajas (PTI).',
    pointsEs: [
      'Abordaje diagnóstico de trombocitopenia inmune primaria (PTI) y descarte de causas secundarias.',
      'Umbrales de tratamiento, manejo de sangrado y control ambulatorio de recuento plaquetario.',
      'Alertas clínicas automatizadas para valores críticos de plaquetas y coagulación.'
    ],
    pointsEn: [
      'Diagnostic workup of primary immune thrombocytopenia (ITP) and exclusion of secondary causes.',
      'Treatment thresholds, bleeding management, and outpatient platelet count monitoring.',
      'Automated clinical alerts for critical platelet and coagulation laboratory values.'
    ],
    kolyFocusEs: 'Protocolos hematológicos KolyMedical para evaluación de plaquetas, coagulopatías y estudios de médula ósea.',
    kolyFocusEn: 'KolyMedical hematology protocols for platelet evaluation, coagulopathies, and bone marrow studies.'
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

async function fetchTopicArticle(topic, weekNum, excludeIds = new Set()) {
  const url = `https://api.openalex.org/works?search=${encodeURIComponent(topic.query)}&filter=has_doi:true,has_abstract:true&sort=cited_by_count:desc&per-page=12&mailto=kolymedical26@gmail.com`;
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
  const abstractFull = reconstructAbstract(chosen.abstract_inverted_index);
  const previewEn = abstractFull.length > 260 ? abstractFull.slice(0, 257).trim() + '...' : abstractFull;
  const fullEn = abstractFull.length > 1400 ? abstractFull.slice(0, 1397).trim() + '...' : abstractFull;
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
    title: chosen.title,
    summary: previewEn,
    es: {
      title: `${topic.titleEsPrefix}: ${chosen.title}`,
      summary: topic.summaryEs,
      full_body: `${topic.summaryEs}\n\nResumen del estudio indexado (${journal}, ${year}): ${fullEn}`,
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
  const regTopic = REGENERATIVE_TOPICS[weekNum % REGENERATIVE_TOPICS.length];
  const hemaTopic = HEMATOLOGY_TOPICS[weekNum % HEMATOLOGY_TOPICS.length];

  let previousArticles = [];
  const exclude = new Set();
  if (fs.existsSync(OUT_FILE)) {
    try {
      const prev = JSON.parse(fs.readFileSync(OUT_FILE, 'utf8'));
      if (Array.isArray(prev.articles)) {
        previousArticles = prev.articles.filter((a) => a && a.ref_code);
        previousArticles.forEach((a) => exclude.add(a.ref_code));
      }
    } catch (_) {}
  }

  const [regArticle, hemaArticle] = await Promise.all([
    fetchTopicArticle(regTopic, weekNum, exclude),
    fetchTopicArticle(hemaTopic, weekNum, exclude)
  ]);

  const combined = [regArticle, hemaArticle, ...previousArticles.filter(
    (a) => a.ref_code !== regArticle.ref_code && a.ref_code !== hemaArticle.ref_code
  )].slice(0, 12);

  const payload = {
    updated_at: new Date().toISOString(),
    week: weekNum,
    editorial: 'Editorial Científica KolyMedical',
    articles: combined
  };

  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, JSON.stringify(payload, null, 2), 'utf8');
  console.log(`[BoletinBot] Semana ${weekNum} actualizada (${combined.length} artículos en archivo):`);
  console.log(`  1) [${regArticle.category}] ${regArticle.title}`);
  console.log(`  2) [${hemaArticle.category}] ${hemaArticle.title}`);
}

run().catch((err) => {
  console.error('[BoletinBot] Error:', err);
  process.exit(1);
});
