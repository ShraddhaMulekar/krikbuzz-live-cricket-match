import { Router } from "express"
import { getMatch, listBalls, listMatches } from "../controllers/matches/MatchController.js"

export const matchRouter = Router()

matchRouter.get("/", listMatches)
matchRouter.get("/:id/balls", listBalls)
matchRouter.get("/:id", getMatch)
