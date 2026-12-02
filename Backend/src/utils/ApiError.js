'use strict';
class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
    this.isOperational = true;
  }
  static badRequest(msg = 'Yêu cầu không hợp lệ', details, code = 'BAD_REQUEST') { return new ApiError(400, code, msg, details); }
  static validation(details) { return new ApiError(422, 'VALIDATION_ERROR', 'Dữ liệu không hợp lệ', details); }
  static unauthorized(msg = 'Chưa đăng nhập hoặc phiên đã hết hạn', code = 'UNAUTHORIZED') { return new ApiError(401, code, msg); }
  static forbidden(msg = 'Bạn không có quyền thực hiện thao tác này', code = 'FORBIDDEN') { return new ApiError(403, code, msg); }
  static notFound(msg = 'Không tìm thấy dữ liệu', code = 'NOT_FOUND') { return new ApiError(404, code, msg); }
  static conflict(msg = 'Dữ liệu bị xung đột', code = 'CONFLICT') { return new ApiError(409, code, msg); }
  static tooMany(msg = 'Quá nhiều yêu cầu, vui lòng thử lại sau', code = 'TOO_MANY_REQUESTS') { return new ApiError(429, code, msg); }
  static paymentRequired(msg, details, code = 'PAYMENT_REQUIRED') { return new ApiError(402, code, msg, details); }
  static unavailable(msg = 'Dịch vụ tạm thời không khả dụng', code = 'SERVICE_UNAVAILABLE') { return new ApiError(503, code, msg); }
}
module.exports = ApiError;
