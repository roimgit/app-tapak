import { Router } from "express";
import {
  forgotPasswordHandler,
  loginHandler,
  registerHandler,
  resendVerificationHandler,
  resetPasswordHandler,
  logoutHandler,
  meHandler,
  verifyCodeHandler,
  verifyEmailHandler,
  googleAuthHandler,
  googleCallbackHandler,
} from "./auth.controller";
import { kakaoAuthHandler, kakaoCallbackHandler } from "./kakao.oauth";

const router = Router();

router.post("/login", loginHandler);
router.post("/register", registerHandler);
router.get("/verify-email", verifyEmailHandler);
router.get("/verify", verifyEmailHandler);
router.post("/verify-code", verifyCodeHandler);
router.post("/resend-verification", resendVerificationHandler);
router.post("/forgot-password", forgotPasswordHandler);
router.post("/reset-password", resetPasswordHandler);
router.get("/me", meHandler);
router.post("/logout", logoutHandler);

// Google OAuth 2.0 Endpoints
router.get("/google", googleAuthHandler);
router.get("/google/callback", googleCallbackHandler);
router.get("/callback/google", googleCallbackHandler);

// KakaoTalk OAuth 2.0 Endpoints
router.get("/kakao", kakaoAuthHandler);
router.get("/kakao/callback", kakaoCallbackHandler);
router.get("/callback/kakao", kakaoCallbackHandler);

export default router;
