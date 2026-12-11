<script setup>
import { ref, computed, onMounted, nextTick } from "vue";
import { useConvertStore } from "@/stores/convert";
import { useTutorial } from "@/composables/useTutorial";
import AlertComponent from "@/components/AlertComponent";
import FileUploadCard from "@/components/FileUploadCard.vue";

const store = useConvertStore();
const { startIfFirstTime } = useTutorial();

onMounted(async () => {
  await nextTick();
  startIfFirstTime();
});

const loading = ref(false);
const master = ref(null);
const fleet = ref(null);
const vehicleField = ref("vehicleNumber");

// result of the last conversion: null | { kind: "success" | "error", text }
const result = ref(null);

const formats = [
  {
    value: "vehicleNumber",
    title: "Vehicle Number",
    desc: "ทะเบียนรถ เช่น 1กข 1234",
    sample: "1กข 1234",
  },
  {
    value: "vehicleCode",
    title: "Vehicle Code",
    desc: "รหัสรถภายในระบบ เช่น TRK-0012",
    sample: "TRK-0012",
  },
];
const selectedFormat = computed(() =>
  formats.find((f) => f.value === vehicleField.value),
);

const isReady = computed(() => !!master.value && !!fleet.value);

const buttonText = computed(() => {
  if (loading.value) return "กำลังแปลง…";
  if (result.value?.kind === "success") return "แปลงอีกครั้ง";
  if (result.value?.kind === "error") return "ลองอีกครั้ง";
  return "Convert";
});

const hint = computed(() => {
  if (loading.value) return { text: "กำลังประมวลผล กรุณารอสักครู่" };
  if (result.value) return result.value;
  if (!master.value && !fleet.value)
    return { text: "อัปโหลด Master file และ Fuel Info เพื่อเริ่มแปลง" };
  if (!master.value) return { text: "ยังขาด Master file" };
  if (!fleet.value) return { text: "ยังขาด Fuel Info" };
  return { text: "พร้อมแปลงแล้ว" };
});

// picking a new file clears the previous result message
const clearResult = () => (result.value = null);

const submit = async () => {
  if (!isReady.value || loading.value) return;
  loading.value = true;
  result.value = null;
  try {
    const fileName = await store.convert(
      master.value,
      fleet.value,
      vehicleField.value,
    );
    result.value = {
      kind: "success",
      text: `แปลงสำเร็จ — ดาวน์โหลด ${fileName} แล้ว`,
    };
  } catch (error) {
    console.error("Error occurred while converting:", error);
    const reason = error?.message || error || "Please try again later.";
    result.value = {
      kind: "error",
      text: "แปลงไม่สำเร็จ กรุณาตรวจสอบไฟล์แล้วลองใหม่",
    };
    // 401: the "session expired" popup is already showing — don't cover it
    if (error?.status === 401) return;
    AlertComponent.warning(
      "An error occurred while converting the files.",
      reason,
    );
  } finally {
    loading.value = false;
  }
};
</script>

<template>
  <div class="page">
    <div class="intro">
      <h1>แปลงไฟล์ข้อมูลน้ำมัน</h1>
      <p>
        อัปโหลดไฟล์ 2 ไฟล์ เลือกรูปแบบผลลัพธ์ แล้วกด Convert
        เพื่อรับไฟล์ที่พร้อมนำเข้า Fleet Expert Pro
      </p>
    </div>

    <!-- Step 1 -->
    <FileUploadCard
      id="tour-master"
      v-model="master"
      :step="1"
      title="Master file"
      description="ไฟล์ข้อมูลรถ ใช้จับคู่หมายเลขบัตรกับหมายเลขรถในระบบ Fleet Expert Professional"
      sample-href="docs/Master_file_example.xlsx"
      input-id="masterInput"
      @update:model-value="clearResult"
    />

    <!-- Step 2 -->
    <FileUploadCard
      id="tour-fuel"
      v-model="fleet"
      :step="2"
      title="Fuel Info"
      description="ไฟล์ที่ได้รับจากบริษัทน้ำมัน ใช้เป็นต้นฉบับสำหรับแปลงข้อมูล"
      sample-href="docs/Fuel_Info_example.xlsx"
      input-id="fuelInput"
      @update:model-value="clearResult"
    />

    <!-- Step 3 -->
    <section id="tour-format" class="card">
      <div class="step-title">
        <span class="step-num">3</span>
        <div>
          <h2>รูปแบบผลลัพธ์</h2>
          <p>เลือกว่าจะระบุรถในไฟล์ผลลัพธ์ด้วยอะไร</p>
        </div>
      </div>

      <fieldset class="options">
        <legend class="sr-only">รูปแบบผลลัพธ์</legend>
        <label v-for="f in formats" :key="f.value" class="option">
          <input
            v-model="vehicleField"
            type="radio"
            name="format"
            :value="f.value"
            @change="clearResult"
          />
          <span class="radio" aria-hidden="true"></span>
          <span class="option-text">
            <span class="option-title">{{ f.title }}</span>
            <span class="option-desc">{{ f.desc }}</span>
          </span>
        </label>
      </fieldset>

      <div class="preview">
        <div class="preview-head">
          <span>ตัวอย่างคอลัมน์ในไฟล์ผลลัพธ์ (.csv)</span>
          <a href="docs/Converted_file_example.csv" target="_blank">
            ดูไฟล์ตัวอย่าง
          </a>
        </div>
        <div class="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th class="accent">{{ selectedFormat.title }}</th>
                <th>Type</th>
                <th>Company Kind</th>
                <th class="num">Amount</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>2026-06-01 00:34:38</td>
                <td>{{ selectedFormat.sample }}</td>
                <td>1</td>
                <td>11</td>
                <td class="num">000002349</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>

    <div class="actions">
      <button
        id="tour-convert"
        type="button"
        class="btn-primary"
        :class="{ 'is-loading': loading }"
        :disabled="!isReady || loading"
        @click="submit"
      >
        <v-progress-circular
          v-if="loading"
          indeterminate
          size="18"
          width="2"
        />
        <v-icon v-else icon="mdi-swap-horizontal" size="20" />
        <span>{{ buttonText }}</span>
      </button>
      <p
        class="hint"
        :class="{
          'is-success': hint.kind === 'success',
          'is-error': hint.kind === 'error',
        }"
        aria-live="polite"
      >
        {{ hint.text }}
      </p>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.page {
  max-width: 880px;
  margin: 0 auto;
  padding: 40px 20px 64px;
  display: flex;
  flex-direction: column;
  gap: 24px;
  color: var(--fc-text);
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
    line-height: 1.6;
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
.step-title {
  display: flex;
  gap: 12px;
  align-items: flex-start;

  h2 {
    margin: 0;
    font-size: 17px;
    font-weight: 600;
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

/* ===== Format options ===== */
.options {
  border: 0;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 12px;
}
.option {
  position: relative;
  display: flex;
  gap: 12px;
  align-items: flex-start;
  padding: 16px;
  border-radius: 12px;
  border: 1px solid var(--fc-border-strong);
  background: var(--fc-surface);
  cursor: pointer;

  input {
    position: absolute;
    opacity: 0;
  }
}
.radio {
  width: 18px;
  height: 18px;
  flex-shrink: 0;
  margin-top: 2px;
  border-radius: 50%;
  border: 2px solid var(--fc-radio-off);
}
.option-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.option-title {
  font-size: 15px;
  font-weight: 600;
}
.option-desc {
  font-size: 13px;
  color: var(--fc-muted);
}
.option:has(input:checked) {
  border: 2px solid var(--fc-accent);
  padding: 15px;
  background: var(--fc-accent-tint);
}
.option:has(input:checked) .radio {
  border: 5px solid var(--fc-accent);
}
.option:has(input:focus-visible) {
  outline: 2px solid var(--fc-accent);
  outline-offset: 2px;
}

/* ===== Preview table ===== */
.preview {
  border: 1px solid var(--fc-border);
  border-radius: 10px;
  overflow: hidden;
}
.preview-head {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 12px;
  font-size: 12px;
  color: var(--fc-muted);
  background: var(--fc-thead);
  border-bottom: 1px solid var(--fc-border);

  a {
    text-decoration: none;
    font-weight: 500;
    color: var(--fc-accent);

    &:hover {
      color: var(--fc-accent-hover);
    }
  }
}
.table-scroll {
  overflow-x: auto;
}
table {
  width: 100%;
  min-width: 560px;
  border-collapse: collapse;
  font-size: 13px;
}
th {
  text-align: left;
  padding: 8px 12px;
  font-weight: 600;
  color: var(--fc-text2);
}
th.accent {
  color: var(--fc-accent);
}
td {
  padding: 8px 12px;
  color: var(--fc-muted);
  border-top: 1px solid var(--fc-border);
}
.num {
  text-align: right;
}

/* ===== Convert ===== */
.actions {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.btn-primary {
  height: 52px;
  border: 0;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-size: 16px;
  font-weight: 600;
  background: var(--fc-accent);
  color: var(--fc-on-accent);
  cursor: pointer;

  &:hover:not(:disabled) {
    background: var(--fc-accent-hover);
  }
  &:disabled {
    background: var(--fc-chip);
    color: var(--fc-subtle);
    cursor: not-allowed;
  }
  &.is-loading {
    background: var(--fc-accent);
    color: var(--fc-on-accent);
    opacity: 0.8;
    cursor: progress;
  }
  &:focus-visible {
    outline: 2px solid var(--fc-accent);
    outline-offset: 2px;
  }
}
.hint {
  margin: 0;
  text-align: center;
  font-size: 13px;
  color: var(--fc-muted);

  &.is-success {
    color: var(--fc-ok);
  }
  &.is-error {
    color: var(--fc-danger);
  }
}

@media (max-width: 560px) {
  .page {
    padding-top: 24px;
  }
  .intro h1 {
    font-size: 24px;
  }
  .card {
    padding: 18px;
  }
}
</style>
