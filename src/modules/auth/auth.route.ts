// src/modules/auth/auth.route.ts
import { Router } from "express";

import validateRequest from "../../middlewares/validate-request.js";
import { authController } from "./auth.controller.js";
import { authValidation } from "./auth.validation.js";

const router = Router();

router.post(
  "/signup",
  validateRequest(authValidation.signUpSchema),
  authController.signUpUser,
);

router.post(
  "/login",
  validateRequest(authValidation.signInSchema),
  authController.signInUser,
);

export default router;
