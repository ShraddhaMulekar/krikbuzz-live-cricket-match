import Router from 'express';
import { SignupController } from '../controllers/users/SignupController.js';
import { LogInController } from '../controllers/users/LogInController.js';

export const userRouter = Router()

userRouter.post("/signup", SignupController)
userRouter.post("/login", LogInController)