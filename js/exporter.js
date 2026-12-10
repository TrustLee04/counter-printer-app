// Xuất báo cáo PDF qua hộp thoại in của trình duyệt ("Lưu dưới dạng PDF").
// Dùng font hệ thống nên hiển thị đúng tiếng Việt có dấu lẫn chữ Hán trong tên phòng ban.

import { t, formatNumber, formatDateTime, formatDuration } from "./i18n.js";

function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text; // textContent: dữ liệu người dùng không bao giờ thành HTML
    return node;
}

function dateStamp() {
    return new Date().toISOString().slice(0, 10);
}

function buildTable(columns, rows, totalsRow) {
    const table = el("table", "rp-table");

    // Dòng đệm tạo lề trên (trong thead) và lề dưới (trong tfoot); trình duyệt lặp lại chúng ở mọi trang.
    const gap = () => {
        const tr = el("tr", "rp-gap");
        const td = el("td");
        td.colSpan = columns.length;
        tr.appendChild(td);
        return tr;
    };
    const cell = (c, text) => el("td", c.right ? (text === "0" ? "r z" : "r") : "", text);

    const thead = el("thead");
    thead.appendChild(gap());
    const head = el("tr");
    for (const c of columns) head.appendChild(el("th", c.right ? "r" : "", c.label));
    thead.appendChild(head);
    table.appendChild(thead);

    const body = el("tbody");
    for (const row of rows) {
        const tr = el("tr");
        columns.forEach((c, i) => tr.appendChild(cell(c, row[i])));
        body.appendChild(tr);
    }
    if (totalsRow) {
        const tr = el("tr", "rp-total");
        columns.forEach((c, i) => tr.appendChild(cell(c, totalsRow[i])));
        body.appendChild(tr);
    }
    table.appendChild(body);

    const tfoot = el("tfoot");
    tfoot.appendChild(gap());
    table.appendChild(tfoot);
    return table;
}

// report: { title, fileName, notes: string[], columns: [{label,right}], rows: string[][], totalsRow?: string[] }
function printReport(report) {
    const root = document.getElementById("printRoot");
    root.replaceChildren();

    root.appendChild(el("h1", "", report.title));
    const meta = el("div", "rp-meta");
    for (const note of [...report.notes, t("pdf.generated", { date: formatDateTime(new Date().toISOString()) })]) {
        meta.appendChild(el("div", "", note));
    }
    root.appendChild(meta);
    root.appendChild(buildTable(report.columns, report.rows, report.totalsRow));

    const originalTitle = document.title;
    document.title = report.fileName; // trình duyệt dùng tiêu đề trang làm tên file PDF gợi ý
    document.body.classList.add("is-printing");

    const cleanup = () => {
        document.body.classList.remove("is-printing");
        document.title = originalTitle;
        root.replaceChildren();
        window.removeEventListener("afterprint", cleanup);
    };
    window.addEventListener("afterprint", cleanup);
    window.print();
}

const num = n => formatNumber(n);

export function exportPrinterPdf(printerId, rows, info) {
    const name = t(`printer.${printerId}.name`);
    const notes = [];
    if (info.isPreview) {
        notes.push(t("pdf.preview"));
    } else if (info.savedAt) {
        notes.push(t("pdf.entered", { date: formatDateTime(info.savedAt) }));
    }
    notes.push(info.gapMs !== null && info.gapMs !== undefined
        ? t("pdf.gap", { dur: formatDuration(info.gapMs) })
        : t("pdf.firstEntry"));
    notes.push(t("pdf.employees", { n: num(rows.length) }));

    const used = rows.reduce((sum, r) => sum + r.usedDiff, 0);
    const columns = [
        { label: t("col.stt"), right: true },
        { label: t("col.empId") },
        { label: t("col.empName") },
        { label: t("col.dept") },
        { label: t("col.newTotal"), right: true },
        { label: t("col.prevTotal"), right: true },
        { label: t("col.used"), right: true }
    ];

    printReport({
        title: t("pdf.printerTitle", { name }),
        fileName: `${t("pdf.file")}_${printerId.toUpperCase()}_${dateStamp()}`,
        notes,
        columns,
        rows: rows.map((r, i) => [
            String(i + 1),
            r.empId,
            r.empName || t("cell.notInList"),
            r.deptName || "-",
            num(r.totalCounter),
            r.prevTotal !== null ? num(r.prevTotal) : t("cell.noBaseline"),
            num(r.usedDiff)
        ]),
        totalsRow: ["", "", t("pdf.total"), "", "", "", num(used)]
    });
}

// meta: { printerId: { savedAt, gapMs } | null }
export function exportDashboardPdf(list, totalsByPrinter, meta) {
    const notes = [];
    for (const id of ["toshiba", "lanier", "ricoh"]) {
        const m = meta[id];
        const detail = m?.savedAt
            ? `${t("pdf.entered", { date: formatDateTime(m.savedAt) })}, ${m.gapMs !== null && m.gapMs !== undefined ? t("pdf.gap", { dur: formatDuration(m.gapMs) }) : t("pdf.firstEntry")}`
            : t("pdf.noEntry");
        notes.push(`${t(`nav.${id}`)}: ${detail}`);
    }
    notes.push(t("pdf.employees", { n: num(list.length) }));

    const grand = totalsByPrinter.toshiba + totalsByPrinter.lanier + totalsByPrinter.ricoh;
    const columns = [
        { label: t("col.stt"), right: true },
        { label: t("col.empId") },
        { label: t("col.empName") },
        { label: t("col.dept") },
        { label: t("col.toshiba"), right: true },
        { label: t("col.lanier"), right: true },
        { label: t("col.ricoh"), right: true },
        { label: t("col.grandTotal"), right: true }
    ];

    printReport({
        title: t("pdf.summaryTitle"),
        fileName: `${t("pdf.file")}_${dateStamp()}`,
        notes,
        columns,
        rows: list.map((e, i) => [
            String(i + 1),
            e.empId,
            e.empName || t("cell.notInList"),
            e.deptName || "-",
            num(e.toshiba),
            num(e.lanier),
            num(e.ricoh),
            num(e.grandTotal)
        ]),
        totalsRow: ["", "", t("pdf.total"), "", num(totalsByPrinter.toshiba), num(totalsByPrinter.lanier), num(totalsByPrinter.ricoh), num(grand)]
    });
}
