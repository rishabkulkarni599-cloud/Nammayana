import { prisma } from '../config/prisma.js';
import { haversineDistanceKm } from '../utils/geo.js';
import {
  CAR_BASELINE_KG_PER_PKM,
  DATA_STATUS_BADGES,
  EMISSION_FACTORS_KG_PER_PKM,
} from '../utils/constants.js';

function nearestMetroStation(stations, lat, lng) {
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

function estimateMetroFare(metroKm) {
  // BMRCL distance slab ₹10 to ₹60
  const fare = Math.min(60, Math.max(10, Math.round(10 + metroKm * 2.1)));
  return {
    fareInr: fare,
    smartCardFareInr: Math.max(10, Math.round(fare * 0.95)),
  };
}

/**
 * Namma Metro (BMRCL) Adapter:
 * Supports Purple, Green, and Yellow lines with Majestic (Purple<->Green)
 * and RV Road (Green<->Yellow) interchange logic + Multimodal Walk/Feeder combinations.
 */
export async function getMetroRouteOptions({ origin, destination, roadInfo }) {
  const stations = await prisma.place.findMany({
    where: { category: 'METRO_STATION' },
  });

  if (stations.length < 2) return [];

  const boardStation = nearestMetroStation(stations, origin.lat, origin.lng);
  const alightStation = nearestMetroStation(stations, destination.lat, destination.lng);

  if (!boardStation || !alightStation || boardStation.id === alightStation.id) {
    return [];
  }

  // Only recommend Metro if both ends are reasonably reachable (<= 6.5 km first/last mile)
  if (boardStation.distanceKm > 6.5 || alightStation.distanceKm > 6.5) {
    return [];
  }

  const boardLines = boardStation.metroLines || [];
  const alightLines = alightStation.metroLines || [];
  const sharedLine = boardLines.find((line) => alightLines.includes(line));

  let transfers = 0;
  let interchangeName = null;
  let lineSummary = sharedLine ? `${sharedLine} Line` : '';

  if (!sharedLine) {
    transfers = 1;
    const hasPurple = boardLines.includes('PURPLE') || alightLines.includes('PURPLE');
    const hasGreen = boardLines.includes('GREEN') || alightLines.includes('GREEN');
    const hasYellow = boardLines.includes('YELLOW') || alightLines.includes('YELLOW');

    if (hasPurple && hasGreen) {
      interchangeName = 'Nadaprabhu Kempegowda Station, Majestic';
      lineSummary = `${boardLines[0]} → ${alightLines[0]} via Majestic`;
    } else if (hasGreen && hasYellow) {
      interchangeName = 'RV Road Interchange';
      lineSummary = `${boardLines[0]} → ${alightLines[0]} via RV Road`;
    } else {
      transfers = 2;
      interchangeName = 'Majestic & RV Road Interchanges';
      lineSummary = `${boardLines[0]} → Green → ${alightLines[0]}`;
    }
  }

  const metroStraightKm = haversineDistanceKm(
    boardStation.lat,
    boardStation.lng,
    alightStation.lat,
    alightStation.lng
  );
  const metroTrackKm = Number((metroStraightKm * 1.18).toFixed(2));
  const metroMins = Math.max(4, Math.round((metroTrackKm / 34) * 60) + transfers * 5 + 3);
  const { fareInr, smartCardFareInr } = estimateMetroFare(metroTrackKm);

  const firstMileKm = boardStation.distanceKm;
  const lastMileKm = alightStation.distanceKm;
  const needsFirstMileFeeder = firstMileKm > 1.2;
  const needsLastMileFeeder = lastMileKm > 1.2;

  const firstMileMins = needsFirstMileFeeder
    ? Math.max(4, Math.round((firstMileKm / 18) * 60) + 3)
    : Math.max(2, Math.round((firstMileKm / 4.5) * 60));
  const lastMileMins = needsLastMileFeeder
    ? Math.max(4, Math.round((lastMileKm / 18) * 60) + 3)
    : Math.max(2, Math.round((lastMileKm / 4.5) * 60));

  const firstMileFare = needsFirstMileFeeder ? Math.max(15, Math.round(firstMileKm * 12)) : 0;
  const lastMileFare = needsLastMileFeeder ? Math.max(15, Math.round(lastMileKm * 12)) : 0;
  const totalFare = fareInr + firstMileFare + lastMileFare;

  const totalMins = firstMileMins + metroMins + lastMileMins;
  const metroCo2 = Number((metroTrackKm * EMISSION_FACTORS_KG_PER_PKM.METRO).toFixed(3));
  const feederCo2 = Number(
    ((needsFirstMileFeeder ? firstMileKm : 0) + (needsLastMileFeeder ? lastMileKm : 0)) *
      EMISSION_FACTORS_KG_PER_PKM.AUTO_RICKSHAW
  );
  const totalCo2 = Number((metroCo2 + feederCo2).toFixed(3));
  const carCo2 = Number((roadInfo.roadDistanceKm * CAR_BASELINE_KG_PER_PKM).toFixed(3));

  const isMultimodal = needsFirstMileFeeder || needsLastMileFeeder;

  const steps = [
    {
      instruction: needsFirstMileFeeder
        ? `Take feeder auto/bus (${firstMileKm.toFixed(1)} km) to ${boardStation.name}`
        : `Walk ${firstMileKm.toFixed(1)} km to ${boardStation.name}`,
      mode: needsFirstMileFeeder ? 'FEEDER' : 'WALK',
      durationMins: firstMileMins,
      distanceKm: firstMileKm,
    },
    {
      instruction: `Board Namma Metro (${lineSummary}) to ${alightStation.name}`,
      mode: 'METRO',
      durationMins: metroMins,
      distanceKm: metroTrackKm,
    },
  ];

  if (interchangeName) {
    steps.splice(2, 0, {
      instruction: `Change lines at ${interchangeName}`,
      mode: 'INTERCHANGE',
      durationMins: 5,
      distanceKm: 0.1,
    });
  }

  steps.push({
    instruction: needsLastMileFeeder
      ? `Take last-mile auto/feeder (${lastMileKm.toFixed(1)} km) from ${alightStation.name} to destination`
      : `Walk ${lastMileKm.toFixed(1)} km from ${alightStation.name} to destination`,
    mode: needsLastMileFeeder ? 'FEEDER' : 'WALK',
    durationMins: lastMileMins,
    distanceKm: lastMileKm,
  });

  return [
    {
      id: isMultimodal ? 'namma-metro-multimodal' : 'namma-metro-direct',
      operatorCode: 'BMRCL',
      operatorName: 'Namma Metro (BMRCL)',
      mode: isMultimodal ? 'MULTIMODAL_METRO' : 'METRO',
      category: 'PUBLIC_TRANSPORT',
      title: isMultimodal
        ? `Multimodal: Namma Metro (${lineSummary}) + Feeder`
        : `Namma Metro (${lineSummary})`,
      corridorCode: boardLines[0] ? `METRO-${boardLines[0]}` : 'METRO',
      corridorName: `${boardStation.name} → ${alightStation.name}`,
      statusBadge: DATA_STATUS_BADGES.SCHEDULED,
      statusTimestamp: new Date().toISOString(),
      dataIntegrityNote: `Scheduled 5-10 min BMRCL headway. Smart Card fare: ₹${smartCardFareInr} (Metro leg).`,
      straightLineDistanceKm: roadInfo.straightLineDistanceKm,
      roadDistanceKm: roadInfo.roadDistanceKm,
      transitDistanceKm: metroTrackKm,
      durationMins: totalMins,
      trafficCondition: 'Traffic-Free Dedicated Elevated/Underground Rail',
      fareInr: totalFare,
      fareRangeInr: [smartCardFareInr + firstMileFare + lastMileFare, totalFare],
      fareType: isMultimodal ? 'ESTIMATED_MULTIMODAL' : 'ESTIMATED_OFFICIAL_TARIFF',
      transfers,
      interchange: interchangeName,
      stepFree: true,
      co2EmissionKg: totalCo2,
      co2SavedVsCarKg: Number(Math.max(0, carCo2 - totalCo2).toFixed(3)),
      frequencyMins: 6,
      operatingHours: '05:00 - 23:00',
      steps,
    },
  ];
}
