import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { AppError } from "./errorHandler.js";

export const AUTH_COOKIE_NAME = "statesync_token";

export function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || !secret.trim()) {
    throw new AppError("JWT_SECRET environment variable is not configured.", 500);
  }
  return secret;
}

export async function requireAuth(req, res, next) {
  try {
    const token = req.cookies?.[AUTH_COOKIE_NAME];
    if (!token) {
      return next(new AppError("Authentication required.", 401));
    }

    const decoded = jwt.verify(token, getJwtSecret());
    const user = await User.findById(decoded.sub).select("_id email name");
    if (!user) {
      return next(new AppError("Authenticated user no longer exists.", 401));
    }

    req.user = {
      id: user._id.toString(),
      email: user.email,
      name: user.name,
    };
    return next();
  } catch (error) {
    if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError") {
      return next(new AppError("Invalid or expired authentication token.", 401));
    }
    return next(error);
  }
}
