import Router from 'express';

export const userRouter = Router()

userRouter.get("/", (req, res) => {
    res.json({ message: "User route is working!" })
    console.log("User route endpoint hit")
})