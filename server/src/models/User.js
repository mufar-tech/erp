const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, minlength: 6, select: false },
  phone: { type: String, trim: true },
  avatar: { type: String },
  role: {
    type: String,
    enum: ['super_admin', 'admin', 'manager', 'staff', 'accountant'],
    default: 'staff',
  },
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
  permissions: [{
    module: String,
    actions: [String],
  }],
  isActive: { type: Boolean, default: true },
  lastLogin: Date,
  refreshToken: { type: String, select: false },
}, { timestamps: true });

userSchema.index({ email: 1 });
userSchema.index({ companyId: 1 });
userSchema.index({ companyId: 1, role: 1 });

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
