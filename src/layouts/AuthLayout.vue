<template>
  <v-app>
    <v-main class="auth-main">
      <div class="auth-content">
        <router-view />
      </div>
      <AppFooter />
    </v-main>
  </v-app>
</template>

<script setup>
import AppFooter from "@/components/AppFooter.vue";
</script>

<style scoped>
/* pages fill the space between the top and the footer */
.auth-main {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}
.auth-content {
  flex: 1;
  display: flex;
  flex-direction: column;
}
</style>
