/**
 * Application constants and enums
 */

const USER_ROLES = {
  PROVIDER: 'PROVIDER',
  REVIEWER: 'REVIEWER',
  ADMIN: 'ADMIN'
};

const REQUEST_STATUS = {
  PENDING: 'PENDING',
  UNDER_REVIEW: 'UNDER_REVIEW',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED'
};

module.exports = {
  USER_ROLES,
  REQUEST_STATUS
};
