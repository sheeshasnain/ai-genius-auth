const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters'],
      select: false,
    },
    role: {
      type: String,
      enum: ['Admin', 'Premium_User', 'Free_User'],
      default: 'Free_User',
    },
    refreshTokens: {
      type: [String],
      default: [],
      select: false,
    },
    tokenVersion: {
      type: Number,
      default: 0,
    },
    passwordChangedAt: {
      type: Date,
    },
    isActive: {
      type: Boolean,
      default: true,
      select: false,
    },
    lastLoginAt: {
      type: Date,
    },
    // Flag to skip password hashing in pre-save hook
    // Used internally by seedUsers to prevent double hashing
    _skipPasswordHash: {
      type: Boolean,
      default: false,
      select: false,
    },
  },
  { timestamps: true }
);

// ─── PRE SAVE HOOKS ───────────────────────────────────────────

userSchema.pre('save', async function () {
  // Skip if password not modified
  if (!this.isModified('password')) return;

  // Skip if flag is set (means password already hashed manually)
  if (this._skipPasswordHash) {
    this._skipPasswordHash = false; // Reset flag
    return;
  }

  // Hash the password
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
});

userSchema.pre('save', function () {
  if (!this.isModified('password') || this.isNew) return;
  this.passwordChangedAt = Date.now() - 1000;
});

// ─── INSTANCE METHODS ─────────────────────────────────────────

userSchema.methods.comparePassword = async function (
  candidatePassword,
  hashedPassword
) {
  return await bcrypt.compare(candidatePassword, hashedPassword);
};

userSchema.methods.changedPasswordAfterToken = function (jwtIssuedAt) {
  if (this.passwordChangedAt) {
    const changedTimestamp = parseInt(
      this.passwordChangedAt.getTime() / 1000,
      10
    );
    return jwtIssuedAt < changedTimestamp;
  }
  return false;
};

userSchema.methods.addRefreshToken = async function (token) {
  const hashedToken = await bcrypt.hash(token, 10);
  if (this.refreshTokens.length >= 5) {
    this.refreshTokens.shift();
  }
  this.refreshTokens.push(hashedToken);
  await this.save({ validateBeforeSave: false });
};

userSchema.methods.removeRefreshToken = async function (token) {
  const results = await Promise.all(
    this.refreshTokens.map(async (hashedToken) => {
      const match = await bcrypt.compare(token, hashedToken);
      return match ? null : hashedToken;
    })
  );
  this.refreshTokens = results.filter(Boolean);
  await this.save({ validateBeforeSave: false });
};

userSchema.methods.isRefreshTokenValid = async function (token) {
  for (const hashedToken of this.refreshTokens) {
    const match = await bcrypt.compare(token, hashedToken);
    if (match) return true;
  }
  return false;
};

// ─── STATIC METHODS ───────────────────────────────────────────

userSchema.statics.seedUsers = async function () {
  const defaultUsers = [
    {
      name: 'System Admin',
      email: 'admin@aigenius.com',
      password: 'Admin@123456',
      role: 'Admin',
    },
    {
      name: 'Premium Alice',
      email: 'alice@example.com',
      password: 'Alice@123456',
      role: 'Premium_User',
    },
    {
      name: 'Free Bob',
      email: 'bob@example.com',
      password: 'Bob@123456',
      role: 'Free_User',
    },
  ];

  for (const userData of defaultUsers) {
    try {
      const exists = await this.findOne({ email: userData.email });

      if (!exists) {
        // Hash password manually before creating
        const salt = await bcrypt.genSalt(12);
        const hashedPassword = await bcrypt.hash(userData.password, salt);

        // Use insertOne via Model directly to skip pre-save hook
        await this.collection.insertOne({
          name: userData.name,
          email: userData.email.toLowerCase(),
          password: hashedPassword,
          role: userData.role,
          refreshTokens: [],
          tokenVersion: 0,
          isActive: true,
          _skipPasswordHash: false,
          createdAt: new Date(),
          updatedAt: new Date(),
        });

        console.log(`✅ Seeded: ${userData.email} (${userData.role})`);
      } else {
        console.log(`ℹ️  Already exists: ${userData.email} (${userData.role})`);
      }
    } catch (err) {
      console.error(`❌ Failed to seed ${userData.email}:`, err.message);
    }
  }
};

const User = mongoose.model('User', userSchema);
module.exports = User;