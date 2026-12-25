import mongoose from "mongoose"

const ballSchema = new mongoose.Schema(
  {
    matchId: { type: String, required: true, index: true },
    seq: { type: Number, required: true },
    cycle: { type: Number, required: true },
    innings: { type: Number, required: true },
    over: { type: Number, required: true },
    ball: { type: Number, required: true },
    runs: { type: Number, required: true },
    extra: { type: String, default: null },
    extraRuns: { type: Number, default: 0 },
    total: { type: Number, required: true },
    legal: { type: Boolean, required: true },
    wicket: { type: Boolean, default: false },
    batter: { type: String, required: true },
    bowler: { type: String, required: true },
    summary: { type: String, required: true },
    commentary: { type: String, default: null },
  },
  { timestamps: true }
)

ballSchema.index({ matchId: 1, seq: 1 }, { unique: true })

export const BallModel = mongoose.model("Ball", ballSchema)