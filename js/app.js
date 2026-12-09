import { PRINTERS, parseByPrinter } from "./parsers.js";
import {
    readJSON,
    calculatePrinterRows,
    savePrinterCycle,
    clearPrinterData,
    getAggregatedEmployees
} from "./storage.js";
import { exportPrinterExcel, exportDashboardExcel } from "./exporter.js";

let currentTab = "dashboard";
const draftInputs = { toshiba: "", lanier: "", ricoh: "" };

function setStatus(msg, type = "info") {
    const el = document.getElementById("status");
    const styles = {
        error: "bg-rose-50 text-rose-700 border-rose-200",
        success: "bg-emerald-50 text-emerald-800 border-emerald-200",
        info: "bg-blue-50 text-blue-800 border-blue-200"
    };
    el.className = `mt-4 p-3 rounded-lg text-sm font-medium border block ${styles[type] || styles.info}`;
    el.textContent = msg;
}

function renderDashboard() {
    const { list, totalsByPrinter } = getAggregatedEmployees();
    const grandTotal = totalsByPrinter.toshiba + totalsByPrinter.lanier + totalsByPrinter.ricoh;

    document.getElementById("stat-grand-total").textContent = grandTotal.toLocaleString();
    document.getElementById("stat-toshiba-total").textContent = totalsByPrinter.toshiba.toLocaleString();
    document.getElementById("stat-lanier-total").textContent = totalsByPrinter.lanier.toLocaleString();
    document.getElementById("stat-ricoh-total").textContent = totalsByPrinter.ricoh.toLocaleString();

    for (const pid of ["toshiba", "lanier", "ricoh"]) {
        const data = readJSON(PRINTERS[pid].periodKey);
        document.getElementById(`stat-${pid}-date`).textContent = data?.updatedAt
            ? `Cập nhật: ${new Date(data.updatedAt).toLocaleString("vi-VN")}`
            : "Chưa lưu dữ liệu kỳ này";
    }

    const keyword = (document.getElementById("searchEmployee").value || "").trim().toLowerCase();
    const filtered = keyword
        ? list.filter(e =>
            e.empId.toLowerCase().includes(keyword) ||
            e.empName.toLowerCase().includes(keyword) ||
            e.deptName.toLowerCase().includes(keyword)
        )
        : list;

    const tbody = document.getElementById("dashboardBody");
    tbody.innerHTML = "";

    if (filtered.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="8" class="py-10 px-4 text-center text-slate-400">
                    ${list.length === 0
                        ? 'Chưa có dữ liệu kỳ này. Hãy chọn từng tab máy in ở trên, dán dữ liệu và bấm "Lưu Mốc Kỳ Này".'
                        : "Không tìm thấy nhân viên phù hợp với từ khóa tìm kiếm."}
                </td>
            </tr>
        `;
        return;
    }

    filtered.forEach((emp, idx) => {
        const tr = document.createElement("tr");
        tr.className = "hover:bg-slate-50 transition-colors";

        const fmt = val => val > 0
            ? `<span class="text-slate-800 font-medium">${val.toLocaleString()}</span>`
            : `<span class="text-slate-300">0</span>`;

        const totalBadge = emp.grandTotal > 0
            ? `<span class="inline-block px-2.5 py-0.5 rounded-md bg-blue-100 text-blue-800 font-bold">${emp.grandTotal.toLocaleString()}</span>`
            : `<span class="text-slate-400 font-medium">0</span>`;

        tr.innerHTML = `
            <td class="py-3 px-4 whitespace-nowrap text-slate-500">${idx + 1}</td>
            <td class="py-3 px-4 whitespace-nowrap font-bold text-slate-900">${emp.empId}</td>
            <td class="py-3 px-4 whitespace-nowrap font-medium text-slate-800">${emp.empName || '<span class="text-slate-400 italic text-xs">Chưa có trong DS</span>'}</td>
            <td class="py-3 px-4 whitespace-nowrap text-slate-600">${emp.deptName || '<span class="text-slate-400 italic text-xs">-</span>'}</td>
            <td class="py-3 px-4 whitespace-nowrap text-right tabular-nums">${fmt(emp.toshiba)}</td>
            <td class="py-3 px-4 whitespace-nowrap text-right tabular-nums">${fmt(emp.lanier)}</td>
            <td class="py-3 px-4 whitespace-nowrap text-right tabular-nums">${fmt(emp.ricoh)}</td>
            <td class="py-3 px-4 whitespace-nowrap text-right tabular-nums bg-blue-50/30">${totalBadge}</td>
        `;
        tbody.appendChild(tr);
    });
}

function parseAndPreview() {
    if (currentTab === "dashboard") return;
    const raw = document.getElementById("rawInput").value;
    draftInputs[currentTab] = raw;

    const items = parseByPrinter(currentTab, raw);
    const previewArea = document.getElementById("previewArea");

    if (items.length === 0) {
        previewArea.classList.add("hidden");
        setStatus("Không đọc được dòng dữ liệu hợp lệ. Hãy kiểm tra lại định dạng bảng đã dán.", "error");
        return;
    }

    const rows = calculatePrinterRows(currentTab, items);
    const tbody = document.getElementById("previewBody");
    tbody.innerHTML = "";

    for (const r of rows) {
        const tr = document.createElement("tr");
        tr.className = "hover:bg-slate-50 transition-colors";

        const prevDisplay = r.prevTotal !== null
            ? r.prevTotal.toLocaleString()
            : `<span class="text-slate-400 italic text-xs">(Chưa có mốc)</span>`;

        const diffBadge = r.usedDiff > 0
            ? `<span class="inline-block px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-bold">+${r.usedDiff.toLocaleString()}</span>`
            : `<span class="text-slate-500 font-medium">${r.usedDiff.toLocaleString()}</span>`;

        tr.innerHTML = `
            <td class="py-2.5 px-4 whitespace-nowrap text-slate-500">${r.stt}</td>
            <td class="py-2.5 px-4 whitespace-nowrap font-bold text-blue-700">${r.empId}</td>
            <td class="py-2.5 px-4 whitespace-nowrap font-medium text-slate-900">${r.empName || '<span class="text-slate-400 italic text-xs">Chưa có trong DS</span>'}</td>
            <td class="py-2.5 px-4 whitespace-nowrap text-slate-600">${r.deptName || '<span class="text-slate-400 italic text-xs">-</span>'}</td>
            <td class="py-2.5 px-4 whitespace-nowrap text-right tabular-nums font-bold text-slate-900">${r.totalCounter.toLocaleString()}</td>
            <td class="py-2.5 px-4 whitespace-nowrap text-right tabular-nums">${prevDisplay}</td>
            <td class="py-2.5 px-4 whitespace-nowrap text-right tabular-nums">${diffBadge}</td>
        `;
        tbody.appendChild(tr);
    }

    previewArea.classList.remove("hidden");
    const baseline = readJSON(PRINTERS[currentTab].baselineKey);
    const infoBase = baseline?.updatedAt
        ? `Đang đối chiếu với mốc lưu ngày ${new Date(baseline.updatedAt).toLocaleString("vi-VN")}.`
        : "Chưa có mốc kỳ trước — bấm nút xanh để lưu mốc lần đầu.";
    setStatus(`Đã nhận diện ${items.length} nhân viên/bộ phận. ${infoBase}`, "info");
}

function setupPrinterView(printerId) {
    const cfg = PRINTERS[printerId];
    document.getElementById("printerTitle").textContent = cfg.name;

    const badgeEl = document.getElementById("printerBadge");
    badgeEl.textContent = cfg.badge;
    badgeEl.className = `px-2.5 py-0.5 text-xs font-semibold rounded-full ${cfg.badgeClass}`;

    document.getElementById("printerDesc").textContent = cfg.desc;
    document.getElementById("printerFormatHint").textContent = cfg.hint;

    const baseline = readJSON(cfg.baselineKey);
    document.getElementById("printerLastSaved").textContent = baseline?.updatedAt
        ? new Date(baseline.updatedAt).toLocaleString("vi-VN")
        : "Chưa có mốc lưu";

    const inputEl = document.getElementById("rawInput");
    inputEl.value = draftInputs[printerId] || "";
    document.getElementById("status").classList.add("hidden");

    if (inputEl.value.trim()) {
        parseAndPreview();
    } else {
        document.getElementById("previewArea").classList.add("hidden");
    }
}

function switchTab(tabId) {
    if (currentTab !== "dashboard") {
        draftInputs[currentTab] = document.getElementById("rawInput").value;
    }

    currentTab = tabId;

    document.querySelectorAll(".tab-btn").forEach(btn => {
        const active = btn.dataset.tab === tabId;
        btn.className = active
            ? "tab-btn px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition cursor-pointer bg-white text-blue-700 shadow-xs"
            : "tab-btn px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition cursor-pointer text-slate-600 hover:text-slate-900";
    });

    const dashboardView = document.getElementById("view-dashboard");
    const printerView = document.getElementById("view-printer");

    if (tabId === "dashboard") {
        dashboardView.classList.remove("hidden");
        printerView.classList.add("hidden");
        renderDashboard();
    } else {
        dashboardView.classList.add("hidden");
        printerView.classList.remove("hidden");
        setupPrinterView(tabId);
    }
}

function bindEvents() {
    document.querySelectorAll(".tab-btn").forEach(btn => {
        btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

    document.getElementById("searchEmployee").addEventListener("input", renderDashboard);
    document.getElementById("exportDashboardBtn").addEventListener("click", () => {
        const { list } = getAggregatedEmployees();
        if (list.length === 0) {
            alert("Chưa có dữ liệu tổng hợp nào để xuất Excel.");
            return;
        }
        exportDashboardExcel(list);
    });

    document.getElementById("previewBtn").addEventListener("click", parseAndPreview);

    document.getElementById("saveCycleBtn").addEventListener("click", () => {
        if (currentTab === "dashboard") return;
        const items = parseByPrinter(currentTab, document.getElementById("rawInput").value);
        if (items.length === 0) {
            setStatus("Chưa có dữ liệu hợp lệ để lưu.", "error");
            return;
        }
        const rows = calculatePrinterRows(currentTab, items);
        const nowIso = savePrinterCycle(currentTab, items, rows);
        document.getElementById("printerLastSaved").textContent = new Date(nowIso).toLocaleString("vi-VN");
        parseAndPreview();
        setStatus(`Đã lưu mốc mới (${items.length} dòng) và đồng bộ số counter dùng thêm lên Trang Chủ!`, "success");
    });

    document.getElementById("exportPrinterBtn").addEventListener("click", () => {
        if (currentTab === "dashboard") return;
        const items = parseByPrinter(currentTab, document.getElementById("rawInput").value);
        if (items.length === 0) {
            setStatus("Chưa có dữ liệu hợp lệ để xuất Excel.", "error");
            return;
        }
        exportPrinterExcel(currentTab, calculatePrinterRows(currentTab, items));
    });

    document.getElementById("clearBaselineBtn").addEventListener("click", () => {
        if (currentTab === "dashboard") return;
        clearPrinterData(currentTab);
        document.getElementById("printerLastSaved").textContent = "Chưa có mốc lưu";
        setStatus(`Đã xóa mốc lưu trữ và dữ liệu kỳ này của ${PRINTERS[currentTab].name}.`, "info");
        if (document.getElementById("rawInput").value.trim()) {
            parseAndPreview();
        }
    });

    document.getElementById("rawInput").addEventListener("paste", () => {
        setTimeout(parseAndPreview, 50);
    });
}

bindEvents();
renderDashboard();
