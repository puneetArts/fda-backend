import prisma from "../../config/prisma.js";
import { signAccessToken, signRefreshToken, verifyRefreshToken } from "../../utils/jwt.js";
import { generateOTP, storeOTP, verifyOTP, checkRateLimit, sendOTP } from "../../utils/otp.js";

const sendOTPService = async (phone) => {
  const rate = await checkRateLimit(phone);
  if (!rate.allowed) {
    const err = new Error(`Too many OTP requests. Retry after ${rate.retryAfter} seconds.`);
    err.statusCode = 429;
    throw err;
  }
  const otp = generateOTP();
  await storeOTP(phone, otp);
  return sendOTP(phone, otp);
};

const loginWithOTP = async ({ phone, otp, name, role }) => {
  const result = await verifyOTP(phone, otp);
  if (!result.valid) {
    const err = new Error(result.reason);
    err.statusCode = 401;
    throw err;
  }

  const allowedRoles = ["CUSTOMER", "PARTNER"];
  const assignedRole = allowedRoles.includes(role) ? role : "CUSTOMER";

  let user = await prisma.user.findUnique({ where: { phone } });
  if (!user) {
    user = await prisma.user.create({
      data: { phone, name, roles: [assignedRole], isVerified: true },
    });
  } else {
    user = await prisma.user.update({
      where: { phone },
      data: { isVerified: true, ...(name && !user.name ? { name } : {}) },
    });
  }

  if (!user.isActive) {
    const err = new Error("Account deactivated. Contact support.");
    err.statusCode = 403;
    throw err;
  }

  return issueTokens(user);
};

const rotateRefreshToken = async (token) => {
  const decoded = verifyRefreshToken(token);
  const user = await prisma.user.findUnique({ where: { id: decoded.id } });

  if (!user || user.refreshToken !== token) {
    const err = new Error("Invalid refresh token.");
    err.statusCode = 401;
    throw err;
  }

  return issueTokens(user);
};

const upgradeToPartner = async (user) => {
  if (user.roles.includes("PARTNER")) {
    const err = new Error("Already a partner.");
    err.statusCode = 400;
    throw err;
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { roles: { set: [...user.roles, "PARTNER"] } },
  });

  return issueTokens(updated);
};

const upgradeToDeliveryPartner = async (user) => {
  if (user.roles.includes("DELIVERY_PARTNER")) {
    const err = new Error("Already a delivery partner.");
    err.statusCode = 400;
    throw err;
  }
  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { roles: { set: [...user.roles, "DELIVERY_PARTNER"] } },
  });
  // Auto-create delivery partner profile
  await prisma.deliveryPartner.upsert({
    where: { userId: user.id },
    update: {},
    create: { userId: user.id },
  });
  return issueTokens(updated);
};

const logoutUser = async (userId) => {
  await prisma.user.update({ where: { id: userId }, data: { refreshToken: null } });
};

const issueTokens = async (user) => {
  const payload = { id: user.id, roles: user.roles };
  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);
  await prisma.user.update({ where: { id: user.id }, data: { refreshToken } });
  return {
    accessToken,
    refreshToken,
    user: { id: user.id, name: user.name, phone: user.phone, roles: user.roles },
  };
};

const updateUserProfile = async (userId, name) => {
  const updatedUser = await prisma.user.update({
    where: { id: userId },
    data: { name },
  });
  return { id: updatedUser.id, name: updatedUser.name, phone: updatedUser.phone, roles: updatedUser.roles };
};

export { sendOTPService, loginWithOTP, rotateRefreshToken, upgradeToPartner, upgradeToDeliveryPartner, logoutUser, updateUserProfile };
