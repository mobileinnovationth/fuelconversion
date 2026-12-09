import { driver } from "driver.js";
import "driver.js/dist/driver.css";
import "@/styles/tutorial.scss";
import router from "@/router";

const STORAGE_KEY = "TUTORIAL_DONE";

const steps = [
  {
    popover: {
      title: "ยินดีต้อนรับสู่ Fuel Conversion",
      description:
        "เว็บไซต์นี้แปลงไฟล์ข้อมูลการเติมน้ำมันจากบริษัทน้ำมัน ให้เป็นไฟล์ CSV สำหรับนำเข้าโปรแกรม Fleet Expert Professional<br><br>ใช้เวลาไม่ถึง 1 นาทีเพื่อดูวิธีใช้งาน",
    },
  },
  {
    element: "#tour-master",
    popover: {
      title: "1. เลือก Master file",
      description:
        "ไฟล์ข้อมูลรถ (.xlsx) ใช้จับคู่หมายเลขบัตรน้ำมันกับรถในระบบ<br>คลิกเพื่อเลือกไฟล์ หรือลากไฟล์มาวางในกรอบ<br>ดูไฟล์ตัวอย่างได้ที่ <b>ดาวน์โหลดไฟล์ตัวอย่าง</b> มุมขวาบน",
      side: "bottom",
    },
  },
  {
    element: "#tour-fuel",
    popover: {
      title: "2. เลือก Fuel Info",
      description: "ไฟล์ข้อมูลการเติมน้ำมันที่ได้รับจากบริษัทน้ำมัน (.xlsx)",
      side: "bottom",
    },
  },
  {
    element: "#tour-format",
    popover: {
      title: "3. เลือกรูปแบบผลลัพธ์",
      description:
        "<b>Vehicle Number</b> ใช้หมายเลขรถ (ค่าเริ่มต้น)<br><b>Vehicle Code</b> ใช้รหัสรถ",
      side: "bottom",
    },
  },
  {
    element: "#tour-convert",
    popover: {
      title: "4. กด Convert",
      description:
        "ปุ่มจะกดได้เมื่อเลือกไฟล์ .xlsx ครบทั้ง 2 ไฟล์<br>เมื่อแปลงสำเร็จ ไฟล์ CSV จะถูกดาวน์โหลดลงเครื่องอัตโนมัติ",
      side: "top",
    },
  },
  {
    element: "#tour-settings",
    popover: {
      title: "เมนูผู้ใช้",
      description: "กดที่นี่เพื่อดูชื่อผู้ใช้และออกจากระบบ (logout)",
      side: "bottom",
      align: "end",
    },
  },
  {
    element: "#tour-help",
    popover: {
      title: "ดูวิธีใช้งานอีกครั้ง",
      description: "กดปุ่มนี้เมื่อใดก็ได้เพื่อเปิดคำแนะนำนี้อีกครั้ง",
      side: "bottom",
      align: "end",
    },
  },
];

function isDone() {
  try {
    return localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function markDone() {
  try {
    localStorage.setItem(STORAGE_KEY, "1");
  } catch {
    // storage unavailable (private mode) — tour will simply show again next time
  }
}

export function useTutorial() {
  const start = () => {
    const tour = driver({
      showProgress: true,
      progressText: "{{current}} / {{total}}",
      nextBtnText: "ถัดไป",
      prevBtnText: "ย้อนกลับ",
      doneBtnText: "เริ่มใช้งาน",
      allowClose: true,
      popoverClass: "fuel-tour",
      steps: steps.filter((s) => !s.element || document.querySelector(s.element)),
      onDestroyed: markDone, // finished or skipped — don't auto-show again
    });
    tour.drive();
  };

  const startIfFirstTime = () => {
    if (!isDone()) start();
  };

  // The tour points at the conversion page — go there first, wait for it to render
  const startFromHome = async () => {
    if (router.currentRoute.value.path !== "/") {
      await router.push("/");
      for (let i = 0; i < 40 && !document.querySelector("#tour-master"); i++) {
        await new Promise((resolve) => setTimeout(resolve, 50));
      }
    }
    start();
  };

  return { start, startIfFirstTime, startFromHome };
}
