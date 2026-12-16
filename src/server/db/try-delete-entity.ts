import { isForeignKeyViolation } from "@/server/db/errors.ts";
import { EntityInUse } from "@/server/errors.ts";

/** Runs a delete, turning a violated reference into EntityInUse. */
const tryDeleteEntity = async <T>(operation: () => Promise<T>): Promise<T> => {
  try {
    return await operation();
  } catch (error) {
    if (isForeignKeyViolation(error)) throw new EntityInUse({ cause: error });
    throw error;
  }
};

export default tryDeleteEntity;
