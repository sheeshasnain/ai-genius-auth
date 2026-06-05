require('dotenv').config();

const app = require('./src/app');
const connectDatabase = require('./src/config/database');
const User = require('./src/models/User');

const startServer = async () => {
  try {
    console.log('\n🔌 Connecting to database...');
    await connectDatabase();

    if (process.env.NODE_ENV !== 'production') {
      console.log('\n🌱 Seeding default users...');
      await User.seedUsers();
    }

    const PORT = process.env.PORT || 5000;

    app.listen(PORT, () => {
      console.log('\n' + '='.repeat(55));
      console.log('🚀 AI-Genius Server Started!');
      console.log('='.repeat(55));
      console.log(`📡 URL:         http://localhost:${PORT}`);
      console.log(`🌍 Environment: ${process.env.NODE_ENV}`);
      console.log('='.repeat(55));
      console.log('\n📋 Endpoints:');
      console.log('   POST   /api/auth/register');
      console.log('   POST   /api/auth/login');
      console.log('   POST   /api/auth/refresh');
      console.log('   POST   /api/auth/logout      [Protected]');
      console.log('   GET    /api/auth/me           [Protected]');
      console.log('   GET    /api/ai/free-model     [All Users]');
      console.log('   POST   /api/ai/premium-model  [Premium+Admin]');
      console.log('   DELETE /api/ai/purge-cache    [Admin Only]');
      console.log('\n🧪 Test Accounts:');
      console.log('   Admin:   admin@aigenius.com / Admin@123456');
      console.log('   Premium: alice@example.com  / Alice@123456');
      console.log('   Free:    bob@example.com    / Bob@123456');
      console.log('='.repeat(55) + '\n');
    });

    process.on('unhandledRejection', (err) => {
      console.error('💥 Unhandled Rejection:', err.message);
      process.exit(1);
    });

  } catch (error) {
    console.error('❌ Server failed to start:', error.message);
    process.exit(1);
  }
};

startServer();