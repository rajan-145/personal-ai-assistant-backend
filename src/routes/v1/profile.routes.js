import express from "express";

import { addProfile } from "../../controllers/profile.controller.js";
import verifyJWT from "../../middlewares/auth.middleware.js";

const router = express.Router();

router.post("/add", verifyJWT, addProfile);

export default router;
