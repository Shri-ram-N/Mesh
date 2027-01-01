import pool from "../config/database.js";

export const createDirectConversation = async (userId, otherUserId) => {
    if (Number(userId) === Number(otherUserId)) {
        throw new Error("Cannot create a conversation with yourself");
    }

    const [users] = await pool.execute("select id from users where id = ?", [otherUserId]);

    if (users.length === 0) {
        throw new Error("User not found");
    }

    const directKey = [userId, otherUserId].sort((a, b) => a - b).join(":");

    const [existing] = await pool.execute("select id, conversation_type_id, created_by, created_at from conversations where direct_key = ?", [directKey]);

    if (existing.length > 0) {
        return {
            id: existing[0].id,
            conversation_type_id: existing[0].conversation_type_id,
            created_by: existing[0].created_by,
            created_at: existing[0].created_at
        };
    }

    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        const [result] = await connection.execute("insert into conversations (conversation_type_id, direct_key, created_by) values (1, ?, ?)",[directKey, userId]);

        const conversationId = result.insertId;

        const [conversations] = await connection.execute("select id, conversation_type_id, created_by, created_at from conversations where id = ?",[conversationId]);

        await connection.execute("insert into conversation_members (conversation_id, user_id, role) values (?, ?, 'member'), (?, ?, 'member')",[conversationId, userId, conversationId, otherUserId]);

        await connection.commit();

        return conversations[0];
    }
    catch (error) {
        await connection.rollback();
        throw error;
    }
    finally {
        connection.release();
    }
};