import {
  CAR_BASELINE_KG_PER_PKM,
  DATA_STATUS_BADGES,
  EMISSION_FACTORS_KG_PER_PKM,
} from '../utils/constants.js';

/**
 * Private Rides & Active Mobility Adapter:
 * - Auto-rickshaw (Namma Yatri / Metered: ₹30 for first 2 km + ₹15/km)
 * - Cab (Uber / Ola estimate)
 * - Bike Taxi / Two-wheeler (Rapido / Personal 2W)
 * - Cycling & Walking
 */
export function getPrivateAndActiveOptions({ roadInfo, stepFreeOnly = false }) {
  const roadKm = roadInfo.roadDistanceKm;
  const straightKm = roadInfo.straightLineDistanceKm;
  const baseMins = roadInfo.osrmDurationMins;
  const carCo2 = Number((roadKm * CAR_BASELINE_KG_PER_PKM).toFixed(3));
  const options = [];

  if (!stepFreeOnly) {
    // 1. Auto-rickshaw (Namma Yatri / Official Bengaluru Meter)
    const meterAutoFare = Math.round(30 + Math.max(0, roadKm - 2) * 15);
    const autoCo2 = Number((roadKm * EMISSION_FACTORS_KG_PER_PKM.AUTO_RICKSHAW).toFixed(3));
    const autoMins = Math.max(4, Math.round(baseMins * 1.1));

    options.push({
      id: 'private-auto-namma-yatri',
      operatorCode: 'NAMMA_YATRI',
      operatorName: 'Namma Yatri / Metered Auto',
      mode: 'AUTO_RICKSHAW',
      category: 'CAB_AUTO',
      title: 'Auto-Rickshaw (Namma Yatri / Meter)',
      corridorCode: 'AUTO-ONDC',
      corridorName: 'Point-to-Point Auto',
      statusBadge: DATA_STATUS_BADGES.ESTIMATED_FARE,
      statusTimestamp: new Date().toISOString(),
      dataIntegrityNote: 'Calculated using official Bengaluru auto meter tariff (₹30 first 2km + ₹15/km); pickup fee/surge may apply.',
      straightLineDistanceKm: straightKm,
      roadDistanceKm: roadKm,
      durationMins: autoMins,
      trafficCondition: 'Bengaluru Road Traffic (OSRM Baseline + Signal Buffer)',
      fareInr: meterAutoFare,
      fareRangeInr: [meterAutoFare, Math.round(meterAutoFare * 1.25)],
      fareType: 'ESTIMATED_METER_TARIFF',
      transfers: 0,
      stepFree: false,
      co2EmissionKg: autoCo2,
      co2SavedVsCarKg: Number(Math.max(0, carCo2 - autoCo2).toFixed(3)),
      steps: [
        {
          instruction: `Auto ride via road network (${roadKm.toFixed(1)} km)`,
          mode: 'AUTO',
          durationMins: autoMins,
          distanceKm: roadKm,
        },
      ],
    });
  }

  // 2. Cab (Uber / Ola) - wheelchair accessible options exist in Premier/XL
  const cabFareLow = Math.round(60 + roadKm * 18);
  const cabFareHigh = Math.round(85 + roadKm * 25);
  const cabMins = Math.max(5, Math.round(baseMins * 1.18));

  options.push({
    id: 'private-cab-uber-ola',
    operatorCode: 'UBER_OLA',
    operatorName: 'Uber / Ola Cab',
    mode: 'CAB',
    category: 'CAB_AUTO',
    title: 'Cab (Uber Go / Ola Mini)',
    corridorCode: 'CAB-AGGREGATOR',
    corridorName: 'Door-to-Door AC Cab',
    statusBadge: DATA_STATUS_BADGES.ESTIMATED_FARE,
    statusTimestamp: new Date().toISOString(),
    dataIntegrityNote: 'Estimated fare range; live surge pricing depends on demand in Uber/Ola apps.',
    straightLineDistanceKm: straightKm,
    roadDistanceKm: roadKm,
    durationMins: cabMins,
    trafficCondition: 'Bengaluru Road Traffic (OSRM Baseline + Congestion Buffer)',
    fareInr: Math.round((cabFareLow + cabFareHigh) / 2),
    fareRangeInr: [cabFareLow, cabFareHigh],
    fareType: 'DYNAMIC_ESTIMATE',
    transfers: 0,
    stepFree: true,
    co2EmissionKg: carCo2,
    co2SavedVsCarKg: 0,
    steps: [
      {
        instruction: `Cab via road network (${roadKm.toFixed(1)} km)`,
        mode: 'CAB',
        durationMins: cabMins,
        distanceKm: roadKm,
      },
    ],
  });

  if (!stepFreeOnly) {
    // 3. Two-wheeler / Rapido
    const bikeFare = Math.round(20 + roadKm * 8.5);
    const bikeMins = Math.max(3, Math.round(baseMins * 0.88));
    const bikeCo2 = Number((roadKm * EMISSION_FACTORS_KG_PER_PKM.TWO_WHEELER).toFixed(3));

    options.push({
      id: 'private-two-wheeler',
      operatorCode: 'RAPIDO',
      operatorName: 'Two-Wheeler / Rapido',
      mode: 'TWO_WHEELER',
      category: 'CAB_AUTO',
      title: 'Two-Wheeler / Bike Taxi',
      corridorCode: '2W-MOTO',
      corridorName: 'Fast Lane Two-Wheeler',
      statusBadge: DATA_STATUS_BADGES.ESTIMATED_FARE,
      statusTimestamp: new Date().toISOString(),
      dataIntegrityNote: 'Estimated two-wheeler operating / aggregator fare.',
      straightLineDistanceKm: straightKm,
      roadDistanceKm: roadKm,
      durationMins: bikeMins,
      trafficCondition: 'Agile Traffic Filtering',
      fareInr: bikeFare,
      fareRangeInr: [Math.max(15, bikeFare - 10), bikeFare + 20],
      fareType: 'ESTIMATED_DYNAMIC',
      transfers: 0,
      stepFree: false,
      co2EmissionKg: bikeCo2,
      co2SavedVsCarKg: Number(Math.max(0, carCo2 - bikeCo2).toFixed(3)),
      steps: [
        {
          instruction: `Two-wheeler ride (${roadKm.toFixed(1)} km)`,
          mode: 'TWO_WHEELER',
          durationMins: bikeMins,
          distanceKm: roadKm,
        },
      ],
    });

    // 4. Cycling (Practical up to 18 km)
    if (roadKm <= 18) {
      const cycleMins = Math.max(3, Math.round((roadKm / 14) * 60));
      options.push({
        id: 'active-cycling',
        operatorCode: 'ACTIVE',
        operatorName: 'Bicycle / E-Cycle',
        mode: 'CYCLING',
        category: 'WALKING_CYCLING',
        title: 'Cycling (Zero Emission)',
        corridorCode: 'ACTIVE-CYCLE',
        corridorName: 'Eco Pedal Route',
        statusBadge: DATA_STATUS_BADGES.ESTIMATED_FARE,
        statusTimestamp: new Date().toISOString(),
        dataIntegrityNote: 'Zero tailpipe emissions; dockless/shared cycles available near Metro & Cubbon Park.',
        straightLineDistanceKm: straightKm,
        roadDistanceKm: roadKm,
        durationMins: cycleMins,
        trafficCondition: 'Independent of Traffic Jam',
        fareInr: 0,
        fareRangeInr: [0, 20],
        fareType: 'FREE_OR_DOCK_RENTAL',
        transfers: 0,
        stepFree: false,
        co2EmissionKg: 0,
        co2SavedVsCarKg: carCo2,
        steps: [
          {
            instruction: `Cycle ${roadKm.toFixed(1)} km along road network`,
            mode: 'CYCLE',
            durationMins: cycleMins,
            distanceKm: roadKm,
          },
        ],
      });
    }

    // 5. Walking (Practical up to 7 km)
    if (roadKm <= 7) {
      const walkMins = Math.max(2, Math.round((roadKm / 4.6) * 60));
      options.push({
        id: 'active-walking',
        operatorCode: 'ACTIVE',
        operatorName: 'Walking',
        mode: 'WALKING',
        category: 'WALKING_CYCLING',
        title: 'Walking (Zero Emission)',
        corridorCode: 'ACTIVE-WALK',
        corridorName: 'Pedestrian Route',
        statusBadge: DATA_STATUS_BADGES.ESTIMATED_FARE,
        statusTimestamp: new Date().toISOString(),
        dataIntegrityNote: 'Zero cost & zero emissions.',
        straightLineDistanceKm: straightKm,
        roadDistanceKm: roadKm,
        durationMins: walkMins,
        trafficCondition: 'Pedestrian',
        fareInr: 0,
        fareRangeInr: [0, 0],
        fareType: 'FREE',
        transfers: 0,
        stepFree: true,
        co2EmissionKg: 0,
        co2SavedVsCarKg: carCo2,
        steps: [
          {
            instruction: `Walk ${roadKm.toFixed(1)} km to destination`,
            mode: 'WALK',
            durationMins: walkMins,
            distanceKm: roadKm,
          },
        ],
      });
    }
  }

  return options;
}
