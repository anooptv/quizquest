export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** Coerces an unknown body value to a trimmed string. */
export function str(value) {
    return typeof value === 'string' ? value.trim() : '';
}
export function isValidPassword(password) {
    return password.length >= 8 && password.length <= 200;
}
export function isValidName(name) {
    return name.length >= 2 && name.length <= 80;
}
