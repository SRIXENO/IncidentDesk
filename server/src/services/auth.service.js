const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { User } = require('../models/User');
const ApiError = require('../utils/ApiError');

function signToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
      email: user.email,
    },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN }
  );
}

function serializeUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

async function register({ name, email, password, role }) {
  const existing = await User.findOne({ email }).lean();
  if (existing) {
    throw new ApiError(409, 'Email is already registered');
  }

  const passwordHash = await User.hashPassword(password);
  const user = await User.create({
    name,
    email,
    passwordHash,
    role: role || 'engineer',
  });

  const token = signToken(user);
  return { token, user: serializeUser(user) };
}

async function login({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const isValid = await user.comparePassword(password);
  if (!isValid) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const token = signToken(user);
  return { token, user: serializeUser(user) };
}

async function listUsers() {
  const users = await User.find({})
    .select('_id name email role')
    .sort({ name: 1 })
    .lean();

  return users.map(serializeUser);
}

module.exports = {
  register,
  login,
  listUsers,
  serializeUser,
};
