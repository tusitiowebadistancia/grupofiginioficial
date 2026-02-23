/*********************************************************
 * GRUPO FIGINI - FRONTEND (HTML/CSS/JS)
 * Persistencia local con localStorage (misma PC/navegador)
 *********************************************************/

// =========================
// CONFIG DEL CAPITAL GENERAL
// =========================
const CAPITAL_STORAGE_KEY = "grupo_figini_capital_general_v1";
const INITIAL_GENERAL_CAPITAL = 5000; // podés cambiar el inicio del contador general
const GENERAL_ANNUAL_RATE = 0.15; // 15% anual
const MONTHS_PER_YEAR = 12;

// =========================
// DATOS JUBILACION
// =========================
const personas = [
  { nombre: "Benjamin Suliano", edad: 4 },
  { nombre: "Jazmin Fiorito", edad: 13 },
  { nombre: "Ambar Fiorito", edad: 17 },
  { nombre: "Rodrigo Fiorito", edad: 18 },
  { nombre: "Luciana Fiorito", edad: 22 },
  { nombre: "Nicolas Figini", edad: 23 },
  { nombre: "Facundo Figini", edad: 25 },
  { nombre: "Federico Figini", edad: 28 },
  { nombre: "Melanie Figini", edad: 30 }
];

const TASAS_DISPONIBLES = [5, 10, 15, 20, 25];
const CAPITAL_INICIAL_PERSONA = 5000;

// =========================
// HELPERS
// =========================
function formatARS(value) {
  return Number(value).toLocaleString("es-AR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function compoundMonthly(principal, annualRatePercent, months) {
  const r = annualRatePercent / 100;
  const monthlyRate = r / 12;
  return principal * Math.pow(1 + monthlyRate, months);
}

function compoundMonthlyDecimal(principal, annualRateDecimal, months) {
  const monthlyRate = annualRateDecimal / 12;
  return principal * Math.pow(1 + monthlyRate, months);
}

/**
 * Días restantes aproximados hasta los 60 años
 * (como solo tenemos edad, usamos 365.25 días por año)
 */
function diasRestantesHasta60(edad) {
  const yearsLeft = Math.max(0, 60 - edad);
  return Math.round(yearsLeft * 365.25);
}

/**
 * Devuelve capital general persistido con timestamp
 */
function getStoredGeneralCapitalData() {
  const raw = localStorage.getItem(CAPITAL_STORAGE_KEY);
  if (!raw) return null;

  try {
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
}

function saveGeneralCapitalData(data) {
  localStorage.setItem(CAPITAL_STORAGE_KEY, JSON.stringify(data));
}

/**
 * Inicializa capital general si no existe
 */
function ensureGeneralCapitalStorage() {
  const existing = getStoredGeneralCapitalData();
  if (existing && typeof existing.capital === "number" && existing.lastUpdate) return existing;

  const initialData = {
    capital: INITIAL_GENERAL_CAPITAL,
    lastUpdate: new Date().toISOString()
  };
  saveGeneralCapitalData(initialData);
  return initialData;
}

/**
 * Actualiza el capital general en base a meses transcurridos reales desde última visita.
 * Regla pedida: 15% anual con reinversión mensual.
 *
 * Nota: se actualiza por meses completos transcurridos.
 */
function updateGeneralCapitalByElapsedMonths() {
  const data = ensureGeneralCapitalStorage();
  const lastDate = new Date(data.lastUpdate);
  const now = new Date();

  let monthsElapsed =
    (now.getFullYear() - lastDate.getFullYear()) * 12 +
    (now.getMonth() - lastDate.getMonth());

  // Si todavía no se cumplió el mismo día del mes, restamos 1 (más preciso)
  if (now.getDate() < lastDate.getDate()) {
    monthsElapsed -= 1;
  }

  monthsElapsed = Math.max(0, monthsElapsed);

  let newCapital = data.capital;

  if (monthsElapsed > 0) {
    newCapital = compoundMonthlyDecimal(newCapital, GENERAL_ANNUAL_RATE, monthsElapsed);
    saveGeneralCapitalData({
      capital: newCapital,
      lastUpdate: now.toISOString()
    });
    return { capital: newCapital, lastUpdate: now.toISOString() };
  }

  return data;
}

/**
 * Animación de contador
 */
function animateCounter(element, fromValue, toValue, duration = 1200) {
  const start = performance.now();

  function step(now) {
    const progress = Math.min((now - start) / duration, 1);
    // suavizado
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = fromValue + (toValue - fromValue) * eased;
    element.textContent = formatARS(current);

    if (progress < 1) {
      requestAnimationFrame(step);
    }
  }

  requestAnimationFrame(step);
}

// =========================
// INICIO - CAPITAL GENERAL
// =========================
function renderCapitalGeneral() {
  const el = document.getElementById("capitalGeneral");
  if (!el) return;

  const beforeData = ensureGeneralCapitalStorage();
  const fromValue = Number(beforeData.capital || 0);

  const updated = updateGeneralCapitalByElapsedMonths();
  const toValue = Number(updated.capital || 0);

  animateCounter(el, fromValue, toValue, 1300);
}

// =========================
// JUBILACION TABLE
// =========================
function createRateOptions(selected = 15) {
  return TASAS_DISPONIBLES.map(
    (t) => `<option value="${t}" ${t === selected ? "selected" : ""}>${t}%</option>`
  ).join("");
}

function renderJubilacionTable() {
  const tbody = document.getElementById("tablaJubilacion");
  if (!tbody) return;

  tbody.innerHTML = "";

  personas.forEach((persona, index) => {
    const defaultRate = 15;

    // ✅ Capital actual fijo (como pediste)
    const capitalActual = CAPITAL_INICIAL_PERSONA;

    // ✅ Resultado a los 60 años desde HOY según la tasa elegida
    const yearsLeft = Math.max(0, 60 - persona.edad);
    const monthsLeft = yearsLeft * 12;
    const resultado60 = compoundMonthly(capitalActual, defaultRate, monthsLeft);

    const diasRestantes = diasRestantesHasta60(persona.edad);

    const tr = document.createElement("tr");
    tr.dataset.index = String(index);

    tr.innerHTML = `
      <td class="money" data-role="capital-actual">$ ${formatARS(capitalActual)} ARS</td>
      <td>${persona.nombre}</td>
      <td>${persona.edad}</td>
      <td class="days">${diasRestantes.toLocaleString("es-AR")} días</td>
      <td>
        <select class="rate-select" data-role="rate-select" aria-label="Seleccionar tasa para ${persona.nombre}">
          ${createRateOptions(defaultRate)}
        </select>
      </td>
      <td>
        <div class="result-cell">
          <span class="result-value hidden" data-role="resultado">$ ${formatARS(resultado60)} ARS</span>
          <button class="eye-btn" data-role="toggle-eye" aria-label="Mostrar u ocultar resultado">👁</button>
        </div>
      </td>
    `;

    tbody.appendChild(tr);
  });

  // Eventos (delegación) — se agregan una sola vez por render inicial
  tbody.addEventListener("change", onRateChange);
  tbody.addEventListener("click", onToggleEye);
}

function onRateChange(e) {
  const target = e.target;
  if (!(target instanceof HTMLSelectElement)) return;
  if (target.dataset.role !== "rate-select") return;

  const tr = target.closest("tr");
  if (!tr) return;

  const index = Number(tr.dataset.index);
  const persona = personas[index];
  const selectedRate = Number(target.value);

  // ✅ Capital actual fijo
  const capitalActual = CAPITAL_INICIAL_PERSONA;

  // ✅ Recalcular proyección hasta 60 con la tasa elegida
  const monthsLeft = Math.max(0, (60 - persona.edad) * 12);
  const resultado60 = compoundMonthly(capitalActual, selectedRate, monthsLeft);

  const capitalActualEl = tr.querySelector('[data-role="capital-actual"]');
  const resultadoEl = tr.querySelector('[data-role="resultado"]');

  if (capitalActualEl) {
    capitalActualEl.textContent = `$ ${formatARS(capitalActual)} ARS`;
  }

  if (resultadoEl) {
    resultadoEl.textContent = `$ ${formatARS(resultado60)} ARS`;
  }
}

function onToggleEye(e) {
  const target = e.target;
  if (!(target instanceof HTMLElement)) return;

  const button = target.closest('[data-role="toggle-eye"]');
  if (!button) return;

  const tr = button.closest("tr");
  if (!tr) return;

  const resultEl = tr.querySelector('[data-role="resultado"]');
  if (!resultEl) return;

  resultEl.classList.toggle("hidden");
  button.textContent = resultEl.classList.contains("hidden") ? "👁" : "🙈";
}

// =========================
// INIT
// =========================
function initYear() {
  const y = document.getElementById("anioActual");
  if (y) y.textContent = new Date().getFullYear();
}

document.addEventListener("DOMContentLoaded", () => {
  renderCapitalGeneral();
  renderJubilacionTable();
  initYear();
});