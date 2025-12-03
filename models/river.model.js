import mongoose from "mongoose";

const { Schema } = mongoose;

const geometrySchema = new Schema(
  {
    type: {
      type: String,
      enum: ["LineString", "MultiLineString"],
      required: true,
    },
    coordinates: {
      type: Array,
      required: true,
    },
  },
  { _id: false }
);

const riverSchema = new Schema(
  {
    osmId: { type: String, required: true, unique: true },
    name: { type: String, trim: true },
    tags: {
      type: Map,
      of: Schema.Types.Mixed,
      default: {},
    },
    geometryType: {
      type: String,
      enum: ["LineString", "MultiLineString"],
      required: true,
    },
    geometry: {
      type: geometrySchema,
      required: true,
    },
    bbox: {
      type: [Number],
      validate: {
        validator(value) {
          return !value.length || value.length === 4;
        },
        message: "Bounding box must contain four coordinates",
      },
    },
    lengthKm: {
      type: Number,
      min: [0, "River length must be positive"],
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

riverSchema.index({ geometry: "2dsphere" });
riverSchema.index({ osmId: 1 });
riverSchema.index({ name: "text" });

export const River = mongoose.model("River", riverSchema);
