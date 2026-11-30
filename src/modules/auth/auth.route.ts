import { Router } from "express";
import { authController } from "./auth.controller";

const router = Router();
// /api/v1/auth/signup
// /api/v1/auth/login

router.post("/signup", authController.signupUser);
router.post("/login", authController.loginUser);

export const authRoute = router;
