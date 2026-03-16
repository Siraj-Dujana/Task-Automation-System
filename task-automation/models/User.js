const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name:       { type: String, required: true, trim: true },
    email:      { type: String, required: true, unique: true, lowercase: true },
    password:   { type: String, required: true, minlength: 6, select: false },
    role:       { type: String, enum: ['admin', 'intern'], default: 'intern' },
    department: { type: String, trim: true },
    isActive:   { type: Boolean, default: true },

    // Notification preferences
    emailReminders: { type: Boolean, default: true }, // opt-in/out of reminder emails
  },
  { timestamps: true }
);

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

userSchema.methods.matchPassword = async function (entered) {
  return await bcrypt.compare(entered, this.password);
};

module.exports = mongoose.model('User', userSchema);
