import { Router } from "express";
import { signup, login, profile } from "../../controllers/auth.controller.js";
import verifyJWT from "../../middlewares/auth.middleware.js";

const router = Router();

router.post("/signup", signup);

router.post("/login", login);

router.get("/me", verifyJWT, profile);

export default router;
