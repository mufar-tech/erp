const Company = require('../models/Company');
const User = require('../models/User');

exports.getAllCompanies = async (req, res, next) => {
  try {
    const companies = await Company.find().sort({ createdAt: -1 }).lean();

    const companiesWithStats = await Promise.all(companies.map(async (c) => {
      const userCount = await User.countDocuments({ companyId: c._id });
      const adminUsers = await User.find({ companyId: c._id, role: { $in: ['super_admin', 'admin'] } })
        .select('name email role lastLogin')
        .lean();
      return { ...c, userCount, adminUsers };
    }));

    res.json({ success: true, data: companiesWithStats });
  } catch (error) {
    next(error);
  }
};
