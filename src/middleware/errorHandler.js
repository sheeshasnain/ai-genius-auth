const AppError = require('../utils/AppError');

const handleCastError = (err) => {
  return new AppError(`Invalid ${err.path}: ${err.value}`, 400);
};

const handleDuplicateFields = (err) => {
  return new AppError('This email is already registered. Please use a different email.', 400);
};

const handleValidationError = (err) => {
  const errors = Object.values(err.errors).map((el) => el.message);
  return new AppError(`Invalid input: ${errors.join('. ')}`, 400);
};

const globalErrorHandler = (err, req, res, next) => {
  err.statusCode = err.statusCode || 500;
  err.status = err.status || 'error';

  if (process.env.NODE_ENV === 'development') {
    res.status(err.statusCode).json({
      success: false,
      status: err.status,
      error: {
        message: err.message,
        statusCode: err.statusCode,
      },
      stack: err.stack,
    });
  } else {
    let error = { ...err, message: err.message, name: err.name };

    if (err.name === 'CastError') error = handleCastError(err);
    if (err.code === 11000) error = handleDuplicateFields(err);
    if (err.name === 'ValidationError') error = handleValidationError(err);

    if (error.isOperational) {
      res.status(error.statusCode).json({
        success: false,
        status: error.status,
        error: {
          message: error.message,
          statusCode: error.statusCode,
        },
      });
    } else {
      res.status(500).json({
        success: false,
        status: 'error',
        error: {
          message: 'Something went wrong!',
          statusCode: 500,
        },
      });
    }
  }
};

module.exports = globalErrorHandler;