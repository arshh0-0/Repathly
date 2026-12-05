import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { AUTH_COOKIE_NAME, getJwtSecret } from "../middleware/authMiddleware.js";
import { AppError } from "../middleware/errorHandler.js";
import {
  validateLoginInput,
  validateRegisterInput,
} from "../middleware/validateRequest.js";
import User from "../models/User.js";

function getCookieOptions() {
  const isProd = process.env.NODE_ENV === "production";
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: "/",
  };
}

function issueAuthCookie(res, user) {
  const token = jwt.sign(
    { sub: user._id.toString(), email: user.email },
    getJwtSecret(),
    { expiresIn: "7d" },
  );
  res.cookie(AUTH_COOKIE_NAME, token, getCookieOptions());
}

function sanitizeUser(user) {
  return {
    id: user._id.toString(),
    email: user.email,
    name: user.name,
    createdAt: user.createdAt,
  };
}

export async function register(req, res, next) {
  try {
    const { name, email, password } = req.body || {};
    validateRegisterInput({ name, email, password });

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return next(new AppError("An account with this email already exists.", 409));
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
    });

    issueAuthCookie(res, user);
    return res.status(201).json({
      status: "success",
      user: sanitizeUser(user),
    });
  } catch (error) {
    return next(error);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body || {};
    validateLoginInput({ email, password });

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select("+passwordHash");
    if (!user) {
      return next(new AppError("Invalid email or password.", 401));
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return next(new AppError("Invalid email or password.", 401));
    }

    issueAuthCookie(res, user);
    return res.status(200).json({
      status: "success",
      user: sanitizeUser(user),
    });
  } catch (error) {
    return next(error);
  }
}

export function logout(req, res) {
  const { maxAge: _maxAge, ...clearOptions } = getCookieOptions();
  res.clearCookie(AUTH_COOKIE_NAME, clearOptions);
  return res.status(200).json({
    status: "success",
    message: "Logged out successfully.",
  });
}

export function getMe(req, res) {
  return res.status(200).json({
    status: "success",
    user: req.user,
  });
}
