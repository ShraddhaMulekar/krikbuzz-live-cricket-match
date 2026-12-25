import jwt from "jsonwebtoken"

export const authMiddleware = async (req, res, next) => {
  const authHeader = req.headers.authorization || ""
  const token = authHeader.startsWith("Bearer ") ? authHeader.split(" ")[1] : null

  if (!token) {
    return res.status(401).json({
      message: "Login required!",
      status: false,
    })
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    req.user = decoded
    return next()
  } catch {
    return res.status(401).json({
      message: "Error in auth middleware!",
      status: false,
    })
  }
}

export const adminMiddleware = async (req, res, next) => {
  try {
    if (!req.user || req.user.role !== "admin") {
      return res.status(403).json({
        message: "Only for Admin",
        status: false,
      })
    }
    return next()
  } catch {
    return res.status(403).json({
      message: "Only for Admin",
      status: false,
    })
  }
}