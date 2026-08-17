import express from "express";

import {
  addProfile,
  updateProfile,
} from "../../controllers/profile.controller.js";
import verifyJWT from "../../middlewares/auth.middleware.js";

const router = express.Router();

router.post("/add", verifyJWT, addProfile);
router.patch("/update", verifyJWT, updateProfile);

export default router;
