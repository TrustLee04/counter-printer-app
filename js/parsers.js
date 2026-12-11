// Tên, nhãn, mô tả, gợi ý cột nằm trong js/i18n.js (khóa printer.<id>.name|badge|desc|hint).
//
// Total Counter = print + scan. Vị trí cột tính từ 0, theo bảng thật copy từ máy in:
//   Toshiba:       Number | Department Name | Dept Code | Total Printing | Total Scanning | Fax Tx | Fax Rx
//   Ricoh/Lanier:  User | Name | Total Prints [B&W] | Copier x3 | Printer x3 | Scanner B&W | Scanner Full Color | Fax x2
//                  (Total Prints đã bằng Copier B&W + Printer B&W nên không cộng thêm; Fax không tính)
//
// COUNTER_LAYOUT tăng lên khi cách lấy cột thay đổi. minLayout: các mốc lưu từ bản có layout thấp hơn
// bị coi là sai phần scan nên scan được tính lại từ lần nhập kế tiếp.
export const COUNTER_LAYOUT = 2;

export const PRINTERS = {
    toshiba: {
        id: "toshiba",
        badgeClass: "bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-200",
        baselineKey: "counter_baseline_toshiba_v2",
        periodKey: "counter_period_usage_toshiba_v2",
        parserType: "toshiba",
        printCol: 3,
        scanCols: [4],
        minLayout: 0
    },
    lanier: {
        id: "lanier",
        badgeClass: "bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-100",
        baselineKey: "counter_baseline_lanier_v2",
        periodKey: "counter_period_usage_lanier_v2",
        parserType: "ricoh_lanier",
        printCol: 2,
        scanCols: [9, 10],
        minLayout: 2
    },
    ricoh: {
        id: "ricoh",
        badgeClass: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200",
        baselineKey: "counter_baseline_ricoh_v2",
        periodKey: "counter_period_usage_ricoh_v2",
        parserType: "ricoh_lanier",
        printCol: 2,
        scanCols: [9, 10],
        minLayout: 2
    }
};

function parseNum(val) {
    if (val === undefined || val === null) return 0;
    const cleaned = String(val).replace(/,/g, "").trim();
    const num = parseInt(cleaned, 10);
    return Number.isNaN(num) ? 0 : num;
}

export function normalizeEmpId(rawName, fallbackCode) {
    const cleanName = String(rawName || "").trim();
    const matchName = cleanName.match(/^([A-Za-z]{1,2}\d{3,8})(?:[-_\s].*)?$/);
    if (matchName) return matchName[1].toUpperCase();
    if (cleanName.includes("-")) return cleanName.split("-")[0].trim().toUpperCase();

    const cleanCode = String(fallbackCode || "").trim();
    if (/^\d{1,5}$/.test(cleanCode)) {
        return "J" + cleanCode.padStart(5, "0");
    }
    return cleanName ? cleanName.toUpperCase() : cleanCode.toUpperCase();
}

function readCounters(cols, cfg) {
    const printCounter = parseNum(cols[cfg.printCol]);
    const scanCounter = cfg.scanCols.reduce((sum, i) => sum + parseNum(cols[i]), 0);
    return {
        printCounter,
        scanCounter,
        totalCounter: printCounter + scanCounter,
        // Bảng dán thiếu cột scan: để app cảnh báo thay vì âm thầm tính scan = 0.
        scanMissing: cols.length <= Math.max(...cfg.scanCols)
    };
}

function splitRow(line) {
    const cols = line.includes("\t") ? line.split("\t") : line.split(/\s{2,}/);
    return cols.map(c => c.trim());
}

function parseToshiba(text, cfg) {
    const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const items = [];

    for (const line of lines) {
        const cols = splitRow(line);
        if (cols.length < 4) continue;
        if (/^number$/i.test(cols[0]) || /department\s*name/i.test(cols[1])) continue;

        const deptName = cols[1];
        const deptCode = cols[2];
        if (!deptName || !deptCode) continue;

        items.push({
            empId: normalizeEmpId(deptName, deptCode),
            rawName: deptName,
            userCode: deptCode,
            ...readCounters(cols, cfg)
        });
    }
    return items;
}

function parseRicohLanier(text, cfg) {
    const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const items = [];

    for (const line of lines) {
        const cols = splitRow(line);
        if (cols.length < 3) continue;
        if (/^user$/i.test(cols[0]) || /^name$/i.test(cols[1])) continue;
        if (/^b\s*&\s*w$/i.test(cols[0]) || /black\s*&\s*white/i.test(cols[1])) continue;

        const userCode = cols[0];
        const rawName = cols[1];
        if (!userCode && !rawName) continue;

        items.push({
            empId: normalizeEmpId(rawName, userCode),
            rawName: rawName || userCode,
            userCode,
            ...readCounters(cols, cfg)
        });
    }
    return items;
}

export function parseByPrinter(printerId, text) {
    const cfg = PRINTERS[printerId];
    if (!cfg) return [];
    return cfg.parserType === "toshiba" ? parseToshiba(text, cfg) : parseRicohLanier(text, cfg);
}
