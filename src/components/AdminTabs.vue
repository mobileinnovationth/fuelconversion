<script setup>
// Switches between the SUPER_ADMIN pages
const tabs = [
  { to: "/admin/users", label: "ผู้ใช้", icon: "mdi-account-group-outline" },
  { to: "/admin/companies", label: "บริษัท", icon: "mdi-domain" },
  { to: "/admin/system", label: "สถานะระบบ", icon: "mdi-heart-pulse" },
];
</script>

<template>
  <nav class="admin-tabs" aria-label="เมนูผู้ดูแลระบบ">
    <router-link
      v-for="tab in tabs"
      :key="tab.to"
      :to="tab.to"
      class="tab"
      active-class="active"
    >
      <v-icon :icon="tab.icon" size="18" />
      {{ tab.label }}
    </router-link>
  </nav>
</template>

<style lang="scss" scoped>
.admin-tabs {
  align-self: flex-start;
  display: flex;
  gap: 4px;
  padding: 4px;
  border-radius: 12px;
  background: var(--fc-chip);
}
.tab {
  display: flex;
  align-items: center;
  gap: 6px;
  height: 36px;
  padding: 0 14px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  text-decoration: none;
  color: var(--fc-muted);

  &:hover {
    color: var(--fc-text);
  }
  &.active {
    background: var(--fc-surface);
    color: var(--fc-accent);
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
  }
  &:focus-visible {
    outline: 2px solid var(--fc-accent);
    outline-offset: 2px;
  }
}
</style>
