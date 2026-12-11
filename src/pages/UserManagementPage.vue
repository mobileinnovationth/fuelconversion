<script setup>
import { computed, onMounted, reactive, ref } from "vue";
import Swal from "sweetalert2";
import { useAuthStore } from "@/stores/auth";
import { useUsersStore } from "@/stores/users";

const authStore = useAuthStore();
const usersStore = useUsersStore();

const loading = ref(false);
const loadError = ref("");
const search = ref("");
const companyFilter = ref("");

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

const isSuper = (username) => username?.toUpperCase() === "SUPERADMIN";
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
          <label for="new-password">รหัสผ่าน</label>
          <div class="input-wrap">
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
  </div>
</template>

<style lang="scss" scoped>
.page {
  max-width: 1040px;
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
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;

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
}

/* ---------- Toolbar ---------- */
.toolbar {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}
.search {
  flex: 1 1 260px;
  display: flex;
  align-items: center;
  gap: 8px;
  height: 44px;
  padding: 0 12px;
  border: 1px solid var(--fc-border-strong);
  border-radius: 10px;
  background: var(--fc-surface);
  color: var(--fc-subtle);

  &:focus-within {
    border-color: var(--fc-accent);
    box-shadow: 0 0 0 3px var(--fc-accent-soft);
  }
  input {
    flex: 1;
    min-width: 0;
    border: 0;
    outline: 0;
    background: transparent;
    color: var(--fc-text);
    font: inherit;
    font-size: 15px;
  }
}
.filter {
  flex: 0 1 220px;
}
select,
.field input {
  width: 100%;
  height: 44px;
  padding: 0 12px;
  border: 1px solid var(--fc-border-strong);
  border-radius: 10px;
  background: var(--fc-surface);
  color: var(--fc-text);
  font: inherit;
  font-size: 15px;

  &:focus {
    outline: 0;
    border-color: var(--fc-accent);
    box-shadow: 0 0 0 3px var(--fc-accent-soft);
  }
  &.invalid {
    border-color: var(--fc-danger);
  }
}
select {
  cursor: pointer;
}
.summary {
  font-size: 14px;
  color: var(--fc-muted);

  b {
    color: var(--fc-text);
  }
}

/* ---------- Table ---------- */
.table-wrap {
  border: 1px solid var(--fc-border);
  border-radius: 12px;
  overflow-x: auto;
}
table {
  width: 100%;
  border-collapse: collapse;
  font-size: 15px;
}
th {
  text-align: left;
  font-size: 13px;
  font-weight: 600;
  color: var(--fc-subtle);
  background: var(--fc-thead);
  padding: 12px 16px;
  white-space: nowrap;
}
td {
  padding: 12px 16px;
  border-top: 1px solid var(--fc-border);
  vertical-align: middle;
}
tbody tr:hover td {
  background: var(--fc-accent-tint);
}
.col-action {
  width: 56px;
  text-align: right;
}
.nowrap {
  white-space: nowrap;
  color: var(--fc-text2);
}
.sub {
  font-size: 12px;
  color: var(--fc-subtle);
}
.user-cell {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.avatar {
  width: 32px;
  height: 32px;
  flex-shrink: 0;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  font-weight: 700;
  background: var(--fc-accent-soft);
  color: var(--fc-accent);
}
.username {
  font-weight: 600;
  overflow-wrap: anywhere;
}
.badge {
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 500;
  background: var(--fc-chip);
  color: var(--fc-text2);
}
.badge-admin {
  background: var(--fc-accent-soft);
  color: var(--fc-accent);
}
.empty {
  text-align: center;
  padding: 32px 16px;
  color: var(--fc-subtle);
}
.state {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 40px 0;
  color: var(--fc-muted);
}

/* ---------- Alerts / buttons ---------- */
.alert {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 12px 14px;
  border-radius: 10px;
  border: 1px solid var(--fc-danger-border);
  background: var(--fc-danger-bg);
  color: var(--fc-danger);
  font-size: 14px;

  > div {
    flex: 1;
  }
  .btn-secondary {
    height: 34px;
  }
}
.alert-title {
  font-weight: 600;
}

.btn-primary {
  height: 44px;
  padding: 0 18px;
  border: 0;
  border-radius: 10px;
  background: var(--fc-accent);
  color: var(--fc-on-accent);
  font-size: 15px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  cursor: pointer;

  &:hover:not(:disabled) {
    background: var(--fc-accent-hover);
  }
}
.btn-secondary {
  height: 44px;
  padding: 0 14px;
  flex-shrink: 0;
  border-radius: 10px;
  border: 1px solid var(--fc-border-strong);
  background: var(--fc-surface);
  color: var(--fc-text2);
  font-size: 14px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  cursor: pointer;

  &:hover:not(:disabled) {
    background: var(--fc-chip);
  }
}
.icon-btn {
  width: 36px;
  height: 36px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--fc-subtle);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;

  &:hover:not(:disabled) {
    background: var(--fc-chip);
    color: var(--fc-text);
  }
  &.danger:hover:not(:disabled) {
    background: var(--fc-danger-bg);
    color: var(--fc-danger);
  }
}
button:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
button:focus-visible,
.back-link:focus-visible {
  outline: 2px solid var(--fc-accent);
  outline-offset: 2px;
}

/* ---------- Dialog ---------- */
.dialog {
  background: var(--fc-surface);
  color: var(--fc-text);
  border: 1px solid var(--fc-border);
  border-radius: 16px;
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.dialog-head {
  display: flex;
  align-items: center;
  justify-content: space-between;

  h2 {
    margin: 0;
    font-size: 20px;
    font-weight: 700;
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
.input-wrap {
  position: relative;

  input {
    padding-right: 44px;
  }
  /* Edge adds its own reveal button — we already have one */
  input::-ms-reveal,
  input::-ms-clear {
    display: none;
  }
  .eye {
    position: absolute;
    right: 4px;
    top: 4px;
  }
}
.field-error {
  font-size: 13px;
  color: var(--fc-danger);
}
.field-hint {
  font-size: 13px;
  color: var(--fc-subtle);
}
.dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 4px;
}

@media (max-width: 560px) {
  .page {
    padding-top: 20px;
  }
  .intro h1 {
    font-size: 24px;
  }
  .intro .btn-primary {
    width: 100%;
  }
  .card {
    padding: 16px;
  }
  .filter {
    flex: 1 1 auto;
  }
  th:nth-child(3),
  td:nth-child(3),
  .avatar,
  td .sub {
    display: none;
  }
  th,
  td {
    padding: 12px;
  }
  .col-action {
    width: 44px;
  }
}
</style>
