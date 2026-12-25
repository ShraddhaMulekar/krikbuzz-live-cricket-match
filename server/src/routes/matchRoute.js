import { Router } from "express"
import {
  getMatch,
  listBalls,
  listMatches,
  simulateMatch,
} from "../controllers/matches/MatchController.js"
import { adminMiddleware, authMiddleware } from "../middlewares/authMiddleware.js"

export const matchRouter = Router()

matchRouter.get("/", listMatches)
matchRouter.get("/:id/balls", listBalls)
matchRouter.get("/:id", getMatch)
matchRouter.post("/:id/simulate", authMiddleware, adminMiddleware, simulateMatch)