import { getEmployeeInfo } from "../data/employees.js";
import { t } from "./i18n.js";

function getDateStamp() {
    return new Date().toISOString().slice(0, 10);
}

function downloadSheet(rows, sheetName, fileName) {
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
    XLSX.writeFile(wb, fileName);
}

export function exportPrinterExcel(printerId, calculatedRows) {
    const sorted = [...calculatedRows].sort((a, b) =>
        a.empId.localeCompare(b.empId, "vi", { numeric: true, sensitivity: "base" })
    );

    const excelRows = sorted.map((r, idx) => {
        const info = getEmployeeInfo(r.empId);
        return {
            [t("col.stt")]: idx + 1,
            [t("xls.empIdFull")]: r.empId,
            [t("col.empName")]: info.name || r.rawName,
            [t("col.dept")]: info.dept,
            [t("col.newTotal")]: r.totalCounter,
            [t("col.prevTotal")]: r.prevTotal !== null ? r.prevTotal : t("cell.noBaseline"),
            [t("col.used")]: r.usedDiff
        };
    });

    downloadSheet(excelRows, t("xls.sheetDetail"), `Counter_${printerId.toUpperCase()}_${getDateStamp()}.xlsx`);
}

export function exportDashboardExcel(employeeList) {
    const sorted = [...employeeList].sort((a, b) =>
        a.empId.localeCompare(b.empId, "vi", { numeric: true, sensitivity: "base" })
    );

    const excelRows = sorted.map((emp, idx) => ({
        [t("col.stt")]: idx + 1,
        [t("xls.empIdFull")]: emp.empId,
        [t("col.empName")]: emp.empName,
        [t("col.dept")]: emp.deptName,
        [t("nav.toshiba")]: emp.toshiba,
        [t("nav.lanier")]: emp.lanier,
        [t("nav.ricoh")]: emp.ricoh,
        [t("xls.grandTotal")]: emp.grandTotal
    }));

    downloadSheet(excelRows, t("xls.sheetSummary"), `${t("xls.fileSummary")}_${getDateStamp()}.xlsx`);
}
