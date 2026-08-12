import express from "express";

import { sendMessage } from "../../controllers/chat.controller.js";
import verifyJWT from "../../middlewares/auth.middleware.js";

const router = express.Router();

router.post("/message", verifyJWT, sendMessage);

export default router;
