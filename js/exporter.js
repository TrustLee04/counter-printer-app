import { getEmployeeInfo } from "../data/employees.js";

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
            "STT": idx + 1,
            "Mã Nhân Viên": r.empId,
            "Tên Nhân Viên": info.name || r.rawName,
            "Phòng Ban": info.dept,
            "Total Counter Mới": r.totalCounter,
            "Mốc Kỳ Trước": r.prevTotal !== null ? r.prevTotal : "(Chưa có mốc)",
            "Dùng Thêm (Kỳ Này)": r.usedDiff
        };
    });

    downloadSheet(excelRows, "Counter_Detail", `Counter_${printerId.toUpperCase()}_${getDateStamp()}.xlsx`);
}

export function exportDashboardExcel(employeeList) {
    const sorted = [...employeeList].sort((a, b) =>
        a.empId.localeCompare(b.empId, "vi", { numeric: true, sensitivity: "base" })
    );

    const excelRows = sorted.map((emp, idx) => ({
        "STT": idx + 1,
        "Mã Nhân Viên": emp.empId,
        "Tên Nhân Viên": emp.empName,
        "Phòng Ban": emp.deptName,
        "P. Quản Lý (Toshiba Màu)": emp.toshiba,
        "P. QLSX (Lanier Đen Trắng)": emp.lanier,
        "P. Kỹ Thuật (Ricoh/Nicoh)": emp.ricoh,
        "Tổng Counter Dùng Thêm": emp.grandTotal
    }));

    downloadSheet(excelRows, "Tong_Hop_Nhan_Vien", `Bao_Cao_Counter_Tong_Hop_${getDateStamp()}.xlsx`);
}
