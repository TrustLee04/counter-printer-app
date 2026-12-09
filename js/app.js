import { PRINTERS, parseByPrinter } from "./parsers.js";
import {
    readJSON,
    calculatePrinterRows,
    savePrinterCycle,
    clearPrinterData,
    getAggregatedEmployees
} from "./storage.js";
import { exportPrinterExcel, exportDashboardExcel } from "./exporter.js";
import { t, setLang, applyI18n, onLangChange, formatNumber, formatDateTime } from "./i18n.js";
import { initTheme, toggleTheme, getTheme } from "./theme.js";

let currentTab = "dashboard";
const draftInputs = { toshiba: "", lanier: "", ricoh: "" };
const $ = id => document.getElementById(id);

// Dữ liệu dán từ máy in là đầu vào không tin cậy: luôn escape trước khi đưa vào innerHTML.
function esc(value) {
    return String(value ?? "").replace(/[&<>"']/g, ch => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[ch]));
}

const CELL = {
    muted: "text-slate-500 dark:text-slate-400",
    placeholder: '<span class="text-xs italic text-slate-500 dark:text-slate-400">'
};

/* ---------- Trạng thái (thông báo) ---------- */

// Lưu hàm tạo thông báo để dịch lại ngay khi người dùng đổi ngôn ngữ.
let statusBuilder = null;
let statusType = "info";

function setStatus(builder, type = "info") {
    statusBuilder = builder;
    statusType = type;
    renderStatus();
}

function renderStatus() {
    const el = $("status");
    if (!statusBuilder) {
        el.classList.add("hidden");
        return;
    }
    el.className = `mt-4 block rounded-lg border p-3 text-sm font-medium status-${statusType}`;
    el.textContent = statusBuilder();
}

function hideStatus() {
    statusBuilder = null;
    renderStatus();
}

/* ---------- Trang Chủ ---------- */

function renderDashboard() {
    const { list, totalsByPrinter } = getAggregatedEmployees();
    const grandTotal = totalsByPrinter.toshiba + totalsByPrinter.lanier + totalsByPrinter.ricoh;

    $("stat-grand-total").textContent = formatNumber(grandTotal);
    for (const pid of ["toshiba", "lanier", "ricoh"]) {
        $(`stat-${pid}-total`).textContent = formatNumber(totalsByPrinter[pid]);
        const data = readJSON(PRINTERS[pid].periodKey);
        $(`stat-${pid}-date`).textContent = data?.updatedAt
            ? t("stat.updated", { date: formatDateTime(data.updatedAt) })
            : t("stat.notSaved");
    }

    const keyword = ($("searchEmployee").value || "").trim().toLowerCase();
    const filtered = keyword
        ? list.filter(e =>
            e.empId.toLowerCase().includes(keyword) ||
            e.empName.toLowerCase().includes(keyword) ||
            e.deptName.toLowerCase().includes(keyword)
        )
        : list;

    $("dashCount").textContent = list.length
        ? t("dash.count", { shown: formatNumber(filtered.length), total: formatNumber(list.length) })
        : "";

    const tbody = $("dashboardBody");
    tbody.innerHTML = "";

    if (filtered.length === 0) {
        tbody.innerHTML = `
            <tr class="hover:bg-transparent!">
                <td colspan="8" class="px-4 py-12 text-center ${CELL.muted}">
                    <div class="mb-2 text-3xl" aria-hidden="true">${list.length === 0 ? "🗂️" : "🔍"}</div>
                    ${esc(list.length === 0 ? t("dash.empty") : t("dash.noMatch"))}
                </td>
            </tr>
        `;
        return;
    }

    const fmt = val => val > 0
        ? `<span class="font-medium text-slate-800 dark:text-slate-100">${formatNumber(val)}</span>`
        : `<span class="text-slate-400 dark:text-slate-600">0</span>`;

    filtered.forEach((emp, idx) => {
        const tr = document.createElement("tr");

        const totalBadge = emp.grandTotal > 0
            ? `<span class="inline-block rounded-md bg-blue-100 px-2.5 py-0.5 font-bold text-blue-800 dark:bg-blue-900/60 dark:text-blue-200">${formatNumber(emp.grandTotal)}</span>`
            : `<span class="font-medium text-slate-400 dark:text-slate-600">0</span>`;

        tr.innerHTML = `
            <td class="td ${CELL.muted}">${idx + 1}</td>
            <td class="td font-bold text-slate-900 dark:text-white">${esc(emp.empId)}</td>
            <td class="td font-medium text-slate-800 dark:text-slate-100">${emp.empName ? esc(emp.empName) : `${CELL.placeholder}${esc(t("cell.notInList"))}</span>`}</td>
            <td class="td text-slate-600 dark:text-slate-300">${emp.deptName ? esc(emp.deptName) : `${CELL.placeholder}-</span>`}</td>
            <td class="td text-right tabular-nums">${fmt(emp.toshiba)}</td>
            <td class="td text-right tabular-nums">${fmt(emp.lanier)}</td>
            <td class="td text-right tabular-nums">${fmt(emp.ricoh)}</td>
            <td class="td bg-blue-50/40 text-right tabular-nums dark:bg-blue-950/30">${totalBadge}</td>
        `;
        tbody.appendChild(tr);
    });
}

/* ---------- Tab máy in ---------- */

function renderPreviewTable(rows) {
    const tbody = $("previewBody");
    tbody.innerHTML = "";

    for (const r of rows) {
        const tr = document.createElement("tr");

        const prevDisplay = r.prevTotal !== null
            ? formatNumber(r.prevTotal)
            : `${CELL.placeholder}${esc(t("cell.noBaseline"))}</span>`;

        const diffBadge = r.usedDiff > 0
            ? `<span class="inline-block rounded-md bg-emerald-50 px-2 py-0.5 font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">+${formatNumber(r.usedDiff)}</span>`
            : `<span class="font-medium ${CELL.muted}">${formatNumber(r.usedDiff)}</span>`;

        tr.innerHTML = `
            <td class="td ${CELL.muted}">${r.stt}</td>
            <td class="td font-bold text-blue-700 dark:text-blue-300">${esc(r.empId)}</td>
            <td class="td font-medium text-slate-900 dark:text-slate-100">${r.empName ? esc(r.empName) : `${CELL.placeholder}${esc(t("cell.notInList"))}</span>`}</td>
            <td class="td text-slate-600 dark:text-slate-300">${r.deptName ? esc(r.deptName) : `${CELL.placeholder}-</span>`}</td>
            <td class="td text-right font-bold tabular-nums text-slate-900 dark:text-white">${formatNumber(r.totalCounter)}</td>
            <td class="td text-right tabular-nums">${prevDisplay}</td>
            <td class="td text-right tabular-nums">${diffBadge}</td>
        `;
        tbody.appendChild(tr);
    }
}

function parseAndPreview() {
    if (currentTab === "dashboard") return;
    const raw = $("rawInput").value;
    draftInputs[currentTab] = raw;

    const items = parseByPrinter(currentTab, raw);
    const previewArea = $("previewArea");

    if (items.length === 0) {
        previewArea.classList.add("hidden");
        setStatus(() => t("status.parseFail"), "error");
        return;
    }

    renderPreviewTable(calculatePrinterRows(currentTab, items));
    previewArea.classList.remove("hidden");

    const printerId = currentTab;
    setStatus(() => {
        const baseline = readJSON(PRINTERS[printerId].baselineKey);
        const infoBase = baseline?.updatedAt
            ? t("status.baselineOn", { date: formatDateTime(baseline.updatedAt) })
            : t("status.baselineOff");
        return `${t("status.recognized", { n: items.length })} ${infoBase}`;
    }, "info");
}

function renderPrinterHeader(printerId) {
    const cfg = PRINTERS[printerId];
    $("printerTitle").textContent = t(`printer.${printerId}.name`);

    const badgeEl = $("printerBadge");
    badgeEl.textContent = t(`printer.${printerId}.badge`);
    badgeEl.className = `rounded-full px-2.5 py-0.5 text-xs font-semibold ${cfg.badgeClass}`;

    $("printerDesc").textContent = t(`printer.${printerId}.desc`);
    $("printerFormatHint").textContent = t(`printer.${printerId}.hint`);
    renderLastSaved(printerId);
}

function renderLastSaved(printerId) {
    const baseline = readJSON(PRINTERS[printerId].baselineKey);
    $("printerLastSaved").textContent = baseline?.updatedAt
        ? formatDateTime(baseline.updatedAt)
        : t("printer.never");
}

function setupPrinterView(printerId) {
    renderPrinterHeader(printerId);

    const inputEl = $("rawInput");
    inputEl.value = draftInputs[printerId] || "";
    hideStatus();

    if (inputEl.value.trim()) {
        parseAndPreview();
    } else {
        $("previewArea").classList.add("hidden");
    }
}

function switchTab(tabId) {
    if (currentTab !== "dashboard") {
        draftInputs[currentTab] = $("rawInput").value;
    }

    currentTab = tabId;

    document.querySelectorAll(".tab-btn").forEach(btn => {
        btn.setAttribute("aria-selected", String(btn.dataset.tab === tabId));
    });

    const dashboardView = $("view-dashboard");
    const printerView = $("view-printer");

    if (tabId === "dashboard") {
        dashboardView.classList.remove("hidden");
        printerView.classList.add("hidden");
        renderDashboard();
    } else {
        dashboardView.classList.add("hidden");
        printerView.classList.remove("hidden");
        printerView.setAttribute("aria-labelledby", `tab-${tabId}`);
        setupPrinterView(tabId);
    }
}

/* ---------- Ngôn ngữ & giao diện ---------- */

function updateThemeToggleLabel() {
    const btn = $("themeToggle");
    const label = getTheme() === "dark" ? t("toolbar.themeToLight") : t("toolbar.themeToDark");
    btn.setAttribute("aria-label", label);
    btn.title = label;
}

// Vẽ lại mọi nội dung sinh bằng JS sau khi đổi ngôn ngữ (không đụng tới dữ liệu đang dán).
function refreshDynamicText() {
    updateThemeToggleLabel();
    renderDashboard();

    if (currentTab !== "dashboard") {
        renderPrinterHeader(currentTab);
        if (!$("previewArea").classList.contains("hidden")) {
            const items = parseByPrinter(currentTab, $("rawInput").value);
            if (items.length) renderPreviewTable(calculatePrinterRows(currentTab, items));
        }
        renderStatus();
    }
}

/* ---------- Sự kiện ---------- */

function bindEvents() {
    document.querySelectorAll(".tab-btn").forEach(btn => {
        btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

    // Phím mũi tên trái/phải để chuyển tab (đúng chuẩn WAI-ARIA tabs).
    $("navTabs").addEventListener("keydown", e => {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        const tabs = [...document.querySelectorAll(".tab-btn")];
        const idx = tabs.findIndex(b => b.dataset.tab === currentTab);
        const next = tabs[(idx + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
        switchTab(next.dataset.tab);
        next.focus();
        e.preventDefault();
    });

    document.querySelectorAll("[data-lang-btn]").forEach(btn => {
        btn.addEventListener("click", () => setLang(btn.dataset.langBtn));
    });
    $("themeToggle").addEventListener("click", () => {
        toggleTheme();
        updateThemeToggleLabel();
    });
    onLangChange(refreshDynamicText);

    $("searchEmployee").addEventListener("input", renderDashboard);
    $("exportDashboardBtn").addEventListener("click", () => {
        const { list } = getAggregatedEmployees();
        if (list.length === 0) {
            alert(t("dash.exportEmpty"));
            return;
        }
        exportDashboardExcel(list);
    });

    $("previewBtn").addEventListener("click", parseAndPreview);

    $("saveCycleBtn").addEventListener("click", () => {
        if (currentTab === "dashboard") return;
        const items = parseByPrinter(currentTab, $("rawInput").value);
        if (items.length === 0) {
            setStatus(() => t("status.saveEmpty"), "error");
            return;
        }
        const rows = calculatePrinterRows(currentTab, items);
        savePrinterCycle(currentTab, items, rows);
        renderLastSaved(currentTab);
        parseAndPreview();
        setStatus(() => t("status.saved", { n: items.length }), "success");
    });

    $("exportPrinterBtn").addEventListener("click", () => {
        if (currentTab === "dashboard") return;
        const items = parseByPrinter(currentTab, $("rawInput").value);
        if (items.length === 0) {
            setStatus(() => t("status.exportEmpty"), "error");
            return;
        }
        exportPrinterExcel(currentTab, calculatePrinterRows(currentTab, items));
    });

    $("clearBaselineBtn").addEventListener("click", () => {
        if (currentTab === "dashboard") return;
        const printerId = currentTab;
        clearPrinterData(printerId);
        renderLastSaved(printerId);
        if ($("rawInput").value.trim()) {
            parseAndPreview();
        }
        setStatus(() => t("status.cleared", { name: t(`printer.${printerId}.name`) }), "info");
    });

    $("rawInput").addEventListener("paste", () => {
        setTimeout(parseAndPreview, 50);
    });
}

initTheme();
applyI18n();
updateThemeToggleLabel();
bindEvents();
renderDashboard();
document.documentElement.classList.remove("i18n-pending");
