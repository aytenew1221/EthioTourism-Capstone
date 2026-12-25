const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'data', 'destinations.js'), 'utf8').replace(/^export const /gm, 'const ').replace(/^export function /gm, 'function ');
const data = new Function(`${source}\nreturn { destinations };`)();
const file = path.resolve(process.env.JSON_STORE_PATH || path.join(root, 'data', 'store.json'));
let store = {};
try { store = JSON.parse(fs.readFileSync(file, 'utf8')); } catch {}
store.destination = (data.destinations || []).map(d => ({
  id: d.id, name: d.name, region: d.region, group: d.group, category: d.category,
  description: d.description || '', descriptionAm: d.descriptionAm || null,
  coordinates: d.coordinates || null, image: d.image || null, data: d,
  isMonastery: /monastery|church/i.test(`${d.name} ${d.category}`),
  publicationStatus: 'published', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString()
}));
fs.mkdirSync(path.dirname(file), { recursive: true });
fs.writeFileSync(file, JSON.stringify(store, null, 2));
console.log(`Seeded ${store.destination.length} destinations into ${file}`);
