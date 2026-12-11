<template>
  <v-app>
    <v-main class="auth-main">
      <v-container
        fluid
        class="auth-content d-flex align-center justify-center"
      >
        <router-view />
      </v-container>
      <AppFooter />
    </v-main>
  </v-app>
</template>

<script setup>
import AppFooter from "@/components/AppFooter.vue";
</script>

<style scoped>
.auth-main :deep(.v-main__scroller),
.auth-main {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}
.auth-content {
  flex: 1;
}
</style>
