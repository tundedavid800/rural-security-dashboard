const { body, param } = require('express-validator');

const loginValidation = [
  body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
];

const incidentValidation = [
  body('community_id').isUUID().withMessage('Valid community_id required'),
  body('incident_type').isIn([
    'armed_attack', 'armed_group_sighting', 'kidnapping', 'cattle_rustling',
    'banditry', 'suspicious_movement', 'ied_found', 'ambush', 'village_raid', 'other',
  ]).withMessage('Invalid incident type'),
  body('description').isLength({ min: 10, max: 2000 }).withMessage('Description: 10-2000 characters'),
  body('threat_level').optional().isInt({ min: 1, max: 5 }).withMessage('Threat level must be 1-5'),
  body('latitude').optional().isFloat({ min: -90, max: 90 }).withMessage('Invalid latitude'),
  body('longitude').optional().isFloat({ min: -180, max: 180 }).withMessage('Invalid longitude'),
];

const communityValidation = [
  body('code').isLength({ min: 2, max: 10 }).trim().withMessage('Code 2-10 chars required'),
  body('name').isLength({ min: 2, max: 150 }).trim().withMessage('Name required'),
  body('state').isLength({ min: 2 }).withMessage('State required'),
  body('lga').isLength({ min: 2 }).withMessage('LGA required'),
  body('latitude').isFloat({ min: 4, max: 14 }).withMessage('Latitude must be within Nigeria (4-14)'),
  body('longitude').isFloat({ min: 2, max: 15 }).withMessage('Longitude must be within Nigeria (2-15)'),
];

function validate(req, res, next) {
  const { validationResult } = require('express-validator');
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({
      error: 'Validation failed',
      details: errors.array().map((e) => ({ field: e.path, message: e.msg })),
    });
  }
  next();
}

module.exports = { loginValidation, incidentValidation, communityValidation, validate };
