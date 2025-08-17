const validateRequest = (schema) => {
  return (req, res, next) => {
    // For file uploads, validate body fields separately
    const { error } = schema.validate(req.body);
    
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }
    
    next();
  };
};

module.exports = validateRequest;
