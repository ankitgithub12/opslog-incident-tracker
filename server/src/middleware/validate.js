/**
 * Checks parts of the request against Zod schemas and puts the parsed values on
 * `req.valid`. They can't go back on `req.query`, which is read-only in Express 5.
 * A failed check throws a ZodError, which errorHandler turns into a 400.
 */
export function validate(schemas) {
  return (req, res, next) => {
    req.valid = {};
    for (const [part, schema] of Object.entries(schemas)) {
      req.valid[part] = schema.parse(req[part] ?? {});
    }
    next();
  };
}
