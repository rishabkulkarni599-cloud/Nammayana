import { prisma } from '../config/prisma.js';
import { haversineDistanceKm } from '../utils/geo.js';
import {
  CAR_BASELINE_KG_PER_PKM,
  DATA_STATUS_BADGES,
  EMISSION_FACTORS_KG_PER_PKM,
} from '../utils/constants.js';

function nearestStation(stations, lat, lng) {
  let best = null;
  let minKm = Infinity;
  for (const s of stations) {
    const d = haversineDistanceKm(lat, lng, s.lat, s.lng);
    if (d < minKm) {
      minKm = d;
      best = { ...s, distanceKm: d };
    }
  }
  return best;
}

/**
 * South Western Railway (SWR) Suburban Rail Adapter.
 */
export async function getSuburbanRailOptions({ origin, destination, roadInfo }) {
  const railStations = await prisma.place.findMany({
    where: { category: 'RAILWAY_STATION' },
  });

  if (railStations.length < 2) return [];

  const board = nearestStation(railStations, origin.lat, origin.lng);
  const alight = nearestStation(railStations, destination.lat, destination.lng);

  if (!board || !alight || board.id === alight.id) return [];
  if (board.distanceKm > 5.5 || alight.distanceKm > 5.5) return [];

  const railKm = Number((haversineDistanceKm(board.lat, board.lng, alight.lat, alight.lng) * 1.15).toFixed(2));
  if (railKm < 3) return [];

  const railMins = Math.max(8, Math.round((railKm / 42) * 60) + 10); // includes platform wait
  const accessKm = Number((board.distanceKm + alight.distanceKm).toFixed(2));
  const accessMins = Math.max(4, Math.round((accessKm / 15) * 60));
  const totalMins = railMins + accessMins;

  const railFare = railKm <= 15 ? 10 : railKm <= 30 ? 20 : 30;
  const feederFare = (board.distanceKm > 1 ? 25 : 0) + (alight.distanceKm > 1 ? 25 : 0);
  const totalFare = railFare + feederFare;

  const railCo2 = Number((railKm * EMISSION_FACTORS_KG_PER_PKM.SUBURBAN_RAIL).toFixed(3));
  const carCo2 = Number((roadInfo.roadDistanceKm * CAR_BASELINE_KG_PER_PKM).toFixed(3));

  return [
    {
      id: 'swr-suburban-rail',
      operatorCode: 'SWR',
      operatorName: 'Indian Railways / SWR',
      mode: 'SUBURBAN_RAIL',
      category: 'PUBLIC_TRANSPORT',
      title: 'SWR Suburban MEMU Rail',
      corridorCode: 'SWR-RAIL',
      corridorName: `${board.name} → ${alight.name}`,
      statusBadge: DATA_STATUS_BADGES.SCHEDULED,
      statusTimestamp: new Date().toISOString(),
      dataIntegrityNote: 'Based on SWR Bengaluru suburban rail stations; verify MEMU departure via NTES/139.',
      straightLineDistanceKm: roadInfo.straightLineDistanceKm,
      roadDistanceKm: roadInfo.roadDistanceKm,
      transitDistanceKm: railKm,
      durationMins: totalMins,
      trafficCondition: 'Traffic-Free Dedicated Rail Track',
      fareInr: totalFare,
      fareRangeInr: [railFare, totalFare],
      fareType: 'ESTIMATED_OFFICIAL_TARIFF',
      transfers: 0,
      stepFree: Boolean(board.wheelchairAccessible && alight.wheelchairAccessible),
      co2EmissionKg: railCo2,
      co2SavedVsCarKg: Number(Math.max(0, carCo2 - railCo2).toFixed(3)),
      frequencyMins: 45,
      operatingHours: '05:00 - 22:30',
      steps: [
        {
          instruction: `Reach ${board.name} (${board.distanceKm.toFixed(1)} km)`,
          mode: board.distanceKm > 1 ? 'FEEDER' : 'WALK',
          durationMins: Math.round((board.distanceKm / 14) * 60) + 2,
          distanceKm: board.distanceKm,
        },
        {
          instruction: `Board SWR Suburban Train to ${alight.name} (${railKm.toFixed(1)} km)`,
          mode: 'RAIL',
          durationMins: railMins,
          distanceKm: railKm,
        },
        {
          instruction: `Reach destination from ${alight.name} (${alight.distanceKm.toFixed(1)} km)`,
          mode: alight.distanceKm > 1 ? 'FEEDER' : 'WALK',
          durationMins: Math.round((alight.distanceKm / 14) * 60) + 2,
          distanceKm: alight.distanceKm,
        },
      ],
    },
  ];
}
