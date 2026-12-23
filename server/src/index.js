import { app } from "./app.js"
import dotenv from "dotenv"
dotenv.config()
import {mongoDb} from "./config/db.js"

const port = process.env.PORT || 5000

app.listen(port, async()=>{
    await mongoDb()
    console.log(`Server is running on http://localhost:${port}`)
})