// scripts/weekly_boletin_bot.mjs
// Bot semanal de investigación científica para KolyMedical Boletín
// Consulta literatura revisada por pares sobre medicina regenerativa, células madre y FibroScan vía OpenAlex API
// y genera data/boletin-weekly.json con 1 imagen clínica y referencia DOI / Sci-Hub.

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_FILE = path.join(ROOT, 'data', 'boletin-weekly.json');

const TOPICS = [
  {
    query: 'mesenchymal stem cells regenerative medicine clinical',
    label: 'Medicina Regenerativa & Células Madre',
    image: 'img/tratamiento_celulas_madre.jpg'
  },
  {
    query: 'Wharton jelly mesenchymal stromal cells osteoarthritis knee',
    label: 'Terapia Celular en Artrosis de Rodilla',
    image: 'img/artrosis.jpg'
  },
  {
    query: 'FibroScan transient elastography liver fibrosis steatosis',
    label: 'Diagnóstico Hepático · FibroScan',
    image: 'img/fibroscan_estudio.jpg'
  },
  {
    query: 'mesenchymal stem cells diabetic nephropathy chronic kidney',
    label: 'Nefropatía y Medicina Regenerativa',
    image: 'img/insuficiencia_renal_tratamiento.jpg'
  },
  {
    query: 'dendritic cell immunotherapy solid tumors oncology',
    label: 'Inmunoterapia Celular Oncológica',
    image: 'img/autovacunas_oncologia.jpg'
  },
  {
    query: 'mesenchymal stem cells pulmonary fibrosis lung regeneration',
    label: 'Regeneración Pulmonar',
    image: 'img/pulmonares.jpg'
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

async function run() {
  const weekNum = getIsoWeekNumber();
  const topic = TOPICS[weekNum % TOPICS.length];

  let previous = null;
  if (fs.existsSync(OUT_FILE)) {
    try {
      previous = JSON.parse(fs.readFileSync(OUT_FILE, 'utf8'));
    } catch (_) {}
  }

  const url = `https://api.openalex.org/works?search=${encodeURIComponent(topic.query)}&filter=has_doi:true,has_abstract:true&sort=cited_by_count:desc&per-page=10&mailto=kolymedical26@gmail.com`;
  console.log(`[BoletinBot] Consultando OpenAlex para: ${topic.label}...`);

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`OpenAlex HTTP ${res.status}`);
  }
  const json = await res.json();
  const works = Array.isArray(json.results) ? json.results : [];

  const chosen = works.find(w => w.doi && w.doi !== previous?.doi) || works[0];
  if (!chosen) {
    throw new Error('No se encontraron artículos compatibles en OpenAlex.');
  }

  const cleanDoi = String(chosen.doi).replace(/^https?:\/\/doi\.org\//i, '');
  const abstractFull = reconstructAbstract(chosen.abstract_inverted_index);
  const summary = abstractFull.length > 340 ? abstractFull.slice(0, 337).trim() + '...' : abstractFull;
  const authors = (chosen.authorships || []).slice(0, 3).map(a => a.author?.display_name).filter(Boolean).join(', ');
  const journal = chosen.primary_location?.source?.display_name || 'Revista Científica Indexada';

  const payload = {
    updated_at: new Date().toISOString(),
    week: weekNum,
    topic: topic.label,
    image: topic.image,
    title: chosen.title || 'Artículo Científico en Medicina Regenerativa',
    authors: authors || 'Equipo de Investigación Internacional',
    journal,
    year: chosen.publication_year || new Date().getFullYear(),
    cited_by_count: chosen.cited_by_count || 0,
    doi: chosen.doi,
    scihub_ref: `https://sci-hub.se/${cleanDoi}`,
    summary
  };

  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, JSON.stringify(payload, null, 2) + '\n', 'utf8');
  console.log(`[BoletinBot] Guardado ${OUT_FILE}: "${payload.title}" (${payload.year})`);
}

run().catch((err) => {
  console.error('[BoletinBot] Error:', err.message);
  process.exit(1);
});
