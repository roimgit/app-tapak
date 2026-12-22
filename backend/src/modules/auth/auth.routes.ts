import { Router } from "express";
import {
  loginHandler,
  registerHandler,
  logoutHandler,
  meHandler,
  googleAuthHandler,
  googleCallbackHandler,
} from "./auth.controller";

const router = Router();

router.post("/login", loginHandler);
router.post("/register", registerHandler);
router.get("/me", meHandler);
router.post("/logout", logoutHandler);

// Google OAuth 2.0 Endpoints
router.get("/google", googleAuthHandler);
router.get("/google/callback", googleCallbackHandler);
router.get("/callback/google", googleCallbackHandler);

export default router;
