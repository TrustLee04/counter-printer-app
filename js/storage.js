import { PRINTERS } from "./parsers.js";
import { getEmployeeInfo } from "../data/employees.js";

export function readJSON(key) {
    try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

export function calculatePrinterRows(printerId, items) {
    const cfg = PRINTERS[printerId];
    const baseline = readJSON(cfg.baselineKey);
    const prevRecords = baseline?.records || {};

    return items.map((item, idx) => {
        const key = `${item.userCode}__${item.rawName}`;
        const prev = prevRecords[key];
        const prevTotal = prev !== undefined ? prev.total : null;
        const usedDiff = prevTotal !== null
            ? (item.totalCounter >= prevTotal ? item.totalCounter - prevTotal : item.totalCounter)
            : 0;

        const empInfo = getEmployeeInfo(item.empId);

        return {
            stt: idx + 1,
            empId: item.empId,
            empName: empInfo.name || item.rawName,
            deptName: empInfo.dept,
            rawName: item.rawName,
            userCode: item.userCode,
            totalCounter: item.totalCounter,
            prevTotal,
            usedDiff
        };
    });
}

export function savePrinterCycle(printerId, items, rows) {
    const cfg = PRINTERS[printerId];
    const nowIso = new Date().toISOString();

    localStorage.setItem(cfg.periodKey, JSON.stringify({
        updatedAt: nowIso,
        rows: rows.map(r => ({
            empId: r.empId,
            rawName: r.rawName,
            userCode: r.userCode,
            totalCounter: r.totalCounter,
            prevTotal: r.prevTotal,
            usedDiff: r.usedDiff
        }))
    }));

    const records = {};
    for (const item of items) {
        const key = `${item.userCode}__${item.rawName}`;
        records[key] = {
            userCode: item.userCode,
            rawName: item.rawName,
            total: item.totalCounter,
            savedAt: nowIso
        };
    }

    localStorage.setItem(cfg.baselineKey, JSON.stringify({
        updatedAt: nowIso,
        records
    }));

    return nowIso;
}

export function clearPrinterData(printerId) {
    const cfg = PRINTERS[printerId];
    localStorage.removeItem(cfg.baselineKey);
    localStorage.removeItem(cfg.periodKey);
}

export function getAggregatedEmployees() {
    const empMap = {};
    const totalsByPrinter = { toshiba: 0, lanier: 0, ricoh: 0 };

    for (const printerId of ["toshiba", "lanier", "ricoh"]) {
        const cfg = PRINTERS[printerId];
        const periodData = readJSON(cfg.periodKey);
        const rows = periodData?.rows || [];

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
