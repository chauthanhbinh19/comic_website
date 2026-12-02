'use strict';
const ApiError = require('../utils/ApiError');
const logger = require('../utils/logger');
const env = require('../config/env');

const notFound = (req, res, next) => next(ApiError.notFound(`Không tìm thấy ${req.method} ${req.originalUrl}`, 'ROUTE_NOT_FOUND'));

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let e = err;
  if (!(e instanceof ApiError)) {
    if (e.name === 'SequelizeUniqueConstraintError') e = ApiError.conflict('Dữ liệu đã tồn tại', 'DUPLICATE');
    else if (e.name === 'SequelizeValidationError') e = ApiError.validation(e.errors.map(x => ({ field: x.path, message: x.message })));
    else if (e.name === 'SequelizeForeignKeyConstraintError') e = ApiError.conflict('Dữ liệu đang được tham chiếu hoặc tham chiếu không tồn tại', 'FK_CONSTRAINT');
    else if (e.type === 'entity.parse.failed') e = ApiError.badRequest('JSON không hợp lệ');
    else if (e.type === 'entity.too.large') e = new ApiError(413, 'PAYLOAD_TOO_LARGE', 'Dữ liệu quá lớn');
    else if (e.name === 'MulterError') e = ApiError.badRequest(`Upload lỗi: ${e.message}`, undefined, 'UPLOAD_ERROR');
  }
  const status = e.status || 500;
  if (status >= 500) logger.error(err.message, { requestId: req.id, path: req.originalUrl, stack: env.isProd ? undefined : err.stack });
  res.status(status).json({
    success: false,
    error: {
      code: e.code || 'INTERNAL_ERROR',
      message: status >= 500 && env.isProd ? 'Lỗi hệ thống' : e.message,
      ...(e.details ? { details: e.details } : {}),
      request_id: req.id,
    },
  });
}
module.exports = { notFound, errorHandler };
