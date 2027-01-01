import express from "express";
import path from "path";
import { fileURLToPath } from "url";

const router = express.Router();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const frontendPath = path.resolve(__dirname, "../../../frontend");

router.get("/login", (req, res) => {
    res.sendFile(path.join(frontendPath, "views/auth/login.html"));
});

router.get("/register", (req, res) => {
    res.sendFile(path.join(frontendPath, "views/auth/register.html"));
});

export default router;