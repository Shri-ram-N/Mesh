import pool from "../config/database.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

export const registerUser = async (username, email, password) => {

    if (!username || !email || !password) {
        return {
            success: false,
            message: "All fields are required"
        };
    }

    username = username.trim();
    email = email.trim().toLowerCase();

    const usernameRegex = /^[a-zA-Z0-9_]{3,30}$/;

    if (!usernameRegex.test(username)) {
        return {
            success: false,
            message: "Username must be 3-30 characters and contain only letters, numbers or underscores"
        };
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email)) {
        return {
            success: false,
            message: "Invalid email address"
        };
    }

    if (password.length < 8) {
        return {
            success: false,
            message: "Password must contain at least 8 characters"
        };
    }

    const [existingUsers] = await pool.execute("select id from users where email = ?", [email]);

    if (existingUsers.length > 0) {
        return {
            success: false,
            message: "Email already registered"
        };
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const [result] = await pool.execute("insert into users (username, email, password_hash) values (?, ?, ?)",[username, email, passwordHash]);

    return {
        success: true,
        message: "Account created successfully",
        user: {
            id: result.insertId,
            username,
            email
        }
    };
};

export const loginUser = async (email, password, rememberMe = false) => {
    email = email.trim().toLowerCase();

    let [users] = await pool.execute("select id, username, email, password_hash from users where email = ?",[email]);

    if (users.length === 0) {
        return {
            success: false,
            message: "Invalid email or password"
        };
    }

    const user = users[0];
    const isMatch = await bcrypt.compare(password, user.password_hash);

    if (!isMatch) {
        return {
            success: false,
            message: "Invalid email or password"
        };
    }

    const expiresIn = rememberMe ? "30d" : "24h";

    const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn });

    return {
        success: true,
        message: "Login successful",
        token,
        user: {
            id: user.id,
            username: user.username,
            email: user.email
        }
    };
};

export const getUserById = async (userId) => {
    const [users] = await pool.execute("select id, username, email, avatar_url from users where id = ?", [userId]);

    if (users.length === 0) {
        return null;
    }

    return users[0];
};

export const findGoogleUser = async (googleId) => {
    const [users] = await pool.execute("select u.id, u.username, u.email, u.avatar_url from users u join auth_apps a on u.id = a.user_id where a.provider = 'google' and a.provider_user_id = ?", [googleId]);

    if (users.length === 0) {
        return null;
    }

    return users[0];
};

export const createGoogleUser = async (googleId, username, email, avatarUrl) => {
    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        const [result] = await connection.execute("insert into users (username, email, avatar_url) values (?, ?, ?)",[username, email, avatarUrl]);

        const userId = result.insertId;

        await connection.execute("insert into auth_apps (user_id, provider, provider_user_id) values (?, ?, ?)",[userId, "google", googleId]);

        await connection.commit();

        return {
            id: userId,
            username,
            email,
            avatar_url: avatarUrl
        };

    } 
    catch (error) {
        await connection.rollback();
        throw error;

    } 
    finally {
        connection.release();
    }
};

export const getOrCreateGoogleUser = async (googleId, username, email, avatarUrl, emailVerified) => {
    if (!emailVerified) {
        throw new Error("Google email is not verified");
    }

    email = email.trim().toLowerCase();

    const existingGoogleUser = await findGoogleUser(googleId);

    if (existingGoogleUser) {
        return existingGoogleUser;
    }

    const [users] = await pool.execute("select id, username, email, avatar_url from users where email = ?", [email]);

    if (users.length > 0) {
        const user = users[0];

        await pool.execute("insert into auth_apps (user_id, provider, provider_user_id) values (?, ?, ?)", [user.id, "google", googleId]);

        return user;
    }

    return await createGoogleUser(googleId, username, email, avatarUrl);
};

export const findZohoUser = async (zohoId) => {
    const [users] = await pool.execute("select u.id, u.username, u.email, u.avatar_url from users u join auth_apps a on u.id = a.user_id where a.provider = 'zoho' and a.provider_user_id = ?",[zohoId]);

    if (users.length === 0) {
        return null;
    }

    return users[0];
};

export const createZohoUser = async (zohoId, username, email, avatarUrl) => {
    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        const [result] = await connection.execute("insert into users (username, email, avatar_url) values (?, ?, ?)",[username, email, avatarUrl]);

        const userId = result.insertId;

        await connection.execute("insert into auth_apps (user_id, provider, provider_user_id) values (?, ?, ?)",[userId, "zoho", zohoId]);

        await connection.commit();

        return {
            id: userId,
            username,
            email,
            avatar_url: avatarUrl
        };
    }
    catch (error) {
        await connection.rollback();
        throw error;
    }
    finally {
        connection.release();
    }
};

export const getOrCreateZohoUser = async (zohoId, username, email, avatarUrl, emailVerified) => {
    if (emailVerified !== true) {
        throw new Error("Zoho email is not verified");
    }

    email = email.trim().toLowerCase();

    const existingZohoUser = await findZohoUser(zohoId);

    if (existingZohoUser) {
        return existingZohoUser;
    }

    const [users] = await pool.execute("select id, username, email, avatar_url from users where email = ?", [email]);

    if (users.length > 0) {
        const user = users[0];

        await pool.execute("insert into auth_apps (user_id, provider, provider_user_id) values (?, ?, ?)", [user.id, "zoho", zohoId]);

        return user;
    }

    return await createZohoUser(zohoId, username, email, avatarUrl);
};