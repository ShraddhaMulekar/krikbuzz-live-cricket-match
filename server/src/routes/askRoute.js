import { Router } from "express"
import { askMatch } from "../controllers/ask/AskController.js"
import { authMiddleware } from "../middlewares/authMiddleware.js"

export const askRouter = Router()

askRouter.post("/:id/ask", authMiddleware, askMatch)