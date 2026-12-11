import { defineStore } from "pinia";
import { fetchWrapper } from "@/utils/helpers/fetch-wrapper";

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

    async deleteUser(id) {
      await fetchWrapper.delete(`${usersUrl}/${id}`);
      this.users = this.users.filter((u) => u.id !== id);
    },
  },
});
