<script setup>
import { computed, onMounted, ref } from "vue";
import Swal from "sweetalert2";
import { useUsersStore } from "@/stores/users";
import AdminTabs from "@/components/AdminTabs.vue";

const usersStore = useUsersStore();

const loading = ref(false);
const loadError = ref("");
const search = ref("");

const load = async () => {
  loading.value = true;
  loadError.value = "";
  try {
    await usersStore.fetchAll();
  } catch (error) {
    loadError.value = error.message || "โหลดข้อมูลบริษัทไม่สำเร็จ";
  } finally {
    loading.value = false;
  }
};
onMounted(load);

const filteredCompanies = computed(() => {
  const q = search.value.trim().toLowerCase();
  return usersStore.companies.filter(
    (c) => !q || [c.name, c.company_code].some((v) => String(v || "").toLowerCase().includes(q)),
  );
});

const dateFormat = new Intl.DateTimeFormat("th-TH-u-ca-gregory", { dateStyle: "medium" });
const formatDate = (value) => {
  const d = value ? new Date(value) : null;
  return d && !Number.isNaN(d.getTime()) ? dateFormat.format(d) : "-";
};

const escapeHtml = (text) =>
  String(text).replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);

/* ---------- Add / rename ---------- */
const dialog = ref(false);
const editing = ref(null); // company being renamed, or null when adding
const name = ref("");
const submitted = ref(false);
const saving = ref(false);
const formError = ref("");

const nameError = computed(() => {
  if (!submitted.value) return "";
  const value = name.value.trim();
  if (!value) return "กรุณากรอกชื่อบริษัท";
  if (value.length > 255) return "ชื่อบริษัทยาวได้ไม่เกิน 255 ตัวอักษร";
  if (editing.value && value === editing.value.name) return "ชื่อใหม่ต้องไม่ซ้ำกับชื่อเดิม";
  const taken = usersStore.companies.some(
    (c) => c.id !== editing.value?.id && c.name.toLowerCase() === value.toLowerCase(),
  );
  return taken ? "มีบริษัทชื่อนี้อยู่แล้ว" : "";
});

const openDialog = (company = null) => {
  editing.value = company;
  name.value = company?.name || "";
  submitted.value = false;
  formError.value = "";
  dialog.value = true;
};

const save = async () => {
  submitted.value = true;
  formError.value = "";
  if (nameError.value) return;

  saving.value = true;
  const value = name.value.trim();
  try {
    if (editing.value) await usersStore.renameCompany(editing.value.id, value);
    else await usersStore.createCompany(value);
    dialog.value = false;
    Swal.fire({
      icon: "success",
      title: editing.value ? "เปลี่ยนชื่อบริษัทแล้ว" : "เพิ่มบริษัทแล้ว",
      text: value,
      timer: 2000,
      showConfirmButton: false,
    });
  } catch (error) {
    formError.value =
      error.status === 409 ? "มีบริษัทชื่อนี้อยู่แล้ว" : error.message || "บันทึกไม่สำเร็จ";
  } finally {
    saving.value = false;
  }
};

/* ---------- Delete ---------- */
const deleteCompany = async (company) => {
  const count = usersStore.userCount(company.company_code);
  const safeName = escapeHtml(company.name);
  const { isConfirmed } = await Swal.fire({
    icon: "warning",
    title: "ลบบริษัท?",
    html: count
      ? `ผู้ใช้ของ <b>${safeName}</b> <b>${count} บัญชี</b> จะถูกลบไปด้วยและกู้คืนไม่ได้<br><br>พิมพ์ชื่อบริษัทเพื่อยืนยัน`
      : `ต้องการลบบริษัท <b>${safeName}</b> ใช่หรือไม่`,
    input: count ? "text" : undefined,
    inputPlaceholder: company.name,
    showCancelButton: true,
    confirmButtonText: "ลบบริษัท",
    cancelButtonText: "ยกเลิก",
    focusCancel: !count,
    preConfirm: (typed) => {
      if (count && typed?.trim() !== company.name) {
        Swal.showValidationMessage("ชื่อบริษัทไม่ตรงกัน");
        return false;
      }
      return true;
    },
  });
  if (!isConfirmed) return;

  try {
    await usersStore.deleteCompany(company.id);
    Swal.fire({ icon: "success", title: "ลบบริษัทแล้ว", timer: 1800, showConfirmButton: false });
  } catch (error) {
    Swal.fire({ icon: "error", title: "ลบบริษัทไม่สำเร็จ", text: error.message, confirmButtonText: "OK" });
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
        <h1>จัดการบริษัท</h1>
        <p>เพิ่ม เปลี่ยนชื่อ และลบบริษัทที่ผู้ใช้สังกัด</p>
      </div>
      <button type="button" class="btn-primary" :disabled="!usersStore.loaded" @click="openDialog()">
        <v-icon icon="mdi-domain-plus" size="20" />
        เพิ่มบริษัท
      </button>
    </div>

    <section class="card">
      <div class="toolbar">
        <label class="search">
          <v-icon icon="mdi-magnify" size="20" />
          <span class="sr-only">ค้นหา</span>
          <input v-model="search" type="search" placeholder="ค้นหาชื่อหรือรหัสบริษัท" />
        </label>
        <button type="button" class="btn-secondary" :disabled="loading" aria-label="โหลดใหม่" @click="load">
          <v-icon icon="mdi-refresh" size="20" />
        </button>
      </div>

      <div v-if="usersStore.loaded" class="summary">
        ทั้งหมด <b>{{ usersStore.companies.length }}</b> บริษัท · <b>{{ usersStore.users.length }}</b> ผู้ใช้
        <template v-if="filteredCompanies.length !== usersStore.companies.length">
          · แสดง <b>{{ filteredCompanies.length }}</b> รายการ
        </template>
      </div>

      <div v-if="loadError" class="alert" role="alert">
        <v-icon icon="mdi-alert-circle-outline" size="20" />
        <div>
          <div class="alert-title">โหลดข้อมูลบริษัทไม่สำเร็จ</div>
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
              <th>บริษัท</th>
              <th>ผู้ใช้</th>
              <th>สร้างเมื่อ</th>
              <th class="col-action"><span class="sr-only">จัดการ</span></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="c in filteredCompanies" :key="c.id">
              <td>
                <div class="user-cell">
                  <div class="avatar" aria-hidden="true"><v-icon icon="mdi-domain" size="18" /></div>
                  <div>
                    <div class="username">{{ c.name }}</div>
                    <div class="sub">{{ c.company_code }}</div>
                  </div>
                  <span v-if="usersStore.hasSuperAdmin(c.company_code)" class="badge badge-admin">ผู้ดูแลระบบ</span>
                </div>
              </td>
              <td>
                <router-link
                  v-if="usersStore.userCount(c.company_code)"
                  :to="{ path: '/admin/users', query: { company: c.company_code } }"
                  class="count-link"
                >
                  {{ usersStore.userCount(c.company_code) }} บัญชี
                </router-link>
                <span v-else class="sub">ไม่มีผู้ใช้</span>
              </td>
              <td class="nowrap">{{ formatDate(c.created_at) }}</td>
              <td class="col-action">
                <v-tooltip text="เปลี่ยนชื่อ" location="left">
                  <template #activator="{ props }">
                    <button
                      type="button"
                      class="icon-btn"
                      :aria-label="`เปลี่ยนชื่อ ${c.name}`"
                      v-bind="props"
                      @click="openDialog(c)"
                    >
                      <v-icon icon="mdi-pencil-outline" size="20" />
                    </button>
                  </template>
                </v-tooltip>
                <v-tooltip
                  :text="usersStore.hasSuperAdmin(c.company_code) ? 'ลบไม่ได้ — มีบัญชี SUPER_ADMIN' : 'ลบบริษัท'"
                  location="left"
                >
                  <template #activator="{ props }">
                    <span v-bind="props">
                      <button
                        type="button"
                        class="icon-btn danger"
                        :aria-label="`ลบบริษัท ${c.name}`"
                        :disabled="usersStore.hasSuperAdmin(c.company_code)"
                        @click="deleteCompany(c)"
                      >
                        <v-icon icon="mdi-trash-can-outline" size="20" />
                      </button>
                    </span>
                  </template>
                </v-tooltip>
              </td>
            </tr>
            <tr v-if="!filteredCompanies.length">
              <td colspan="4" class="empty">
                {{ usersStore.companies.length ? "ไม่พบบริษัทที่ตรงกับการค้นหา" : "ยังไม่มีบริษัทในระบบ" }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- Add / rename -->
    <v-dialog v-model="dialog" max-width="460" :persistent="saving">
      <form class="dialog" novalidate @submit.prevent="save">
        <div class="dialog-head">
          <h2>{{ editing ? "เปลี่ยนชื่อบริษัท" : "เพิ่มบริษัท" }}</h2>
          <button type="button" class="icon-btn" aria-label="ปิด" :disabled="saving" @click="dialog = false">
            <v-icon icon="mdi-close" size="20" />
          </button>
        </div>
        <p v-if="editing" class="dialog-lead">
          รหัสบริษัท <b>{{ editing.company_code }}</b> จะยังคงเดิม
        </p>

        <div v-if="formError" class="alert" role="alert">
          <v-icon icon="mdi-alert-circle-outline" size="20" />
          <div>{{ formError }}</div>
        </div>

        <div class="field">
          <label for="company-name">ชื่อบริษัท</label>
          <input
            id="company-name"
            v-model="name"
            type="text"
            autocomplete="off"
            maxlength="255"
            placeholder="เช่น Mobile Innovation Co., Ltd."
            :class="{ invalid: nameError }"
          />
          <div v-if="nameError" class="field-error">{{ nameError }}</div>
          <div v-else-if="!editing" class="field-hint">ระบบจะสร้างรหัสบริษัทให้อัตโนมัติ</div>
        </div>

        <div class="dialog-actions">
          <button type="button" class="btn-secondary" :disabled="saving" @click="dialog = false">ยกเลิก</button>
          <button type="submit" class="btn-primary" :disabled="saving">
            <v-progress-circular v-if="saving" indeterminate size="18" width="2" />
            {{ saving ? "กำลังบันทึก…" : editing ? "บันทึก" : "เพิ่มบริษัท" }}
          </button>
        </div>
      </form>
    </v-dialog>
  </div>
</template>

<style lang="scss" scoped>
@use "@/styles/admin";

.col-action {
  width: 96px;
}
.count-link {
  font-weight: 600;
  color: var(--fc-accent);
  text-decoration: none;
  white-space: nowrap;

  &:hover {
    text-decoration: underline;
  }
}

@media (max-width: 560px) {
  th:nth-child(3),
  td:nth-child(3),
  .avatar {
    display: none;
  }
  .col-action {
    width: 84px;
  }
}
</style>
