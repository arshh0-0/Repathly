import { AppError } from "../middleware/errorHandler.js";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FORBIDDEN_SNAPSHOT_KEYS = new Set([
  "password",
  "passwordhash",
  "token",
  "jwt",
  "secret",
  "session",
  "permissions",
  "roles",
  "ownerid",
  "userid",
]);

function isPlainObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function assertNoForbiddenKeys(obj, path = "data") {
  if (!isPlainObject(obj)) return;
  for (const [key, val] of Object.entries(obj)) {
    if (FORBIDDEN_SNAPSHOT_KEYS.has(key.toLowerCase())) {
      throw new AppError(
        `Workspace snapshot must not contain credential or permission field "${path}.${key}".`,
        400,
      );
    }
    if (isPlainObject(val)) {
      assertNoForbiddenKeys(val, `${path}.${key}`);
    }
  }
}

export function validateRegisterInput({ name, email, password }) {
  if (typeof name !== "string" || name.trim().length < 2) {
    throw new AppError("Name must be at least 2 characters.", 400);
  }
  if (typeof email !== "string" || !EMAIL_REGEX.test(email.trim())) {
    throw new AppError("A valid email address is required.", 400);
  }
  if (typeof password !== "string" || password.length < 6) {
    throw new AppError("Password must be at least 6 characters.", 400);
  }
}

export function validateLoginInput({ email, password }) {
  if (typeof email !== "string" || !EMAIL_REGEX.test(email.trim())) {
    throw new AppError("A valid email address is required.", 400);
  }
  if (typeof password !== "string" || password.length === 0) {
    throw new AppError("Password is required.", 400);
  }
}

export function validateWorkspaceCreate({ title, data }) {
  if (typeof title !== "string" || title.trim().length < 2) {
    throw new AppError("Workspace title must be at least 2 characters.", 400);
  }
  if (data !== undefined) {
    if (!isPlainObject(data)) {
      throw new AppError("Workspace data must be a JSON object.", 400);
    }
    assertNoForbiddenKeys(data);
  }
}

export function validateWorkspaceSync({ baseRevision, data, deviceId }) {
  if (!Number.isInteger(baseRevision) || baseRevision < 1) {
    throw new AppError("baseRevision must be an integer >= 1.", 400);
  }
  if (!isPlainObject(data)) {
    throw new AppError("Workspace data must be a JSON object.", 400);
  }
  if (deviceId !== undefined && typeof deviceId !== "string") {
    throw new AppError("deviceId must be a string.", 400);
  }
  assertNoForbiddenKeys(data);
}
