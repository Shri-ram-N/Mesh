import express from "express";
import { createDirectConversation } from "../controllers/conversation.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";

const router = express.Router();

router.post("/direct", authenticate, createDirectConversation);

export default router;