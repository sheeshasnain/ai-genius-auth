const { verifyAccessToken } = require('../utils/tokenUtils');
const AppError = require('../utils/AppError');
const User = require('../models/User');

const protect = async (req, res, next) => {
  try {
    // Step 1: Get token from header
    let token;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return next(new AppError('You are not logged in. Please log in to get access.', 401));
    }

    // Step 2: Verify token
    let decoded;
    try {
      decoded = verifyAccessToken(token);
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return next(new AppError('Your token has expired. Please refresh your token.', 401));
      }
      return next(new AppError('Invalid token. Please log in again.', 401));
    }

    // Step 3: Check if user still exists
    const currentUser = await User.findById(decoded.id);
    if (!currentUser) {
      return next(new AppError('The user belonging to this token no longer exists.', 401));
    }

    // Step 4: Check if password changed after token issued
    if (currentUser.changedPasswordAfterToken(decoded.iat)) {
      return next(new AppError('User recently changed password. Please log in again.', 401));
    }

    // Step 5: Attach user to request
    req.user = {
      id: currentUser._id,
      email: currentUser.email,
      role: currentUser.role,
      name: currentUser.name,
    };

    next();
  } catch (error) {
    next(new AppError('Authentication failed.', 500));
  }
};

module.exports = { protect };