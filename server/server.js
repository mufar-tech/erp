const app = require('./src/app');
const connectDB = require('./src/config/db');
const env = require('./src/config/env');
const User = require('./src/models/User');
const Company = require('./src/models/Company');

const startServer = async () => {
  try {
    await connectDB();
    console.log('Database connected successfully');

    const adminExists = await User.findOne({ email: env.adminEmail });
    if (!adminExists) {
      const company = await Company.create({
        name: env.adminCompany,
        email: env.adminEmail,
      });

      await User.create({
        name: 'Super Admin',
        email: env.adminEmail,
        password: env.adminPassword,
        role: 'super_admin',
        companyId: company._id,
      });

      console.log(`Default admin created: ${env.adminEmail} / ${env.adminPassword}`);
    }

    app.listen(env.port, () => {
      console.log(`MuFar Business ERP server running on port ${env.port} in ${env.nodeEnv} mode`);
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
};

startServer();
