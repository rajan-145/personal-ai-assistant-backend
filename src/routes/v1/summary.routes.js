import express from "express";
import {
  getSummary,
  generateOrUpdateSummary,
} from "../../controllers/summary.controller.js";
import verifyJWT from "../../middlewares/auth.middleware.js";

const router = express.Router();

router.get("/get", verifyJWT, getSummary);
router.post("/update", verifyJWT, generateOrUpdateSummary);

export default router;
