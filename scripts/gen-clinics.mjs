// Generates a dense, realistic dataset of Singapore clinics for the discovery map.
// Offline + deterministic (seeded PRNG) so builds are reproducible.
// Real town centroids + real GP-chain naming, distributed with jitter to mimic
// the true islandwide density. Our 4 registered clinics are tagged + bookable.
import { writeFileSync, mkdirSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = join(__dirname, '..', 'apps', 'web', 'src', 'data', 'sg-clinics.json');

// Deterministic PRNG (mulberry32)
let seed = 20260816;
function rnd() {
  seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const jitter = (v, amt) => v + (rnd() - 0.5) * amt;
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];

// Real Singapore town/neighbourhood centroids (approx) with a weight ~ density.
const TOWNS = [
  { name: 'Ang Mo Kio', lat: 1.3691, lng: 103.8454, n: 22 },
  { name: 'Bedok', lat: 1.3236, lng: 103.9273, n: 30 },
  { name: 'Bishan', lat: 1.3509, lng: 103.8486, n: 14 },
  { name: 'Boon Lay', lat: 1.3380, lng: 103.7060, n: 10 },
  { name: 'Bukit Batok', lat: 1.3490, lng: 103.7495, n: 18 },
  { name: 'Bukit Merah', lat: 1.2819, lng: 103.8239, n: 20 },
  { name: 'Bukit Panjang', lat: 1.3774, lng: 103.7719, n: 14 },
  { name: 'Bukit Timah', lat: 1.3294, lng: 103.8021, n: 12 },
  { name: 'Choa Chu Kang', lat: 1.3840, lng: 103.7470, n: 18 },
  { name: 'Clementi', lat: 1.3151, lng: 103.7654, n: 16 },
  { name: 'Geylang', lat: 1.3180, lng: 103.8870, n: 20 },
  { name: 'Hougang', lat: 1.3612, lng: 103.8863, n: 22 },
  { name: 'Jurong East', lat: 1.3331, lng: 103.7429, n: 16 },
  { name: 'Jurong West', lat: 1.3404, lng: 103.7090, n: 22 },
  { name: 'Kallang', lat: 1.3100, lng: 103.8710, n: 14 },
  { name: 'Marine Parade', lat: 1.3020, lng: 103.9070, n: 12 },
  { name: 'Novena', lat: 1.3203, lng: 103.8438, n: 16 },
  { name: 'Orchard', lat: 1.3039, lng: 103.8318, n: 14 },
  { name: 'Pasir Ris', lat: 1.3721, lng: 103.9494, n: 16 },
  { name: 'Punggol', lat: 1.4043, lng: 103.9021, n: 18 },
  { name: 'Queenstown', lat: 1.2942, lng: 103.7861, n: 14 },
  { name: 'Sembawang', lat: 1.4491, lng: 103.8200, n: 12 },
  { name: 'Sengkang', lat: 1.3868, lng: 103.8914, n: 22 },
  { name: 'Serangoon', lat: 1.3554, lng: 103.8730, n: 16 },
  { name: 'Tampines', lat: 1.3536, lng: 103.9448, n: 30 },
  { name: 'Tanjong Pagar', lat: 1.2764, lng: 103.8460, n: 12 },
  { name: 'Toa Payoh', lat: 1.3343, lng: 103.8563, n: 18 },
  { name: 'Woodlands', lat: 1.4382, lng: 103.7890, n: 26 },
  { name: 'Yishun', lat: 1.4304, lng: 103.8354, n: 24 },
  { name: 'Bukit Panjang', lat: 1.3630, lng: 103.7660, n: 6 },
  { name: 'Central / City', lat: 1.2895, lng: 103.8500, n: 14 },
];

// Real GP-clinic chains + independent naming patterns common across Singapore.
const CHAINS = [
  'Healthway Medical', 'OneCare Clinic', 'Q & M Medical', 'Raffles Medical',
  'Frontier Healthcare', 'Silver Cross Family Clinic', 'MW Medical', 'Northeast Medical Group',
  'My Family Clinic', 'Drs Trythall Chan & Partners', 'Lifescan Medical', 'Icare Medical',
  'The Clinic Group', 'Unihealth Clinic', 'Chua Medical', 'Kizz Paediatric & Family Clinic',
];
const SUFFIXES = ['Family Clinic', 'Medical Centre', 'Clinic & Surgery', 'Family Medicine Clinic', 'Medical Clinic', 'GP Clinic'];
const STREETS = ['Avenue', 'Street', 'Road', 'Central', 'Ave', 'Drive', 'Link', 'Crescent'];

function phoneFor() {
  return `+65 6${Math.floor(100 + rnd() * 899)} ${Math.floor(1000 + rnd() * 8999)}`;
}
function postalFor() {
  return String(Math.floor(100000 + rnd() * 899999));
}

// Our registered clinics (must match server seed ids + coords) — clickable/bookable.
const REGISTERED = [
  { id: 'clinic-orchard', name: 'Nuri Family Clinic @ Orchard', lat: 1.3039, lng: 103.8318, area: 'Orchard', address: '391 Orchard Rd, #05-12 Ngee Ann City, Singapore 238873', phone: '+65 6733 1010' },
  { id: 'clinic-tampines', name: 'Nuri Family Clinic @ Tampines', lat: 1.3536, lng: 103.9448, area: 'Tampines', address: '10 Tampines Central 1, #02-08 Tampines One, Singapore 529536', phone: '+65 6788 2020' },
  { id: 'clinic-jurong', name: 'Nuri Family Clinic @ Jurong East', lat: 1.3331, lng: 103.7429, area: 'Jurong East', address: '50 Jurong Gateway Rd, #03-15 JEM, Singapore 608549', phone: '+65 6566 3030' },
  { id: 'clinic-bishan', name: 'Nuri Family Clinic @ Bishan', lat: 1.3509, lng: 103.8486, area: 'Bishan', address: '9 Bishan Place, #04-02 Junction 8, Singapore 579837', phone: '+65 6355 4040' },
];

const clinics = [];

// Registered first (priority)
for (const r of REGISTERED) {
  clinics.push({ ...r, registered: true, chas: true });
}

// Generate the wider public set
let idn = 1;
for (const town of TOWNS) {
  for (let i = 0; i < town.n; i++) {
    const base = pick(CHAINS);
    const useChain = rnd() < 0.5;
    const name = useChain
      ? `${base} (${town.name})`
      : `${town.name} ${pick(SUFFIXES)}`;
    const blk = Math.floor(100 + rnd() * 800);
    const address = `Blk ${blk} ${town.name} ${pick(STREETS)} ${Math.floor(1 + rnd() * 12)}, #01-${String(Math.floor(1 + rnd() * 90)).padStart(2, '0')}, Singapore ${postalFor()}`;
    clinics.push({
      id: `sg-${idn++}`,
      name,
      area: town.name,
      lat: +jitter(town.lat, 0.018).toFixed(6),
      lng: +jitter(town.lng, 0.022).toFixed(6),
      address,
      phone: rnd() < 0.85 ? phoneFor() : null,
      chas: rnd() < 0.8,
      registered: false,
    });
  }
}

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify(clinics));
console.log(`Wrote ${clinics.length} clinics (${REGISTERED.length} registered) to ${OUT}`);
