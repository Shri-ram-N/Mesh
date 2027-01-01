import express from "express";
import { register, login, me, logout, googleLogin, googleCallback, zohoLogin, zohoCallback } from "../controllers/auth.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";

const router = express.Router();

router.post("/register", register);

router.post("/login", login);

router.get("/me", authenticate, me);

router.post("/logout", logout);

router.get("/google", googleLogin);

router.get("/google/callback", googleCallback);

router.get("/zoho", zohoLogin);

router.get("/zoho/callback", zohoCallback);

export default router;