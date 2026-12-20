# NammaYana (ನಮ್ಮ ಬೆಂಗಳೂರು) Backend API

Node.js + Express + Prisma ORM backend for the **NammaYana Smart Mobility & Environment Platform** (Bengaluru, Karnataka, India).

## Setup & Database

1. Environment variables are loaded from `../.env` (`DATABASE_URL` and `DIRECT_URL`).
2. Install dependencies:
   ```bash
   npm install
   ```
3. Push Prisma schema to Supabase PostgreSQL & generate client:
   ```bash
   npm run prisma:push
   ```
4. Seed Bengaluru places, corridors, operators, and vehicles:
   ```bash
   npm run db:seed
   ```
5. Start the server:
   ```bash
   npm run dev
   ```

## REST API Endpoints

- `GET /health` & `GET /api/health` — Express + Supabase Postgres health check
- `GET /api/meta` — Branding, 8 supported languages (`en`, `kn`, `hi`, `ta`, `te`, `ml`, `mr`, `bn`), data status badges, emergency helplines
- `GET /api/places/search?q=&category=&stepFreeOnly=&limit=` — Curated Bengaluru hubs + OpenStreetMap Nominatim bounded search
- `GET /api/places/reverse?lat=&lng=` — Reverse geocoding for GPS & Pick-on-Map
- `GET /api/places/nearby?lat=&lng=&category=&radiusKm=` — Distance-sorted BMTC stops, Metro stations, Rail stations, Auto stands, Parking, Bicycle docks
- `GET /api/places/:idOrSlug` — Place details
- `GET /api/routes/corridors?preset=true&operator=` — Bengaluru BMTC, Namma Metro & SWR corridors (5 LandingPage presets + major corridors)
- `GET /api/routes/corridors/:code` — Corridor details & stops
- `POST /api/routes/plan` — Multi-modal route planner using OSRM road geometry (`router.project-osrm.org`), Haversine straight-line distance, BMTC/BMRCL/SWR/Private adapters, and CO₂ savings
- `POST /api/routes/voice-parse` — Natural-language voice query parser
- `GET /api/transit/operators` — Government (`BMTC`, `KSRTC`, `SWR`), Public Utility (`BMRCL`), and Private Aggregators (`NAMMA_YATRI`, `UBER`, `OLA`, `RAPIDO`)
- `GET /api/transit/vehicles` — Trackable vehicles with honest status badges (`SCHEDULED`, `LIVE_TRACKING_UNAVAILABLE`, `LIVE_GPS`, `RECENTLY_UPDATED`)
- `POST /api/transit/vehicles/:registrationNumber/telemetry` — Real telemetry ingestion endpoint
- `GET /api/environment/compare?distanceKm=` — CO₂ comparison across 8 transport modes
- `GET /api/environment/stats/:clientId` — Commuter eco stats, badges, and recent trips
- `POST /api/environment/trips/complete` — Record completed trip & update eco score
- `GET /api/user/preferences/:clientId` & `PUT /api/user/preferences/:clientId` — Language, map engine, and accessibility preferences
- `POST /api/user/sos` & `GET /api/user/sos/:clientId` — Log SOS alert with nearest transit hub & return helplines
