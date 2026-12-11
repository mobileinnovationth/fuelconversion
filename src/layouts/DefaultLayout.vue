<template>
  <v-app>
    <v-app-bar class="topbar" flat height="64">
      <router-link to="/" class="brand" aria-label="Fuel Conversion — หน้าแรก">
        <div class="brand-icon">
          <v-icon icon="mdi-gas-station-outline" size="20" />
        </div>
        <div>
          <div class="brand-title">Fuel Conversion</div>
          <div class="brand-sub">Fleet Expert Professional</div>
        </div>
      </router-link>

      <v-spacer />

      <div class="top-actions">
        <!-- Theme -->
        <button
          type="button"
          class="theme-toggle"
          :aria-label="isDark ? 'Switch to light mode' : 'Switch to dark mode'"
          @click="toggleTheme"
        >
          <v-icon
            :icon="isDark ? 'mdi-white-balance-sunny' : 'mdi-weather-night'"
            size="18"
          />
          <span class="theme-text">{{ isDark ? "Light" : "Dark" }}</span>
        </button>

        <!-- Tutorial -->
        <v-tooltip text="วิธีใช้งาน" location="bottom">
          <template v-slot:activator="{ props }">
            <button
              id="tour-help"
              type="button"
              class="icon-btn"
              aria-label="วิธีใช้งาน"
              v-bind="props"
              @click="startTutorial"
            >
              <v-icon icon="mdi-help-circle-outline" size="22" />
            </button>
          </template>
        </v-tooltip>

        <!-- User Profile -->
        <v-menu v-model="menuOpen" :close-on-content-click="false">
          <template v-slot:activator="{ props }">
            <button
              id="tour-settings"
              type="button"
              class="icon-btn"
              aria-label="Settings"
              v-bind="props"
            >
              <v-icon icon="mdi-cog-outline" size="22" />
            </button>
          </template>
          <v-sheet rounded="md" width="330" elevation="12">
            <ProfileDD @navigate="menuOpen = false" />
          </v-sheet>
        </v-menu>
      </div>
    </v-app-bar>

    <v-main class="main">
      <div class="main-content">
        <router-view />
      </div>
      <AppFooter />
    </v-main>
  </v-app>
</template>

<script setup>
import { ref } from "vue";
import ProfileDD from "./ProfileDD.vue";
import AppFooter from "@/components/AppFooter.vue";
import { useTutorial } from "@/composables/useTutorial";
import { useAppTheme } from "@/composables/useAppTheme";

const { startFromHome: startTutorial } = useTutorial();
const { isDark, toggle: toggleTheme } = useAppTheme();
const menuOpen = ref(false);
</script>

<style lang="scss" scoped>
// footer sits at the bottom even when the page is short
.main {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}
.main-content {
  flex: 1;
}
.app-footer {
  border-top: 1px solid var(--fc-border);
}

.topbar {
  background: var(--fc-surface) !important;
  border-bottom: 1px solid var(--fc-border);
  padding: 0 24px;
  color: var(--fc-text);

  :deep(.v-toolbar__content) {
    padding: 0;
  }
}
.brand {
  display: flex;
  align-items: center;
  gap: 12px;
  color: inherit;
  text-decoration: none;
  border-radius: 10px;

  &:focus-visible {
    outline: 2px solid var(--fc-accent);
    outline-offset: 4px;
  }
}
.brand-icon {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--fc-accent-soft);
  color: var(--fc-accent);
}
.brand-title {
  font-weight: 600;
  font-size: 17px;
  line-height: 1.2;
}
.brand-sub {
  font-size: 12px;
  color: var(--fc-subtle);
}
.top-actions {
  display: flex;
  align-items: center;
  gap: 4px;
}
.icon-btn {
  width: 44px;
  height: 44px;
  border: 0;
  border-radius: 10px;
  background: transparent;
  color: var(--fc-muted);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}
.theme-toggle {
  height: 44px;
  padding: 0 12px;
  margin-right: 4px;
  border: 1px solid var(--fc-border);
  border-radius: 10px;
  background: transparent;
  color: var(--fc-text2);
  font-size: 14px;
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
}
.icon-btn:hover,
.theme-toggle:hover {
  background: var(--fc-chip);
}
.icon-btn:focus-visible,
.theme-toggle:focus-visible {
  outline: 2px solid var(--fc-accent);
  outline-offset: 2px;
}

@media (max-width: 560px) {
  .topbar {
    padding: 0 12px;
  }
  .brand-sub,
  .theme-text {
    display: none;
  }
}
</style>
