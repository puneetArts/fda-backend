import * as authService from "./auth.service.js";
import { sendSuccess, sendError } from "../../utils/response.js";

const requestOTP = async (req, res, next) => {
  try {
    const { phone } = req.body;
    if (!phone) return sendError(res, 400, "Phone number is required.");
    const result = await authService.sendOTPService(phone);
    sendSuccess(res, 200, "OTP sent successfully.", {
      ...(process.env.NODE_ENV === "development" && { otp: result.devOtp }),
    });
  } catch (err) { next(err); }
};

const verifyOTPHandler = async (req, res, next) => {
  try {
    const { phone, otp } = req.body;
    if (!phone || !otp) return sendError(res, 400, "Phone and OTP are required.");
    const data = await authService.loginWithOTP(req.body);
    sendSuccess(res, 200, "Login successful.", data);
  } catch (err) { next(err); }
};

const refreshToken = async (req, res, next) => {
  try {
    const { refreshToken: token } = req.body;
    if (!token) return sendError(res, 400, "Refresh token is required.");
    const data = await authService.rotateRefreshToken(token);
    sendSuccess(res, 200, "Token refreshed.", data);
  } catch (err) { next(err); }
};

const partnerUpgrade = async (req, res, next) => {
  try {
    const data = await authService.upgradeToPartner(req.user);
    sendSuccess(res, 200, "Account upgraded to Partner.", data);
  } catch (err) { next(err); }
};

const deliveryPartnerUpgrade = async (req, res, next) => {
  try {
    const data = await authService.upgradeToDeliveryPartner(req.user);
    sendSuccess(res, 200, "Account upgraded to Delivery Partner.", data);
  } catch (err) { next(err); }
};

const getMe = (req, res) => {
  sendSuccess(res, 200, "Profile fetched.", { user: req.user });
};

const logout = async (req, res, next) => {
  try {
    await authService.logoutUser(req.user.id);
    sendSuccess(res, 200, "Logged out successfully.", {});
  } catch (err) { next(err); }
};

const updateProfile = async (req, res, next) => {
  try {
    const { name } = req.body;
    if (!name) return sendError(res, 400, "Name is required.");
    const data = await authService.updateUserProfile(req.user.id, name);
    sendSuccess(res, 200, "Profile updated successfully.", data);
  } catch (err) { next(err); }
};

export { requestOTP, verifyOTPHandler, refreshToken, partnerUpgrade, deliveryPartnerUpgrade, getMe, logout, updateProfile };
