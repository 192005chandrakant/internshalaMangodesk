const Joi = require('joi');

const generateSummarySchema = Joi.object({
  transcript: Joi.string().allow('', null),
  prompt: Joi.string().required().min(3).max(500)
});

const shareSummarySchema = Joi.object({
  recipients: Joi.string().required().pattern(/^[^\s@]+@[^\s@]+\.[^\s@]+(\s*,\s*[^\s@]+@[^\s@]+\.[^\s@]+)*$/),
  summary: Joi.string().required(),
  summaryId: Joi.string().allow(null)
});

module.exports = {
  generateSummarySchema,
  shareSummarySchema
};
