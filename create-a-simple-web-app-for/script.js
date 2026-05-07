const form = document.querySelector("#stowage-form");
const ullageInputs = Array.from(document.querySelectorAll("[data-ullage]"));
const midshipInputs = Array.from(document.querySelectorAll("[data-midship]"));
const holdCapacityInput = document.querySelector("#hold-capacity");
const cargoWeightInput = document.querySelector("#cargo-weight");
const holdDepthInput = document.querySelector("#hold-depth");
const midshipCorrectionInput = document.querySelector("#midship-correction");
const loadExampleButton = document.querySelector("#load-example");
const statusMessage = document.querySelector("#status-message");

const outputs = {
  avgUllage: document.querySelector("#avg-ullage-output"),
  cargoHeight: document.querySelector("#cargo-height-output"),
  filled: document.querySelector("#filled-output"),
  volume: document.querySelector("#volume-output"),
  stowageFactor: document.querySelector("#sf-output"),
  rawTotal: document.querySelector("#raw-total-output"),
  deduction: document.querySelector("#deduction-output"),
  correctedTotal: document.querySelector("#corrected-total-output"),
  formula: document.querySelector("#formula-output"),
};

const sampleValues = {
  "fwd-p": 6.47,
  "fwd-c": 3.62,
  "fwd-s": 8.37,
  "mid-p": 10.32,
  "mid-c": 9.06,
  "mid-s": 11.58,
  "aft-p": 14.19,
  "aft-c": 11.26,
  "aft-s": 12.70,
  "hold-capacity": 519477,
  "cargo-weight": 5000,
  "hold-depth": 16.86,
  "midship-correction": 0.9,
};

const numberFormatter = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 2,
});

function readNumber(input) {
  return Number.parseFloat(input.value);
}

function formatNumber(value, suffix = "") {
  if (!Number.isFinite(value)) {
    return "--";
  }

  return `${numberFormatter.format(value)}${suffix}`;
}

function setStatus(message, isError = false) {
  statusMessage.textContent = message;
  statusMessage.classList.toggle("error", isError);
}

function resetOutputs() {
  outputs.avgUllage.textContent = "--";
  outputs.cargoHeight.textContent = "--";
  outputs.filled.textContent = "--";
  outputs.volume.textContent = "--";
  outputs.stowageFactor.textContent = "--";
  outputs.rawTotal.textContent = "--";
  outputs.deduction.textContent = "--";
  outputs.correctedTotal.textContent = "--";
  outputs.formula.textContent = "รอข้อมูลสำหรับคำนวณ";
  setStatus("กรอกค่า Ullage 9 จุด และข้อมูลระวางเพื่อคำนวณ Stowage Factor");
}

function validatePositive(value, label) {
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`${label} ต้องมากกว่า 0`);
  }
}

function calculateStowageFactor(event) {
  event.preventDefault();

  try {
    const ullageValues = ullageInputs.map((input) => {
      const value = readNumber(input);
      validatePositive(value, input.previousElementSibling.textContent);
      return value;
    });

    const holdCapacity = readNumber(holdCapacityInput);
    const cargoWeight = readNumber(cargoWeightInput);
    const holdDepth = readNumber(holdDepthInput);
    const midshipCorrection = readNumber(midshipCorrectionInput);

    validatePositive(holdCapacity, "Hold capacity");
    validatePositive(cargoWeight, "Cargo weight");
    validatePositive(holdDepth, "Hold depth");

    if (!Number.isFinite(midshipCorrection) || midshipCorrection < 0) {
      throw new Error("Mid ship correction ต้องเป็น 0 หรือมากกว่า");
    }

    const rawTotal = ullageValues.reduce((total, value) => total + value, 0);
    const midshipDeduction = midshipCorrection * midshipInputs.length;
    const correctedTotal = rawTotal - midshipDeduction;
    const averageUllage = correctedTotal / ullageInputs.length;
    const cargoHeight = holdDepth - averageUllage;
    const filledPercent = (cargoHeight / holdDepth) * 100;
    const cargoVolume = holdCapacity * (filledPercent / 100);
    const stowageFactor = cargoVolume / cargoWeight;

    if (correctedTotal <= 0) {
      throw new Error("ผลรวม Ullage หลังหัก correction ต้องมากกว่า 0");
    }

    if (cargoHeight < 0) {
      throw new Error("Avg. Ullage มากกว่า Hold depth จึงคำนวณ Cargo height ไม่ได้");
    }

    outputs.avgUllage.textContent = formatNumber(averageUllage);
    outputs.cargoHeight.textContent = formatNumber(cargoHeight);
    outputs.filled.textContent = formatNumber(filledPercent);
    outputs.volume.textContent = formatNumber(cargoVolume);
    outputs.stowageFactor.textContent = formatNumber(stowageFactor);
    outputs.rawTotal.textContent = formatNumber(rawTotal, " m");
    outputs.deduction.textContent = formatNumber(midshipDeduction, " m");
    outputs.correctedTotal.textContent = formatNumber(correctedTotal, " m");
    outputs.formula.textContent = `${formatNumber(holdCapacity)} x ${formatNumber(filledPercent / 100)} / ${formatNumber(cargoWeight)} = ${formatNumber(stowageFactor)} CU.FT/MT`;

    setStatus("คำนวณเสร็จแล้ว: SF = Cargo Volume / Cargo Weight");
  } catch (error) {
    resetOutputs();
    setStatus(error.message, true);
  }
}

function loadExample() {
  Object.entries(sampleValues).forEach(([id, value]) => {
    document.querySelector(`#${id}`).value = value;
  });
}

form.addEventListener("submit", calculateStowageFactor);
form.addEventListener("reset", () => {
  window.setTimeout(resetOutputs, 0);
});
loadExampleButton.addEventListener("click", loadExample);

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("service-worker.js");
  });
}
