import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import { connectDB } from "./config/database.js";
import riverRoutes from "./routes/river.routes.js";

dotenv.config({ path: "./.env" });

const app = express();
app.use(
  cors({
    origin: "*",
  })
);
app.use(express.json());
const port = process.env.PORT || 3000;

app.use("/api/rivers", riverRoutes);

app.get("/", (req, res) => {
  res.send("API is running");
});

const startServer = async () => {
  try {
    await connectDB();
    app.listen(port, () => {
      console.log(`Example app listening on port ${port}`);
    });
  } catch (error) {
    console.error("Failed to start application:", error);
    process.exit(1);
  }
};

startServer();
