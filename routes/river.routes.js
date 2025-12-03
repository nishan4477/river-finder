import { Router } from "express";
import { getRivers } from "../controllers/river.controller.js";

const router = Router();

router.get("/nearby", getRivers);

export default router;
