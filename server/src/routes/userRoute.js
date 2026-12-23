import Router from 'express';
import { SignupController } from '../controllers/users/SignupController.js';

export const userRouter = Router()

userRouter.post("/signup", SignupController)