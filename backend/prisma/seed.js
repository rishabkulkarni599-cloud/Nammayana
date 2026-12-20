import '../src/config/env.js';
import { PrismaClient } from '@prisma/client';
import { BENGALURU_PLACES } from './data/bengaluruPlaces.js';
import { BENGALURU_CORRIDORS } from './data/corridors.js';
import { TRANSPORT_OPERATORS, INITIAL_VEHICLES } from './data/operatorsAndVehicles.js';

const prisma = new PrismaClient();

async function runInBatches(items, batchSize, fn) {
  for (let i = 0; i < items.length; i += batchSize) {
    const slice = items.slice(i, i + batchSize);
    await Promise.all(slice.map(fn));
  }
}

async function seed() {
  console.log('Seeding NammaYana Bengaluru database...');

  // Fast bulk insert for any missing rows, then update/sync only if needed
  await prisma.place.createMany({
    data: BENGALURU_PLACES.map((place) => ({
      slug: place.slug,
      name: place.name,
      localNames: place.localNames ?? null,
      category: place.category,
      lat: place.lat,
      lng: place.lng,
      address: place.address,
      area: place.area,
      pincode: place.pincode ?? null,
      wheelchairAccessible: Boolean(place.wheelchairAccessible),
      isTransitHub: Boolean(place.isTransitHub),
      metroLines: place.metroLines ?? [],
      facilities: place.facilities ?? [],
    })),
    skipDuplicates: true,
  });
  console.log(`Synced ${BENGALURU_PLACES.length} Bengaluru places.`);

  await runInBatches(BENGALURU_CORRIDORS, 5, (corridor) =>
    prisma.corridor.upsert({
      where: { code: corridor.code },
      update: {
        name: corridor.name,
        operatorCode: corridor.operatorCode,
        serviceType: corridor.serviceType,
        originName: corridor.originName,
        destinationName: corridor.destinationName,
        originLat: corridor.originLat,
        originLng: corridor.originLng,
        destLat: corridor.destLat,
        destLng: corridor.destLng,
        stops: corridor.stops,
        fareMin: corridor.fareMin,
        fareMax: corridor.fareMax,
        fareFormula: corridor.fareFormula ?? null,
        frequencyMins: corridor.frequencyMins ?? null,
        operatingHours: corridor.operatingHours ?? null,
        distanceKm: corridor.distanceKm ?? null,
        isPreset: Boolean(corridor.isPreset),
        stepFree: Boolean(corridor.stepFree),
        statusBadge: corridor.statusBadge,
      },
      create: corridor,
    })
  );
  console.log(`Upserted ${BENGALURU_CORRIDORS.length} Bengaluru corridors.`);

  await runInBatches(TRANSPORT_OPERATORS, 4, (op) =>
    prisma.transportOperator.upsert({
      where: { code: op.code },
      update: {
        name: op.name,
        shortName: op.shortName,
        classification: op.classification,
        helpline: op.helpline ?? null,
        emergencyPhone: op.emergencyPhone ?? null,
        website: op.website ?? null,
        fareStructure: op.fareStructure,
        corridorsNote: op.corridorsNote ?? null,
        description: op.description,
      },
      create: op,
    })
  );
  console.log(`Upserted ${TRANSPORT_OPERATORS.length} transport operators.`);

  await runInBatches(INITIAL_VEHICLES, 4, (v) =>
    prisma.vehicleTelemetry.upsert({
      where: { registrationNumber: v.registrationNumber },
      update: {
        operatorCode: v.operatorCode,
        corridorCode: v.corridorCode,
        vehicleType: v.vehicleType,
        direction: v.direction,
        nextStop: v.nextStop,
        gpsStatus: v.gpsStatus,
        isStepFree: v.isStepFree,
        sourceNote: v.sourceNote,
      },
      create: v,
    })
  );
  console.log(`Upserted ${INITIAL_VEHICLES.length} trackable vehicles.`);
}

seed()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
