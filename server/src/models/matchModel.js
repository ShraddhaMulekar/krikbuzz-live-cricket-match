import mongoose from "mongoose"

const matchSchema = new mongoose.Schema(
  {
    _id: { type: String },
    title: { type: String, required: true },
    teams: { type: [String], required: true },
    batting: { type: String, required: true },
    bowling: { type: String, required: true },
    status: { type: String, enum: ["live", "upcoming", "completed"], default: "live" },
    format: { type: String, default: "T20" },
    overs: { type: Number, default: 20 },
    innings: { type: Number, default: 1 },
    cycle: { type: Number, default: 1 },
    target: { type: Number, default: null },
  },
  { timestamps: true }
)

export const MatchModel = mongoose.model("Match", matchSchema)
