import { Router } from "express"
import { listChatMessages, postChatMessage } from "../controllers/chat/ChatController.js"
import { authMiddleware } from "../middlewares/authMiddleware.js"
import { chatRateLimit } from "../middlewares/rateLimit.js"

export const chatRouter = Router()

chatRouter.get("/:id/chat", authMiddleware, listChatMessages)
chatRouter.post("/:id/chat", authMiddleware, chatRateLimit, postChatMessage)