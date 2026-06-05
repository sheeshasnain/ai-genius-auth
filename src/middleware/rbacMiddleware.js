const AppError = require('../utils/AppError');

const restrictTo = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Please log in first.', 401));
    }

    if (!roles.includes(req.user.role)) {
      return next(
        new AppError(
          `Access denied. Required roles: [${roles.join(', ')}]. Your role: ${req.user.role}`,
          403
        )
      );
    }

    next();
  };
};

module.exports = { restrictTo };