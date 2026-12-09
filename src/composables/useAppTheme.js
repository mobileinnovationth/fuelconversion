import { computed } from "vue";
import { useTheme } from "vuetify";

const STORAGE_KEY = "fc-theme";

/** Saved theme, else the system setting. Also used by vuetify.js at startup. */
export function getInitialTheme() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "light" || saved === "dark") return saved;
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  } catch {
    return "light";
  }
}

export function useAppTheme() {
  const theme = useTheme();
  const isDark = computed(() => theme.global.name.value === "dark");

  const apply = (name) => {
    theme.change(name);
    document.documentElement.setAttribute("data-theme", name);
    try {
      localStorage.setItem(STORAGE_KEY, name);
    } catch {
      // storage unavailable — theme still applies for this visit
    }
  };

  const toggle = () => apply(isDark.value ? "light" : "dark");

  return { isDark, toggle };
}
