import { Router } from "express"
import {
  createPrediction,
  getLeaderboard,
  getMyPredictions,
} from "../controllers/predictions/PredictionController.js"
import { authMiddleware } from "../middlewares/authMiddleware.js"

export const predictionRouter = Router()

predictionRouter.post("/:id/predictions", authMiddleware, createPrediction)
predictionRouter.get("/:id/predictions/mine", authMiddleware, getMyPredictions)
predictionRouter.get("/:id/leaderboard", getLeaderboard)