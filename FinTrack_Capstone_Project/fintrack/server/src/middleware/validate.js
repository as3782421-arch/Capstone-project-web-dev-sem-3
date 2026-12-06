// validate(schema, 'body' | 'query'): checks input with a zod schema before the controller runs.
const validate = (schema, source = 'body') => (req, res, next) => {
  const result = schema.safeParse(req[source]);
  if (!result.success) {
    const errors = result.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
    return res.status(400).json({ message: errors[0].message, errors });
  }
  // Express 5 makes req.query read-only, so cleaned query data goes to req.valid.
  req.valid = result.data;
  if (source === 'body') req.body = result.data;
  next();
};

module.exports = validate;
