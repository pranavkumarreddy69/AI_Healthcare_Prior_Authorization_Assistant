const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const userModel = require('../models/userModel');
const auditService = require('../services/auditService');

/**
 * Generate a JWT token for the user
 * @param {object} user 
 * @returns {string} JWT Token
 */
function generateToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '24h' }
  );
}

/**
 * Handle provider registration
 */
async function register(req, res) {
  const { email, password, firstName, lastName, npiNumber, organization } = req.body;

  try {
    // Check if user already exists
    const existingUser = await userModel.findByEmail(email);
    if (existingUser) {
      return res.status(409).json({ error: 'A user with this email address already exists.' });
    }

    // Hash the password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Save user in DB (forces role to PROVIDER internally)
    const newUser = await userModel.createProvider({
      email,
      passwordHash,
      firstName,
      lastName,
      npiNumber,
      organization
    });

    // Generate JWT token
    const token = generateToken(newUser);

    // Exclude password_hash (returned object doesn't have password_hash, but let's be explicitly safe)
    res.status(201).json({
      message: 'Provider account registered successfully.',
      token,
      user: {
        id: newUser.id,
        email: newUser.email,
        role: newUser.role,
        firstName: newUser.first_name,
        lastName: newUser.last_name,
        npiNumber: newUser.npi_number,
        organization: newUser.organization
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Internal server error during user registration.' });
  }
}

/**
 * Handle user login
 */
async function login(req, res) {
  const { email, password } = req.body;

  try {
    // Find user by email
    const user = await userModel.findByEmail(email);
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    // Check password
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    // Block disabled accounts on login
    if (user.is_enabled === false) {
      return res.status(401).json({ error: 'Your account has been disabled. Please contact an administrator.' });
    }

    // Generate JWT token
    const token = generateToken(user);

    // Audit log user login
    await auditService.logEvent({
      actorId: user.id,
      action: 'USER_LOGIN',
      targetType: 'users',
      targetId: user.id,
      details: { email: user.email, role: user.role }
    });

    res.status(200).json({
      message: 'Logged in successfully.',
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        firstName: user.first_name,
        lastName: user.last_name,
        npiNumber: user.npi_number,
        organization: user.organization
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error during login.' });
  }
}

/**
 * Handle fetching authenticated user profile
 */
async function getMe(req, res) {
  // User is already attached to req.user by requireAuth middleware
  res.status(200).json({
    user: {
      id: req.user.id,
      email: req.user.email,
      role: req.user.role,
      firstName: req.user.first_name,
      lastName: req.user.last_name,
      npiNumber: req.user.npi_number,
      organization: req.user.organization
    }
  });
}

/**
 * Handle user logout
 */
async function logout(req, res) {
  try {
    // Audit log logout event
    await auditService.logEvent({
      actorId: req.user.id,
      action: 'USER_LOGOUT',
      targetType: 'users',
      targetId: req.user.id,
      details: { email: req.user.email, role: req.user.role }
    });

    res.status(200).json({ message: 'Logged out successfully.' });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ error: 'Internal server error during logout.' });
  }
}

module.exports = {
  register,
  login,
  getMe,
  logout
};
