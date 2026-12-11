import { PRINTERS, COUNTER_LAYOUT } from "./parsers.js";
import { getEmployeeInfo } from "../data/employees.js";

export const PRINTER_IDS = ["toshiba", "lanier", "ricoh"];

const HISTORY_CAP = 120;   // số lần nhập tối đa lưu cho mỗi máy in
const MAX_ROWS = 5000;     // số dòng tối đa mỗi lần nhập

const historyKey = id => `counter_history_${id}_v1`;

/* ---------- Đọc / ghi an toàn ---------- */

export function readJSON(key) {
    try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

function writeJSON(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
    } catch {
        return false; // đầy bộ nhớ hoặc bị chặn
    }
}

/* ---------- Chuẩn hóa dữ liệu (dùng cho cả dữ liệu nhập từ file sao lưu) ---------- */

const text = (v, max) => String(v ?? "").slice(0, max);
const count = v => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.max(0, Math.round(n)) : 0;
};
const countOrNull = v => (v === null || v === undefined ? null : count(v));

export function sanitizeSnapshot(s) {
    if (!s || typeof s !== "object") return null;
    const ms = Date.parse(s.savedAt);
    if (Number.isNaN(ms) || !Array.isArray(s.rows)) return null;

    const rows = s.rows
        .slice(0, MAX_ROWS)
        .filter(r => r && typeof r === "object")
        .map(r => ({
            empId: text(r.empId, 40).toUpperCase(),
            rawName: text(r.rawName, 200),
            userCode: text(r.userCode, 100),
            printCounter: countOrNull(r.printCounter),
            scanCounter: countOrNull(r.scanCounter),
            layout: count(r.layout),
            totalCounter: count(r.totalCounter),
            prevTotal: countOrNull(r.prevTotal),
            usedDiff: count(r.usedDiff)
        }));

    return { savedAt: new Date(ms).toISOString(), rows };
}

function normalizeHistory(list) {
    const byTime = new Map();
    for (const item of Array.isArray(list) ? list : []) {
        const snap = sanitizeSnapshot(item);
        if (snap) byTime.set(snap.savedAt, snap);
    }
    return [...byTime.values()]
        .sort((a, b) => Date.parse(a.savedAt) - Date.parse(b.savedAt))
        .slice(-HISTORY_CAP);
}

/* ---------- Lịch sử các lần nhập ---------- */

// Trả về các lần nhập theo thứ tự thời gian tăng dần.
// Dữ liệu từ phiên bản cũ (chỉ có "kỳ này") được xem là một lần nhập duy nhất.
export function readHistory(printerId) {
    const stored = readJSON(historyKey(printerId));
    if (stored && Array.isArray(stored.snapshots)) return normalizeHistory(stored.snapshots);

    const period = readJSON(PRINTERS[printerId].periodKey);
    if (period?.updatedAt && Array.isArray(period.rows)) {
        return normalizeHistory([{ savedAt: period.updatedAt, rows: period.rows }]);
    }
    return [];
}

// Lần nhập mới nhất làm "mốc" và "kỳ này" như trước đây (giữ tương thích khóa cũ).
function syncCurrent(printerId, history) {
    const cfg = PRINTERS[printerId];
    const last = history.at(-1);

    if (!last) {
        localStorage.removeItem(cfg.baselineKey);
        localStorage.removeItem(cfg.periodKey);
        return true;
    }

    const records = {};
    for (const r of last.rows) {
        records[`${r.userCode}__${r.rawName}`] = {
            userCode: r.userCode,
            rawName: r.rawName,
            print: r.printCounter ?? null,
            scan: r.scanCounter ?? null,
            layout: r.layout ?? 0,
            total: r.totalCounter,
            savedAt: last.savedAt
        };
    }

    return writeJSON(cfg.periodKey, { updatedAt: last.savedAt, rows: last.rows })
        && writeJSON(cfg.baselineKey, { updatedAt: last.savedAt, records });
}

function writeHistory(printerId, list) {
    const history = normalizeHistory(list);
    return writeJSON(historyKey(printerId), { snapshots: history }) && syncCurrent(printerId, history);
}

export function getPrinterMeta(printerId) {
    const history = readHistory(printerId);
    const latest = history.at(-1) ?? null;
    const previous = history.length > 1 ? history.at(-2) : null;
    return {
        history,
        latest,
        previous,
        count: history.length,
        gapMs: latest && previous ? Date.parse(latest.savedAt) - Date.parse(previous.savedAt) : null
    };
}

/* ---------- Tính toán & lưu ---------- */

export function calculatePrinterRows(printerId, items) {
    const cfg = PRINTERS[printerId];
    const baseline = readJSON(cfg.baselineKey);
    const prevRecords = baseline?.records || {};

    // Counter bị reset về 0 thì tính từ đầu thay vì ra số âm.
    const delta = (cur, prev) => (cur >= prev ? cur - prev : cur);

    return items.map((item, idx) => {
        const key = `${item.userCode}__${item.rawName}`;
        const prev = prevRecords[key];

        let prevTotal = null;
        let usedDiff = 0;
        if (prev) {
            // Mốc cũ chưa có scan (phiên bản trước chỉ lưu tổng = print) hoặc có scan nhưng lấy sai cột
            // (layout thấp hơn minLayout): phần print vẫn dùng được, còn scan chưa có mốc nên lấy chính
            // số scan hiện tại làm mốc, tránh tính nhầm toàn bộ scan thành "dùng thêm".
            const noScanBase = prev.scan === null || prev.scan === undefined || (prev.layout ?? 0) < cfg.minLayout;
            const prevPrint = prev.print ?? prev.total;
            const prevScan = noScanBase ? item.scanCounter : prev.scan;
            prevTotal = prevPrint + prevScan;
            usedDiff = delta(item.printCounter, prevPrint) + delta(item.scanCounter, prevScan);
        }

        const empInfo = getEmployeeInfo(item.empId);

        return {
            stt: idx + 1,
            empId: item.empId,
            empName: empInfo.name || item.rawName,
            deptName: empInfo.dept,
            rawName: item.rawName,
            userCode: item.userCode,
            printCounter: item.printCounter,
            scanCounter: item.scanCounter,
            layout: COUNTER_LAYOUT,
            totalCounter: item.totalCounter,
            prevTotal,
            usedDiff
        };
    });
}

// Sắp tăng dần theo mã nhân viên (so sánh số học: J00025 < J00100) và đánh lại STT.
// Chỉ dùng để hiển thị và xuất PDF; dữ liệu lưu trữ giữ nguyên thứ tự gốc.
export function sortByEmpId(rows) {
    return [...rows]
        .sort((a, b) => a.empId.localeCompare(b.empId, "vi", { numeric: true, sensitivity: "base" }))
        .map((r, idx) => ({ ...r, stt: idx + 1 }));
}

// Chuyển các dòng đã lưu về dạng hiển thị (thêm tên và phòng ban từ danh sách nhân viên).
export function snapshotToRows(rows) {
    return rows.map((r, idx) => {
        const info = getEmployeeInfo(r.empId);
        return {
            stt: idx + 1,
            empId: r.empId,
            empName: info.name || r.rawName,
            deptName: info.dept,
            rawName: r.rawName,
            userCode: r.userCode,
            printCounter: r.printCounter,
            scanCounter: r.scanCounter,
            layout: r.layout,
            totalCounter: r.totalCounter,
            prevTotal: r.prevTotal,
            usedDiff: r.usedDiff
        };
    });
}

// Lưu một lần nhập kèm thời điểm ghi nhận. Thời điểm phải sau lần nhập gần nhất
// để "mốc" luôn là lần nhập mới nhất theo thời gian.
export function savePrinterCycle(printerId, rows, savedAtIso) {
    const ms = Date.parse(savedAtIso);
    if (Number.isNaN(ms)) return { ok: false, reason: "invalid" };

    const history = readHistory(printerId);
    const last = history.at(-1);
    if (last && ms <= Date.parse(last.savedAt)) {
        return { ok: false, reason: "older", lastAt: last.savedAt };
    }

    const savedAt = new Date(ms).toISOString();
    const ok = writeHistory(printerId, [...history, { savedAt, rows }]);
    return ok
        ? { ok: true, savedAt, previousAt: last?.savedAt ?? null }
        : { ok: false, reason: "storage" };
}

// Thay toàn bộ lịch sử của một máy in (dùng khi khôi phục từ file sao lưu).
export function replacePrinterHistory(printerId, snapshots) {
    return writeHistory(printerId, snapshots);
}

export function clearPrinterData(printerId) {
    const cfg = PRINTERS[printerId];
    localStorage.removeItem(cfg.baselineKey);
    localStorage.removeItem(cfg.periodKey);
    localStorage.removeItem(historyKey(printerId));
}

/* ---------- Tổng hợp cho Trang Chủ ---------- */

export function getAggregatedEmployees() {
    const empMap = {};
    const totalsByPrinter = { toshiba: 0, lanier: 0, ricoh: 0 };

    for (const printerId of PRINTER_IDS) {
        const rows = readHistory(printerId).at(-1)?.rows || [];

        for (const r of rows) {
            const id = (r.empId || "UNKNOWN").toUpperCase();
            const info = getEmployeeInfo(id);

            if (!empMap[id]) {
                empMap[id] = {
                    empId: id,
                    empName: info.name || r.rawName || "",
                    deptName: info.dept || "",
                    toshiba: 0,
                    lanier: 0,
                    ricoh: 0,
                    grandTotal: 0
                };
            }

            const used = Number(r.usedDiff) || 0;
            empMap[id][printerId] += used;
            empMap[id].grandTotal += used;
            totalsByPrinter[printerId] += used;
        }
    }

    const list = Object.values(empMap).sort((a, b) =>
        a.empId.localeCompare(b.empId, "vi", { numeric: true, sensitivity: "base" })
    );

    return { list, totalsByPrinter };
}
