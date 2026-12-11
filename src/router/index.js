import { createRouter, createWebHistory } from "vue-router";
import MainRoutes from "./MainRoutes";
import AuthRoutes from "./AuthRoutes";
import { useAuthStore } from "@/stores/auth";

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: "/:pathMatch(.*)*",
      component: () => import("@/pages/404Page.vue"),
    },
    MainRoutes,
    AuthRoutes,
  ],
});

router.beforeEach(async (to, from, next) => {
  const publicPages = ["/auth/login", "/auth/setup"];
  const authRequired = !publicPages.includes(to.path);
  const auth = useAuthStore();

  // Admin pages: other signed-in users go back to the home page
  if (
    auth.user &&
    to.matched.some((record) => record.meta.requiresSuperAdmin) &&
    !auth.isSuperAdmin
  ) {
    return next("/");
  }

  if (to.matched.some((record) => record.meta.requiresAuth)) {
    if (authRequired && !auth.user) {
      auth.returnUrl = to.fullPath;
      return next("/auth/login");
    } else {
      next();
    }
  } else {
    if (authRequired && !auth.user) {
      auth.returnUrl = to.fullPath;
      return next("/auth/login");
    } else {
      next();
    }
  }
});

export default router;
