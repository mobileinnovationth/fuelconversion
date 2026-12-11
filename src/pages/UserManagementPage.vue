<script setup>
import { computed, onMounted, reactive, ref } from "vue";
import Swal from "sweetalert2";
import { useAuthStore } from "@/stores/auth";
import { useUsersStore } from "@/stores/users";
import { useRoute } from "vue-router";
import AdminTabs from "@/components/AdminTabs.vue";
import { isSuperAdminName } from "@/utils/superAdmin";

const authStore = useAuthStore();
const usersStore = useUsersStore();

const loading = ref(false);
const loadError = ref("");
const search = ref("");
// /admin/users?company=<code> opens the list filtered (linked from the company page)
const companyFilter = ref(String(useRoute().query.company || ""));

const load = async () => {
  loading.value = true;
  loadError.value = "";
  try {
    await usersStore.fetchAll();
  } catch (error) {
    loadError.value = error.message || "โหลดข้อมูลผู้ใช้ไม่สำเร็จ";
  } finally {
    loading.value = false;
  }
};
onMounted(load);

const isSuper = isSuperAdminName;
const isMe = (username) =>
  username?.toLowerCase() === authStore.user?.username?.toLowerCase();

const filteredUsers = computed(() => {
  const q = search.value.trim().toLowerCase();
  return usersStore.users.filter((u) => {
    if (companyFilter.value && u.company_code !== companyFilter.value) return false;
    if (!q) return true;
    const company = usersStore.companyName(u.company_code) || "";
    return [u.username, u.company_code, company].some((v) =>
      String(v || "").toLowerCase().includes(q),
    );
  });
});

const companyCount = computed(
  () => new Set(usersStore.users.map((u) => u.company_code)).size,
);

const dateFormat = new Intl.DateTimeFormat("th-TH-u-ca-gregory", {
  dateStyle: "medium",
  timeStyle: "short",
});
const formatDate = (value) => {
  const d = value ? new Date(value) : null;
  return d && !Number.isNaN(d.getTime()) ? dateFormat.format(d) : "-";
};

/* ---------- Add user ---------- */
const dialog = ref(false);
const saving = ref(false);
const submitted = ref(false);
const showPassword = ref(false);
const formError = ref("");
const form = reactive({ username: "", password: "", company_code: "" });

// Same rules as the API (user.controller.js createUser)
const fieldErrors = computed(() => {
  const e = {};
  const name = form.username.trim();
  if (!name) e.username = "กรุณากรอกชื่อผู้ใช้";
  else if (!/^[a-zA-Z0-9_]+$/.test(name))
    e.username = "ใช้ได้เฉพาะตัวอักษรภาษาอังกฤษ ตัวเลข และ _";
  else if (name.length < 3 || name.length > 30)
    e.username = "ชื่อผู้ใช้ต้องยาว 3–30 ตัวอักษร";
  else if (usersStore.users.some((u) => u.username.toLowerCase() === name.toLowerCase()))
    e.username = "ชื่อผู้ใช้นี้มีอยู่แล้ว";
  if (!form.password) e.password = "กรุณากรอกรหัสผ่าน";
  else if (form.password.length < 6) e.password = "รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร";
  if (!form.company_code) e.company_code = "กรุณาเลือกบริษัท";
  return e;
});
const shownErrors = computed(() => (submitted.value ? fieldErrors.value : {}));

// 10 characters without look-alikes (0/O, 1/l/I)
const randomPassword = () => {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  const bytes = crypto.getRandomValues(new Uint32Array(10));
  return Array.from(bytes, (n) => chars[n % chars.length]).join("");
};

// Copies to the clipboard; onFail runs when the browser blocks it (e.g. plain http)
const copyText = async (text, onFail) => {
  try {
    await navigator.clipboard.writeText(text);
    Swal.fire({ toast: true, position: "top", icon: "success", title: "คัดลอกแล้ว", timer: 1200, showConfirmButton: false });
  } catch {
    onFail?.();
  }
};

const generateNewUserPassword = () => {
  form.password = randomPassword();
  showPassword.value = true; // show it so it can be passed on to the user
};

const copyNewUserPassword = () =>
  copyText(form.password, () => (showPassword.value = true));

const openDialog = () => {
  Object.assign(form, {
    username: "",
    password: "",
    company_code: companyFilter.value || "",
  });
  submitted.value = false;
  showPassword.value = false;
  formError.value = "";
  dialog.value = true;
};

const createUser = async () => {
  submitted.value = true;
  formError.value = "";
  if (Object.keys(fieldErrors.value).length) return;

  saving.value = true;
  try {
    const username = form.username.trim();
    await usersStore.createUser({ ...form, username });
    dialog.value = false;
    Swal.fire({
      icon: "success",
      title: "เพิ่มผู้ใช้แล้ว",
      text: `สร้างบัญชี ${username} เรียบร้อย`,
      timer: 2000,
      showConfirmButton: false,
    });
  } catch (error) {
    formError.value = error.message || "เพิ่มผู้ใช้ไม่สำเร็จ";
  } finally {
    saving.value = false;
  }
};

/* ---------- Reset password ---------- */
const resetDialog = ref(false);
const resetTarget = ref(null);
const resetting = ref(false);
const resetSubmitted = ref(false);
const resetError = ref("");
const showNewPassword = ref(false);
const showAdminPassword = ref(false);
const reset = reactive({ password: "", confirm: "", admin: "" });

const resetErrors = computed(() => {
  if (!resetSubmitted.value) return {};
  const e = {};
  if (!reset.password) e.password = "กรุณากรอกรหัสผ่านใหม่";
  else if (reset.password.length < 6) e.password = "รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร";
  if (reset.confirm !== reset.password) e.confirm = "รหัสผ่านทั้งสองช่องไม่ตรงกัน";
  if (!reset.admin) e.admin = "กรุณากรอกรหัสผ่านของคุณเพื่อยืนยัน";
  return e;
});

const openReset = (user) => {
  resetTarget.value = user;
  Object.assign(reset, { password: "", confirm: "", admin: "" });
  resetSubmitted.value = false;
  resetError.value = "";
  showNewPassword.value = false;
  showAdminPassword.value = false;
  resetDialog.value = true;
};

const generatePassword = () => {
  const value = randomPassword();
  reset.password = value;
  reset.confirm = value;
  showNewPassword.value = true;
};

const copyPassword = () =>
  copyText(reset.password, () => (showNewPassword.value = true));

const submitReset = async () => {
  resetSubmitted.value = true;
  resetError.value = "";
  if (Object.keys(resetErrors.value).length) return;

  resetting.value = true;
  try {
    await usersStore.resetPassword(resetTarget.value.id, reset.password, reset.admin);
    resetDialog.value = false;
    Swal.fire({
      icon: "success",
      title: "รีเซ็ตรหัสผ่านแล้ว",
      html: `แจ้งรหัสผ่านใหม่ให้ <b>${resetTarget.value.username}</b> ทราบ`,
      confirmButtonText: "OK",
    });
  } catch (error) {
    resetError.value =
      error.message === "Superadmin password is incorrect"
        ? "รหัสผ่านของคุณไม่ถูกต้อง"
        : error.message || "รีเซ็ตรหัสผ่านไม่สำเร็จ";
  } finally {
    resetting.value = false;
  }
};

/* ---------- Rename user ---------- */
const renameDialog = ref(false);
const renameTarget = ref(null);
const newUsername = ref("");
const renameSubmitted = ref(false);
const renaming = ref(false);
const renameError = ref("");

const renameFieldError = computed(() => {
  if (!renameSubmitted.value) return "";
  const name = newUsername.value.trim();
  if (!name) return "กรุณากรอกชื่อผู้ใช้ใหม่";
  if (!/^[a-zA-Z0-9_]+$/.test(name)) return "ใช้ได้เฉพาะตัวอักษรภาษาอังกฤษ ตัวเลข และ _";
  if (name.length < 3 || name.length > 30) return "ชื่อผู้ใช้ต้องยาว 3–30 ตัวอักษร";
  if (isSuper(name)) return "ใช้ชื่อนี้ไม่ได้";
  if (name === renameTarget.value?.username) return "ชื่อใหม่ต้องไม่ซ้ำกับชื่อเดิม";
  const taken = usersStore.users.some(
    (u) => u.id !== renameTarget.value?.id && u.username.toLowerCase() === name.toLowerCase(),
  );
  return taken ? "ชื่อผู้ใช้นี้มีอยู่แล้ว" : "";
});

const openRename = (user) => {
  renameTarget.value = user;
  newUsername.value = user.username;
  renameSubmitted.value = false;
  renameError.value = "";
  renameDialog.value = true;
};

const submitRename = async () => {
  renameSubmitted.value = true;
  renameError.value = "";
  if (renameFieldError.value) return;

  renaming.value = true;
  const oldName = renameTarget.value.username;
  const name = newUsername.value.trim();
  try {
    await usersStore.renameUser(renameTarget.value.id, name);
    renameDialog.value = false;
    Swal.fire({
      icon: "success",
      title: "เปลี่ยนชื่อผู้ใช้แล้ว",
      html: `<b>${oldName}</b> → <b>${name}</b><br>ผู้ใช้ต้องเข้าสู่ระบบใหม่ด้วยชื่อนี้`,
      confirmButtonText: "OK",
    });
  } catch (error) {
    renameError.value =
      error.status === 409 ? "ชื่อผู้ใช้นี้มีอยู่แล้ว" : error.message || "เปลี่ยนชื่อไม่สำเร็จ";
  } finally {
    renaming.value = false;
  }
};

/* ---------- Delete user ---------- */
const deleteUser = async (user) => {
  const { isConfirmed } = await Swal.fire({
    icon: "warning",
    title: "ลบผู้ใช้?",
    html: `ต้องการลบบัญชี <b>${user.username}</b> ใช่หรือไม่<br>ผู้ใช้นี้จะเข้าสู่ระบบไม่ได้อีก`,
    showCancelButton: true,
    confirmButtonText: "ลบผู้ใช้",
    cancelButtonText: "ยกเลิก",
    focusCancel: true,
  });
  if (!isConfirmed) return;

  try {
    await usersStore.deleteUser(user.id);
    Swal.fire({
      icon: "success",
      title: "ลบผู้ใช้แล้ว",
      timer: 1800,
      showConfirmButton: false,
    });
  } catch (error) {
    Swal.fire({
      icon: "error",
      title: "ลบผู้ใช้ไม่สำเร็จ",
      text: error.message,
      confirmButtonText: "OK",
    });
  }
};
</script>

<template>
  <div class="page">
    <router-link to="/" class="back-link">
      <v-icon icon="mdi-arrow-left" size="18" />
      กลับไปหน้าแปลงไฟล์
    </router-link>

    <AdminTabs />

    <div class="intro">
      <div>
        <h1>จัดการผู้ใช้</h1>
        <p>ดู เพิ่ม และลบบัญชีผู้ใช้ทั้งหมดในระบบ</p>
      </div>
      <button type="button" class="btn-primary" :disabled="!usersStore.loaded" @click="openDialog">
        <v-icon icon="mdi-account-plus-outline" size="20" />
        เพิ่มผู้ใช้
      </button>
    </div>

    <section class="card">
      <div class="toolbar">
        <label class="search">
          <v-icon icon="mdi-magnify" size="20" />
          <span class="sr-only">ค้นหา</span>
          <input v-model="search" type="search" placeholder="ค้นหาชื่อผู้ใช้หรือบริษัท" />
        </label>
        <label class="filter">
          <span class="sr-only">กรองตามบริษัท</span>
          <select v-model="companyFilter">
            <option value="">ทุกบริษัท</option>
            <option v-for="c in usersStore.companies" :key="c.company_code" :value="c.company_code">
              {{ c.name }}
            </option>
          </select>
        </label>
        <button type="button" class="btn-secondary" :disabled="loading" aria-label="โหลดใหม่" @click="load">
          <v-icon icon="mdi-refresh" size="20" />
        </button>
      </div>

      <div v-if="usersStore.loaded" class="summary">
        ทั้งหมด <b>{{ usersStore.users.length }}</b> บัญชี · <b>{{ companyCount }}</b> บริษัท
        <template v-if="filteredUsers.length !== usersStore.users.length">
          · แสดง <b>{{ filteredUsers.length }}</b> รายการ
        </template>
      </div>

      <div v-if="loadError" class="alert" role="alert">
        <v-icon icon="mdi-alert-circle-outline" size="20" />
        <div>
          <div class="alert-title">โหลดข้อมูลผู้ใช้ไม่สำเร็จ</div>
          <div>{{ loadError }}</div>
        </div>
        <button type="button" class="btn-secondary" @click="load">ลองอีกครั้ง</button>
      </div>

      <div v-else-if="loading && !usersStore.loaded" class="state">
        <v-progress-circular indeterminate size="28" color="primary" />
        กำลังโหลดข้อมูล…
      </div>

      <div v-else-if="usersStore.loaded" class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>ชื่อผู้ใช้</th>
              <th>บริษัท</th>
              <th>สร้างเมื่อ</th>
              <th class="col-action"><span class="sr-only">จัดการ</span></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="u in filteredUsers" :key="u.id">
              <td>
                <div class="user-cell">
                  <div class="avatar" aria-hidden="true">{{ u.username.charAt(0).toUpperCase() }}</div>
                  <span class="username">{{ u.username }}</span>
                  <span v-if="isSuper(u.username)" class="badge badge-admin">ผู้ดูแลระบบ</span>
                  <span v-if="isMe(u.username)" class="badge">คุณ</span>
                </div>
              </td>
              <td>
                <div>{{ usersStore.companyName(u.company_code) || "-" }}</div>
                <div class="sub">{{ u.company_code }}</div>
              </td>
              <td class="nowrap">{{ formatDate(u.created_at) }}</td>
              <td class="col-action">
                <v-tooltip
                  :text="isSuper(u.username) ? 'เปลี่ยนชื่อบัญชีนี้ไม่ได้' : 'เปลี่ยนชื่อผู้ใช้'"
                  location="left"
                >
                  <template #activator="{ props }">
                    <span v-bind="props">
                      <button
                        type="button"
                        class="icon-btn"
                        :aria-label="`เปลี่ยนชื่อผู้ใช้ ${u.username}`"
                        :disabled="isSuper(u.username)"
                        @click="openRename(u)"
                      >
                        <v-icon icon="mdi-pencil-outline" size="20" />
                      </button>
                    </span>
                  </template>
                </v-tooltip>
                <v-tooltip text="รีเซ็ตรหัสผ่าน" location="left">
                  <template #activator="{ props }">
                    <button
                      type="button"
                      class="icon-btn"
                      :aria-label="`รีเซ็ตรหัสผ่าน ${u.username}`"
                      v-bind="props"
                      @click="openReset(u)"
                    >
                      <v-icon icon="mdi-lock-reset" size="20" />
                    </button>
                  </template>
                </v-tooltip>
                <v-tooltip
                  :text="isSuper(u.username) || isMe(u.username) ? 'ลบบัญชีนี้ไม่ได้' : 'ลบผู้ใช้'"
                  location="left"
                >
                  <template #activator="{ props }">
                    <span v-bind="props">
                      <button
                        type="button"
                        class="icon-btn danger"
                        :aria-label="`ลบผู้ใช้ ${u.username}`"
                        :disabled="isSuper(u.username) || isMe(u.username)"
                        @click="deleteUser(u)"
                      >
                        <v-icon icon="mdi-trash-can-outline" size="20" />
                      </button>
                    </span>
                  </template>
                </v-tooltip>
              </td>
            </tr>
            <tr v-if="!filteredUsers.length">
              <td colspan="4" class="empty">
                {{ usersStore.users.length ? "ไม่พบผู้ใช้ที่ตรงกับการค้นหา" : "ยังไม่มีผู้ใช้ในระบบ" }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- Add user -->
    <v-dialog v-model="dialog" max-width="460" :persistent="saving">
      <form class="dialog" novalidate @submit.prevent="createUser">
        <div class="dialog-head">
          <h2>เพิ่มผู้ใช้</h2>
          <button type="button" class="icon-btn" aria-label="ปิด" :disabled="saving" @click="dialog = false">
            <v-icon icon="mdi-close" size="20" />
          </button>
        </div>

        <div v-if="formError" class="alert" role="alert">
          <v-icon icon="mdi-alert-circle-outline" size="20" />
          <div>{{ formError }}</div>
        </div>

        <div class="field">
          <label for="new-username">ชื่อผู้ใช้</label>
          <input
            id="new-username"
            v-model="form.username"
            type="text"
            autocomplete="off"
            placeholder="เช่น fleet_user01"
            :class="{ invalid: shownErrors.username }"
          />
          <div v-if="shownErrors.username" class="field-error">{{ shownErrors.username }}</div>
          <div v-else class="field-hint">ภาษาอังกฤษ ตัวเลข หรือ _ ยาว 3–30 ตัวอักษร</div>
        </div>

        <div class="field">
          <div class="label-row">
            <label for="new-password">รหัสผ่าน</label>
            <button type="button" class="link-btn" @click="generateNewUserPassword">
              <v-icon icon="mdi-dice-multiple-outline" size="16" />
              สุ่มรหัสผ่าน
            </button>
          </div>
          <div class="input-wrap two">
            <input
              id="new-password"
              v-model="form.password"
              :type="showPassword ? 'text' : 'password'"
              autocomplete="new-password"
              placeholder="อย่างน้อย 6 ตัวอักษร"
              :class="{ invalid: shownErrors.password }"
            />
            <button
              type="button"
              class="icon-btn copy"
              aria-label="คัดลอกรหัสผ่าน"
              :disabled="!form.password"
              @click="copyNewUserPassword"
            >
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
          <div v-if="shownErrors.password" class="field-error">{{ shownErrors.password }}</div>
        </div>

        <div class="field">
          <label for="new-company">บริษัท</label>
          <select id="new-company" v-model="form.company_code" :class="{ invalid: shownErrors.company_code }">
            <option value="" disabled>เลือกบริษัท</option>
            <option v-for="c in usersStore.companies" :key="c.company_code" :value="c.company_code">
              {{ c.name }} ({{ c.company_code }})
            </option>
          </select>
          <div v-if="shownErrors.company_code" class="field-error">{{ shownErrors.company_code }}</div>
        </div>

        <div class="dialog-actions">
          <button type="button" class="btn-secondary" :disabled="saving" @click="dialog = false">ยกเลิก</button>
          <button type="submit" class="btn-primary" :disabled="saving">
            <v-progress-circular v-if="saving" indeterminate size="18" width="2" />
            {{ saving ? "กำลังบันทึก…" : "เพิ่มผู้ใช้" }}
          </button>
        </div>
      </form>
    </v-dialog>

    <!-- Rename user -->
    <v-dialog v-model="renameDialog" max-width="460" :persistent="renaming">
      <form class="dialog" novalidate @submit.prevent="submitRename">
        <div class="dialog-head">
          <h2>เปลี่ยนชื่อผู้ใช้</h2>
          <button type="button" class="icon-btn" aria-label="ปิด" :disabled="renaming" @click="renameDialog = false">
            <v-icon icon="mdi-close" size="20" />
          </button>
        </div>
        <p class="dialog-lead">
          ชื่อปัจจุบัน <b>{{ renameTarget?.username }}</b> — ผู้ใช้จะต้องเข้าสู่ระบบใหม่ด้วยชื่อใหม่
        </p>

        <div v-if="renameError" class="alert" role="alert">
          <v-icon icon="mdi-alert-circle-outline" size="20" />
          <div>{{ renameError }}</div>
        </div>

        <div class="field">
          <label for="rename-username">ชื่อผู้ใช้ใหม่</label>
          <input
            id="rename-username"
            v-model="newUsername"
            type="text"
            autocomplete="off"
            :class="{ invalid: renameFieldError }"
          />
          <div v-if="renameFieldError" class="field-error">{{ renameFieldError }}</div>
          <div v-else class="field-hint">ภาษาอังกฤษ ตัวเลข หรือ _ ยาว 3–30 ตัวอักษร</div>
        </div>

        <div class="dialog-actions">
          <button type="button" class="btn-secondary" :disabled="renaming" @click="renameDialog = false">ยกเลิก</button>
          <button type="submit" class="btn-primary" :disabled="renaming">
            <v-progress-circular v-if="renaming" indeterminate size="18" width="2" />
            {{ renaming ? "กำลังบันทึก…" : "บันทึก" }}
          </button>
        </div>
      </form>
    </v-dialog>

    <!-- Reset password -->
    <v-dialog v-model="resetDialog" max-width="460" :persistent="resetting">
      <form class="dialog" novalidate @submit.prevent="submitReset">
        <div class="dialog-head">
          <h2>รีเซ็ตรหัสผ่าน</h2>
          <button type="button" class="icon-btn" aria-label="ปิด" :disabled="resetting" @click="resetDialog = false">
            <v-icon icon="mdi-close" size="20" />
          </button>
        </div>
        <p class="dialog-lead">
          ตั้งรหัสผ่านใหม่ให้ <b>{{ resetTarget?.username }}</b> รหัสผ่านเดิมจะใช้ไม่ได้อีก
        </p>

        <div v-if="resetError" class="alert" role="alert">
          <v-icon icon="mdi-alert-circle-outline" size="20" />
          <div>{{ resetError }}</div>
        </div>

        <div class="field">
          <div class="label-row">
            <label for="reset-password">รหัสผ่านใหม่</label>
            <button type="button" class="link-btn" @click="generatePassword">
              <v-icon icon="mdi-dice-multiple-outline" size="16" />
              สุ่มรหัสผ่าน
            </button>
          </div>
          <div class="input-wrap two">
            <input
              id="reset-password"
              v-model="reset.password"
              :type="showNewPassword ? 'text' : 'password'"
              autocomplete="new-password"
              placeholder="อย่างน้อย 6 ตัวอักษร"
              :class="{ invalid: resetErrors.password }"
            />
            <button
              type="button"
              class="icon-btn copy"
              aria-label="คัดลอกรหัสผ่าน"
              :disabled="!reset.password"
              @click="copyPassword"
            >
              <v-icon icon="mdi-content-copy" size="18" />
            </button>
            <button
              type="button"
              class="icon-btn eye"
              :aria-label="showNewPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'"
              @click="showNewPassword = !showNewPassword"
            >
              <v-icon :icon="showNewPassword ? 'mdi-eye-off-outline' : 'mdi-eye-outline'" size="20" />
            </button>
          </div>
          <div v-if="resetErrors.password" class="field-error">{{ resetErrors.password }}</div>
        </div>

        <div class="field">
          <label for="reset-confirm">ยืนยันรหัสผ่านใหม่</label>
          <div class="input-wrap">
            <input
              id="reset-confirm"
              v-model="reset.confirm"
              :type="showNewPassword ? 'text' : 'password'"
              autocomplete="new-password"
              :class="{ invalid: resetErrors.confirm }"
            />
            <!-- Same toggle as the new password, so both fields show/hide together -->
            <button
              type="button"
              class="icon-btn eye"
              :aria-label="showNewPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'"
              @click="showNewPassword = !showNewPassword"
            >
              <v-icon :icon="showNewPassword ? 'mdi-eye-off-outline' : 'mdi-eye-outline'" size="20" />
            </button>
          </div>
          <div v-if="resetErrors.confirm" class="field-error">{{ resetErrors.confirm }}</div>
        </div>

        <div class="field confirm-box">
          <label for="reset-admin">รหัสผ่านของคุณ ({{ authStore.user?.username }})</label>
          <div class="input-wrap">
            <input
              id="reset-admin"
              v-model="reset.admin"
              :type="showAdminPassword ? 'text' : 'password'"
              autocomplete="current-password"
              :class="{ invalid: resetErrors.admin }"
            />
            <button
              type="button"
              class="icon-btn eye"
              :aria-label="showAdminPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'"
              @click="showAdminPassword = !showAdminPassword"
            >
              <v-icon :icon="showAdminPassword ? 'mdi-eye-off-outline' : 'mdi-eye-outline'" size="20" />
            </button>
          </div>
          <div v-if="resetErrors.admin" class="field-error">{{ resetErrors.admin }}</div>
          <div v-else class="field-hint">ใช้ยืนยันว่าเป็นผู้ดูแลระบบจริง</div>
        </div>

        <div class="dialog-actions">
          <button type="button" class="btn-secondary" :disabled="resetting" @click="resetDialog = false">ยกเลิก</button>
          <button type="submit" class="btn-primary" :disabled="resetting">
            <v-progress-circular v-if="resetting" indeterminate size="18" width="2" />
            {{ resetting ? "กำลังบันทึก…" : "รีเซ็ตรหัสผ่าน" }}
          </button>
        </div>
      </form>
    </v-dialog>
  </div>
</template>

<style lang="scss" scoped>
@use "@/styles/admin";

.col-action {
  width: 136px;
}

@media (max-width: 560px) {
  th:nth-child(3),
  td:nth-child(3),
  .avatar,
  td .sub {
    display: none;
  }
  .col-action {
    width: 120px;
  }
}
</style>
