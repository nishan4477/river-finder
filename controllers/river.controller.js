import Joi from "joi";
import {
  listRivers,
  DEFAULT_RADIUS_KM,
  MAX_RADIUS_KM,
} from "../services/river.service.js";
import { ApiResponse } from "../utils/ApiResponse.js";

const listRiversQuerySchema = Joi.object({
  lat: Joi.number().required().min(-90).max(90),
  lng: Joi.number().required().min(-180).max(180),
  radius: Joi.number().min(0).max(MAX_RADIUS_KM).default(DEFAULT_RADIUS_KM),
}).prefs({ stripUnknown: true, abortEarly: false, convert: true });

export const getRivers = async (req, res) => {
  try {
    const { value, error } = listRiversQuerySchema.validate(req.query);

    if (error) {
      const message = error.details.map((detail) => detail.message).join("; ");
      return res
        .status(400)
        .json(new ApiResponse(400, null, message, "Invalid coordinates provided"));
    }

    const rivers = await listRivers({
      center: { lat: value.lat, lng: value.lng },
      radiusKm: value.radius,
    });

    return res
      .status(200)
      .json(
        new ApiResponse(200, { items: rivers, count: rivers.length }, "Success")
      );
  } catch (error) {
    console.error("Failed to fetch rivers", error);
    const isCoordError =
      error.message?.includes("Latitude") || error.message?.includes("Longitude");
    const statusCode = isCoordError ? 400 : 500;
    const errorLabel = isCoordError
      ? "Invalid coordinates provided"
      : "Unexpected error";
    return res
      .status(statusCode)
      .json(new ApiResponse(statusCode, null, error.message, errorLabel));
  }
};
