import { createDirectConversation as createDirectConversationService } from "../services/conversation.service.js";

export const createDirectConversation = async (req, res) => {
    try {
        const { otherUserId } = req.body;

        const conversation = await createDirectConversationService(
            req.user.id,
            otherUserId
        );

        return res.status(201).json({
            success: true,
            conversation
        });
    }
    catch (error) {
        console.error("Create conversation error:", error);

        return res.status(400).json({
            success: false,
            message: error.message
        });
    }
};