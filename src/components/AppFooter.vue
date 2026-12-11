<script setup>
/* global __APP_VERSION__, __APP_COMMIT__, __APP_BUILD_DATE__ */
const version = __APP_VERSION__;
const commit = __APP_COMMIT__;
const year = new Date().getFullYear();

// "11 ธ.ค. 2026" — Thai month names, Christian-era year
const updated = new Intl.DateTimeFormat("th-TH-u-ca-gregory", {
  day: "numeric",
  month: "short",
  year: "numeric",
}).format(new Date(`${__APP_BUILD_DATE__}T00:00:00`));
</script>

<template>
  <footer class="app-footer">
    <span>© {{ year }} mobileinnovations · Fuel Conversion</span>
    <div class="meta">
      <span>อัปเดตล่าสุด {{ updated }}</span>
      <span class="version" :title="commit ? `commit ${commit}` : undefined">
        <v-icon icon="mdi-layers-outline" size="14" />
        เวอร์ชัน <span class="version-number">v{{ version }}</span>
      </span>
    </div>
  </footer>
</template>

<style scoped>
.app-footer {
  box-sizing: border-box;
  border-top: 1px solid var(--fc-border);
  background: var(--fc-surface);
  padding: 14px 24px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 24px;
  font-size: 13px;
  color: var(--fc-subtle);
}
.meta {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}
.version {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--fc-text2);
  background: var(--fc-chip);
  border: 1px solid var(--fc-border);
  border-radius: 6px;
  padding: 2px 8px;
}
.version-number {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-weight: 600;
}

@media (max-width: 560px) {
  .app-footer {
    padding: 12px 16px;
  }
}
</style>
