<script setup>
import { computed, onMounted, reactive, ref } from "vue";
import { useRouter } from "vue-router";
import Swal from "sweetalert2";
import { useAuthStore } from "@/stores/auth";
import { SUPER_ADMIN_USERNAME } from "@/utils/superAdmin";
import { randomPassword } from "@/utils/password";

const router = useRouter();
const authStore = useAuthStore();

const checking = ref(true);
const checkError = ref("");
const form = reactive({ company: "", password: "", confirm: "" });
const showPassword = ref(false);
const submitted = ref(false);
const saving = ref(false);
const formError = ref("");

// Only for a database without users; otherwise this page is not needed
const check = async () => {
  checking.value = true;
  checkError.value = "";
  try {
    if (!(await authStore.needsSetup())) router.replace("/auth/login");
  } catch (error) {
    checkError.value = error.message || "เชื่อมต่อเซิร์ฟเวอร์ไม่ได้";
  } finally {
    checking.value = false;
  }
};
onMounted(check);

const errors = computed(() => {
  if (!submitted.value) return {};
  const e = {};
  const company = form.company.trim();
  if (!company) e.company = "กรุณากรอกชื่อบริษัท";
  else if (company.length > 255) e.company = "ชื่อบริษัทยาวได้ไม่เกิน 255 ตัวอักษร";
  if (!form.password) e.password = "กรุณากรอกรหัสผ่าน";
  else if (form.password.length < 8) e.password = "รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร";
  if (form.confirm !== form.password) e.confirm = "รหัสผ่านทั้งสองช่องไม่ตรงกัน";
  return e;
});

const generate = () => {
  const value = randomPassword(12);
  form.password = value;
  form.confirm = value;
  showPassword.value = true;
};

const copyPassword = async () => {
  try {
    await navigator.clipboard.writeText(form.password);
    Swal.fire({ toast: true, position: "top", icon: "success", title: "คัดลอกแล้ว", timer: 1200, showConfirmButton: false });
  } catch {
    showPassword.value = true;
  }
};

const submit = async () => {
  submitted.value = true;
  formError.value = "";
  if (Object.keys(errors.value).length) return;

  saving.value = true;
  try {
    await authStore.completeSetup({ companyName: form.company.trim(), password: form.password });
    await Swal.fire({
      icon: "success",
      title: "ตั้งค่าระบบเรียบร้อย",
      html: `เข้าสู่ระบบด้วย <b>${SUPER_ADMIN_USERNAME}</b> แล้ว<br>จดรหัสผ่านเก็บไว้ ระบบจะไม่แสดงให้ดูอีก`,
      confirmButtonText: "เริ่มใช้งาน",
    });
    router.replace("/admin/users");
  } catch (error) {
    if (error.status === 409) {
      await Swal.fire({
        icon: "info",
        title: "ระบบถูกตั้งค่าแล้ว",
        text: "มีบัญชีผู้ใช้ในระบบแล้ว กรุณาเข้าสู่ระบบ",
        confirmButtonText: "ไปหน้าเข้าสู่ระบบ",
      });
      router.replace("/auth/login");
    } else {
      formError.value = error.message || "ตั้งค่าไม่สำเร็จ";
    }
  } finally {
    saving.value = false;
  }
};
</script>

<template>
  <div class="setup">
    <div v-if="checking" class="state">
      <v-progress-circular indeterminate size="28" color="primary" />
      กำลังตรวจสอบระบบ…
    </div>

    <div v-else-if="checkError" class="dialog">
      <div class="alert" role="alert">
        <v-icon icon="mdi-alert-circle-outline" size="20" />
        <div>
          <div class="alert-title">เชื่อมต่อเซิร์ฟเวอร์ไม่ได้</div>
          <div>{{ checkError }}</div>
        </div>
      </div>
      <button type="button" class="btn-primary" @click="check">ลองอีกครั้ง</button>
    </div>

    <form v-else class="dialog" novalidate @submit.prevent="submit">
      <div class="brand">
        <div class="brand-icon"><v-icon icon="mdi-gas-station-outline" size="24" /></div>
        <div>
          <h1>ตั้งค่าระบบครั้งแรก</h1>
          <p class="dialog-lead">ยังไม่มีผู้ใช้ในระบบ — สร้างบัญชีผู้ดูแลระบบเพื่อเริ่มใช้งาน</p>
        </div>
      </div>

      <div v-if="formError" class="alert" role="alert">
        <v-icon icon="mdi-alert-circle-outline" size="20" />
        <div>{{ formError }}</div>
      </div>

      <div class="field">
        <label for="setup-company">ชื่อบริษัท</label>
        <input
          id="setup-company"
          v-model="form.company"
          type="text"
          autocomplete="organization"
          maxlength="255"
          placeholder="เช่น Mobile Innovation Co., Ltd."
          :class="{ invalid: errors.company }"
        />
        <div v-if="errors.company" class="field-error">{{ errors.company }}</div>
        <div v-else class="field-hint">บริษัทของผู้ดูแลระบบ เพิ่มบริษัทอื่นได้ภายหลัง</div>
      </div>

      <div class="field">
        <label for="setup-username">ชื่อผู้ใช้ผู้ดูแลระบบ</label>
        <input id="setup-username" type="text" :value="SUPER_ADMIN_USERNAME" autocomplete="username" readonly class="readonly" />
      </div>

      <div class="field">
        <div class="label-row">
          <label for="setup-password">รหัสผ่าน</label>
          <button type="button" class="link-btn" @click="generate">
            <v-icon icon="mdi-dice-multiple-outline" size="16" />
            สุ่มรหัสผ่าน
          </button>
        </div>
        <div class="input-wrap two">
          <input
            id="setup-password"
            v-model="form.password"
            :type="showPassword ? 'text' : 'password'"
            autocomplete="new-password"
            placeholder="อย่างน้อย 8 ตัวอักษร"
            :class="{ invalid: errors.password }"
          />
          <button type="button" class="icon-btn copy" aria-label="คัดลอกรหัสผ่าน" :disabled="!form.password" @click="copyPassword">
            <v-icon icon="mdi-content-copy" size="18" />
          </button>
          <button
            type="button"
            class="icon-btn eye"
            :aria-label="showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'"
            @click="showPassword = !showPassword"
          >
            <v-icon :icon="showPassword ? 'mdi-eye-off-outline' : 'mdi-eye-outline'" size="20" />
          </button>
        </div>
        <div v-if="errors.password" class="field-error">{{ errors.password }}</div>
      </div>

      <div class="field">
        <label for="setup-confirm">ยืนยันรหัสผ่าน</label>
        <div class="input-wrap">
          <input
            id="setup-confirm"
            v-model="form.confirm"
            :type="showPassword ? 'text' : 'password'"
            autocomplete="new-password"
            :class="{ invalid: errors.confirm }"
          />
          <button
            type="button"
            class="icon-btn eye"
            :aria-label="showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'"
            @click="showPassword = !showPassword"
          >
            <v-icon :icon="showPassword ? 'mdi-eye-off-outline' : 'mdi-eye-outline'" size="20" />
          </button>
        </div>
        <div v-if="errors.confirm" class="field-error">{{ errors.confirm }}</div>
      </div>

      <button type="submit" class="btn-primary submit" :disabled="saving">
        <v-progress-circular v-if="saving" indeterminate size="18" width="2" />
        {{ saving ? "กำลังตั้งค่า…" : "สร้างบัญชีผู้ดูแลระบบ" }}
      </button>
    </form>
  </div>
</template>

<style lang="scss" scoped>
@use "@/styles/admin";

.setup {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px 16px;
  min-height: 70vh;
  color: var(--fc-text);

  .dialog {
    width: 100%;
    max-width: 480px;
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.06);
  }
}
.brand {
  display: flex;
  gap: 14px;
  align-items: flex-start;

  h1 {
    margin: 0 0 8px;
    font-size: 22px;
    font-weight: 700;
  }
  .dialog-lead {
    margin: 0;
  }
}
.brand-icon {
  width: 44px;
  height: 44px;
  flex-shrink: 0;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--fc-accent-soft);
  color: var(--fc-accent);
}
.readonly {
  background: var(--fc-chip) !important;
  color: var(--fc-text2) !important;
  font-weight: 600;
}
.submit {
  width: 100%;
  margin-top: 4px;
}
</style>
