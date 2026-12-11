// The admin account is the user with this username (compared case-insensitively).
// Must match SUPER_ADMIN_USERNAME in the API (api-fuelconversion/src/utils/superAdmin.js).
export const SUPER_ADMIN_USERNAME = "SUPER_ADMIN";

export const isSuperAdminName = (username) =>
  String(username || "").toUpperCase() === SUPER_ADMIN_USERNAME;
