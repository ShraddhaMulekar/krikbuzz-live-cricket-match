import mongoose from "mongoose"

const predictionSchema = new mongoose.Schema(
  {
    matchId: { type: String, required: true, index: true },
    cycle: { type: Number, required: true },
    innings: { type: Number, required: true },
    over: { type: Number, required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    userName: { type: String, required: true },
    bucket: { type: String, enum: ["0-5", "6-10", "11+"], required: true },
    points: { type: Number, default: null },
    actualRuns: { type: Number, default: null },
    actualBucket: { type: String, default: null },
    scoredAt: { type: Date, default: null },
  },
  { timestamps: true }
)

predictionSchema.index(
  { matchId: 1, cycle: 1, innings: 1, over: 1, userId: 1 },
  { unique: true }
)

export const PredictionModel = mongoose.model("Prediction", predictionSchema)