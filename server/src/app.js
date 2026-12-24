import cors from "cors"
import express from "express"

export const app = express()
app.use(cors())
app.use(express.json())

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" })
  console.log("Health check endpoint hit")
})