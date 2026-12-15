import { authValidationSchema } from "./auth.js";
import { databaseValidationSchema } from "./database-schema.js";
import { generalValidationSchema } from "./general.js";

export const validationSchema = generalValidationSchema
  .concat(databaseValidationSchema)
  .concat(authValidationSchema);
