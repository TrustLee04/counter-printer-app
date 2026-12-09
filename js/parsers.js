export const PRINTERS = {
    toshiba: {
        id: "toshiba",
        name: "Máy In Phòng Quản Lý (Toshiba)",
        badge: "Máy In Màu • Toshiba TopAccess",
        badgeClass: "bg-purple-100 text-purple-800",
        desc: "Dán bảng Counter từ Toshiba TopAccess. Hệ thống lấy cột Total Printing làm Total Counter.",
        hint: "Number | Department Name | Dept Code | Total Printing (Lấy cột này) | Total Scanning | ...",
        baselineKey: "counter_baseline_toshiba_v2",
        periodKey: "counter_period_usage_toshiba_v2",
        parserType: "toshiba"
    },
    lanier: {
        id: "lanier",
        name: "Máy In Phòng Quản Lý Sản Xuất (Lanier)",
        badge: "Trắng Đen • Lanier",
        badgeClass: "bg-slate-200 text-slate-800",
        desc: "Dán bảng Counter từ máy Lanier. Tự động bỏ qua 2 dòng tiêu đề con và lấy cột Total Prints (B & W).",
        hint: "User | Name | Total Prints [B & W] (Lấy cột này) | Copier | Printer | Scanner | Fax",
        baselineKey: "counter_baseline_lanier_v2",
        periodKey: "counter_period_usage_lanier_v2",
        parserType: "ricoh_lanier"
    },
    ricoh: {
        id: "ricoh",
        name: "Máy In Phòng Kỹ Thuật (Ricoh / Nicoh)",
        badge: "Trắng Đen • Ricoh / Nicoh",
        badgeClass: "bg-amber-100 text-amber-800",
        desc: "Dán bảng Counter từ máy Ricoh/Nicoh. Tự động lấy cột Total Prints (B & W) và chuẩn hóa mã nhân viên.",
        hint: "User | Name | Total Prints [B & W] (Lấy cột này) | Copier | Printer | Scanner | Fax",
        baselineKey: "counter_baseline_ricoh_v2",
        periodKey: "counter_period_usage_ricoh_v2",
        parserType: "ricoh_lanier"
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

function splitRow(line) {
    const cols = line.includes("\t") ? line.split("\t") : line.split(/\s{2,}/);
    return cols.map(c => c.trim());
}

function parseToshiba(text) {
    const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const items = [];

    for (const line of lines) {
        const cols = splitRow(line);
        if (cols.length < 4) continue;
        if (/^number$/i.test(cols[0]) || /department\s*name/i.test(cols[1])) continue;

        const deptName = cols[1];
        const deptCode = cols[2];
        const totalCounter = parseNum(cols[3]);
        if (!deptName || !deptCode) continue;

        items.push({
            empId: normalizeEmpId(deptName, deptCode),
            rawName: deptName,
            userCode: deptCode,
            totalCounter
        });
    }
    return items;
}

function parseRicohLanier(text) {
    const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const items = [];

    for (const line of lines) {
        const cols = splitRow(line);
        if (cols.length < 3) continue;
        if (/^user$/i.test(cols[0]) || /^name$/i.test(cols[1])) continue;
        if (/^b\s*&\s*w$/i.test(cols[0]) || /black\s*&\s*white/i.test(cols[1])) continue;

        const userCode = cols[0];
        const rawName = cols[1];
        const totalCounter = parseNum(cols[2]);
        if (!userCode && !rawName) continue;

        items.push({
            empId: normalizeEmpId(rawName, userCode),
            rawName: rawName || userCode,
            userCode,
            totalCounter
        });
    }
    return items;
}

export function parseByPrinter(printerId, text) {
    const cfg = PRINTERS[printerId];
    if (!cfg) return [];
    return cfg.parserType === "toshiba" ? parseToshiba(text) : parseRicohLanier(text);
}
