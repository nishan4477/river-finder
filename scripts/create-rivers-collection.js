#!/usr/bin/env node
import mongoose from "mongoose";
import dotenv from "dotenv";
import { connectDB } from "../config/database.js";
import { River } from "../models/river.model.js";

dotenv.config({ path: "./.env" });

const main = async () => {
  const connection = await connectDB();
  const dbName = connection.name;

  await River.createCollection();
  await River.syncIndexes();

  console.log(`Rivers collection ensured in database "${dbName}".`);
};

main()
  .catch((error) => {
    console.error("Failed to ensure rivers collection:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState) {
      await mongoose.connection.close();
    }
  });
