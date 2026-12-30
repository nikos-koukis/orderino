/** bcrypt cost. About a quarter of a second per hash. */
export const PASSWORD_HASH_ROUNDS = 12;
/** bcrypt ignores everything after 72 bytes, so longer input is refused instead of silently cut. */
export const MAX_PASSWORD_BYTES = 72;
/** For new passwords only. The login form accepts any length, the demo password is shorter. */
export const MIN_PASSWORD_LENGTH = 10;
