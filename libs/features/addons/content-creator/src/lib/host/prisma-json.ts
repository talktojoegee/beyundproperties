/**
 * JSON value shapes mirroring @prisma/client's `Prisma` namespace.
 * Re-exported as `Prisma` from ./prisma-client.
 */

export type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonObject
  | JsonArray;

export type InputJsonValue =
  | string
  | number
  | boolean
  | null
  | InputJsonObject
  | InputJsonArray;

export interface JsonObject {
  [key: string]: JsonValue;
}

export type JsonArray = JsonValue[];

export interface InputJsonObject {
  [key: string]: InputJsonValue | undefined;
}

export type InputJsonArray = Array<InputJsonValue | undefined>;

export const JsonNull = null;
