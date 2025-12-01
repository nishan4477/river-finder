import { Router } from "express";
import { helloRequestLogger } from "../middleware/hello.middleware.js";
import { getHello } from "../controllers/hello.controller.js";

const router = Router();

router.get("/hello", helloRequestLogger, getHello);

export default router;
