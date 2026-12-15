# Nuri Care — Investor Prototype

**Health, Simplified.** A clickable prototype of Nuri Care: one connected platform for the whole
healthcare journey — before, during, and after the visit — linking **patients**, **families**, and
**clinics** in real time.

## What's real vs. mocked

- ✅ **Fully functional (real backend + DB + realtime):**
  - Patient **appointment booking** + the **clinic queue** (check-in → call → in-consultation → completed → skip/recall), synced live over WebSockets.
  - **EMR / consultation**: the doctor opens a patient's record and writes a consultation — SOAP notes, diagnosis, vitals, prescriptions, documents (MC/referral), and a follow-up. Completing it persists everything and pushes it live to the patient's Health Records + Medications, and fires notifications.
  - **Patient-managed record**: patient edits their own allergies, conditions, self-reported meds, emergency contact, and logs **home vitals** (which show up on the clinic EMR too).
  - **Medications**: real prescriptions from visits + patient **refill requests** → clinic **approve refill**.
  - **Ask My Clinic messaging**: persisted two-way patient↔clinic chat, live on both sides.
  - **Notifications**: generated from real events (visit summary ready, new prescription, refill, follow-up, new message).
  - **Clinic discovery map**: a Leaflet + OpenStreetMap map of Singapore with ~540 clinics. Our registered clinics are blue + bookable; the rest are grey, view-only pins (address/phone). *(Map tiles need internet; the clinic dataset is a bundled representative set — see note below.)*
- 🎭 **Mocked (seeded, navigable, static):** insurance, payments, clinic reports & settings; and within the EMR: labs, imaging, immunisations, and social/family history (marked "Demo data").
- 🔓 **Auth:** pick-a-profile (no real credentials).

> **Clinic dataset note:** `apps/web/src/data/sg-clinics.json` is a *representative* dataset generated
> from real Singapore town centroids + real GP-chain names (data.gov.sg's open API no longer serves the
> old CHAS coordinate list without a token). Our 4 registered clinics are real/bookable; the rest are
> plausible view-only markers for the map demo. Swap in a licensed dataset for production.

## Stack

- **Web:** Vite + React 18 + TypeScript + Tailwind (`apps/web`)
- **Server:** Express + Socket.IO + better-sqlite3 (`apps/server`) — serves booking + queue only

## Run it

**Recommended (single process, most reliable):**

```bash
cd nuricare
npm install          # first time only
npm run build        # builds the web app + bundles the server (one-time per code change)
npm run start        # seeds the DB and serves the whole app on http://localhost:4000
```

Open **http://localhost:4000** — the bundled server serves the built web app *and* the
booking/queue API + WebSockets from one origin (no separate web server, no proxy).

**Dev mode (hot reload, two processes):**

```bash
npm run dev          # seeds DB, then server (:4000) + Vite web (:5173) → open :5173
```

- Reseed the demo data anytime: `npm run seed`
- Re-bundle the server only: `npm run bundle --workspace @nuricare/server`

> Note: `npm run start` runs a single pre-bundled file, so it launches instantly and
> is unaffected by transient filesystem slowness (e.g. Spotlight indexing / low disk)
> that can stall Node's many-small-file module loading in `dev` mode.

## The money demo

1. Open the app in **two windows**.
2. Window A → **Patient Portal** (sign in as *Daniel Ong*). Book an appointment, or open an
   existing booked one and tap **Check in now**.
3. Window B → **Clinic Portal** → **Queue** (Nuri @ Orchard). The patient appears live in the queue.
4. In the clinic, **Call next** → **Start consult** → **Complete**. Watch the patient's screen update
   to *"You're next"* → *"It's your turn"* in real time.

## Structure

```
nuricare/
├─ apps/
│  ├─ web/     # React app: patient portal, clinic portal, EMR
│  └─ server/  # Express + Socket.IO + SQLite (booking + queue)
└─ docs/       # (spec lives in ../docs/superpowers/specs)
```

## Demo profiles

- **Patients:** Daniel Ong (self) with dependents Mary (mother), Ethan (son), Sophie (daughter);
  plus John Lee, Aisha Rahman, Tan Wei Ming for queue realism.
- **Clinics:** Nuri @ Orchard, Tampines, Jurong East, Bishan (Singapore).
