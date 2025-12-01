import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import helloRoutes from "./routes/hello.routes.js";

dotenv.config({ path: "./.env" });

const app = express();
app.use(
  cors({
    origin: "*",
  })
);
const port = process.env.PORT || 3000;

app.use("/api", helloRoutes);

app.get("/", (req, res) => {
  res.send("API is running");
});

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`);
});
