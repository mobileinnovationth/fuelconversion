import router from "@/router";
import { defineStore } from "pinia";
import { fetchWrapper } from "@/utils/helpers/fetch-wrapper";
import { isSuperAdminName } from "@/utils/superAdmin";

const baseUrl = `${import.meta.env.VITE_API_URL}/auth`;

// "Remember me" keeps the session in localStorage (survives closing the browser);
// otherwise sessionStorage (cleared when the browser closes).
const KEYS = ["USER", "ACCESS_TOKEN"];
const clearStoredSession = () =>
  KEYS.forEach((key) => {
    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
  });

// Seconds since epoch when the JWT expires (null if it cannot be read)
const tokenExpiry = (token) => {
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(payload)).exp ?? null;
  } catch {
    return null;
  }
};

// A session counts only with both the user and a token that has not expired
const readStoredSession = () => {
  for (const storage of [localStorage, sessionStorage]) {
    try {
      const user = JSON.parse(storage.getItem("USER") || "null");
      const token = JSON.parse(storage.getItem("ACCESS_TOKEN") || "null");
      if (!user || !token) continue;
      const exp = tokenExpiry(token);
      if (exp && exp * 1000 > Date.now()) return { user, access_token: token };
    } catch {
      // unreadable entry: ignore it
    }
  }
  clearStoredSession(); // e.g. signed in before tokens existed, or expired
  return { user: null, access_token: null };
};

export const useAuthStore = defineStore("auth", {
  id: "auth",
  state: () => ({
    ...readStoredSession(),
    returnUrl: null,
  }),
  getters: {
    // Only the SUPER_ADMIN account can manage users
    isSuperAdmin: (state) =>
      isSuperAdminName(state.user?.username),
  },
  actions: {
    async login(username, password, remember = true) {
      const { data } = await fetchWrapper.post(`${baseUrl}/login`, {
        username,
        password,
        remember,
      });
      this.startSession(data, remember);
      router.push("/");
    },

    // Saves a login response ({ isMatch, user, access_token })
    startSession(data, remember) {
      // Never sign in unless the API confirmed the password and issued a token
      if (!data?.isMatch || !data?.user || !data?.access_token) {
        const error = new Error("Invalid username or password");
        error.status = 401;
        throw error;
      }
      const { user, access_token } = data;
      this.user = user;
      this.access_token = access_token;
      clearStoredSession();
      const storage = remember ? localStorage : sessionStorage;
      storage.setItem("USER", JSON.stringify(user));
      storage.setItem("ACCESS_TOKEN", JSON.stringify(access_token));
    },

    // First run: true while the database has no users yet
    async needsSetup() {
      const { data } = await fetchWrapper.get(`${import.meta.env.VITE_API_URL}/setup/status`);
      return data?.needsSetup === true;
    },

    // Creates the first company + SUPER_ADMIN, then signs in as SUPER_ADMIN
    async completeSetup({ companyName, password }) {
      const { data } = await fetchWrapper.post(`${import.meta.env.VITE_API_URL}/setup`, {
        company_name: companyName,
        password,
      });
      this.startSession(data, false);
    },

    // Rename yourself. The API returns a new token (the old one has the old
    // username), saved where the session already lives so "remember me" holds.
    async changeUsername({ username, currentPassword }) {
      const { data } = await fetchWrapper.post(`${baseUrl}/change-username`, {
        username,
        currentPassword,
      });
      const storage = localStorage.getItem("ACCESS_TOKEN") ? localStorage : sessionStorage;
      this.user = { ...this.user, ...data.user };
      this.access_token = data.access_token;
      storage.setItem("USER", JSON.stringify(this.user));
      storage.setItem("ACCESS_TOKEN", JSON.stringify(data.access_token));
    },

    // Throws on failure (error.status 400 = current password wrong / invalid new one)
    async changePassword({ currentPassword, newPassword }) {
      await fetchWrapper.post(`${baseUrl}/change-password`, {
        currentPassword,
        newPassword,
      });
    },

    logout() {
      this.user = null;
      this.access_token = null;
      clearStoredSession();

      router.replace("/auth/login");

      // Give Vue router a moment to finish before reload (optional delay)
      setTimeout(() => location.reload(), 100);
    },

    async refresh() {
      try {
        const { data } = await fetchWrapper.post(`${baseUrl}/refresh`);
        this.access_token = data.access_token;
        localStorage.setItem("ACCESS_TOKEN", JSON.stringify(data.access_token));
      } catch (error) {
        console.error("Failed to refresh token:", error);
        this.logout(); // Optionally auto-logout on failure
      }
    },
  },
});
