import { verifyAccessToken } from "../utils/jwt.js";
import { sendError } from "../utils/response.js";
import prisma from "../config/prisma.js";

const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith("Bearer ")) {
      return sendError(res, 401, "Not authorized. No token provided.");
    }
    const token = authHeader.split(" ")[1];
    const decoded = verifyAccessToken(token);

    const user = await prisma.user.findUnique({ where: { id: decoded.id } });
    if (!user || !user.isActive) {
      return sendError(res, 401, "User not found or deactivated.");
    }

    req.user = user;
    next();
  } catch {
    return sendError(res, 401, "Invalid or expired token.");
  }
};

const restrictTo = (...roles) => (req, res, next) => {
  const hasRole = roles.some((role) => req.user.roles.includes(role));
  if (!hasRole) {
    return sendError(res, 403, "You do not have permission to perform this action.");
  }
  next();
};

export { protect, restrictTo };
