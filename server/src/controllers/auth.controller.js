const authService = require('../services/auth.service');

async function register(req, res, next) {
  try {
    const result = await authService.register(req.body);
    res.status(201).json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
}

async function login(req, res, next) {
  try {
    const result = await authService.login(req.body);
    res.status(200).json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
}

async function me(req, res) {
  res.status(200).json({
    success: true,
    user: authService.serializeUser(req.user),
  });
}

async function listUsers(_req, res, next) {
  try {
    const users = await authService.listUsers();
    res.status(200).json({ success: true, data: users });
  } catch (error) {
    next(error);
  }
}

module.exports = { register, login, me, listUsers };
