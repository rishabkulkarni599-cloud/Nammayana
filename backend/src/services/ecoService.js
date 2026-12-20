import { prisma } from '../config/prisma.js';
import {
  CAR_BASELINE_KG_PER_PKM,
  ECO_BADGES,
  EMISSION_FACTORS_KG_PER_PKM,
} from '../utils/constants.js';

const MODE_LABELS = [
  { mode: 'WALKING', label: 'Walking', factor: EMISSION_FACTORS_KG_PER_PKM.WALKING },
  { mode: 'CYCLING', label: 'Bicycle', factor: EMISSION_FACTORS_KG_PER_PKM.CYCLING },
  { mode: 'SUBURBAN_RAIL', label: 'SWR Suburban Rail', factor: EMISSION_FACTORS_KG_PER_PKM.SUBURBAN_RAIL },
  { mode: 'METRO', label: 'Namma Metro', factor: EMISSION_FACTORS_KG_PER_PKM.METRO },
  { mode: 'BMTC_ORDINARY', label: 'BMTC Bus (Ordinary)', factor: EMISSION_FACTORS_KG_PER_PKM.BMTC_ORDINARY },
  { mode: 'TWO_WHEELER', label: 'Two-Wheeler', factor: EMISSION_FACTORS_KG_PER_PKM.TWO_WHEELER },
  { mode: 'AUTO_RICKSHAW', label: 'Auto-Rickshaw', factor: EMISSION_FACTORS_KG_PER_PKM.AUTO_RICKSHAW },
  { mode: 'CAB', label: 'Single-Occupant Car', factor: EMISSION_FACTORS_KG_PER_PKM.CAB },
];

export function compareModeEmissions(distanceKm) {
  const km = Math.max(0.5, Number(distanceKm || 10));
  const carBaselineKg = Number((km * CAR_BASELINE_KG_PER_PKM).toFixed(3));

  const modes = MODE_LABELS.map((m) => {
    const co2Kg = Number((km * m.factor).toFixed(3));
    const savedVsCarKg = Number(Math.max(0, carBaselineKg - co2Kg).toFixed(3));
    // 1 mature urban tree absorbs ~21.77 kg CO2/year
    const treesEquivalentYear = Number((savedVsCarKg / 21.77).toFixed(4));
    return {
      mode: m.mode,
      label: m.label,
      factorKgPerPkm: m.factor,
      co2Kg,
      savedVsCarKg,
      treesEquivalentYear,
    };
  });

  return {
    distanceKm: km,
    carBaselineKg,
    modes,
  };
}

export async function getOrCreateEcoStats(clientId) {
  let stats = await prisma.ecoStats.findUnique({ where: { clientId } });
  if (!stats) {
    stats = await prisma.ecoStats.create({
      data: {
        clientId,
        tripsTaken: 0,
        totalDistanceKm: 0,
        co2SavedKg: 0,
        moneySavedInr: 0,
        ecoScore: 0,
        badges: [],
      },
    });
  }
  return {
    ...stats,
    treesEquivalent: Number((stats.co2SavedKg / 21.77).toFixed(2)),
  };
}

export async function recordCompletedTrip(payload) {
  const {
    clientId,
    originName,
    originLat,
    originLng,
    destName,
    destLat,
    destLng,
    mode,
    corridorCode,
    roadDistanceKm,
    straightDistanceKm,
    durationMins,
    fareInr,
    fareStatus = 'ESTIMATED_FARE',
  } = payload;

  const factor = EMISSION_FACTORS_KG_PER_PKM[mode] ?? EMISSION_FACTORS_KG_PER_PKM.BMTC_ORDINARY;
  const co2EmissionKg = Number((roadDistanceKm * factor).toFixed(3));
  const carBaselineKg = Number((roadDistanceKm * CAR_BASELINE_KG_PER_PKM).toFixed(3));
  const co2SavedKg = Number(Math.max(0, carBaselineKg - co2EmissionKg).toFixed(3));

  const estimatedCabFare = Math.round(60 + roadDistanceKm * 21);
  const moneySavedInr = Number(Math.max(0, estimatedCabFare - fareInr).toFixed(2));

  const trip = await prisma.tripLog.create({
    data: {
      clientId,
      originName,
      originLat,
      originLng,
      destName,
      destLat,
      destLng,
      mode,
      corridorCode: corridorCode || null,
      roadDistanceKm,
      straightDistanceKm,
      durationMins,
      fareInr,
      fareStatus,
      co2EmissionKg,
      co2SavedKg,
      moneySavedInr,
    },
  });

  const existing = await getOrCreateEcoStats(clientId);
  const nextTrips = existing.tripsTaken + 1;
  const nextCo2Saved = Number((existing.co2SavedKg + co2SavedKg).toFixed(3));
  const nextMoneySaved = Number((existing.moneySavedInr + moneySavedInr).toFixed(2));
  const nextDist = Number((existing.totalDistanceKm + roadDistanceKm).toFixed(2));
  const nextScore = Math.round(nextTrips * 15 + nextCo2Saved * 10);

  const unlockedBadges = ECO_BADGES.filter(
    (b) => nextTrips >= b.minTrips && nextCo2Saved >= b.minCo2SavedKg
  ).map((b) => ({ id: b.id, title: b.title }));

  const updatedStats = await prisma.ecoStats.update({
    where: { clientId },
    data: {
      tripsTaken: nextTrips,
      totalDistanceKm: nextDist,
      co2SavedKg: nextCo2Saved,
      moneySavedInr: nextMoneySaved,
      ecoScore: nextScore,
      badges: unlockedBadges,
    },
  });

  return {
    trip,
    ecoStats: {
      ...updatedStats,
      treesEquivalent: Number((updatedStats.co2SavedKg / 21.77).toFixed(2)),
    },
  };
}
