import { Request, Response, NextFunction } from "express";
import { loginRateLimiter } from "../libs/utils/upstash";

export const loginLimiter = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const identifier = req.ip || "unknown";

    const { success, remaining, reset } =
      await loginRateLimiter.limit(identifier);

    res.setHeader("X-RateLimit-Remaining", remaining);

    if (!success) {
      return res.status(429).json({
        message: "Too many login attempts. Please try again later.",
        retryAfter: reset,
      });
    }

    next();
  } catch (err) {
    console.error("Rate limiter error:", err);

    // If Upstash has a problem, allow the request to continue.
    next();
  }
};
