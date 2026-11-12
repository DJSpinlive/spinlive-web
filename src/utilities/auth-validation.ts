import * as yup from "yup";

/** RFC 5321 caps a full address at 254 characters. */
export const MAX_EMAIL_LENGTH = 254;

/** Requires a dot-separated domain with a 2+ letter TLD (rejects "abc@domain"). */
const EMAIL_PATTERN =
  /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)*\.[A-Za-z]{2,}$/;

export const PASSWORD_RULE_MESSAGE =
  "Use at least 8 characters with an uppercase letter, a lowercase letter, a number and a special character.";

export const emailSchema = yup
  .string()
  .trim()
  .max(MAX_EMAIL_LENGTH, "Enter a valid email address")
  .matches(EMAIL_PATTERN, "Enter a valid email address")
  .required("Email address is required");

/** Sign-up / new-password rule. */
export const newPasswordSchema = yup
  .string()
  .required("Password is required")
  .min(8, PASSWORD_RULE_MESSAGE)
  .max(128, "Password must be at most 128 characters")
  .matches(/[a-z]/, PASSWORD_RULE_MESSAGE)
  .matches(/[A-Z]/, PASSWORD_RULE_MESSAGE)
  .matches(/[0-9]/, PASSWORD_RULE_MESSAGE)
  .matches(/[^A-Za-z0-9]/, PASSWORD_RULE_MESSAGE);
