import express from "express";

import {
  sendMessage,
  getChatHistory,
} from "../../controllers/chat.controller.js";
import verifyJWT from "../../middlewares/auth.middleware.js";

const router = express.Router();

router.post("/message", verifyJWT, sendMessage);
router.get("/", verifyJWT, getChatHistory);

export default router;
