import DefaultLayout from "@/layouts/DefaultLayout.vue";

export default {
  path: "/",
  component: DefaultLayout,
  meta: {
    requiresAuth: true,
  },
  redirect: "/",
  children: [
    {
      path: "",
      name: "Default",
      component: () => import("@/pages/ConversionPage.vue"),
    },
    {
      path: "profile",
      name: "Profile",
      component: () => import("@/pages/ProfilePage.vue"),
    },
    {
      path: "admin/users",
      name: "UserManagement",
      component: () => import("@/pages/UserManagementPage.vue"),
      meta: { requiresSuperAdmin: true },
    },
  ],
};
