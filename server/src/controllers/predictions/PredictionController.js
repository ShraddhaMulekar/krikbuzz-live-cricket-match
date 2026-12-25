import { BallModel } from "../../models/ballModel.js"
import { MatchModel } from "../../models/matchModel.js"
import { PredictionModel } from "../../models/predictionModel.js"
import { UserModel } from "../../models/userModel.js"
import { BUCKETS } from "../../services/scoring.js"

export async function createPrediction(req, res) {
  const { innings, over, bucket } = req.body || {}
  const parsedInnings = Number(innings)
  const parsedOver = Number(over)

  if (!Number.isInteger(parsedInnings) || (parsedInnings !== 1 && parsedInnings !== 2)) {
    return res.status(400).json({ status: false, message: "innings must be 1 or 2." })
  }

  if (!Number.isInteger(parsedOver) || parsedOver < 1) {
    return res.status(400).json({ status: false, message: "over must be a positive whole number." })
  }

  if (!BUCKETS.includes(bucket)) {
    return res.status(400).json({
      status: false,
      message: "bucket must be one of: 0-5, 6-10, 11+.",
    })
  }

  try {
    const match = await MatchModel.findById(req.params.id)
    if (!match) {
      return res.status(404).json({ status: false, message: "Match not found." })
    }

    if (parsedOver > match.overs) {
      return res.status(400).json({
        status: false,
        message: `over cannot exceed ${match.overs}.`,
      })
    }

    if (parsedInnings !== match.innings) {
      return res.status(409).json({
        status: false,
        message: `Predictions are only open for current innings (${match.innings}).`,
      })
    }

    // Lock as soon as any ball of this over has been bowled
    const overStarted = await BallModel.exists({
      matchId: match._id,
      cycle: match.cycle,
      innings: match.innings,
      over: parsedOver,
    })

    if (overStarted) {
      return res.status(409).json({
        status: false,
        message: `Over ${parsedOver} has already started. Predictions are locked.`,
      })
    }

    const user = await UserModel.findById(req.user.id).select("name")
    const userName = user?.name || req.user.email || "Fan"

    const prediction = await PredictionModel.create({
      matchId: match._id,
      cycle: match.cycle,
      innings: parsedInnings,
      over: parsedOver,
      userId: req.user.id,
      userName,
      bucket,
    })

    return res.status(201).json({ status: true, prediction })
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({
        status: false,
        message: `You already predicted over ${parsedOver}.`,
      })
    }
    return res.status(500).json({ status: false, message: "Could not save prediction." })
  }
}

export async function getMyPredictions(req, res) {
  try {
    const match = await MatchModel.findById(req.params.id)
    if (!match) {
      return res.status(404).json({ status: false, message: "Match not found." })
    }

    const predictions = await PredictionModel.find({
      matchId: match._id,
      cycle: match.cycle,
      userId: req.user.id,
    }).sort({ innings: -1, over: -1 })

    return res.json({ status: true, predictions })
  } catch {
    return res.status(500).json({ status: false, message: "Could not load predictions." })
  }
}

export async function getLeaderboard(req, res) {
  try {
    const match = await MatchModel.findById(req.params.id)
    if (!match) {
      return res.status(404).json({ status: false, message: "Match not found." })
    }

    const rows = await PredictionModel.aggregate([
      { $match: { matchId: match._id, points: { $ne: null } } },
      {
        $group: {
          _id: "$userId",
          name: { $last: "$userName" },
          points: { $sum: "$points" },
          predictions: { $sum: 1 },
          exactHits: {
            $sum: { $cond: [{ $eq: ["$points", 10] }, 1, 0] },
          },
        },
      },
      { $sort: { points: -1, exactHits: -1, name: 1 } },
      { $limit: 50 },
    ])

    const leaderboard = rows.map((row, index) => ({
      rank: index + 1,
      userId: row._id,
      name: row.name,
      points: row.points,
      predictions: row.predictions,
      exactHits: row.exactHits,
    }))

    return res.json({ status: true, leaderboard })
  } catch {
    return res.status(500).json({ status: false, message: "Could not load leaderboard." })
  }
}