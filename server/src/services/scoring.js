import { BallModel } from "../models/ballModel.js"
import { PredictionModel } from "../models/predictionModel.js"

export const BUCKETS = ["0-5", "6-10", "11+"]

export function bucketForRuns(runs) {
  if (runs <= 5) return "0-5"
  if (runs <= 10) return "6-10"
  return "11+"
}

export function pointsForPrediction(predictedBucket, actualRuns) {
  const actualBucket = bucketForRuns(actualRuns)
  const predictedIdx = BUCKETS.indexOf(predictedBucket)
  const actualIdx = BUCKETS.indexOf(actualBucket)

  if (predictedIdx === -1 || actualIdx === -1) return { points: 0, actualBucket }
  const diff = Math.abs(predictedIdx - actualIdx)

  if (diff === 0) return { points: 10, actualBucket }
  if (diff === 1) return { points: 3, actualBucket }
  return { points: 0, actualBucket }
}

export async function scoreCompletedOver({ matchId, cycle, innings, over }) {
  const pending = await PredictionModel.find({
    matchId,
    cycle,
    innings,
    over,
    points: null,
  })

  if (pending.length === 0) {
    return { over, updatedCount: 0 }
  }

  const overBalls = await BallModel.find({ matchId, cycle, innings, over })
  const actualRuns = overBalls.reduce((sum, b) => sum + (b.total || 0), 0)

  const now = new Date()
  await Promise.all(
    pending.map((pred) => {
      const { points, actualBucket } = pointsForPrediction(pred.bucket, actualRuns)
      pred.points = points
      pred.actualRuns = actualRuns
      pred.actualBucket = actualBucket
      pred.scoredAt = now
      return pred.save()
    })
  )

  return {
    over,
    actualRuns,
    actualBucket: bucketForRuns(actualRuns),
    updatedCount: pending.length,
  }
}