import dotenv from "dotenv";
import mongoose from "mongoose";

dotenv.config();

const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/test";

export const connectDB = async () => {
  try {
    mongoose.set("strictQuery", false);
    const connection = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    });

    console.log(`\nMongoDB connected: ${connection.connection.host}\n`);
    return connection.connection;
  } catch (error) {
    console.error("MongoDB connection error:", error.message);
    process.exit(1);
  }
};

export const getDB = () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }
  throw new Error("No database connection established");
};
