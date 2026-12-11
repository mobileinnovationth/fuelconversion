<script setup>
import { computed, reactive, ref, watch } from "vue";
import Swal from "sweetalert2";
import { useAuthStore } from "@/stores/auth";
import { isSuperAdminName } from "@/utils/superAdmin";

// v-model: open / closed
const open = defineModel({ type: Boolean, default: false });

const authStore = useAuthStore();
const form = reactive({ username: "", password: "" });
const showPassword = ref(false);
const submitted = ref(false);
const saving = ref(false);
const formError = ref("");
const serverField = reactive({ username: "", password: "" }); // errors from the API

watch(open, (isOpen) => {
  if (!isOpen) return;
  Object.assign(form, { username: authStore.user?.username || "", password: "" });
  Object.assign(serverField, { username: "", password: "" });
  showPassword.value = false;
  submitted.value = false;
  formError.value = "";
});

const errors = computed(() => {
  if (!submitted.value) return {};
  const e = {};
  const name = form.username.trim();
  if (!name) e.username = "กรุณากรอกชื่อผู้ใช้ใหม่";
  else if (!/^[a-zA-Z0-9_]+$/.test(name)) e.username = "ใช้ได้เฉพาะตัวอักษรภาษาอังกฤษ ตัวเลข และ _";
  else if (name.length < 3 || name.length > 30) e.username = "ชื่อผู้ใช้ต้องยาว 3–30 ตัวอักษร";
  else if (isSuperAdminName(name)) e.username = "ใช้ชื่อนี้ไม่ได้";
  else if (name === authStore.user?.username) e.username = "ชื่อใหม่ต้องไม่ซ้ำกับชื่อเดิม";
  else if (serverField.username) e.username = serverField.username;
  if (!form.password) e.password = "กรุณากรอกรหัสผ่านเพื่อยืนยัน";
  else if (serverField.password) e.password = serverField.password;
  return e;
});

const submit = async () => {
  submitted.value = true;
  formError.value = "";
  Object.assign(serverField, { username: "", password: "" });
  if (Object.keys(errors.value).length) return;

  saving.value = true;
  const username = form.username.trim();
  try {
    await authStore.changeUsername({ username, currentPassword: form.password });
    open.value = false;
    Swal.fire({
      icon: "success",
      title: "เปลี่ยนชื่อผู้ใช้แล้ว",
      html: `ครั้งต่อไปให้เข้าสู่ระบบด้วย <b>${username}</b>`,
      confirmButtonText: "OK",
    });
  } catch (error) {
    if (error.status === 409) serverField.username = "ชื่อผู้ใช้นี้มีผู้ใช้แล้ว";
    else if (error.message === "Current password is incorrect") serverField.password = "รหัสผ่านไม่ถูกต้อง";
    else if (error.status !== 401) formError.value = error.message || "เปลี่ยนชื่อผู้ใช้ไม่สำเร็จ";
  } finally {
    saving.value = false;
  }
};
</script>

<template>
  <v-dialog v-model="open" max-width="460" :persistent="saving">
    <form class="dialog" novalidate @submit.prevent="submit">
      <div class="dialog-head">
        <h2>เปลี่ยนชื่อผู้ใช้</h2>
        <button type="button" class="icon-btn" aria-label="ปิด" :disabled="saving" @click="open = false">
          <v-icon icon="mdi-close" size="20" />
        </button>
      </div>
      <p class="dialog-lead">
        ชื่อปัจจุบัน <b>{{ authStore.user?.username }}</b> — ใช้ชื่อใหม่ในการเข้าสู่ระบบครั้งต่อไป
      </p>

      <div v-if="formError" class="alert" role="alert">
        <v-icon icon="mdi-alert-circle-outline" size="20" />
        <div>{{ formError }}</div>
      </div>

      <div class="field">
        <label for="cu-username">ชื่อผู้ใช้ใหม่</label>
        <input
          id="cu-username"
          v-model="form.username"
          type="text"
          autocomplete="username"
          :class="{ invalid: errors.username }"
          @input="serverField.username = ''"
        />
        <div v-if="errors.username" class="field-error">{{ errors.username }}</div>
        <div v-else class="field-hint">ภาษาอังกฤษ ตัวเลข หรือ _ ยาว 3–30 ตัวอักษร</div>
      </div>

      <div class="field confirm-box">
        <label for="cu-password">รหัสผ่านปัจจุบัน</label>
        <div class="input-wrap">
          <input
            id="cu-password"
            v-model="form.password"
            :type="showPassword ? 'text' : 'password'"
            autocomplete="current-password"
            :class="{ invalid: errors.password }"
            @input="serverField.password = ''"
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
        <div v-if="errors.password" class="field-error">{{ errors.password }}</div>
        <div v-else class="field-hint">ใช้ยืนยันว่าเป็นเจ้าของบัญชี</div>
      </div>

      <div class="dialog-actions">
        <button type="button" class="btn-secondary" :disabled="saving" @click="open = false">ยกเลิก</button>
        <button type="submit" class="btn-primary" :disabled="saving">
          <v-progress-circular v-if="saving" indeterminate size="18" width="2" />
          {{ saving ? "กำลังบันทึก…" : "บันทึก" }}
        </button>
      </div>
    </form>
  </v-dialog>
</template>

<style lang="scss" scoped>
@use "@/styles/admin";
</style>
