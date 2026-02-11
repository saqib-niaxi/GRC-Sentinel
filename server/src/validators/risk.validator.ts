import { body } from 'express-validator';

const threatAnalysisValidator = {
  assetCriticality: body('assets.*.threats.*.analysis.assetCriticality')
    .optional()
    .isInt({ min: 1, max: 27 })
    .withMessage('Asset criticality must be between 1 and 27'),
  likelihood: body('assets.*.threats.*.analysis.likelihood')
    .optional()
    .isInt({ min: 1, max: 27 })
    .withMessage('Likelihood must be between 1 and 27'),
  impact: body('assets.*.threats.*.analysis.impact')
    .optional()
    .isInt({ min: 1, max: 3 })
    .withMessage('Impact must be between 1 and 3'),
};

const threatTreatmentValidator = {
  option: body('assets.*.threats.*.treatment.option')
    .optional()
    .isIn(['Accept', 'Mitigate', 'Transfer', 'Avoid', 'Share'])
    .withMessage('Invalid treatment option'),
};

/**
 * Create risk validator
 */
export const createRiskValidator = [
  body('riskId')
    .trim()
    .notEmpty()
    .withMessage('Risk ID is required')
    .isLength({ max: 100 })
    .withMessage('Risk ID cannot exceed 100 characters'),
  body('owner')
    .optional()
    .trim()
    .isLength({ max: 200 })
    .withMessage('Owner cannot exceed 200 characters'),
  body('assets')
    .isArray()
    .withMessage('Assets must be an array'),
  body('assets.*.name')
    .trim()
    .notEmpty()
    .withMessage('Asset name is required')
    .isLength({ max: 200 })
    .withMessage('Asset name cannot exceed 200 characters'),
  body('assets.*.threats')
    .optional()
    .isArray()
    .withMessage('Threats must be an array'),
  body('assets.*.threats.*.description')
    .optional()
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Threat description cannot exceed 2000 characters'),
  body('assets.*.threats.*.owner')
    .optional()
    .trim()
    .isLength({ max: 200 })
    .withMessage('Threat owner cannot exceed 200 characters'),
  ...Object.values(threatAnalysisValidator),
  ...Object.values(threatTreatmentValidator),
];

/**
 * Update risk validator
 */
export const updateRiskValidator = [
  body('riskId')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Risk ID cannot be empty')
    .isLength({ max: 100 })
    .withMessage('Risk ID cannot exceed 100 characters'),
  body('owner')
    .optional()
    .trim()
    .isLength({ max: 200 })
    .withMessage('Owner cannot exceed 200 characters'),
  body('assets')
    .optional()
    .isArray()
    .withMessage('Assets must be an array'),
  body('assets.*.name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Asset name cannot be empty')
    .isLength({ max: 200 })
    .withMessage('Asset name cannot exceed 200 characters'),
  ...Object.values(threatAnalysisValidator),
  ...Object.values(threatTreatmentValidator),
];
