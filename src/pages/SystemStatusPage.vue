<script setup>
/* global __APP_VERSION__, __APP_COMMIT__, __APP_BUILD_DATE__ */
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import AdminTabs from "@/components/AdminTabs.vue";

// GET /health is public and answers 503 (with a JSON body) when the database
// is down, so plain fetch is used: fetchWrapper would turn that into an error
// and show the full-screen loader on every auto refresh.
const API_URL = import.meta.env.VITE_API_URL;
const API_ORIGIN = API_URL.replace(/\/api\/v\d+\/?$/, "");
const TIMEOUT_MS = 10000;
const AUTO_REFRESH_MS = 30000;

const frontend = {
  version: __APP_VERSION__,
  commit: __APP_COMMIT__,
  buildDate: __APP_BUILD_DATE__,
};

const health = ref(null); // last JSON body from /health
const httpStatus = ref(null); // 200, 503, … or null when unreachable
const reachError = ref(""); // set when the API could not be reached at all
const responseMs = ref(null);
const checkedAt = ref(null);
const checking = ref(false);
const autoRefresh = ref(true);

async function check() {
  if (checking.value) return;
  checking.value = true;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  const start = performance.now();
  try {
    const res = await fetch(`${API_URL}/health`, { cache: "no-store", signal: controller.signal });
    responseMs.value = Math.round(performance.now() - start);
    httpStatus.value = res.status;
    health.value = await res.json().catch(() => null);
    reachError.value = health.value ? "" : `API ตอบกลับ HTTP ${res.status} แต่ไม่ใช่ข้อมูลสถานะ`;
  } catch (error) {
    responseMs.value = null;
    httpStatus.value = null;
    health.value = null;
    reachError.value =
      error.name === "AbortError"
        ? `API ไม่ตอบกลับภายใน ${TIMEOUT_MS / 1000} วินาที`
        : "เชื่อมต่อ API ไม่ได้ (เซิร์ฟเวอร์ปิดอยู่ หรือเครือข่ายมีปัญหา)";
  } finally {
    clearTimeout(timer);
    checkedAt.value = new Date();
    checking.value = false;
  }
}

/* ---------- Overall state ---------- */
const overall = computed(() => {
  if (!checkedAt.value) return { level: "pending", title: "กำลังตรวจสอบ…", text: "" };
  if (reachError.value) return { level: "down", title: "เชื่อมต่อ API ไม่ได้", text: reachError.value };
  if (health.value?.database?.status !== "up") {
    return {
      level: "down",
      title: "ฐานข้อมูลใช้งานไม่ได้",
      text: "API ทำงานอยู่ แต่เชื่อมต่อฐานข้อมูลไม่ได้ ผู้ใช้จะเข้าสู่ระบบและใช้งานไม่ได้",
    };
  }
  return { level: "ok", title: "ระบบทำงานปกติ", text: "API และฐานข้อมูลพร้อมใช้งาน" };
});

/* ---------- Formatting ---------- */
const dateTime = new Intl.DateTimeFormat("th-TH-u-ca-gregory", { dateStyle: "medium", timeStyle: "medium" });
const formatDateTime = (value) => {
  const d = value ? new Date(value) : null;
  return d && !Number.isNaN(d.getTime()) ? dateTime.format(d) : "-";
};

const formatUptime = (seconds) => {
  if (seconds == null) return "-";
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (d) return `${d} วัน ${h} ชม.`;
  if (h) return `${h} ชม. ${m} นาที`;
  if (m) return `${m} นาที`;
  return `${seconds} วินาที`;
};

const dbErrorText = (code) =>
  ({
    ECONNREFUSED: "MySQL ไม่รับการเชื่อมต่อ (ไม่ได้รัน หรือรับเฉพาะ localhost)",
    ETIMEDOUT: "เชื่อมต่อ MySQL ไม่ทันเวลา",
    TIMEOUT: "MySQL ไม่ตอบกลับภายใน 3 วินาที",
    ER_ACCESS_DENIED_ERROR: "ชื่อผู้ใช้หรือรหัสผ่านฐานข้อมูลไม่ถูกต้อง",
    ER_BAD_DB_ERROR: "ไม่พบฐานข้อมูลที่ตั้งค่าไว้",
    ENOTFOUND: "หาเครื่อง MySQL ไม่เจอ (DB_HOST ผิด)",
  })[code] || code;

const versionsDiffer = computed(
  () => health.value?.version && frontend.version && health.value.version !== frontend.version,
);

/* ---------- Auto refresh ---------- */
let timer = null;
const startTimer = () => {
  clearInterval(timer);
  if (autoRefresh.value) timer = setInterval(check, AUTO_REFRESH_MS);
};
watch(autoRefresh, startTimer);

// Check right away when the tab becomes visible again
const onVisible = () => {
  if (document.visibilityState === "visible" && autoRefresh.value) check();
};

onMounted(() => {
  check();
  startTimer();
  document.addEventListener("visibilitychange", onVisible);
});
onBeforeUnmount(() => {
  clearInterval(timer);
  document.removeEventListener("visibilitychange", onVisible);
});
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
        <h1>สถานะระบบ</h1>
        <p>ตรวจสอบว่า API และฐานข้อมูลทำงานปกติ และดูเวอร์ชันที่ติดตั้งอยู่</p>
      </div>
      <div class="actions">
        <label class="toggle">
          <input v-model="autoRefresh" type="checkbox" />
          รีเฟรชอัตโนมัติทุก 30 วินาที
        </label>
        <button type="button" class="btn-secondary" :disabled="checking" @click="check">
          <v-icon icon="mdi-refresh" size="20" :class="{ spin: checking }" />
          ตรวจสอบตอนนี้
        </button>
      </div>
    </div>

    <!-- Overall -->
    <section class="banner" :class="overall.level" role="status" aria-live="polite">
      <v-progress-circular v-if="overall.level === 'pending'" indeterminate size="28" color="primary" />
      <v-icon
        v-else
        :icon="overall.level === 'ok' ? 'mdi-check-circle' : 'mdi-alert-circle'"
        size="32"
      />
      <div class="banner-text">
        <div class="banner-title">{{ overall.title }}</div>
        <div v-if="overall.text">{{ overall.text }}</div>
      </div>
      <div v-if="checkedAt" class="banner-meta">
        ตรวจล่าสุด {{ formatDateTime(checkedAt) }}
      </div>
    </section>

    <div class="grid">
      <!-- API -->
      <section class="card">
        <h2>
          <v-icon icon="mdi-api" size="20" />
          API
          <span class="pill" :class="reachError ? 'bad' : 'good'">
            {{ reachError ? "เชื่อมต่อไม่ได้" : "ออนไลน์" }}
          </span>
        </h2>
        <dl>
          <dt>เวอร์ชัน</dt>
          <dd>{{ health?.version ? `v${health.version}` : "-" }}</dd>
          <dt>Commit</dt>
          <dd><code>{{ health?.commit || "-" }}</code></dd>
          <dt>เริ่มทำงานเมื่อ</dt>
          <dd>{{ formatDateTime(health?.startedAt) }}</dd>
          <dt>ทำงานต่อเนื่อง</dt>
          <dd>{{ formatUptime(health?.uptimeSeconds) }}</dd>
          <dt>เวลาตอบกลับ</dt>
          <dd>{{ responseMs != null ? `${responseMs} ms` : "-" }}</dd>
          <dt>HTTP</dt>
          <dd>{{ httpStatus ?? "-" }}</dd>
          <dt>URL</dt>
          <dd class="break"><code>{{ API_URL }}</code></dd>
        </dl>
      </section>

      <!-- Database -->
      <section class="card">
        <h2>
          <v-icon icon="mdi-database" size="20" />
          ฐานข้อมูล
          <span
            class="pill"
            :class="health?.database?.status === 'up' ? 'good' : health ? 'bad' : 'unknown'"
          >
            {{ health?.database?.status === "up" ? "ใช้งานได้" : health ? "ใช้งานไม่ได้" : "ไม่ทราบ" }}
          </span>
        </h2>
        <dl>
          <dt>สถานะ</dt>
          <dd>{{ health?.database?.status === "up" ? "เชื่อมต่อได้" : health ? "เชื่อมต่อไม่ได้" : "ตรวจไม่ได้ เพราะเชื่อมต่อ API ไม่ได้" }}</dd>
          <dt>เวลาตอบกลับ</dt>
          <dd>{{ health?.database?.latencyMs != null ? `${health.database.latencyMs} ms` : "-" }}</dd>
          <template v-if="health?.database?.error">
            <dt>สาเหตุ</dt>
            <dd class="bad-text">
              {{ dbErrorText(health.database.error) }}
              <div class="sub"><code>{{ health.database.error }}</code></div>
            </dd>
          </template>
        </dl>
      </section>

      <!-- Frontend -->
      <section class="card">
        <h2>
          <v-icon icon="mdi-monitor" size="20" />
          หน้าเว็บ
        </h2>
        <dl>
          <dt>เวอร์ชัน</dt>
          <dd>v{{ frontend.version }}</dd>
          <dt>Commit</dt>
          <dd><code>{{ frontend.commit || "-" }}</code></dd>
          <dt>Build เมื่อ</dt>
          <dd>{{ frontend.buildDate || "-" }}</dd>
        </dl>
        <p v-if="versionsDiffer" class="note">
          เวอร์ชันหน้าเว็บกับ API นับแยกกัน ตัวเลขไม่ตรงกันเป็นเรื่องปกติ
        </p>
      </section>

      <!-- Tools -->
      <section class="card">
        <h2>
          <v-icon icon="mdi-tools" size="20" />
          เครื่องมือ
        </h2>
        <div class="links">
          <a :href="`${API_URL}/logs`" target="_blank" rel="noopener">
            <v-icon icon="mdi-file-document-alert-outline" size="20" />
            <span><b>Error logs</b><small>รายละเอียด error ทั้งหมดของ API</small></span>
            <v-icon icon="mdi-open-in-new" size="16" class="ext" />
          </a>
          <a :href="`${API_ORIGIN}/api-guide`" target="_blank" rel="noopener">
            <v-icon icon="mdi-book-open-variant" size="20" />
            <span><b>API guide</b><small>คู่มือการใช้งาน API</small></span>
            <v-icon icon="mdi-open-in-new" size="16" class="ext" />
          </a>
          <a :href="`${API_ORIGIN}/api-docs`" target="_blank" rel="noopener">
            <v-icon icon="mdi-api" size="20" />
            <span><b>Swagger</b><small>ทดลองเรียก API</small></span>
            <v-icon icon="mdi-open-in-new" size="16" class="ext" />
          </a>
        </div>
      </section>
    </div>
  </div>
</template>

<style lang="scss" scoped>
@use "@/styles/admin";

.actions {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}
.toggle {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  color: var(--fc-muted);
  cursor: pointer;

  input {
    width: 16px;
    height: 16px;
    accent-color: var(--fc-accent);
  }
}
.btn-secondary {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}
.spin {
  animation: spin 0.9s linear infinite;
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

/* ---------- Banner ---------- */
.banner {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 18px 20px;
  border-radius: 16px;
  border: 1px solid var(--fc-border);
  background: var(--fc-surface);
  font-size: 14px;

  &.ok {
    border-color: var(--fc-ok-border);
    background: var(--fc-ok-bg);
    color: var(--fc-ok-text);
  }
  &.down {
    border-color: var(--fc-danger-border);
    background: var(--fc-danger-bg);
    color: var(--fc-danger);
  }
}
.banner-text {
  flex: 1;
}
.banner-title {
  font-size: 18px;
  font-weight: 700;
}
.banner-meta {
  font-size: 13px;
  opacity: 0.85;
}

/* ---------- Cards ---------- */
.grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}
.card h2 {
  margin: 0;
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 17px;
  font-weight: 700;
}
.pill {
  margin-left: auto;
  font-size: 12px;
  font-weight: 600;
  padding: 2px 10px;
  border-radius: 999px;
  background: var(--fc-chip);
  color: var(--fc-muted);

  &.good {
    background: var(--fc-ok-soft);
    color: var(--fc-ok-text);
  }
  &.bad {
    background: var(--fc-danger-bg);
    color: var(--fc-danger);
    border: 1px solid var(--fc-danger-border);
  }
}
dl {
  margin: 0;
  display: grid;
  grid-template-columns: 120px minmax(0, 1fr);
  gap: 8px 12px;
  font-size: 14px;
}
dt {
  color: var(--fc-muted);
}
dd {
  margin: 0;
  font-weight: 500;
}
.break {
  overflow-wrap: anywhere;
}
code {
  font-family: ui-monospace, Consolas, monospace;
  font-size: 13px;
}
.bad-text {
  color: var(--fc-danger);
}
.sub {
  margin-top: 2px;
  font-weight: 400;
  color: var(--fc-subtle);
}
.note {
  margin: 0;
  font-size: 13px;
  color: var(--fc-subtle);
}

/* ---------- Tool links ---------- */
.links {
  display: flex;
  flex-direction: column;
  gap: 8px;

  a {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 12px;
    border-radius: 10px;
    border: 1px solid var(--fc-border);
    color: var(--fc-text);
    text-decoration: none;

    &:hover {
      border-color: var(--fc-accent);
      background: var(--fc-accent-tint);
    }
    &:focus-visible {
      outline: 2px solid var(--fc-accent);
      outline-offset: 2px;
    }
    span {
      flex: 1;
      display: flex;
      flex-direction: column;
    }
    small {
      color: var(--fc-subtle);
      font-size: 13px;
    }
    .ext {
      color: var(--fc-subtle);
    }
  }
}

@media (max-width: 720px) {
  .grid {
    grid-template-columns: 1fr;
  }
  .banner {
    flex-wrap: wrap;
  }
  .banner-meta {
    width: 100%;
  }
  dl {
    grid-template-columns: 110px minmax(0, 1fr);
  }
}
</style>
