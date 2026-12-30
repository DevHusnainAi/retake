import "server-only";
import { randomBytes } from "node:crypto";

/** The secret part of a share or invite link. isToken() checks the same shape. */
export const newToken = () => randomBytes(24).toString("base64url");
