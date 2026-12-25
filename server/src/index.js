import http from "http"
import dotenv from "dotenv"
import { app } from "./app.js"
import { mongoDb } from "./config/db.js"
import { matchRouter } from "./routes/matchRoute.js"
import { userRouter } from "./routes/userRoute.js"
import { startSimulator } from "./services/simulator.js"
import { initWebSocketHub } from "./ws/hub.js"
import { predictionRouter } from "./routes/predictionRoute.js"
import { chatRouter } from "./routes/chatRoute.js"

dotenv.config()

const port = process.env.PORT || 3000

app.use("/api/auth", userRouter)
app.use("/api/matches", matchRouter)
app.use("/api/matches", predictionRouter)
app.use("/api/matches", chatRouter)

const server = http.createServer(app)
initWebSocketHub(server)

server.listen(port, async () => {
  await mongoDb()
  startSimulator()
  console.log(`Server is running on http://localhost:${port}`)
})