<script setup>
/* global __APP_VERSION__, __APP_COMMIT__, __APP_BUILD_DATE__ */
const version = __APP_VERSION__;
const commit = __APP_COMMIT__;
const buildDate = __APP_BUILD_DATE__;
const year = new Date().getFullYear();
</script>

<template>
  <footer class="app-footer">
    <span>© {{ year }} Fuel Conversion</span>
    <span class="sep" aria-hidden="true">·</span>
    <span :title="commit ? `commit ${commit}, build ${buildDate}` : `build ${buildDate}`">
      Version {{ version }}<template v-if="commit"> ({{ commit }})</template>
    </span>
    <span class="sep" aria-hidden="true">·</span>
    <span>Build {{ buildDate }}</span>
  </footer>
</template>

<style scoped>
.app-footer {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 4px 8px;
  padding: 16px 20px 20px;
  font-size: 12px;
  color: var(--fc-subtle);
  text-align: center;
}
</style>
