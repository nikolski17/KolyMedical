// scripts/weekly_boletin_bot.mjs
// Bot semanal de investigación científica para KolyMedical Boletín
// Extrae 2 artículos científicos semanales (1 Medicina Regenerativa / Células Madre + 1 Hematología),
// los adapta al enfoque clínico de KolyMedical con referencia DOI / Sci-Hub y actualiza data/boletin-weekly.json.

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_FILE = path.join(ROOT, 'data', 'boletin-weekly.json');

const REGENERATIVE_TOPICS = [
  {
    query: 'mesenchymal stem cells regenerative medicine clinical',
    label: 'Medicina Regenerativa & Células Madre',
    image: 'img/tratamiento_celulas_madre.jpg',
    kolyFocus: 'Protocolos KolyMedical de terapia celular mesenquimal con trazabilidad clínica y seguimiento digital.'
  },
  {
    query: 'Wharton jelly mesenchymal stromal cells osteoarthritis knee',
    label: 'Terapia Celular en Artrosis de Rodilla',
    image: 'img/artrosis.jpg',
    kolyFocus: 'Aplicación clínica guiada en patología osteoarticular y control evolutivo en historia clínica electrónica.'
  },
  {
    query: 'exosomes mesenchymal stem cells tissue regeneration',
    label: 'Exosomas y Regeneración Tisular',
    image: 'img/tratamiento_celulas_madre.jpg',
    kolyFocus: 'Estandarización de terapias biológicas libres de células y bioseguridad en consulta especializada.'
  }
];

const HEMATOLOGY_TOPICS = [
  {
    query: 'iron deficiency anemia diagnosis ferritin therapy hematology',
    label: 'Hematología Clínica · Anemias',
    image: 'img/fibroscan_estudio.jpg',
    kolyFocus: 'Enfoque del Centro Hematológico del Perú (KolyMedical) en diagnóstico diferencial y reposición dirigida.'
  },
  {
    query: 'chronic myeloid leukemia acute leukemia targeted therapy hematology',
    label: 'Oncohematología · Leucemias y Linfomas',
    image: 'img/autovacunas_oncologia.jpg',
    kolyFocus: 'Soporte oncohematológico de precisión, citometría de flujo y monitoreo continuo.'
  },
  {
    query: 'immune thrombocytopenia platelets bone marrow aspiration hematology',
    label: 'Plaquetas, Coagulación y Médula Ósea',
    image: 'img/pulmonares.jpg',
    kolyFocus: 'Evaluación integral de trombocitopenia, coagulopatías y estudios de médula ósea en Lima.'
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

async function fetchTopicArticle(topic, excludeDois = new Set()) {
  const url = `https://api.openalex.org/works?search=${encodeURIComponent(topic.query)}&filter=has_doi:true,has_abstract:true&sort=cited_by_count:desc&per-page=12&mailto=kolymedical26@gmail.com`;
  console.log(`[BoletinBot] Consultando OpenAlex/Sci-Hub ref para: ${topic.label}...`);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`OpenAlex HTTP ${res.status}`);
  const json = await res.json();
  const works = Array.isArray(json.results) ? json.results : [];
  const chosen = works.find((w) => w.doi && !excludeDois.has(w.doi)) || works[0];
  if (!chosen) throw new Error(`Sin resultados para ${topic.label}`);

  const cleanDoi = String(chosen.doi).replace(/^https?:\/\/doi\.org\//i, '');
  const abstractFull = reconstructAbstract(chosen.abstract_inverted_index);
  const summary = abstractFull.length > 320 ? abstractFull.slice(0, 317).trim() + '...' : abstractFull;
  const authors = (chosen.authorships || []).slice(0, 3).map((a) => a.author?.display_name).filter(Boolean).join(', ');
  const journal = chosen.primary_location?.source?.display_name || 'Revista Científica Indexada';

  return {
    topic: topic.label,
    image: topic.image,
    title: chosen.title,
    authors,
    journal,
    year: chosen.publication_year || new Date().getFullYear(),
    cited_by_count: chosen.cited_by_count || 0,
    doi: `https://doi.org/${cleanDoi}`,
    scihub_ref: `https://sci-hub.se/${cleanDoi}`,
    summary,
    kolymedical_adaptation: topic.kolyFocus
  };
}

async function run() {
  const weekNum = getIsoWeekNumber();
  const regTopic = REGENERATIVE_TOPICS[weekNum % REGENERATIVE_TOPICS.length];
  const hemaTopic = HEMATOLOGY_TOPICS[weekNum % HEMATOLOGY_TOPICS.length];

  const exclude = new Set();
  if (fs.existsSync(OUT_FILE)) {
    try {
      const prev = JSON.parse(fs.readFileSync(OUT_FILE, 'utf8'));
      if (prev.doi) exclude.add(prev.doi);
      if (Array.isArray(prev.articles)) prev.articles.forEach((a) => a.doi && exclude.add(a.doi));
    } catch (_) {}
  }

  const [regArticle, hemaArticle] = await Promise.all([
    fetchTopicArticle(regTopic, exclude),
    fetchTopicArticle(hemaTopic, exclude)
  ]);

  const payload = {
    updated_at: new Date().toISOString(),
    week: weekNum,
    ...regArticle,
    articles: [regArticle, hemaArticle]
  };

  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, JSON.stringify(payload, null, 2), 'utf8');
  console.log(`[BoletinBot] Semana ${weekNum} actualizada con 2 artículos:`);
  console.log(`  1) ${regArticle.title}`);
  console.log(`  2) ${hemaArticle.title}`);
}

run().catch((err) => {
  console.error('[BoletinBot] Error:', err);
  process.exit(1);
});
