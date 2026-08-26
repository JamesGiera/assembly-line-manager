import { TransformFnParams } from 'class-transformer';

/** Trims incoming strings so ' name ' and 'name' cannot both be stored. */
export const trim = ({ value }: TransformFnParams): unknown =>
  typeof value === 'string' ? value.trim() : value;

/**
 * Query strings carry `"true"` / `"false"` rather than real booleans. Anything
 * that is neither is passed through untouched so `@IsBoolean` can reject it.
 */
export const toBoolean = ({ value }: TransformFnParams): unknown => {
  if (value === 'true' || value === true) return true;
  if (value === 'false' || value === false) return false;
  return value;
};
