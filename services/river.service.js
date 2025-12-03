import { River } from "../models/river.model.js";

export const MAX_LIMIT = 500;
export const DEFAULT_RADIUS_KM = 10;
export const MAX_RADIUS_KM = 500;

export const listRivers = async ({
  center,
  radiusKm = DEFAULT_RADIUS_KM,
  limit = 100,
} = {}) => {
  if (!center) {
    throw new Error("Latitude and longitude are required");
  }

  const safeLimit = Math.min(Number(limit) || 100, MAX_LIMIT);
  const radiusMeters = Math.min(radiusKm, MAX_RADIUS_KM) * 1000;

  const rivers = await River.aggregate([
    {
      $geoNear: {
        near: {
          type: "Point",
          coordinates: [center.lng, center.lat],
        },
        distanceField: "distanceMeters",
        maxDistance: radiusMeters,
        spherical: true,
      },
    },
    { $addFields: { distanceKm: { $divide: ["$distanceMeters", 1000] } } },
    { $sort: { distanceMeters: 1 } },
    { $limit: safeLimit },
  ]);

  return rivers;
};
