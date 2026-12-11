import AuthLayout from "@/layouts/AuthLayout.vue";

const AuthRoutes = {
  path: "/auth",
  component: AuthLayout,
  meta: {
    requiresAuth: false,
  },
  children: [
    {
      path: "login",
      component: () => import("@/pages/LoginPage.vue"),
    },
    {
      // First run: create the SUPER_ADMIN account
      path: "setup",
      component: () => import("@/pages/SetupPage.vue"),
    },
    {
      path: "pages/error",
      component: () => import("@/pages/404Page.vue"),
    },
  ],
};

export default AuthRoutes;
