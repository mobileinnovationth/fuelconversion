<script setup>
import { computed, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import ChangePasswordDialog from "@/components/ChangePasswordDialog.vue";
import ChangeUsernameDialog from "@/components/ChangeUsernameDialog.vue";
import { useAuthStore } from "@/stores/auth";
import { useAppTheme } from "@/composables/useAppTheme";
import { useTutorial } from "@/composables/useTutorial";

const authStore = useAuthStore();
const { isDark, toggle: toggleTheme } = useAppTheme();
const { startFromHome } = useTutorial();

// /profile?change-password opens the dialog (from the settings menu)
const route = useRoute();
const router = useRouter();
const passwordDialog = ref(false);
const usernameDialog = ref(false);
watch(
  () => route.query["change-password"],
  (flag) => {
    if (flag === undefined) return;
    passwordDialog.value = true;
    router.replace({ query: {} });
  },
  { immediate: true },
);

const username = computed(() => authStore.user?.username || "-");
const company = computed(() => authStore.user?.company_name || "-");
const initial = computed(() => (authStore.user?.username || "?").charAt(0).toUpperCase());

const accountRows = computed(() => [
  { icon: "mdi-account-outline", label: "ชื่อผู้ใช้ (Username)", value: username.value },
  { icon: "mdi-domain", label: "บริษัท", value: company.value },
]);
</script>

<template>
  <div class="page">
    <router-link to="/" class="back-link">
      <v-icon icon="mdi-arrow-left" size="18" />
      กลับไปหน้าแปลงไฟล์
    </router-link>

    <div class="intro">
      <h1>ข้อมูลส่วนตัว</h1>
      <p>ข้อมูลบัญชีผู้ใช้ที่เข้าสู่ระบบอยู่ในขณะนี้</p>
    </div>

    <!-- Identity -->
    <section class="card identity">
      <div class="avatar" aria-hidden="true">{{ initial }}</div>
      <div class="identity-text">
        <div class="identity-name">{{ username }}</div>
        <div class="identity-company">{{ company }}</div>
      </div>
    </section>

    <!-- Account -->
    <section class="card">
      <h2>ข้อมูลบัญชี</h2>
      <dl class="rows">
        <div v-for="row in accountRows" :key="row.label" class="row">
          <dt>
            <v-icon :icon="row.icon" size="20" />
            {{ row.label }}
          </dt>
          <dd>{{ row.value }}</dd>
        </div>
      </dl>
      <p class="note">หากข้อมูลไม่ถูกต้อง กรุณาติดต่อผู้ดูแลระบบ</p>
    </section>

    <!-- Security -->
    <section class="card">
      <h2>การเข้าสู่ระบบ</h2>
      <div class="rows">
        <div class="row">
          <div class="row-label">
            <v-icon icon="mdi-account-edit-outline" size="20" />
            <div>
              <div>ชื่อผู้ใช้</div>
              <div class="row-sub">
                {{ authStore.isSuperAdmin ? "บัญชีผู้ดูแลระบบเปลี่ยนชื่อไม่ได้" : "ชื่อที่ใช้เข้าสู่ระบบ" }}
              </div>
            </div>
          </div>
          <button
            v-if="!authStore.isSuperAdmin"
            type="button"
            class="btn-secondary"
            @click="usernameDialog = true"
          >
            เปลี่ยนชื่อผู้ใช้
          </button>
        </div>
        <div class="row">
          <div class="row-label">
            <v-icon icon="mdi-lock-outline" size="20" />
            <div>
              <div>รหัสผ่าน</div>
              <div class="row-sub">เปลี่ยนรหัสผ่านที่ใช้เข้าสู่ระบบ</div>
            </div>
          </div>
          <button type="button" class="btn-secondary" @click="passwordDialog = true">
            เปลี่ยนรหัสผ่าน
          </button>
        </div>
      </div>
    </section>

    <!-- Preferences -->
    <section class="card">
      <h2>การตั้งค่า</h2>
      <div class="rows">
        <div class="row">
          <div class="row-label">
            <v-icon :icon="isDark ? 'mdi-weather-night' : 'mdi-white-balance-sunny'" size="20" />
            <div>
              <div>โหมดการแสดงผล</div>
              <div class="row-sub">ตอนนี้ใช้{{ isDark ? "โหมดมืด" : "โหมดสว่าง" }}</div>
            </div>
          </div>
          <button type="button" class="btn-secondary" @click="toggleTheme">
            เปลี่ยนเป็น{{ isDark ? "โหมดสว่าง" : "โหมดมืด" }}
          </button>
        </div>
        <div class="row">
          <div class="row-label">
            <v-icon icon="mdi-help-circle-outline" size="20" />
            <div>
              <div>คำแนะนำการใช้งาน</div>
              <div class="row-sub">ดูวิธีใช้งานหน้าแปลงไฟล์อีกครั้ง</div>
            </div>
          </div>
          <button type="button" class="btn-secondary" @click="startFromHome">
            ดูคำแนะนำ
          </button>
        </div>
      </div>
    </section>

    <button type="button" class="btn-logout" @click="authStore.logout()">
      <v-icon icon="mdi-logout" size="20" />
      ออกจากระบบ
    </button>

    <ChangePasswordDialog v-model="passwordDialog" />
    <ChangeUsernameDialog v-model="usernameDialog" />
  </div>
</template>

<style lang="scss" scoped>
.page {
  max-width: 880px;
  margin: 0 auto;
  padding: 32px 20px 64px;
  display: flex;
  flex-direction: column;
  gap: 24px;
  color: var(--fc-text);
}
.back-link {
  align-self: flex-start;
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
  font-weight: 500;
  text-decoration: none;
  color: var(--fc-accent);

  &:hover {
    color: var(--fc-accent-hover);
  }
}
.intro {
  h1 {
    margin: 0 0 6px;
    font-size: 30px;
    font-weight: 700;
    letter-spacing: -0.01em;
  }
  p {
    margin: 0;
    font-size: 15px;
    color: var(--fc-muted);
  }
}

.card {
  background: var(--fc-surface);
  border: 1px solid var(--fc-border);
  border-radius: 16px;
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 16px;

  h2 {
    margin: 0;
    font-size: 17px;
    font-weight: 600;
  }
}

.identity {
  flex-direction: row;
  align-items: center;
  gap: 20px;
}
.avatar {
  width: 64px;
  height: 64px;
  flex-shrink: 0;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28px;
  font-weight: 700;
  background: var(--fc-accent-soft);
  color: var(--fc-accent);
}
.identity-text {
  min-width: 0;
}
.identity-name {
  font-size: 22px;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
}
.identity-company {
  font-size: 15px;
  color: var(--fc-muted);
}

.rows {
  margin: 0;
  border: 1px solid var(--fc-border);
  border-radius: 12px;
  overflow: hidden;
}
.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 14px 16px;
  font-size: 15px;

  & + .row {
    border-top: 1px solid var(--fc-border);
  }

  dt,
  .row-label {
    display: flex;
    align-items: center;
    gap: 10px;
    color: var(--fc-text2);

    .v-icon {
      color: var(--fc-subtle);
    }
  }
  dd {
    margin: 0;
    font-weight: 600;
    text-align: right;
    overflow-wrap: anywhere;
  }
}
.row-sub {
  font-size: 13px;
  color: var(--fc-subtle);
}
.note {
  margin: 0;
  font-size: 13px;
  color: var(--fc-subtle);
}

.btn-secondary {
  height: 40px;
  padding: 0 14px;
  flex-shrink: 0;
  border-radius: 8px;
  border: 1px solid var(--fc-border-strong);
  background: var(--fc-surface);
  color: var(--fc-text2);
  font-size: 14px;
  cursor: pointer;

  &:hover {
    background: var(--fc-chip);
  }
}
.btn-logout {
  height: 48px;
  border-radius: 12px;
  border: 1px solid var(--fc-border-strong);
  background: var(--fc-surface);
  color: var(--fc-danger);
  font-size: 15px;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  cursor: pointer;

  &:hover {
    background: var(--fc-chip);
  }
}
.back-link:focus-visible,
.btn-secondary:focus-visible,
.btn-logout:focus-visible {
  outline: 2px solid var(--fc-accent);
  outline-offset: 2px;
}

@media (max-width: 560px) {
  .page {
    padding-top: 20px;
  }
  .intro h1 {
    font-size: 24px;
  }
  .card {
    padding: 18px;
  }
  .row {
    flex-wrap: wrap;
  }
}
</style>
