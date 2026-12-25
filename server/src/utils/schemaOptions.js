/** Shared Mongoose options: timestamps, and JSON with `id` in place of `_id` and `__v`. */
export const schemaOptions = {
  timestamps: true,
  toJSON: {
    virtuals: true,
    versionKey: false,
    transform: (doc, json) => {
      delete json._id;
      delete json.passwordHash;
      delete json.googleId;
      return json;
    },
  },
};
