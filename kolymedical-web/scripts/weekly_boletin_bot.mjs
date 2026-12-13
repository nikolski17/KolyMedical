// scripts/weekly_boletin_bot.mjs
// Bot semanal de Editorial Científica KolyMedical
// Extrae 2 artículos científicos revisados por pares cada semana (1 Medicina Regenerativa/Células Madre + 1 Hematología Clínica),
// los adapta al formato editorial interno de KolyMedical (sin enlaces externos a Sci-Hub) y mantiene archivo en data/boletin-weekly.json.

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
    image: 'img/tratamiento_celulas_madre.jpg',
    points: [
      'Evaluación de seguridad biológica y respuesta tisular en protocolos con células madre mesenquimales.',
      'Importancia de la trazabilidad celular, dosis estandarizada y criterios de selección del paciente.',
      'Integración de seguimiento clínico longitudinal mediante historia clínica electrónica especializada.'
    ],
    kolyFocus: 'Protocolos KolyMedical de terapia celular con trazabilidad digital de dosis, evolución clínica y control post-procedimiento.'
  },
  {
    category: 'Medicina Regenerativa',
    query: 'Wharton jelly mesenchymal stromal cells knee osteoarthritis',
    label: 'Terapia Celular Osteoarticular',
    image: 'img/artrosis.jpg',
    points: [
      'Reducción del dolor articular y modulación inflamatoria en artrosis de rodilla y lesiones condrales.',
      'Comparación clínica frente a terapias convencionales y necesidad de seguimiento funcional.',
      'Registro estructurado de escalas de dolor, movilidad e imágenes diagnósticas.'
    ],
    kolyFocus: 'Aplicación clínica guiada en patología articular con registro automatizado de evolución en el sistema KolyMedical.'
  },
  {
    category: 'Medicina Regenerativa',
    query: 'exosomes extracellular vesicles mesenchymal stem cells regeneration',
    label: 'Exosomas y Vesículas Extracelulares',
    image: 'img/tratamiento_celulas_madre.jpg',
    points: [
      'Potencial paracrino de vesículas extracelulares y exosomas en reparación tisular libre de células.',
      'Estándares internacionales de caracterización, pureza y bioseguridad clínica.',
      'Documentación clínica y consentimiento informado trazable en plataforma médica.'
    ],
    kolyFocus: 'Estandarización de terapias biológicas avanzadas y control de calidad dentro del flujo asistencial KolyMedical.'
  }
];

const HEMATOLOGY_TOPICS = [
  {
    category: 'Hematología Clínica',
    query: 'iron deficiency anemia ferritin hepcidin diagnosis treatment',
    label: 'Hematología · Anemias y Metabolismo del Hierro',
    mustMatch: /anemia|iron|ferritin|hemoglobin|hepcidin|hematolog/i,
    image: 'img/fibroscan_estudio.jpg',
    points: [
      'Interpretación precisa de ferritina, saturación de transferrina y hepcidina en anemia ferropénica.',
      'Criterios clínicos para diferenciar anemia por déficit absoluto frente a anemia inflamatoria crónica.',
      'Estrategias de reposición intravenosa segura y monitoreo de respuesta hematológica.'
    ],
    kolyFocus: 'Enfoque del Centro Hematológico del Perú (KolyMedical) para diagnóstico diferencial temprano y seguimiento de hemograma.'
  },
  {
    category: 'Hematología Clínica',
    query: 'chronic myeloid leukemia tyrosine kinase inhibitors hematology',
    label: 'Oncohematología · Leucemias y Terapia Dirigida',
    mustMatch: /leukemia|lymphoma|myeloma|hematolog|marrow/i,
    image: 'img/autovacunas_oncologia.jpg',
    points: [
      'Avances en respuesta molecular profunda y monitoreo citogenético en leucemias crónicas.',
      'Detección oportuna de alteraciones leucocitarias y criterios de derivación al hematólogo.',
      'Seguimiento estructurado de adherencia terapéutica y toxicidad hematológica.'
    ],
    kolyFocus: 'Soporte oncohematológico especializado con control longitudinal de resultados de laboratorio en historia clínica.'
  },
  {
    category: 'Hematología Clínica',
    query: 'primary immune thrombocytopenia ITP platelets treatment guidelines',
    label: 'Hematología · Plaquetas y Coagulación (PTI)',
    mustMatch: /thrombocytopenia|platelet|itp|coagul|hematolog/i,
    image: 'img/pulmonares.jpg',
    points: [
      'Abordaje diagnóstico de trombocitopenia inmune primaria (PTI) y descarte de causas secundarias.',
      'Umbrales de tratamiento, manejo de sangrado y control ambulatorio de recuento plaquetario.',
      'Alertas clínicas automatizadas para valores críticos de plaquetas y coagulación.'
    ],
    kolyFocus: 'Protocolos hematológicos KolyMedical para evaluación de plaquetas, coagulopatías y estudios de médula ósea.'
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
  const summary = abstractFull.length > 520 ? abstractFull.slice(0, 517).trim() + '...' : abstractFull;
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
    title: chosen.title,
    authors,
    journal,
    year,
    cited_by_count: chosen.cited_by_count || 0,
    reference_citation: `${journal} (${year}) · Ref. científica: ${cleanDoi}`,
    summary,
    clinical_points: topic.points,
    kolymedical_adaptation: topic.kolyFocus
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
