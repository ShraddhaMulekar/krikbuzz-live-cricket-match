import jwt from "jsonwebtoken"

export const authMiddleware = async(req, res, next)=>{
    const authHeader = req.headers.authorization || ""
    const token = authHeader.startsWith("Bearer ") ? authHeader.split(" ")[1] : null
    
    if(!token){
        return res.status(401).json({
            message: "Login required!",
            status: false
        })
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET)
        req.user = decoded
        return next()
    } catch (error) {
        return res.status(401).json({
            message:"Error in auth middleware!",
            status: false
        })
    }
}

export const adminMiddleware = async(req, res, next)=>{
    try {
        if(req.user.role !== "admin"){
            return res.status(403).message({
                message:"Only for Admin",
                status: false
            })
        }
        return next()
    } catch (error) {
        return res.status(401).json({
            message:"Its only for Admin!",
            status: false
        })
    }
}