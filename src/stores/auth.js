import router from "@/router";
import { defineStore } from "pinia";
import { formatSuccess, formatError } from "@/utils/helpers/response";
import { fetchWrapper } from "@/utils/helpers/fetch-wrapper";

const baseUrl = `${import.meta.env.VITE_API_URL}/auth`;

// "Remember me" keeps the user in localStorage (survives closing the browser);
// otherwise sessionStorage (cleared when the browser closes).
const readStoredUser = () => {
  try {
    return JSON.parse(
      localStorage.getItem("USER") || sessionStorage.getItem("USER") || "null",
    );
  } catch {
    return null;
  }
};

export const useAuthStore = defineStore("auth", {
  id: "auth",
  state: () => ({
    user: readStoredUser(),
    // access_token: JSON.parse(localStorage.getItem("ACCESS_TOKEN") || "null"),
    returnUrl: null,
  }),
  getters: {
    // Only the SUPERADMIN account can manage users
    isSuperAdmin: (state) =>
      state.user?.username?.toUpperCase() === "SUPERADMIN",
  },
  actions: {
    async login(username, password, remember = true) {
      const { data } = await fetchWrapper.post(`${baseUrl}/login`, {
        username,
        password,
      });
      const { user } = data;
      this.user = user;
      localStorage.removeItem("USER");
      sessionStorage.removeItem("USER");
      (remember ? localStorage : sessionStorage).setItem(
        "USER",
        JSON.stringify(user),
      );

      router.push("/");
    },

    async changePassword({ currentPassword, newPassword }) {
      try {
        const body = { old: currentPassword, new: newPassword };
        const { data } = await fetchWrapper.post(
          `${baseUrl}/changePassword`,
          body,
        );
        return formatSuccess("Change password successfully", data);
      } catch (error) {
        return formatError("Failed to change password", error);
      }
    },

    logout() {
      this.user = null;
      this.access_token = null;
      localStorage.removeItem("ACCESS_TOKEN");
      localStorage.removeItem("USER");
      sessionStorage.removeItem("USER");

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
