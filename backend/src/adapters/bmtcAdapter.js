import { prisma } from '../config/prisma.js';
import { haversineDistanceKm } from '../utils/geo.js';
import {
  CAR_BASELINE_KG_PER_PKM,
  DATA_STATUS_BADGES,
  EMISSION_FACTORS_KG_PER_PKM,
} from '../utils/constants.js';

/**
 * Finds nearest stop on a corridor to a given coordinate.
 */
function findNearestStop(stops, lat, lng) {
  let best = null;
  let minKm = Infinity;
  for (const stop of stops) {
    const d = haversineDistanceKm(lat, lng, stop.lat, stop.lng);
    if (d < minKm) {
      minKm = d;
      best = { ...stop, distanceKm: d };
    }
  }
  return best;
}

/**
 * Official BMTC fare estimator (never claims exact live ticket without stage validation).
 */
function estimateBmtcFare(serviceType, roadDistanceKm, corridor) {
  if (serviceType === 'VAYU_VAJRA') {
    const fare = Math.min(corridor.fareMax, Math.max(corridor.fareMin, Math.round(roadDistanceKm * 8.5)));
    return { fareInr: fare, fareRangeInr: [corridor.fareMin, corridor.fareMax] };
  }
  if (serviceType === 'VAJRA_AC') {
    const fare = Math.min(75, Math.max(15, Math.round(12 + roadDistanceKm * 2.4)));
    return { fareInr: fare, fareRangeInr: [15, Math.min(75, fare + 10)] };
  }
  // BMTC Ordinary stage-based fare: ₹6 base up to 2km, ~₹1.4/km capped around ₹35
  const fare = Math.min(35, Math.max(6, Math.round(6 + Math.max(0, roadDistanceKm - 2) * 1.35)));
  return { fareInr: fare, fareRangeInr: [Math.max(6, fare - 5), Math.min(35, fare + 5)] };
}

/**
 * BMTC Adapter: Evaluates matching BMTC corridors and general BMTC feeder/city bus options.
 */
export async function getBmtcRouteOptions({ origin, destination, roadInfo, stepFreeOnly = false }) {
  const bmtcCorridors = await prisma.corridor.findMany({
    where: { operatorCode: 'BMTC' },
  });

  const roadKm = roadInfo.roadDistanceKm;
  const straightKm = roadInfo.straightLineDistanceKm;
  const carCo2 = Number((roadKm * CAR_BASELINE_KG_PER_PKM).toFixed(3));
  const options = [];

  // 1. Check direct or near-direct corridor matches
  for (const corridor of bmtcCorridors) {
    if (stepFreeOnly && !corridor.stepFree) continue;
    const stops = Array.isArray(corridor.stops) ? corridor.stops : [];
    if (stops.length < 2) continue;

    const nearOrigin = findNearestStop(stops, origin.lat, origin.lng);
    const nearDest = findNearestStop(stops, destination.lat, destination.lng);

    // Match if both origin and destination are within 3.5 km of stops along the corridor and different stops
    if (
      nearOrigin &&
      nearDest &&
      nearOrigin.seq !== nearDest.seq &&
      nearOrigin.distanceKm <= 3.5 &&
      nearDest.distanceKm <= 3.5
    ) {
      const accessDistKm = Number((nearOrigin.distanceKm + nearDest.distanceKm).toFixed(2));
      const busRideKm = Math.max(1.5, Number((roadKm - accessDistKm * 0.5).toFixed(2)));
      const avgBusSpeedKmh = corridor.serviceType === 'VAYU_VAJRA' ? 28 : 17;
      const walkMins = Math.round((accessDistKm / 4.5) * 60);
      const busMins = Math.max(5, Math.round((busRideKm / avgBusSpeedKmh) * 60));
      const waitMins = Math.round((corridor.frequencyMins || 12) / 2);
      const totalMins = walkMins + waitMins + busMins;

      const emissionFactor =
        corridor.serviceType === 'VAYU_VAJRA'
          ? EMISSION_FACTORS_KG_PER_PKM.BMTC_VAYU_VAJRA
          : corridor.serviceType === 'VAJRA_AC'
            ? EMISSION_FACTORS_KG_PER_PKM.BMTC_VAJRA_AC
            : EMISSION_FACTORS_KG_PER_PKM.BMTC_ORDINARY;

      const co2Kg = Number((busRideKm * emissionFactor).toFixed(3));
      const { fareInr, fareRangeInr } = estimateBmtcFare(corridor.serviceType, busRideKm, corridor);

      options.push({
        id: `bmtc-${corridor.code.toLowerCase()}`,
        operatorCode: 'BMTC',
        operatorName: 'BMTC',
        mode: corridor.serviceType === 'VAYU_VAJRA' ? 'BMTC_VAYU_VAJRA' : corridor.serviceType === 'VAJRA_AC' ? 'BMTC_VAJRA_AC' : 'BMTC_ORDINARY',
        category: 'PUBLIC_TRANSPORT',
        title:
          corridor.serviceType === 'VAYU_VAJRA'
            ? `BMTC Vayu Vajra AC (${corridor.code})`
            : corridor.serviceType === 'VAJRA_AC'
              ? `BMTC Vajra AC (${corridor.code})`
              : `BMTC Ordinary (${corridor.code})`,
        corridorCode: corridor.code,
        corridorName: corridor.name,
        statusBadge: corridor.statusBadge || DATA_STATUS_BADGES.SCHEDULED,
        statusTimestamp: new Date().toISOString(),
        dataIntegrityNote: 'Scheduled BMTC corridor & official stage-based fare estimate.',
        straightLineDistanceKm: straightKm,
        roadDistanceKm: roadKm,
        durationMins: totalMins,
        trafficCondition: roadKm > 15 ? 'Moderate to Heavy ORR/Arterial Traffic' : 'Moderate City Traffic',
        fareInr,
        fareRangeInr,
        fareType: 'ESTIMATED_OFFICIAL_TARIFF',
        transfers: 0,
        stepFree: corridor.stepFree,
        co2EmissionKg: co2Kg,
        co2SavedVsCarKg: Number(Math.max(0, carCo2 - co2Kg).toFixed(3)),
        frequencyMins: corridor.frequencyMins,
        operatingHours: corridor.operatingHours,
        steps: [
          {
            instruction: `Walk ${nearOrigin.distanceKm.toFixed(1)} km to ${nearOrigin.name}`,
            mode: 'WALK',
            durationMins: Math.max(1, Math.round((nearOrigin.distanceKm / 4.5) * 60)),
            distanceKm: nearOrigin.distanceKm,
          },
          {
            instruction: `Board BMTC ${corridor.code} toward ${nearDest.seq > nearOrigin.seq ? corridor.destinationName : corridor.originName}`,
            mode: 'BUS',
            durationMins: busMins,
            distanceKm: busRideKm,
            corridorCode: corridor.code,
          },
          {
            instruction: `Alight at ${nearDest.name} and walk ${nearDest.distanceKm.toFixed(1)} km to destination`,
            mode: 'WALK',
            durationMins: Math.max(1, Math.round((nearDest.distanceKm / 4.5) * 60)),
            distanceKm: nearDest.distanceKm,
          },
        ],
      });
    }
  }

  // 2. Always include general citywide BMTC Ordinary & Vajra AC options if no direct corridor matched or for comparison
  if (!stepFreeOnly && !options.some((o) => o.mode === 'BMTC_ORDINARY')) {
    const busMins = Math.max(10, Math.round((roadKm / 16) * 60) + 8);
    const { fareInr, fareRangeInr } = estimateBmtcFare('ORDINARY', roadKm, { fareMin: 6, fareMax: 35 });
    const co2Kg = Number((roadKm * EMISSION_FACTORS_KG_PER_PKM.BMTC_ORDINARY).toFixed(3));
    options.push({
      id: 'bmtc-ordinary-city',
      operatorCode: 'BMTC',
      operatorName: 'BMTC',
      mode: 'BMTC_ORDINARY',
      category: 'PUBLIC_TRANSPORT',
      title: 'BMTC Ordinary Bus (City Network)',
      corridorCode: 'BMTC-STAGE',
      corridorName: 'Stage-based City Bus Route (1 Transfer Possible)',
      statusBadge: DATA_STATUS_BADGES.ESTIMATED_FARE,
      statusTimestamp: new Date().toISOString(),
      dataIntegrityNote: 'Estimated using official BMTC stage tariff; verify boarding stop at nearest TTMC.',
      straightLineDistanceKm: straightKm,
      roadDistanceKm: roadKm,
      durationMins: busMins,
      trafficCondition: 'Mixed City Traffic',
      fareInr,
      fareRangeInr,
      fareType: 'ESTIMATED_OFFICIAL_TARIFF',
      transfers: roadKm > 10 ? 1 : 0,
      stepFree: false,
      co2EmissionKg: co2Kg,
      co2SavedVsCarKg: Number(Math.max(0, carCo2 - co2Kg).toFixed(3)),
      frequencyMins: 15,
      operatingHours: '05:30 - 22:30',
      steps: [
        { instruction: 'Walk to nearest BMTC bus stop', mode: 'WALK', durationMins: 5, distanceKm: 0.4 },
        {
          instruction: `Take BMTC Ordinary service (~${roadKm.toFixed(1)} km)`,
          mode: 'BUS',
          durationMins: Math.max(5, busMins - 5),
          distanceKm: roadKm,
        },
      ],
    });
  }

  if (!options.some((o) => o.mode === 'BMTC_VAJRA_AC')) {
    const busMins = Math.max(10, Math.round((roadKm / 18) * 60) + 7);
    const { fareInr, fareRangeInr } = estimateBmtcFare('VAJRA_AC', roadKm, { fareMin: 15, fareMax: 75 });
    const co2Kg = Number((roadKm * EMISSION_FACTORS_KG_PER_PKM.BMTC_VAJRA_AC).toFixed(3));
    options.push({
      id: 'bmtc-vajra-city',
      operatorCode: 'BMTC',
      operatorName: 'BMTC',
      mode: 'BMTC_VAJRA_AC',
      category: 'PUBLIC_TRANSPORT',
      title: 'BMTC Vajra AC Volvo',
      corridorCode: 'VAJRA-AC',
      corridorName: 'Low-floor AC City Service',
      statusBadge: DATA_STATUS_BADGES.ESTIMATED_FARE,
      statusTimestamp: new Date().toISOString(),
      dataIntegrityNote: 'Step-free low-floor AC bus; fare estimated by distance.',
      straightLineDistanceKm: straightKm,
      roadDistanceKm: roadKm,
      durationMins: busMins,
      trafficCondition: 'Mixed City Traffic',
      fareInr,
      fareRangeInr,
      fareType: 'ESTIMATED_OFFICIAL_TARIFF',
      transfers: roadKm > 12 ? 1 : 0,
      stepFree: true,
      co2EmissionKg: co2Kg,
      co2SavedVsCarKg: Number(Math.max(0, carCo2 - co2Kg).toFixed(3)),
      frequencyMins: 15,
      operatingHours: '06:00 - 23:00',
      steps: [
        { instruction: 'Walk to nearest Vajra AC stop', mode: 'WALK', durationMins: 5, distanceKm: 0.4 },
        {
          instruction: `Take BMTC Vajra AC bus (~${roadKm.toFixed(1)} km)`,
          mode: 'BUS',
          durationMins: Math.max(5, busMins - 5),
          distanceKm: roadKm,
        },
      ],
    });
  }

  return options;
}
