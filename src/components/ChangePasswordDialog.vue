<script setup>
import { computed, reactive, ref, watch } from "vue";
import Swal from "sweetalert2";
import { useAuthStore } from "@/stores/auth";

// v-model: open / closed
const open = defineModel({ type: Boolean, default: false });

const authStore = useAuthStore();
const form = reactive({ current: "", password: "", confirm: "" });
const show = reactive({ current: false, password: false });
const submitted = ref(false);
const saving = ref(false);
const formError = ref("");
const currentWrong = ref(false); // set when the API rejects the current password

// Fresh, hidden form every time it opens
watch(open, (isOpen) => {
  if (!isOpen) return;
  Object.assign(form, { current: "", password: "", confirm: "" });
  Object.assign(show, { current: false, password: false });
  submitted.value = false;
  formError.value = "";
  currentWrong.value = false;
});

const errors = computed(() => {
  if (!submitted.value) return {};
  const e = {};
  if (!form.current) e.current = "กรุณากรอกรหัสผ่านปัจจุบัน";
  else if (currentWrong.value) e.current = "รหัสผ่านปัจจุบันไม่ถูกต้อง";
  if (!form.password) e.password = "กรุณากรอกรหัสผ่านใหม่";
  else if (form.password.length < 6) e.password = "รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร";
  else if (form.password === form.current) e.password = "รหัสผ่านใหม่ต้องไม่ซ้ำกับรหัสผ่านเดิม";
  if (form.confirm !== form.password) e.confirm = "รหัสผ่านทั้งสองช่องไม่ตรงกัน";
  return e;
});

const submit = async () => {
  submitted.value = true;
  formError.value = "";
  currentWrong.value = false;
  if (Object.keys(errors.value).length) return;

  saving.value = true;
  try {
    await authStore.changePassword({
      currentPassword: form.current,
      newPassword: form.password,
    });
    open.value = false;
    Swal.fire({
      icon: "success",
      title: "เปลี่ยนรหัสผ่านแล้ว",
      text: "ครั้งต่อไปให้เข้าสู่ระบบด้วยรหัสผ่านใหม่",
      confirmButtonText: "OK",
    });
  } catch (error) {
    if (error.message === "Current password is incorrect") currentWrong.value = true;
    else if (error.message === "New password must be different from current password")
      formError.value = "รหัสผ่านใหม่ต้องไม่ซ้ำกับรหัสผ่านเดิม";
    else if (error.status !== 401) formError.value = error.message || "เปลี่ยนรหัสผ่านไม่สำเร็จ";
  } finally {
    saving.value = false;
  }
};
</script>

<template>
  <v-dialog v-model="open" max-width="460" :persistent="saving">
    <form class="dialog" novalidate @submit.prevent="submit">
      <div class="dialog-head">
        <h2>เปลี่ยนรหัสผ่าน</h2>
        <button type="button" class="icon-btn" aria-label="ปิด" :disabled="saving" @click="open = false">
          <v-icon icon="mdi-close" size="20" />
        </button>
      </div>
      <p class="dialog-lead">
        บัญชี <b>{{ authStore.user?.username }}</b>
      </p>

      <div v-if="formError" class="alert" role="alert">
        <v-icon icon="mdi-alert-circle-outline" size="20" />
        <div>{{ formError }}</div>
      </div>

      <!-- Hidden username helps password managers update the right entry -->
      <input type="text" class="sr-only" autocomplete="username" :value="authStore.user?.username" readonly tabindex="-1" aria-hidden="true" />

      <div class="field">
        <label for="cp-current">รหัสผ่านปัจจุบัน</label>
        <div class="input-wrap">
          <input
            id="cp-current"
            v-model="form.current"
            :type="show.current ? 'text' : 'password'"
            autocomplete="current-password"
            :class="{ invalid: errors.current }"
            @input="currentWrong = false"
          />
          <button
            type="button"
            class="icon-btn eye"
            :aria-label="show.current ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'"
            @click="show.current = !show.current"
          >
            <v-icon :icon="show.current ? 'mdi-eye-off-outline' : 'mdi-eye-outline'" size="20" />
          </button>
        </div>
        <div v-if="errors.current" class="field-error">{{ errors.current }}</div>
      </div>

      <div class="field confirm-box">
        <label for="cp-new">รหัสผ่านใหม่</label>
        <div class="input-wrap">
          <input
            id="cp-new"
            v-model="form.password"
            :type="show.password ? 'text' : 'password'"
            autocomplete="new-password"
            placeholder="อย่างน้อย 6 ตัวอักษร"
            :class="{ invalid: errors.password }"
          />
          <button
            type="button"
            class="icon-btn eye"
            :aria-label="show.password ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'"
            @click="show.password = !show.password"
          >
            <v-icon :icon="show.password ? 'mdi-eye-off-outline' : 'mdi-eye-outline'" size="20" />
          </button>
        </div>
        <div v-if="errors.password" class="field-error">{{ errors.password }}</div>
      </div>

      <div class="field">
        <label for="cp-confirm">ยืนยันรหัสผ่านใหม่</label>
        <div class="input-wrap">
          <input
            id="cp-confirm"
            v-model="form.confirm"
            :type="show.password ? 'text' : 'password'"
            autocomplete="new-password"
            :class="{ invalid: errors.confirm }"
          />
          <!-- Same toggle as the new password -->
          <button
            type="button"
            class="icon-btn eye"
            :aria-label="show.password ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'"
            @click="show.password = !show.password"
          >
            <v-icon :icon="show.password ? 'mdi-eye-off-outline' : 'mdi-eye-outline'" size="20" />
          </button>
        </div>
        <div v-if="errors.confirm" class="field-error">{{ errors.confirm }}</div>
      </div>

      <div class="dialog-actions">
        <button type="button" class="btn-secondary" :disabled="saving" @click="open = false">ยกเลิก</button>
        <button type="submit" class="btn-primary" :disabled="saving">
          <v-progress-circular v-if="saving" indeterminate size="18" width="2" />
          {{ saving ? "กำลังบันทึก…" : "เปลี่ยนรหัสผ่าน" }}
        </button>
      </div>
    </form>
  </v-dialog>
</template>

<style lang="scss" scoped>
@use "@/styles/admin";
</style>
