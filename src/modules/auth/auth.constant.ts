// src/modules/auth/auth.constant.ts

// Single source of truth for the roles supported by the platform
export const USER_ROLES = ["attendee", "organizer"] as const;

// Role assigned when the client does not send one during signup
export const DEFAULT_USER_ROLE =
  "attendee" satisfies (typeof USER_ROLES)[number];
