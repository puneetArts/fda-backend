const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || "Internal Server Error";

  if (err.code === "P2002") {
    const field = err.meta?.target?.[0] || "field";
    message = `${field} already exists.`;
    statusCode = 409;
  }

  if (err.code === "P2025") {
    message = "Record not found.";
    statusCode = 404;
  }

  if (err.name === "JsonWebTokenError") { message = "Invalid token."; statusCode = 401; }
  if (err.name === "TokenExpiredError") { message = "Token expired."; statusCode = 401; }

  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
  });
};

export default errorHandler;
