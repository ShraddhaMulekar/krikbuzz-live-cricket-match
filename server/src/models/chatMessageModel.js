import mongoose from "mongoose"

const chatMessageSchema = new mongoose.Schema(
  {
    matchId: { type: String, required: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    userName: { type: String, required: true },
    text: { type: String, required: true, maxlength: 500 },
  },
  { timestamps: true }
)

chatMessageSchema.index({ matchId: 1, createdAt: -1 })

export const ChatMessageModel = mongoose.model("ChatMessage", chatMessageSchema)