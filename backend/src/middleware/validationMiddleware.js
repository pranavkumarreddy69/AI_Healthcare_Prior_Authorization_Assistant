/**
 * Authentication and input validation middleware
 */

/**
 * Validate user registration payload
 */
function validateRegister(req, res, next) {
  const { email, password, firstName, lastName, npiNumber, organization } = req.body;

  if (!email || !email.includes('@')) {
    return res.status(400).json({ error: 'A valid email address is required.' });
  }

  if (!password || password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
  }

  if (!firstName || !firstName.trim()) {
    return res.status(400).json({ error: 'First name is required.' });
  }

  if (!lastName || !lastName.trim()) {
    return res.status(400).json({ error: 'Last name is required.' });
  }

  // NPI validation: exactly 10 digits
  if (!npiNumber || !/^\d{10}$/.test(npiNumber)) {
    return res.status(400).json({ error: 'A valid 10-digit National Provider Identifier (NPI) is required.' });
  }

  if (!organization || !organization.trim()) {
    return res.status(400).json({ error: 'Organization name is required.' });
  }

  next();
}

/**
 * Validate user login payload
 */
function validateLogin(req, res, next) {
  const { email, password } = req.body;

  if (!email || !email.includes('@')) {
    return res.status(400).json({ error: 'A valid email address is required.' });
  }

  if (!password) {
    return res.status(400).json({ error: 'Password is required.' });
  }

  next();
}

module.exports = {
  validateRegister,
  validateLogin
};
