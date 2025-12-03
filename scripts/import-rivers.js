#!/usr/bin/env node
import fs from "fs/promises";
import path from "path";
import mongoose from "mongoose";
import dotenv from "dotenv";
import { connectDB } from "../config/database.js";
import { River } from "../models/river.model.js";

dotenv.config({ path: "./.env" });

const EARTH_RADIUS_KM = 6371;
const VALID_GEOMETRIES = new Set(["LineString", "MultiLineString"]);
const MAX_POINTS_PER_LINE = 2000;
const BULK_BATCH_SIZE = 500;

const toRadians = (value) => (value * Math.PI) / 180;

const haversineKm = (start, end) => {
  const [lon1, lat1] = start;
  const [lon2, lat2] = end;

  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const lat1Rad = toRadians(lat1);
  const lat2Rad = toRadians(lat2);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1Rad) * Math.cos(lat2Rad) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_KM * c;
};

const isValidCoordinate = (coordinate) => {
  if (
    !Array.isArray(coordinate) ||
    coordinate.length < 2 ||
    !Number.isFinite(coordinate[0]) ||
    !Number.isFinite(coordinate[1])
  ) {
    return false;
  }

  const [lon, lat] = coordinate;
  return lon >= -180 && lon <= 180 && lat >= -90 && lat <= 90;
};

const coordinatesAreValid = (type, coordinates) => {
  if (!Array.isArray(coordinates) || !coordinates.length) {
    return false;
  }

  if (type === "LineString") {
    return (
      coordinates.length >= 2 && coordinates.every((point) => isValidCoordinate(point))
    );
  }

  if (type === "MultiLineString") {
    return coordinates.every(
      (line) =>
        Array.isArray(line) &&
        line.length >= 2 &&
        line.every((point) => isValidCoordinate(point))
    );
  }

  return false;
};

const computeLengthKm = (type, coordinates) => {
  if (type === "LineString") {
    return coordinates.reduce((length, point, index) => {
      if (index === 0) return 0;
      return length + haversineKm(coordinates[index - 1], point);
    }, 0);
  }

  if (type === "MultiLineString") {
    return coordinates.reduce(
      (length, line) => length + computeLengthKm("LineString", line),
      0
    );
  }

  return 0;
};

const reduceLinePoints = (line) => {
  if (!Array.isArray(line) || line.length <= MAX_POINTS_PER_LINE) {
    return line;
  }

  const simplified = [];
  const step = Math.ceil(line.length / MAX_POINTS_PER_LINE);

  for (let i = 0; i < line.length; i += step) {
    simplified.push(line[i]);
  }

  const lastPoint = line[line.length - 1];
  const lastSimplified = simplified[simplified.length - 1];

  if (
    !lastSimplified ||
    lastSimplified[0] !== lastPoint[0] ||
    lastSimplified[1] !== lastPoint[1]
  ) {
    simplified.push(lastPoint);
  }

  // Ensure we keep at least two points
  if (simplified.length < 2 && line.length >= 2) {
    simplified.unshift(line[0]);
  }

  return simplified;
};

const simplifyGeometry = (type, coordinates) => {
  if (type === "LineString") {
    return reduceLinePoints(coordinates);
  }

  if (type === "MultiLineString") {
    return coordinates.map((line) => reduceLinePoints(line));
  }

  return coordinates;
};

const calculateBbox = (type, coordinates) => {
  let minLon = Infinity;
  let minLat = Infinity;
  let maxLon = -Infinity;
  let maxLat = -Infinity;

  const processPoint = ([lon, lat]) => {
    if (lon < minLon) minLon = lon;
    if (lat < minLat) minLat = lat;
    if (lon > maxLon) maxLon = lon;
    if (lat > maxLat) maxLat = lat;
  };

  if (type === "LineString") {
    coordinates.forEach(processPoint);
  } else {
    coordinates.forEach((line) => line.forEach(processPoint));
  }

  return [minLon, minLat, maxLon, maxLat];
};

const normaliseProperties = (properties = {}) => {
  if (!properties || typeof properties !== "object") {
    return {};
  }

  return Object.entries(properties).reduce((acc, [key, value]) => {
    if (value === undefined || value === null) {
      return acc;
    }

    if (typeof value === "object") {
      acc[key] = JSON.stringify(value);
      return acc;
    }

    acc[key] = value;
    return acc;
  }, {});
};

const transformFeature = (feature) => {
  if (!feature || feature.type !== "Feature") {
    return { error: "Entry is not a GeoJSON Feature" };
  }

  const { geometry, properties = {}, id } = feature;

  if (!geometry || !VALID_GEOMETRIES.has(geometry.type)) {
    return { error: "Unsupported or missing geometry" };
  }

  const { type, coordinates } = geometry;

  if (!coordinatesAreValid(type, coordinates)) {
    return { error: "Invalid coordinate structure" };
  }

  const osmId = String(properties.id ?? id ?? properties["@id"] ?? "");
  if (!osmId) {
    return { error: "Missing OSM identifier" };
  }

  const lengthKm = Number(computeLengthKm(type, coordinates).toFixed(3));
  if (!Number.isFinite(lengthKm) || lengthKm <= 0) {
    return { error: "River length is zero" };
  }

  const simplifiedCoordinates = simplifyGeometry(type, coordinates);

  const tags = normaliseProperties(properties);
  const name =
    properties.name ?? properties["name:en"] ?? properties["name:ne"] ?? null;

  return {
    doc: {
      osmId,
      name,
      tags,
      geometryType: type,
      geometry: {
        type,
        coordinates: simplifiedCoordinates,
      },
      bbox: calculateBbox(type, coordinates),
      lengthKm,
    },
  };
};

const main = async () => {
  const inputFile =
    process.argv[2] ||
    path.resolve(process.cwd(), "data", "rivers.geojson");

  console.log(`Loading river features from ${inputFile}`);
  const fileContents = await fs.readFile(inputFile, "utf-8");
  const featureCollection = JSON.parse(fileContents);

  if (!Array.isArray(featureCollection.features)) {
    throw new Error("Provided GeoJSON is missing the features array");
  }

  await connectDB();
  await River.syncIndexes();

  const validDocs = [];
  const rejected = [];

  for (const feature of featureCollection.features) {
    const { doc, error } = transformFeature(feature);
    if (error) {
      rejected.push(error);
      continue;
    }
    validDocs.push(doc);
  }

  if (!validDocs.length) {
    console.warn("No valid river features were found. Aborting.");
    return;
  }

  const operations = validDocs.map((doc) => ({
    updateOne: {
      filter: { osmId: doc.osmId },
      update: { $set: doc },
      upsert: true,
    },
  }));

  let totalUpserted = 0;
  let totalModified = 0;

  for (let i = 0; i < operations.length; i += BULK_BATCH_SIZE) {
    const batch = operations.slice(i, i + BULK_BATCH_SIZE);
    const result = await River.bulkWrite(batch, { ordered: false });
    totalUpserted += result.upsertedCount;
    totalModified += result.modifiedCount;
    console.log(
      `Processed rivers ${Math.min(i + BULK_BATCH_SIZE, operations.length)} / ${operations.length}`
    );
  }

  console.log(
    `Rivers stored: inserted ${totalUpserted}, modified ${totalModified}`
  );

  if (rejected.length) {
    console.warn(
      `Skipped ${rejected.length} invalid features. Sample: ${rejected.slice(
        0,
        5
      )}`
    );
  }
};

main()
  .catch((error) => {
    console.error("River import failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState) {
      await mongoose.connection.close();
    }
  });
