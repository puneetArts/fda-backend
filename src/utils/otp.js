import crypto from "crypto";
import redis from "../config/redis.js";

const OTP_EXPIRY = parseInt(process.env.OTP_EXPIRY_SECONDS) || 300;
const RATE_LIMIT_MAX = parseInt(process.env.OTP_RATE_LIMIT_MAX) || 3;
const RATE_LIMIT_WINDOW = parseInt(process.env.OTP_RATE_LIMIT_WINDOW_MINUTES) || 60;

const generateOTP = () => crypto.randomInt(100000, 999999).toString();

const storeOTP = async (phone, otp) => {
  await redis.setex(`otp:${phone}`, OTP_EXPIRY, otp);
};

const verifyOTP = async (phone, otp) => {
  const stored = await redis.get(`otp:${phone}`);
  if (!stored) return { valid: false, reason: "OTP expired or not requested." };
  if (stored !== otp) return { valid: false, reason: "Invalid OTP." };
  await redis.del(`otp:${phone}`);
  return { valid: true };
};

const checkRateLimit = async (phone) => {
  if (process.env.NODE_ENV === "development") return { allowed: true };
  const key = `otp_rate:${phone}`;
  const count = await redis.incr(key);
  if (count === 1) await redis.expire(key, RATE_LIMIT_WINDOW * 60);
  if (count > RATE_LIMIT_MAX) {
    const ttl = await redis.ttl(key);
    return { allowed: false, retryAfter: ttl };
  }
  return { allowed: true };
};

const sendOTP = async (phone, otp) => {
  if (process.env.NODE_ENV === "development") {
    console.log(`[DEV OTP] ${phone}: ${otp}`);
    return { devOtp: otp };
  }
  // TODO: swap with Twilio / MSG91 / AWS SNS
  return {};
};

export { generateOTP, storeOTP, verifyOTP, checkRateLimit, sendOTP };
