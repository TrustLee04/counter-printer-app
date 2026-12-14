import { PRINTERS, parseByPrinter } from "./parsers.js";
import {
    PRINTER_IDS,
    calculatePrinterRows,
    snapshotToRows,
    savePrinterCycle,
    clearPrinterData,
    getPrinterMeta,
    getAggregatedEmployees
} from "./storage.js";
import { exportPrinterPdf, exportDashboardPdf } from "./exporter.js";
import { buildBackup, parseBackup, applyImport, MAX_BACKUP_BYTES } from "./backup.js";
import { t, setLang, applyI18n, onLangChange, formatNumber, formatDateTime, formatDuration } from "./i18n.js";
import { initTheme, toggleTheme, getTheme } from "./theme.js";
import { sortRows, bindSort } from "./tablesort.js";

let currentTab = "dashboard";
const draftInputs = { toshiba: "", lanier: "", ricoh: "" };
const $ = id => document.getElementById(id);

// Dữ liệu dán từ máy in và từ file sao lưu là đầu vào không tin cậy: luôn escape trước khi đưa vào innerHTML.
function esc(value) {
    return String(value ?? "").replace(/[&<>"']/g, ch => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[ch]));
}

const MUTED = "text-slate-500 dark:text-slate-400";

/* ---------- Sắp xếp theo cột ---------- */

const text = get => ({ type: "text", get });
const num = get => ({ type: "num", get });

const DASH_COLS = {
    empId: text(r => r.empId), empName: text(r => r.empName), deptName: text(r => r.deptName),
    toshiba: num(r => r.toshiba), lanier: num(r => r.lanier), ricoh: num(r => r.ricoh), grandTotal: num(r => r.grandTotal)
};
const PRINTER_COLS = {
    empId: text(r => r.empId), empName: text(r => r.empName), deptName: text(r => r.deptName),
    totalCounter: num(r => r.totalCounter), prevTotal: num(r => r.prevTotal), usedDiff: num(r => r.usedDiff)
};
const HIST_COLS = {
    time: num(r => Date.parse(r.savedAt)), gap: num(r => r.gapMs), rows: num(r => r.rowCount), used: num(r => r.used)
};

// Mặc định: nhân viên tăng dần theo mã; lịch sử mới nhất lên đầu. Ba trang máy in dùng chung một kiểu sắp xếp.
const dashSort = { key: "empId", dir: "asc" };
const printerSort = { key: "empId", dir: "asc" };
const histSort = { key: "time", dir: "desc" };

const sortPrinterRows = rows => sortRows(rows, printerSort, PRINTER_COLS).map((r, i) => ({ ...r, stt: i + 1 }));
const faint = text => `<span class="text-xs ${MUTED}">${esc(text)}</span>`;

/* ---------- Thời gian ---------- */

// Giá trị cho <input type="datetime-local"> theo giờ máy người dùng.
function toLocalInput(date) {
    const d = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
    return d.toISOString().slice(0, 16);
}

function setRecordTimeNow() {
    $("recordTime").value = toLocalInput(new Date());
}

/* ---------- Thông báo ---------- */

// Lưu hàm tạo thông báo để dịch lại ngay khi người dùng đổi ngôn ngữ.
let statusBuilder = null;
let statusType = "info";

function setStatus(builder, type = "info") {
    statusBuilder = builder;
    statusType = type;
    renderStatus();
}

function renderStatus() {
    const box = $("status");
    if (!statusBuilder) {
        box.classList.add("hidden");
        return;
    }
    box.className = `mt-4 block rounded-lg border px-3.5 py-2.5 text-sm status-${statusType}`;
    box.textContent = statusBuilder();
}

function hideStatus() {
    statusBuilder = null;
    renderStatus();
}

let toastTimer;
function toast(message) {
    $("toastText").textContent = message;
    const box = $("toast");
    box.classList.remove("opacity-0");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => box.classList.add("opacity-0"), 3200);
}

/* ---------- Trang Chủ ---------- */

function renderDashboard() {
    const { list, totalsByPrinter } = getAggregatedEmployees();
    const grandTotal = PRINTER_IDS.reduce((sum, id) => sum + totalsByPrinter[id], 0);

    $("stat-grand-total").textContent = formatNumber(grandTotal);

    for (const pid of PRINTER_IDS) {
        const meta = getPrinterMeta(pid);
        $(`stat-${pid}-total`).textContent = formatNumber(totalsByPrinter[pid]);
        $(`stat-${pid}-share`).textContent = grandTotal > 0
            ? `${Math.round((totalsByPrinter[pid] / grandTotal) * 100)}%`
            : "";
        $(`stat-${pid}-date`).textContent = meta.latest
            ? t("stat.entered", { date: formatDateTime(meta.latest.savedAt) })
            : t("stat.notSaved");
        $(`stat-${pid}-gap`).textContent = !meta.latest
            ? ""
            : meta.gapMs === null ? t("stat.firstEntry") : t("stat.gap", { dur: formatDuration(meta.gapMs) });

        const bar = document.querySelector(`[data-share="${pid}"]`);
        if (bar) bar.style.width = grandTotal > 0 ? `${(totalsByPrinter[pid] / grandTotal) * 100}%` : "0%";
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
                <td colspan="8" class="px-4 py-14 text-center text-sm ${MUTED}">
                    <div class="mx-auto max-w-md">${esc(list.length === 0 ? t("dash.empty") : t("dash.noMatch"))}</div>
                </td>
            </tr>`;
        return;
    }

    const fmt = val => val > 0
        ? `<span class="text-slate-800 dark:text-slate-100">${formatNumber(val)}</span>`
        : `<span class="text-slate-300 dark:text-slate-600">0</span>`;

    sortRows(filtered, dashSort, DASH_COLS).forEach((emp, idx) => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td class="td ${MUTED}">${idx + 1}</td>
            <td class="td font-medium text-slate-900 dark:text-white">${esc(emp.empId)}</td>
            <td class="td text-slate-800 dark:text-slate-100">${emp.empName ? esc(emp.empName) : faint(t("cell.notInList"))}</td>
            <td class="td text-slate-600 dark:text-slate-300">${emp.deptName ? esc(emp.deptName) : faint("-")}</td>
            <td class="td text-right tabular-nums">${fmt(emp.toshiba)}</td>
            <td class="td text-right tabular-nums">${fmt(emp.lanier)}</td>
            <td class="td text-right tabular-nums">${fmt(emp.ricoh)}</td>
            <td class="td text-right font-semibold tabular-nums text-slate-900 dark:text-white">${formatNumber(emp.grandTotal)}</td>`;
        tbody.appendChild(tr);
    });
}

/* ---------- Trang máy in ---------- */

// Bảng luôn hiển thị: đang dán dữ liệu hợp lệ thì hiện bản xem trước, nếu không thì hiện lần nhập đã lưu.
function currentRowsForTable(printerId) {
    const raw = $("rawInput").value;
    if (raw.trim()) {
        const items = parseByPrinter(printerId, raw);
        if (items.length) return { rows: sortPrinterRows(calculatePrinterRows(printerId, items)), isPreview: true, items };
    }
    const latest = getPrinterMeta(printerId).latest;
    return latest
        ? { rows: sortPrinterRows(snapshotToRows(latest.rows)), isPreview: false, savedAt: latest.savedAt, items: [] }
        : { rows: [], isPreview: false, savedAt: null, items: [] };
}

function renderPrinterTable(printerId) {
    const { rows, isPreview, savedAt } = currentRowsForTable(printerId);
    const tbody = $("printerBody");
    tbody.innerHTML = "";

    const chip = $("tableSource");
    chip.textContent = isPreview
        ? t("table.srcPreview")
        : savedAt ? t("table.srcSaved", { date: formatDateTime(savedAt) }) : t("table.srcNone");

    if (rows.length === 0) {
        tbody.innerHTML = `
            <tr class="hover:bg-transparent!">
                <td colspan="7" class="px-4 py-14 text-center text-sm ${MUTED}">
                    <div class="mx-auto max-w-md">${esc(t("table.empty"))}</div>
                </td>
            </tr>`;
        return;
    }

    for (const r of rows) {
        const prev = r.prevTotal !== null ? formatNumber(r.prevTotal) : faint(t("cell.noBaseline"));
        const diff = r.usedDiff > 0
            ? `<span class="font-semibold text-emerald-700 dark:text-emerald-300">+${formatNumber(r.usedDiff)}</span>`
            : `<span class="${MUTED}">${formatNumber(r.usedDiff)}</span>`;

        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td class="td ${MUTED}">${r.stt}</td>
            <td class="td font-medium text-slate-900 dark:text-white">${esc(r.empId)}</td>
            <td class="td text-slate-800 dark:text-slate-100">${r.empName ? esc(r.empName) : faint(t("cell.notInList"))}</td>
            <td class="td text-slate-600 dark:text-slate-300">${r.deptName ? esc(r.deptName) : faint("-")}</td>
            <td class="td text-right font-medium tabular-nums text-slate-900 dark:text-white">${formatNumber(r.totalCounter)}</td>
            <td class="td text-right tabular-nums">${prev}</td>
            <td class="td text-right tabular-nums">${diff}</td>`;
        tbody.appendChild(tr);
    }
}

function renderPrinterMeta(printerId) {
    const meta = getPrinterMeta(printerId);
    $("metaLast").textContent = meta.latest ? formatDateTime(meta.latest.savedAt) : t("printer.never");
    $("metaGap").textContent = !meta.latest
        ? "-"
        : meta.gapMs === null ? t("printer.firstEntry") : formatDuration(meta.gapMs);
    $("metaCount").textContent = formatNumber(meta.count);

    const tbody = $("historyBody");
    tbody.innerHTML = "";
    if (meta.count === 0) {
        tbody.innerHTML = `<tr class="hover:bg-transparent!"><td colspan="4" class="px-4 py-8 text-center text-sm ${MUTED}">${esc(t("hist.empty"))}</td></tr>`;
        return;
    }

    const entries = meta.history.map((snap, i) => ({
        savedAt: snap.savedAt,
        gapMs: i > 0 ? Date.parse(snap.savedAt) - Date.parse(meta.history[i - 1].savedAt) : null,
        rowCount: snap.rows.length,
        used: snap.rows.reduce((sum, r) => sum + r.usedDiff, 0)
    }));

    for (const e of sortRows(entries, histSort, HIST_COLS, "time")) {
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td class="td text-slate-800 dark:text-slate-100">${esc(formatDateTime(e.savedAt))}</td>
            <td class="td text-slate-600 dark:text-slate-300">${esc(e.gapMs === null ? t("hist.first") : formatDuration(e.gapMs))}</td>
            <td class="td text-right tabular-nums">${formatNumber(e.rowCount)}</td>
            <td class="td text-right tabular-nums">${formatNumber(e.used)}</td>`;
        tbody.appendChild(tr);
    }
}

function renderPrinterHeader(printerId) {
    $("printerTitle").textContent = t(`printer.${printerId}.name`);
    $("printerBadgeText").textContent = t(`printer.${printerId}.badge`);
    $("printerBadgeDot").className = `dot dot-${printerId}`;
    $("printerDesc").textContent = t(`printer.${printerId}.desc`);
    $("printerFormatHint").textContent = t(`printer.${printerId}.hint`);
    renderPrinterMeta(printerId);
}

// Phân tích dữ liệu đang dán và cập nhật bảng + thông báo.
function refreshPreview() {
    if (currentTab === "dashboard") return;
    const printerId = currentTab;
    const raw = $("rawInput").value;
    draftInputs[printerId] = raw;
    renderPrinterTable(printerId);

    if (!raw.trim()) {
        hideStatus();
        return;
    }

    const items = parseByPrinter(printerId, raw);
    if (items.length === 0) {
        setStatus(() => t("status.parseFail"), "error");
        return;
    }

    // Bảng dán không có cột scan: Total chỉ gồm print, cần báo để người dùng kiểm tra lại.
    const noScan = items.every(i => i.scanMissing);

    setStatus(() => {
        const meta = getPrinterMeta(printerId);
        const parts = [t("status.recognized", { n: items.length })];
        if (meta.latest) {
            parts.push(t("status.baselineOn", { date: formatDateTime(meta.latest.savedAt) }));
            const at = Date.parse($("recordTime").value);
            if (!Number.isNaN(at) && at > Date.parse(meta.latest.savedAt)) {
                parts.push(t("status.ifSaved", { dur: formatDuration(at - Date.parse(meta.latest.savedAt)) }));
            }
        } else {
            parts.push(t("status.baselineOff"));
        }
        if (noScan) parts.push(t("status.noScan"));
        return parts.join(" ");
    }, noScan ? "warn" : "info");
}

function setupPrinterView(printerId) {
    renderPrinterHeader(printerId);
    $("rawInput").value = draftInputs[printerId] || "";
    setRecordTimeNow();
    hideStatus();
    refreshPreview();
}

function switchTab(tabId) {
    if (currentTab !== "dashboard") draftInputs[currentTab] = $("rawInput").value;
    currentTab = tabId;

    document.querySelectorAll(".tab-btn").forEach(btn => {
        btn.setAttribute("aria-selected", String(btn.dataset.tab === tabId));
    });

    const isDash = tabId === "dashboard";
    $("view-dashboard").classList.toggle("hidden", !isDash);
    $("view-printer").classList.toggle("hidden", isDash);

    if (isDash) {
        renderDashboard();
    } else {
        $("view-printer").setAttribute("aria-labelledby", `tab-${tabId}`);
        setupPrinterView(tabId);
    }
}

function saveEntry() {
    if (currentTab === "dashboard") return;
    const printerId = currentTab;
    const items = parseByPrinter(printerId, $("rawInput").value);
    if (items.length === 0) {
        setStatus(() => t("status.saveEmpty"), "error");
        return;
    }

    const when = new Date($("recordTime").value);
    if (Number.isNaN(when.getTime())) {
        setStatus(() => t("status.saveInvalidTime"), "error");
        return;
    }

    const rows = calculatePrinterRows(printerId, items);
    const result = savePrinterCycle(printerId, rows, when.toISOString());

    if (!result.ok) {
        const reasons = {
            older: () => t("status.saveOlder", { date: formatDateTime(result.lastAt) }),
            invalid: () => t("status.saveInvalidTime"),
            storage: () => t("status.storageFail")
        };
        setStatus(reasons[result.reason], "error");
        return;
    }

    // Đã lưu: xóa ô dán để bảng hiển thị chính dữ liệu đã lưu.
    $("rawInput").value = "";
    draftInputs[printerId] = "";
    renderPrinterHeader(printerId);
    renderPrinterTable(printerId);
    setRecordTimeNow();

    setStatus(() => result.previousAt
        ? t("status.saved", {
            n: rows.length,
            date: formatDateTime(result.savedAt),
            dur: formatDuration(Date.parse(result.savedAt) - Date.parse(result.previousAt))
        })
        : t("status.savedFirst", { n: rows.length, date: formatDateTime(result.savedAt) }),
    "success");
}

function exportCurrentPrinter() {
    if (currentTab === "dashboard") return;
    const printerId = currentTab;
    const { rows, isPreview, savedAt } = currentRowsForTable(printerId);
    if (rows.length === 0) {
        setStatus(() => t("pdf.noData"), "error");
        return;
    }
    const meta = getPrinterMeta(printerId);
    exportPrinterPdf(printerId, rows, { isPreview, savedAt, gapMs: isPreview ? null : meta.gapMs });
}

function clearCurrentPrinter() {
    if (currentTab === "dashboard") return;
    const printerId = currentTab;
    const name = t(`printer.${printerId}.name`);
    if (!confirm(t("status.clearConfirm", { name }))) return;

    clearPrinterData(printerId);
    renderPrinterHeader(printerId);
    refreshPreview();
    setStatus(() => t("status.cleared", { name: t(`printer.${printerId}.name`) }), "info");
}

/* ---------- Sao lưu & nhập dữ liệu (Trang Chủ) ---------- */

function downloadBackup() {
    const { data, total } = buildBackup();
    if (total === 0) {
        toast(t("backup.nothing"));
        return;
    }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `counter-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast(t("backup.done"));
}

let parsedBackup = null;

function showImportError(key) {
    const box = $("importError");
    box.dataset.key = key;
    box.textContent = t(key);
    box.classList.remove("hidden");
}

function resetImportDialog() {
    parsedBackup = null;
    $("importFile").value = "";
    $("importError").classList.add("hidden");
    $("importError").dataset.key = "";
    $("importChoices").classList.add("hidden");
    $("importList").innerHTML = "";
    $("importConfirm").disabled = true;
}

function renderImportChoices() {
    if (!parsedBackup) return;
    $("importFileInfo").textContent = parsedBackup.exportedAt
        ? t("import.fileInfo", { date: formatDateTime(parsedBackup.exportedAt) })
        : "";

    const list = $("importList");
    const previous = {};
    list.querySelectorAll("li").forEach(li => {
        previous[li.dataset.printer] = {
            checked: li.querySelector("input[type=checkbox]").checked,
            value: li.querySelector("select").value
        };
    });
    list.innerHTML = "";

    for (const id of PRINTER_IDS) {
        const snaps = parsedBackup.printers[id];
        if (!snaps) continue;

        const li = document.createElement("li");
        li.dataset.printer = id;
        li.className = "flex flex-col gap-2 p-3.5";

        const options = [...snaps].reverse().map((s, i) => {
            const label = t("import.option", { date: formatDateTime(s.savedAt), n: formatNumber(s.rows.length) })
                + (i === 0 ? ` - ${t("import.latest")}` : "");
            return `<option value="${esc(s.savedAt)}">${esc(label)}</option>`;
        }).join("");

        li.innerHTML = `
            <label class="flex min-w-0 cursor-pointer items-center gap-2.5 text-sm font-medium text-slate-800 dark:text-slate-100">
                <input type="checkbox" class="size-4 shrink-0 accent-cyan-700" checked>
                <span class="dot dot-${id}" aria-hidden="true"></span>
                <span>${esc(t(`nav.${id}`))}</span>
            </label>
            <select class="field h-9 w-full" aria-label="${esc(t("import.pointLabel"))}">${options}</select>`;

        const prev = previous[id];
        if (prev) {
            li.querySelector("input").checked = prev.checked;
            li.querySelector("select").value = prev.value;
        }
        list.appendChild(li);
    }

    $("importChoices").classList.remove("hidden");
    $("importConfirm").disabled = false;
}

async function onImportFileChosen() {
    const file = $("importFile").files[0];
    $("importError").classList.add("hidden");
    $("importChoices").classList.add("hidden");
    $("importConfirm").disabled = true;
    parsedBackup = null;
    if (!file) return;

    if (file.size > MAX_BACKUP_BYTES) {
        showImportError("import.errTooBig");
        return;
    }

    let content;
    try {
        content = await file.text();
    } catch {
        showImportError("import.errRead");
        return;
    }

    const result = parseBackup(content);
    if (!result.ok) {
        showImportError(result.error);
        return;
    }
    parsedBackup = result;
    renderImportChoices();
}

function confirmImport() {
    if (!parsedBackup) return;

    const selection = {};
    $("importList").querySelectorAll("li").forEach(li => {
        if (li.querySelector("input[type=checkbox]").checked) {
            selection[li.dataset.printer] = li.querySelector("select").value;
        }
    });
    if (Object.keys(selection).length === 0) {
        showImportError("import.noneSelected");
        return;
    }

    const imported = applyImport(parsedBackup, selection);
    if (imported < 0) {
        showImportError("import.errStorage");
        return;
    }

    $("importDialog").close();
    resetImportDialog();
    renderDashboard();
    toast(t("import.done", { n: imported }));
}

function exportDashboard() {
    const { list, totalsByPrinter } = getAggregatedEmployees();
    if (list.length === 0) {
        toast(t("pdf.noData"));
        return;
    }
    const meta = {};
    for (const id of PRINTER_IDS) {
        const m = getPrinterMeta(id);
        meta[id] = m.latest ? { savedAt: m.latest.savedAt, gapMs: m.gapMs } : null;
    }
    exportDashboardPdf(sortRows(list, dashSort, DASH_COLS), totalsByPrinter, meta);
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
        renderPrinterTable(currentTab);
        renderStatus();
    }

    // Hộp thoại nhập: dịch lại lỗi và danh sách lựa chọn đang mở.
    const err = $("importError");
    if (err.dataset.key) err.textContent = t(err.dataset.key);
    renderImportChoices();
}

/* ---------- Sự kiện ---------- */

function bindEvents() {
    bindSort($("dashboardBody").closest("table"), dashSort, DASH_COLS, renderDashboard);
    bindSort($("printerBody").closest("table"), printerSort, PRINTER_COLS, () => renderPrinterTable(currentTab));
    bindSort($("historyBody").closest("table"), histSort, HIST_COLS, () => renderPrinterMeta(currentTab));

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
    $("exportDashboardBtn").addEventListener("click", exportDashboard);
    $("backupBtn").addEventListener("click", downloadBackup);

    $("importBtn").addEventListener("click", () => {
        resetImportDialog();
        $("importDialog").showModal();
    });
    $("importFile").addEventListener("change", onImportFileChosen);
    $("importCancel").addEventListener("click", () => $("importDialog").close());
    $("importConfirm").addEventListener("click", confirmImport);
    $("importDialog").addEventListener("close", resetImportDialog);

    $("rawInput").addEventListener("input", refreshPreview);
    $("rawInput").addEventListener("paste", () => setTimeout(refreshPreview, 50));
    $("recordTime").addEventListener("input", refreshPreview);
    $("nowBtn").addEventListener("click", () => {
        setRecordTimeNow();
        refreshPreview();
    });
    $("saveCycleBtn").addEventListener("click", saveEntry);
    $("exportPrinterBtn").addEventListener("click", exportCurrentPrinter);
    $("clearBaselineBtn").addEventListener("click", clearCurrentPrinter);
}

initTheme();
applyI18n();
updateThemeToggleLabel();
bindEvents();
renderDashboard();
document.documentElement.classList.remove("i18n-pending");
