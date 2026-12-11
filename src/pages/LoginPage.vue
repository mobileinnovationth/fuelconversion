<script setup>
import { ref, reactive, computed, onMounted } from "vue";
import { useRouter } from "vue-router";
import { useAuthStore } from "@/stores/auth";
import { useAppTheme } from "@/composables/useAppTheme";
import Swal from "sweetalert2";

const router = useRouter();
const authStore = useAuthStore();

// Empty database (first run): go create the SUPER_ADMIN account instead
onMounted(async () => {
  try {
    if (await authStore.needsSetup()) router.replace("/auth/setup");
  } catch {
    // API unreachable: stay here, signing in will show the error
  }
});
const { isDark, toggle: toggleTheme } = useAppTheme();

const form = reactive({ username: "", password: "", remember: false });
const showPassword = ref(false);
const tried = ref(false); // show field errors only after the first submit
const loading = ref(false);
const loginError = ref("");

const userErr = computed(() => tried.value && !form.username.trim());
const passErr = computed(() => tried.value && !form.password);

const features = [
  "จับคู่หมายเลขบัตรกับรถอัตโนมัติจาก Master file",
  "เลือกผลลัพธ์เป็นทะเบียนรถหรือรหัสรถได้",
  "ได้ไฟล์ .csv ที่นำเข้า Fleet Expert Pro ได้ทันที",
];

const clearError = () => (loginError.value = "");

const handleLogin = async () => {
  tried.value = true;
  loginError.value = "";
  if (!form.username.trim() || !form.password) return;

  loading.value = true;
  try {
    await authStore.login(form.username.trim(), form.password, form.remember);
    router.push("/");
  } catch (error) {
    console.error(error);
    // 400/401/403 = wrong credentials; anything else is a server/network problem
    loginError.value = [400, 401, 403].includes(error?.status)
      ? "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง"
      : error?.message || "เข้าสู่ระบบไม่สำเร็จ กรุณาลองใหม่อีกครั้ง";
  } finally {
    loading.value = false;
  }
};

// Who to contact for a password reset or a new account
const ADMIN = {
  team: "IT Development",
  email: "mathuladak@mobileinnovation.co.th",
};

const contactAdmin = (title) =>
  Swal.fire({
    icon: "info",
    title,
    html: `กรุณาติดต่อผู้ดูแลระบบ<br><b>${ADMIN.team}</b><br><a href="mailto:${ADMIN.email}">${ADMIN.email}</a>`,
    confirmButtonText: "OK",
  });
</script>

<template>
  <div class="login">
    <!-- Brand panel -->
    <aside class="brand-panel">
      <div class="brand">
        <div class="brand-icon">
          <v-icon icon="mdi-gas-station-outline" size="22" />
        </div>
        <div>
          <div class="brand-title">Fuel Conversion</div>
          <div class="brand-sub">Fleet Expert Professional</div>
        </div>
      </div>

      <div class="pitch">
        <h2>แปลงข้อมูลน้ำมันจากบริษัทน้ำมัน ให้พร้อมนำเข้าในไม่กี่คลิก</h2>
        <ul class="features">
          <li v-for="item in features" :key="item">
            <span class="check" aria-hidden="true">
              <v-icon icon="mdi-check" size="16" />
            </span>
            {{ item }}
          </li>
        </ul>
      </div>
    </aside>

    <!-- Form panel -->
    <main class="form-panel">
      <div class="form-top">
        <button
          type="button"
          class="theme-toggle"
          :aria-label="isDark ? 'Switch to light mode' : 'Switch to dark mode'"
          :title="isDark ? 'Switch to light mode' : 'Switch to dark mode'"
          @click="toggleTheme"
        >
          <v-icon
            :icon="isDark ? 'mdi-white-balance-sunny' : 'mdi-weather-night'"
            size="18"
          />
          <span>{{ isDark ? "Light" : "Dark" }}</span>
        </button>
      </div>

      <div class="form-wrap">
        <form class="form" novalidate @submit.prevent="handleLogin">
          <div>
            <h1>เข้าสู่ระบบ</h1>
          </div>

          <div v-if="loginError" class="alert" role="alert">
            <v-icon icon="mdi-alert-circle-outline" size="18" />
            <span>{{ loginError }}</span>
          </div>

          <!-- Username -->
          <div class="field">
            <label for="username">ชื่อผู้ใช้หรืออีเมล</label>
            <div class="input" :class="{ 'is-bad': userErr || loginError }">
              <v-icon icon="mdi-account-outline" size="18" class="input-icon" />
              <input
                id="username"
                v-model="form.username"
                type="text"
                autocomplete="username"
                placeholder="name@company.co.th"
                :aria-invalid="userErr || !!loginError"
                @input="clearError"
              />
            </div>
            <span v-if="userErr" class="field-error"
              >กรุณากรอกชื่อผู้ใช้หรืออีเมล</span
            >
          </div>

          <!-- Password -->
          <div class="field">
            <div class="label-row">
              <label for="password">รหัสผ่าน</label>
              <button
                type="button"
                class="link-btn"
                @click="contactAdmin('ลืมรหัสผ่าน?')"
              >
                ลืมรหัสผ่าน?
              </button>
            </div>
            <div
              class="input input--with-btn"
              :class="{ 'is-bad': passErr || loginError }"
            >
              <v-icon icon="mdi-lock-outline" size="18" class="input-icon" />
              <input
                id="password"
                v-model="form.password"
                :type="showPassword ? 'text' : 'password'"
                autocomplete="current-password"
                placeholder="••••••••"
                :aria-invalid="passErr || !!loginError"
                @input="clearError"
              />
              <button
                type="button"
                class="icon-btn"
                :aria-label="showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'"
                @click="showPassword = !showPassword"
              >
                <v-icon
                  :icon="
                    showPassword ? 'mdi-eye-off-outline' : 'mdi-eye-outline'
                  "
                  size="18"
                />
              </button>
            </div>
            <span v-if="passErr" class="field-error">กรุณากรอกรหัสผ่าน</span>
          </div>

          <label class="remember">
            <input v-model="form.remember" type="checkbox" />
            จดจำการเข้าสู่ระบบในอุปกรณ์นี้
          </label>

          <button type="submit" class="btn-primary" :disabled="loading">
            <template v-if="loading">
              <v-progress-circular indeterminate size="18" width="2" />
              กำลังเข้าสู่ระบบ…
            </template>
            <template v-else>
              เข้าสู่ระบบ
              <v-icon icon="mdi-arrow-right" size="18" />
            </template>
          </button>

          <p class="signup">
            ยังไม่มีบัญชี?
            <button
              type="button"
              class="link-btn"
              @click="contactAdmin('ขอบัญชีผู้ใช้')"
            >
              ติดต่อผู้ดูแลระบบ
            </button>
          </p>
        </form>
      </div>
    </main>
  </div>
</template>

<style lang="scss" scoped>
.login {
  flex: 1;
  display: flex;
  flex-wrap: wrap;
  color: var(--fc-text);
}

/* ===== Brand panel ===== */
.brand-panel {
  flex: 1 1 420px;
  box-sizing: border-box;
  padding: 48px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 40px;
  background: var(--fc-accent-tint);
  border-right: 1px solid var(--fc-border);
}
.brand {
  display: flex;
  align-items: center;
  gap: 12px;
}
.brand-icon {
  width: 40px;
  height: 40px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--fc-accent);
  color: var(--fc-on-accent);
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
.pitch {
  display: flex;
  flex-direction: column;
  gap: 24px;
  max-width: 440px;

  h2 {
    margin: 0;
    font-size: 34px;
    line-height: 1.3;
    font-weight: 700;
    letter-spacing: -0.01em;
  }
}
.features {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 14px;

  li {
    display: flex;
    gap: 12px;
    align-items: flex-start;
    font-size: 15px;
    line-height: 1.55;
    color: var(--fc-text2);
    padding-top: 2px;
  }
}
.check {
  width: 28px;
  height: 28px;
  flex-shrink: 0;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--fc-accent-soft);
  color: var(--fc-accent);
  margin-top: -2px;
}

/* ===== Form panel ===== */
.form-panel {
  flex: 999 1 480px;
  min-width: 0;
  box-sizing: border-box;
  padding: 24px;
  display: flex;
  flex-direction: column;
  background: var(--fc-surface);
}
.form-top {
  display: flex;
  justify-content: flex-end;
}
.theme-toggle {
  height: 44px;
  padding: 0 12px;
  border: 1px solid var(--fc-border);
  border-radius: 10px;
  background: transparent;
  color: var(--fc-text2);
  font-size: 14px;
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;

  &:hover {
    background: var(--fc-chip);
  }
}
.form-wrap {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 32px 0;
}
.form {
  width: 100%;
  max-width: 400px;
  display: flex;
  flex-direction: column;
  gap: 20px;

  h1 {
    margin: 0 0 6px;
    font-size: 28px;
    font-weight: 700;
  }
}
.lead {
  margin: 0;
  font-size: 15px;
  color: var(--fc-muted);
  line-height: 1.6;
}

.alert {
  display: flex;
  gap: 10px;
  align-items: flex-start;
  padding: 12px 14px;
  border-radius: 10px;
  background: var(--fc-danger-bg);
  border: 1px solid var(--fc-danger-border);
  color: var(--fc-danger);
  font-size: 14px;
  line-height: 1.5;

  .v-icon {
    flex-shrink: 0;
    margin-top: 1px;
  }
}

.field {
  display: flex;
  flex-direction: column;
  gap: 6px;

  label {
    font-size: 14px;
    font-weight: 500;
    color: var(--fc-text2);
  }
}
.label-row {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 8px;
}
.input {
  display: flex;
  align-items: center;
  gap: 10px;
  height: 48px;
  padding: 0 14px;
  border-radius: 10px;
  border: 1px solid var(--fc-border-strong);
  background: var(--fc-surface);
  transition:
    border-color 0.15s,
    box-shadow 0.15s;

  &--with-btn {
    padding-right: 4px;
  }
  &:focus-within {
    border-color: var(--fc-accent);
    box-shadow: 0 0 0 3px var(--fc-accent-soft);
  }
  &.is-bad {
    border-color: var(--fc-danger);
  }

  input {
    flex: 1;
    min-width: 0;
    border: 0;
    outline: none;
    background: transparent;
    color: var(--fc-text);
    font: inherit;
    font-size: 15px;

    &::placeholder {
      color: var(--fc-subtle);
    }
  }
}
.input-icon {
  color: var(--fc-subtle);
}
.icon-btn {
  width: 40px;
  height: 40px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--fc-muted);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;

  &:hover {
    background: var(--fc-chip);
  }
}
.field-error {
  font-size: 13px;
  color: var(--fc-danger);
}

.link-btn {
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  font-size: 14px;
  font-weight: 500;
  color: var(--fc-accent);
  cursor: pointer;

  &:hover {
    color: var(--fc-accent-hover);
  }
}

.remember {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 32px;
  font-size: 14px;
  color: var(--fc-text2);
  cursor: pointer;

  input {
    width: 18px;
    height: 18px;
    margin: 0;
    accent-color: var(--fc-accent);
  }
}

.btn-primary {
  height: 52px;
  border: 0;
  border-radius: 12px;
  font-size: 16px;
  font-weight: 600;
  background: var(--fc-accent);
  color: var(--fc-on-accent);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  cursor: pointer;

  &:hover:not(:disabled) {
    background: var(--fc-accent-hover);
  }
  &:disabled {
    opacity: 0.8;
    cursor: progress;
  }
}

.signup {
  margin: 0;
  text-align: center;
  font-size: 14px;
  color: var(--fc-muted);
}

.theme-toggle:focus-visible,
.icon-btn:focus-visible,
.link-btn:focus-visible,
.btn-primary:focus-visible,
.remember input:focus-visible {
  outline: 2px solid var(--fc-accent);
  outline-offset: 2px;
}

/* Small screens: keep the brand, drop the sales pitch so the form is visible */
@media (max-width: 720px) {
  .brand-panel {
    padding: 20px 16px;
    border-right: 0;
    border-bottom: 1px solid var(--fc-border);
  }
  .pitch {
    display: none;
  }
  .form-panel {
    padding: 16px;
  }
  .form-wrap {
    padding: 16px 0 32px;
  }
}
</style>
