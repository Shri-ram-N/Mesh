import { registerUser, loginUser, getUserById, getOrCreateGoogleUser, getOrCreateZohoUser } from "../services/auth.service.js";
import jwt from "jsonwebtoken";
import googleClient from "../config/google.js";
import crypto from "crypto";
import { getZohoAuthUrl, verifyZohoIdToken } from "../config/zoho.js";

export const register = async (req, res) => {
    try {
        const { username, email, password } = req.body;

        const result = await registerUser(username, email, password);

        if (!result.success) {
            return res.status(400).json(result);
        }

        return res.status(201).json(result);

    } 
    catch (error) {
        console.error("Registration error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

export const login = async (req, res) => {
    try {
        const { email, password, rememberMe } = req.body;
        const result = await loginUser(email, password, rememberMe === true);

        if (!result.success) {
            return res.status(400).json(result);
        }

        const cookieOptions = {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax"
        };

        if (rememberMe === true) {
            cookieOptions.maxAge = 30 * 24 * 60 * 60 * 1000;
        }

        res.cookie("mesh_token", result.token, cookieOptions);

        const { token, ...response } = result;

        return res.status(200).json(response);

    } 
    catch (error) {
        console.error("Login error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

export const me = async (req, res) => {
    try {
        const user = await getUserById(req.user.id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        return res.status(200).json({
            success: true,
            user
        });

    } 
    catch (error) {
        console.error("Get user error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

export const logout = (req, res) => {
    res.clearCookie("mesh_token", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax"
    });

    return res.status(200).json({
        success: true,
        message: "Logged out successfully"
    });
};

export const googleLogin = (req, res) => {
    const url = googleClient.generateAuthUrl({
        access_type: "online",
        scope: ["openid", "email", "profile"],
        prompt: "select_account"
    });

    return res.redirect(url);
};

export const googleCallback = async (req, res) => {
    try {
        const { code } = req.query;
        const { tokens } = await googleClient.getToken(code);

        const ticket = await googleClient.verifyIdToken({
            idToken: tokens.id_token,
            audience: process.env.GOOGLE_CLIENT_ID
        });

        const payload = ticket.getPayload();

        const user = await getOrCreateGoogleUser(
            payload.sub,
            payload.name,
            payload.email,
            payload.picture,
            payload.email_verified
        );

        const token = jwt.sign(
            { id: user.id },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN }
        );

        res.cookie("mesh_token", token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 24 * 60 * 60 * 1000
        });

        return res.redirect("http://localhost:3000");
    } 
    catch (error) {
        console.error("Google authentication error:", error);

        return res.status(500).json({
            success: false,
            message: "Google authentication failed"
        });
    }
};

export const zohoLogin = (req, res) => {
    const state = crypto.randomBytes(32).toString("hex");

    res.cookie("zoho_oauth_state", state, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 5 * 60 * 1000
    });

    return res.redirect(getZohoAuthUrl(state));
};

export const zohoCallback = async (req, res) => {
    try {
        const { code, state, error } = req.query;

        if (error) {
            return res.status(400).json({
                success: false,
                message: "Zoho authentication denied"
            });
        }

        const storedState = req.cookies.zoho_oauth_state;

        if (!state || !storedState || state !== storedState) {
            return res.status(400).json({
                success: false,
                message: "Invalid OAuth state"
            });
        }

        res.clearCookie("zoho_oauth_state", {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax"
        });

        if (!code) {
            return res.status(400).json({
                success: false,
                message: "Authorization code missing"
            });
        }

        const tokenResponse = await fetch(
            `${process.env.ZOHO_ACCOUNTS_URL}/oauth/v2/token`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/x-www-form-urlencoded"
                },
                body: new URLSearchParams({
                    grant_type: "authorization_code",
                    client_id: process.env.ZOHO_CLIENT_ID,
                    client_secret: process.env.ZOHO_CLIENT_SECRET,
                    redirect_uri: process.env.ZOHO_CALLBACK_URL,
                    code
                })
            }
        );

        const tokens = await tokenResponse.json();

        if (!tokenResponse.ok || !tokens.id_token) {
            throw new Error("Failed to exchange Zoho authorization code");
        }

        const payload = await verifyZohoIdToken(tokens.id_token);

        const user = await getOrCreateZohoUser(
            payload.sub,
            payload.name,
            payload.email,
            payload.picture || null,
            payload.email_verified
        );

        const token = jwt.sign(
            { id: user.id },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN }
        );

        res.cookie("mesh_token", token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 24 * 60 * 60 * 1000
        });

        return res.redirect("http://localhost:3000");
    }
    catch (error) {
        console.error("Zoho authentication error:", error);

        return res.status(500).json({
            success: false,
            message: "Zoho authentication failed"
        });
    }
};