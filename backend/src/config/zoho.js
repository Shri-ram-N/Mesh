import dotenv from "dotenv";
import { createRemoteJWKSet, jwtVerify } from "jose";

dotenv.config();

const zohoAccountsUrl = process.env.ZOHO_ACCOUNTS_URL;

export const getZohoAuthUrl = (state) => {
    const params = new URLSearchParams({
        response_type: "code",
        client_id: process.env.ZOHO_CLIENT_ID,
        scope: "openid email profile",
        redirect_uri: process.env.ZOHO_CALLBACK_URL,
        access_type: "online",
        state
    });

    return `${zohoAccountsUrl}/oauth/v2/auth?${params.toString()}`;
};

export const verifyZohoIdToken = async (idToken) => {
    const response = await fetch(
        `${zohoAccountsUrl}/.well-known/openid-configuration`
    );

    if (!response.ok) {
        throw new Error("Failed to fetch Zoho OIDC configuration");
    }

    const config = await response.json();

    const JWKS = createRemoteJWKSet(new URL(config.jwks_uri));

    const { payload } = await jwtVerify(idToken, JWKS, {
        issuer: config.issuer,
        audience: process.env.ZOHO_CLIENT_ID
    });

    return payload;
};