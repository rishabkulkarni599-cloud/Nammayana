import { getRoadRouteGeometry } from './osrmService.js';
import { getBmtcRouteOptions } from '../adapters/bmtcAdapter.js';
import { getMetroRouteOptions } from '../adapters/metroAdapter.js';
import { getSuburbanRailOptions } from '../adapters/railAdapter.js';
import { getPrivateAndActiveOptions } from '../adapters/privateRidesAdapter.js';

/**
 * Multi-modal Route Planner combining OSRM road distance, straight-line Haversine distance,
 * BMTC corridors, Namma Metro (Purple/Green/Yellow), SWR Suburban Rail, and Private/Active modes.
 */
export async function planMultimodalRoutes({
  origin,
  destination,
  filter = 'all',
  stepFreeOnly = false,
}) {
  const roadInfo = await getRoadRouteGeometry(origin, destination, 'driving');

  const [bmtcOptions, metroOptions, railOptions] = await Promise.all([
    getBmtcRouteOptions({ origin, destination, roadInfo, stepFreeOnly }),
    getMetroRouteOptions({ origin, destination, roadInfo }),
    getSuburbanRailOptions({ origin, destination, roadInfo }),
  ]);

  const privateOptions = getPrivateAndActiveOptions({ roadInfo, stepFreeOnly });

  let allRoutes = [...metroOptions, ...bmtcOptions, ...railOptions, ...privateOptions];

  if (stepFreeOnly) {
    allRoutes = allRoutes.filter((r) => r.stepFree);
  }

  switch (filter) {
    case 'fastest':
      allRoutes.sort((a, b) => a.durationMins - b.durationMins);
      break;
    case 'cheapest':
      allRoutes.sort((a, b) => a.fareInr - b.fareInr || a.durationMins - b.durationMins);
      break;
    case 'lowest_emission':
      allRoutes.sort((a, b) => a.co2EmissionKg - b.co2EmissionKg || a.durationMins - b.durationMins);
      break;
    case 'public_transport':
      allRoutes = allRoutes
        .filter((r) => r.category === 'PUBLIC_TRANSPORT')
        .sort((a, b) => a.durationMins - b.durationMins);
      break;
    case 'cab_auto':
      allRoutes = allRoutes
        .filter((r) => r.category === 'CAB_AUTO')
        .sort((a, b) => a.durationMins - b.durationMins);
      break;
    case 'walking_cycling':
      allRoutes = allRoutes
        .filter((r) => r.category === 'WALKING_CYCLING')
        .sort((a, b) => a.durationMins - b.durationMins);
      break;
    case 'all':
    default:
      // Balanced ordering: public transit & multimodal first, then fastest
      allRoutes.sort((a, b) => {
        const scoreA = a.durationMins + a.fareInr * 0.1 + a.co2EmissionKg * 5;
        const scoreB = b.durationMins + b.fareInr * 0.1 + b.co2EmissionKg * 5;
        return scoreA - scoreB;
      });
      break;
  }

  const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${origin.lat},${origin.lng}&destination=${destination.lat},${destination.lng}&travelmode=transit`;

  return {
    origin,
    destination,
    filter,
    stepFreeOnly,
    distanceMetrics: {
      straightLineDistanceKm: roadInfo.straightLineDistanceKm,
      roadDistanceKm: roadInfo.roadDistanceKm,
      osrmDurationMins: roadInfo.osrmDurationMins,
      geometrySource: roadInfo.geometrySource,
      isFallback: roadInfo.isFallback,
    },
    geometry: roadInfo.geometry,
    googleMapsUrl,
    routeCount: allRoutes.length,
    routes: allRoutes,
    generatedAt: new Date().toISOString(),
  };
}
