<script setup>
import { ref } from "vue";

const props = defineProps({
  step: { type: Number, required: true },
  title: { type: String, required: true },
  description: { type: String, required: true },
  sampleHref: { type: String, required: true },
  inputId: { type: String, required: true },
});

const file = defineModel({ type: Object, default: null });

const XLSX_MIME =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const MAX_SIZE = 20 * 1024 * 1024; // 20 MB

const input = ref(null);
const error = ref("");
const isDragover = ref(false);

const validate = (f) => {
  if (!f.name.toLowerCase().endsWith(".xlsx") || f.type !== XLSX_MIME)
    return "รองรับเฉพาะไฟล์ .xlsx เท่านั้น";
  if (f.size > MAX_SIZE) return "ไฟล์ใหญ่เกิน 20 MB";
  return "";
};

const formatSize = (bytes) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
};

const setFile = (f) => {
  error.value = "";
  if (!f) return;
  const msg = validate(f);
  if (msg) {
    error.value = msg;
    if (input.value) input.value.value = "";
    return;
  }
  file.value = f;
};

const onChange = (e) => setFile(e.target.files[0]);

const onDrop = (e) => {
  isDragover.value = false;
  setFile(e.dataTransfer?.files[0]);
};

const changeFile = () => {
  file.value = null;
  if (input.value) input.value.value = "";
  input.value?.click();
};
</script>

<template>
  <section class="card" :class="{ 'is-done': file }">
    <div class="card-head">
      <div class="step-title">
        <span class="step-num">{{ props.step }}</span>
        <div>
          <h2>{{ props.title }}</h2>
          <p>{{ props.description }}</p>
        </div>
      </div>
      <a class="sample-link" :href="props.sampleHref" download>
        <v-icon icon="mdi-download" size="18" />
        ดาวน์โหลดไฟล์ตัวอย่าง
      </a>
    </div>

    <!-- input stays mounted so "เปลี่ยนไฟล์" can reopen the picker -->
    <input
      :id="props.inputId"
      ref="input"
      class="file-input"
      type="file"
      :accept="`.xlsx,${XLSX_MIME}`"
      @change="onChange"
    />

    <label
      v-if="!file"
      class="dropzone"
      :class="{ 'is-dragover': isDragover }"
      :for="props.inputId"
      @dragenter.prevent="isDragover = true"
      @dragover.prevent="isDragover = true"
      @dragleave.prevent="isDragover = false"
      @drop.prevent="onDrop"
    >
      <v-icon class="dz-icon" icon="mdi-cloud-upload-outline" size="34" />
      <span><strong>คลิกเพื่อเลือกไฟล์</strong> หรือลากไฟล์มาวางที่นี่</span>
      <span class="chip">รองรับเฉพาะ .xlsx</span>
    </label>

    <div v-else class="file-ok">
      <v-icon icon="mdi-file-check-outline" size="32" />
      <div class="file-meta">
        <div class="file-name">{{ file.name }}</div>
        <div class="file-info">{{ formatSize(file.size) }} · พร้อมใช้งาน</div>
      </div>
      <button type="button" class="btn-secondary" @click="changeFile">
        เปลี่ยนไฟล์
      </button>
    </div>

    <p v-if="error" class="file-error" role="alert">{{ error }}</p>
  </section>
</template>

<style lang="scss" scoped>
.card {
  background: var(--fc-surface);
  border: 1px solid var(--fc-border);
  border-radius: 16px;
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.card-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}
.step-title {
  display: flex;
  gap: 12px;
  align-items: flex-start;

  h2 {
    margin: 0;
    font-size: 17px;
    font-weight: 600;
    color: var(--fc-text);
  }
  p {
    margin: 4px 0 0;
    font-size: 14px;
    color: var(--fc-muted);
    line-height: 1.55;
  }
}
.step-num {
  width: 28px;
  height: 28px;
  flex-shrink: 0;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
  font-size: 14px;
  background: var(--fc-accent-soft);
  color: var(--fc-accent);
}
.card.is-done .step-num {
  background: var(--fc-ok-soft);
  color: var(--fc-ok);
}
.sample-link {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 0;
  font-size: 14px;
  font-weight: 500;
  text-decoration: none;
  color: var(--fc-accent);

  &:hover {
    color: var(--fc-accent-hover);
  }
}

.file-input {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
  pointer-events: none;
}
.dropzone {
  border: 1.5px dashed var(--fc-border-strong);
  background: var(--fc-dz);
  border-radius: 12px;
  padding: 28px 16px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  color: var(--fc-text2);
  font-size: 15px;
  text-align: center;
  cursor: pointer;
  transition: border-color 0.15s, background-color 0.15s;

  strong {
    color: var(--fc-accent);
    font-weight: 600;
  }
}
.dropzone:hover,
.dropzone.is-dragover,
.file-input:focus-visible + .dropzone {
  border-color: var(--fc-accent);
  background: var(--fc-accent-tint);
}
.dz-icon {
  color: var(--fc-accent);
}
.chip {
  font-size: 13px;
  color: var(--fc-subtle);
  background: var(--fc-chip);
  border-radius: 999px;
  padding: 2px 10px;
}

.file-ok {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 16px;
  border-radius: 12px;
  border: 1px solid var(--fc-ok-border);
  background: var(--fc-ok-bg);
  color: var(--fc-ok);
}
.file-meta {
  flex: 1;
  min-width: 0;
}
.file-name {
  font-weight: 500;
  font-size: 15px;
  color: var(--fc-text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.file-info {
  font-size: 13px;
  color: var(--fc-ok-text);
}
.file-error {
  margin: 0;
  font-size: 14px;
  color: var(--fc-danger);
}
.btn-secondary {
  height: 40px;
  padding: 0 14px;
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

@media (max-width: 560px) {
  .card {
    padding: 18px;
  }
}
</style>
