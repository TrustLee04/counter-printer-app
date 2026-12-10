// Sao lưu và khôi phục dữ liệu bằng file JSON, để không mất dữ liệu khi xóa lịch sử trình duyệt.

import { PRINTER_IDS, readHistory, sanitizeSnapshot, replacePrinterHistory } from "./storage.js";

const BACKUP_APP = "counter-printer-app";
const BACKUP_VERSION = 2;
export const MAX_BACKUP_BYTES = 5 * 1024 * 1024;

export function buildBackup() {
    const printers = {};
    let total = 0;
    for (const id of PRINTER_IDS) {
        const snapshots = readHistory(id);
        printers[id] = { snapshots };
        total += snapshots.length;
    }
    return {
        data: { app: BACKUP_APP, version: BACKUP_VERSION, exportedAt: new Date().toISOString(), printers },
        total
    };
}

// File sao lưu là đầu vào không tin cậy: chỉ lấy các trường mong đợi và chuẩn hóa kiểu dữ liệu.
// Trả về { ok:true, exportedAt, printers:{ id: snapshots[] } } hoặc { ok:false, error:"khóa i18n" }.
export function parseBackup(jsonText) {
    let data;
    try {
        data = JSON.parse(jsonText);
    } catch {
        return { ok: false, error: "import.errJson" };
    }

    if (!data || typeof data !== "object" || data.app !== BACKUP_APP
        || !data.printers || typeof data.printers !== "object") {
        return { ok: false, error: "import.errFormat" };
    }

    const printers = {};
    for (const id of PRINTER_IDS) {
        const raw = data.printers[id]?.snapshots;
        if (!Array.isArray(raw)) continue;

        const byTime = new Map();
        for (const item of raw) {
            const snap = sanitizeSnapshot(item);
            if (snap) byTime.set(snap.savedAt, snap);
        }
        const snapshots = [...byTime.values()].sort((a, b) => Date.parse(a.savedAt) - Date.parse(b.savedAt));
        if (snapshots.length) printers[id] = snapshots;
    }

    if (Object.keys(printers).length === 0) return { ok: false, error: "import.errEmpty" };

    const exportedMs = Date.parse(data.exportedAt);
    return {
        ok: true,
        exportedAt: Number.isNaN(exportedMs) ? null : new Date(exportedMs).toISOString(),
        printers
    };
}

// selection: { printerId: "ISO thời điểm khôi phục đến" }. Trả về số máy in đã nhập, hoặc -1 nếu lỗi lưu trữ.
export function applyImport(parsed, selection) {
    let imported = 0;
    for (const [id, upTo] of Object.entries(selection)) {
        const snapshots = parsed.printers[id];
        if (!snapshots) continue;
        const limit = Date.parse(upTo);
        const kept = snapshots.filter(s => Date.parse(s.savedAt) <= limit);
        if (!kept.length) continue;
        if (!replacePrinterHistory(id, kept)) return -1;
        imported++;
    }
    return imported;
}
