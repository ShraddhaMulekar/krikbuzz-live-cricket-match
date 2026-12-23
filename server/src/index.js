import { app } from "./app.js"
import dotenv from "dotenv"
import {mongoDb} from "./config/db.js"
import { userRouter } from "./routes/userRoute.js"

dotenv.config()

const port = process.env.PORT || 5000

app.use("/api/auth", userRouter)

app.listen(port, async()=>{
    await mongoDb()
    console.log(`Server is running on http://localhost:${port}`)
})