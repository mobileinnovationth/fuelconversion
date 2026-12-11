import { defineStore } from "pinia";
import { fetchWrapper } from "@/utils/helpers/fetch-wrapper";
import { isSuperAdminName } from "@/utils/superAdmin";

const usersUrl = `${import.meta.env.VITE_API_URL}/users`;
const companiesUrl = `${import.meta.env.VITE_API_URL}/companies`;

// The API returns every column, including password_hash — keep only what the page shows
const toUser = ({ id, username, company_code, created_at, updated_at }) => ({
  id,
  username,
  company_code,
  created_at,
  updated_at,
});

export const useUsersStore = defineStore("users", {
  state: () => ({
    users: [],
    companies: [],
    loaded: false,
  }),

  getters: {
    companyName: (state) => (code) =>
      state.companies.find((c) => c.company_code === code)?.name || null,
    userCount: (state) => (code) =>
      state.users.filter((u) => u.company_code === code).length,
    hasSuperAdmin: (state) => (code) =>
      state.users.some(
        (u) => u.company_code === code && isSuperAdminName(u.username),
      ),
  },

  actions: {
    async fetchAll() {
      const [usersRes, companies] = await Promise.all([
        fetchWrapper.get(usersUrl),
        fetchWrapper.get(companiesUrl),
      ]);
      this.users = (usersRes?.data?.users || []).map(toUser);
      this.companies = Array.isArray(companies) ? companies : [];
      this.loaded = true;
    },

    async createUser({ username, password, company_code }) {
      await fetchWrapper.post(usersUrl, { username, password, company_code });
      await this.fetchAll();
    },

    // adminPassword = the SUPER_ADMIN's own password, checked by the API
    async resetPassword(id, newPassword, adminPassword) {
      await fetchWrapper.put(`${usersUrl}/${id}/password`, {
        new_password: newPassword,
        admin_password: adminPassword,
      });
    },

    async renameUser(id, username) {
      await fetchWrapper.put(`${usersUrl}/${id}/username`, { username });
      const user = this.users.find((u) => u.id === id);
      if (user) user.username = username;
    },

    async deleteUser(id) {
      await fetchWrapper.delete(`${usersUrl}/${id}`);
      this.users = this.users.filter((u) => u.id !== id);
    },

    async createCompany(name) {
      await fetchWrapper.post(companiesUrl, { name });
      await this.fetchAll();
    },

    async renameCompany(id, name) {
      await fetchWrapper.put(`${companiesUrl}/${id}`, { name });
      await this.fetchAll();
    },

    // The API also deletes the company's users, so reload both lists
    async deleteCompany(id) {
      await fetchWrapper.delete(`${companiesUrl}/${id}`);
      await this.fetchAll();
    },
  },
});
