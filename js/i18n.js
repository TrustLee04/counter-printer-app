// Đa ngôn ngữ Việt - Anh cho toàn bộ giao diện và báo cáo PDF.
// HTML dùng: data-i18n (text), data-i18n-html (có thẻ <strong>), data-i18n-placeholder, data-i18n-aria-label, data-i18n-title.
// JS dùng: t("key", { biến }).

const STORAGE_KEY = "counter_lang_v1";
const SUPPORTED = ["vi", "en"];
const LOCALES = { vi: "vi-VN", en: "en-US" };

const DICT = {
    vi: {
        "app.title": "Hệ Thống Quản Lý Counter Máy In Tổng Hợp",
        "app.heading": "Quản Lý Counter Máy In",
        "app.subtitle": "Theo dõi và tổng hợp Total Counter của nhân viên qua các phòng ban.",
        "app.skip": "Bỏ qua, đến nội dung chính",

        "toolbar.language": "Ngôn ngữ",
        "toolbar.theme": "Giao diện",
        "toolbar.themeToLight": "Chuyển sang chế độ sáng",
        "toolbar.themeToDark": "Chuyển sang chế độ tối",

        "nav.label": "Chọn máy in",
        "nav.dashboard": "Trang Chủ (Tổng Hợp)",
        "nav.toshiba": "P. Quản Lý (Toshiba Màu)",
        "nav.lanier": "P. QLSX (Lanier Đen Trắng)",
        "nav.ricoh": "P. Kỹ Thuật (Ricoh Đen Trắng)",

        "stat.grand": "Tổng dùng thêm toàn công ty",
        "stat.grandNote": "trang in phát sinh trong kỳ này",
        "stat.entered": "Nhập lúc {date}",
        "stat.notSaved": "Chưa có dữ liệu",
        "stat.gap": "Cách lần nhập trước {dur}",
        "stat.firstEntry": "Lần nhập đầu tiên",

        "dash.heading": "Tổng hợp kỳ này",
        "dash.title": "Counter theo từng nhân viên",
        "dash.search": "Tìm mã NV, tên hoặc phòng ban",
        "dash.searchLabel": "Tìm nhân viên",
        "dash.import": "Nhập dữ liệu",
        "dash.backup": "Sao lưu dữ liệu",
        "dash.exportPdf": "Xuất PDF",
        "dash.empty": "Chưa có dữ liệu. Mở tab của một máy in, dán bảng counter và bấm \"Lưu lần nhập này\", hoặc nhập lại từ file sao lưu.",
        "dash.noMatch": "Không có nhân viên nào khớp với từ khóa.",
        "dash.count": "{shown} / {total} nhân viên",

        "col.stt": "STT",
        "col.empId": "Mã NV",
        "col.empName": "Tên nhân viên",
        "col.dept": "Phòng ban",
        "col.toshiba": "Toshiba",
        "col.lanier": "Lanier",
        "col.ricoh": "Ricoh",
        "col.grandTotal": "Tổng dùng thêm",
        "col.newTotal": "Total (Print + Scan)",
        "col.prevTotal": "Mốc lần trước",
        "col.used": "Dùng thêm",

        "cell.notInList": "Chưa có trong danh sách",
        "cell.noBaseline": "Chưa có mốc",

        "printer.lastEntry": "Lần nhập gần nhất",
        "printer.gap": "Cách lần trước",
        "printer.entries": "Số lần đã nhập",
        "printer.never": "Chưa nhập",
        "printer.firstEntry": "Lần đầu",
        "printer.inputTitle": "Dán bảng counter mới",
        "printer.formatLabel": "Cột được nhận diện tự động:",
        "printer.paste": "Copy bảng từ trang quản trị máy in rồi dán vào đây (Ctrl + V)",
        "printer.recordTime": "Thời điểm ghi nhận",
        "printer.now": "Bây giờ",
        "printer.save": "Lưu lần nhập này",
        "printer.exportPdf": "Xuất PDF",
        "printer.clear": "Xóa dữ liệu máy này",

        "printer.toshiba.name": "Máy In Phòng Quản Lý (Toshiba)",
        "printer.toshiba.badge": "Máy in màu - Toshiba TopAccess",
        "printer.toshiba.desc": "Dán bảng Counter từ Toshiba TopAccess. Total Counter = Total Printing + Total Scanning.",
        "printer.toshiba.hint": "Number | Department Name | Dept Code | Total Printing (lấy) | Total Scanning (lấy) | Fax Transmission | Fax Reception",
        "printer.lanier.name": "Máy In Phòng Quản Lý Sản Xuất (Lanier)",
        "printer.lanier.badge": "Đen trắng - Lanier",
        "printer.lanier.desc": "Dán bảng Counter từ máy Lanier. Tự động bỏ qua 2 dòng tiêu đề con. Total Counter = Total Prints (B & W) + Scanner (B & W + Full Color). Không tính Fax.",
        "printer.lanier.hint": "User | Name | Total Prints [B & W] (lấy) | Copier (3 cột) | Printer (3 cột) | Scanner B&W (lấy) | Scanner Full Color (lấy) | Fax (2 cột)",
        "printer.ricoh.name": "Máy In Phòng Kỹ Thuật (Ricoh)",
        "printer.ricoh.badge": "Đen trắng - Ricoh",
        "printer.ricoh.desc": "Dán bảng Counter từ máy Ricoh. Total Counter = Total Prints (B & W) + Scanner (B & W + Full Color), không tính Fax. Mã nhân viên được chuẩn hóa tự động.",
        "printer.ricoh.hint": "User | Name | Total Prints [B & W] (lấy) | Copier (3 cột) | Printer (3 cột) | Scanner B&W (lấy) | Scanner Full Color (lấy) | Fax (2 cột)",

        "table.title": "Bảng counter",
        "table.srcPreview": "Bản xem trước, chưa lưu",
        "table.srcSaved": "Đã lưu lúc {date}",
        "table.srcNone": "Chưa có dữ liệu",
        "table.empty": "Chưa có dữ liệu cho máy in này. Dán bảng counter vào ô phía trên, hoặc nhập lại từ file sao lưu ở Trang Chủ.",

        "hist.title": "Lịch sử các lần nhập",
        "hist.note": "Khoảng cách giữa hai lần nhập liên tiếp cho biết số liệu dùng thêm tương ứng với bao lâu.",
        "hist.time": "Thời điểm nhập",
        "hist.gap": "Cách lần trước",
        "hist.rows": "Số dòng",
        "hist.used": "Tổng dùng thêm",
        "hist.first": "Lần đầu tiên",
        "hist.empty": "Chưa có lần nhập nào.",

        "status.noScan": "Không thấy cột Scan trong bảng đã dán nên Total chỉ gồm Print. Hãy dán đủ cột như gợi ý ở trên.",
        "status.parseFail": "Không đọc được dòng dữ liệu hợp lệ. Hãy kiểm tra lại bảng đã dán có đúng các cột như gợi ý.",
        "status.recognized": "Đã nhận diện {n} nhân viên/bộ phận.",
        "status.baselineOn": "Đang đối chiếu với lần nhập lúc {date}.",
        "status.baselineOff": "Chưa có lần nhập trước, nên cột dùng thêm đang là 0. Bấm \"Lưu lần nhập này\" để làm mốc đầu tiên.",
        "status.ifSaved": "Nếu lưu bây giờ, lần nhập này cách lần trước {dur}.",
        "status.saveEmpty": "Chưa có dữ liệu hợp lệ để lưu. Hãy dán bảng counter vào ô phía trên.",
        "status.saved": "Đã lưu {n} dòng, ghi nhận lúc {date}, cách lần nhập trước {dur}.",
        "status.savedFirst": "Đã lưu {n} dòng, ghi nhận lúc {date}. Đây là lần nhập đầu tiên của máy này.",
        "status.saveOlder": "Thời điểm ghi nhận phải sau lần nhập gần nhất ({date}).",
        "status.saveInvalidTime": "Thời điểm ghi nhận không hợp lệ. Hãy chọn lại ngày giờ.",
        "status.storageFail": "Không lưu được vào bộ nhớ trình duyệt (có thể đã đầy hoặc bị chặn). Hãy xuất file sao lưu rồi thử lại.",
        "status.cleared": "Đã xóa dữ liệu và lịch sử nhập của {name}.",
        "status.clearConfirm": "Xóa toàn bộ dữ liệu và lịch sử nhập của {name}? Không thể hoàn tác. Nên bấm \"Sao lưu dữ liệu\" ở Trang Chủ trước.",

        "backup.done": "Đã tải file sao lưu.",
        "backup.nothing": "Chưa có dữ liệu nào để sao lưu.",

        "import.title": "Nhập dữ liệu từ file sao lưu",
        "import.intro": "Chọn file .json đã sao lưu trước đó, sau đó chọn thời điểm cần khôi phục cho từng máy in.",
        "import.pickFile": "File sao lưu",
        "import.fileInfo": "File được sao lưu lúc {date}.",
        "import.pointLabel": "Khôi phục đến",
        "import.option": "{date} ({n} dòng)",
        "import.latest": "mới nhất",
        "import.warning": "Dữ liệu hiện có của các máy in được chọn sẽ được thay bằng dữ liệu đến thời điểm đã chọn.",
        "import.cancel": "Hủy",
        "import.confirm": "Nhập dữ liệu",
        "import.noneSelected": "Hãy chọn ít nhất một máy in để nhập.",
        "import.done": "Đã nhập dữ liệu cho {n} máy in.",
        "import.errRead": "Không đọc được file này.",
        "import.errJson": "File không phải JSON hợp lệ.",
        "import.errFormat": "File này không phải file sao lưu của ứng dụng. Hãy chọn file tạo bởi nút \"Sao lưu dữ liệu\".",
        "import.errEmpty": "File sao lưu không chứa dữ liệu nào.",
        "import.errTooBig": "File quá lớn (tối đa 5 MB).",
        "import.errStorage": "Không lưu được vào bộ nhớ trình duyệt (có thể đã đầy hoặc bị chặn).",

        "pdf.noData": "Chưa có dữ liệu để xuất PDF.",
        "pdf.summaryTitle": "Báo cáo tổng hợp counter máy in",
        "pdf.printerTitle": "Báo cáo counter - {name}",
        "pdf.file": "Bao_Cao_Counter",
        "pdf.generated": "Xuất lúc {date}",
        "pdf.preview": "Bản xem trước, chưa lưu vào hệ thống",
        "pdf.entered": "Nhập lúc {date}",
        "pdf.gap": "cách lần trước {dur}",
        "pdf.firstEntry": "lần nhập đầu tiên",
        "pdf.noEntry": "chưa có dữ liệu",
        "pdf.total": "Tổng cộng",
        "pdf.employees": "{n} nhân viên/bộ phận",

        "dur.lessMinute": "dưới 1 phút"
    },

    en: {
        "app.title": "Consolidated Printer Counter Management System",
        "app.heading": "Printer Counter Manager",
        "app.subtitle": "Track and consolidate each employee's Total Counter across departments.",
        "app.skip": "Skip to main content",

        "toolbar.language": "Language",
        "toolbar.theme": "Appearance",
        "toolbar.themeToLight": "Switch to light mode",
        "toolbar.themeToDark": "Switch to dark mode",

        "nav.label": "Select printer",
        "nav.dashboard": "Home (Summary)",
        "nav.toshiba": "Management (Toshiba Color)",
        "nav.lanier": "Production Mgmt (Lanier B&W)",
        "nav.ricoh": "Engineering (Ricoh B&W)",

        "stat.grand": "Company-wide additional usage",
        "stat.grandNote": "pages printed in this period",
        "stat.entered": "Entered {date}",
        "stat.notSaved": "No data yet",
        "stat.gap": "{dur} after the previous entry",
        "stat.firstEntry": "First entry",

        "dash.heading": "This period at a glance",
        "dash.title": "Counter by employee",
        "dash.search": "Search ID, name or department",
        "dash.searchLabel": "Search employees",
        "dash.import": "Import data",
        "dash.backup": "Back up data",
        "dash.exportPdf": "Export PDF",
        "dash.empty": "No data yet. Open a printer tab, paste its counter table and click \"Save this entry\", or import a backup file.",
        "dash.noMatch": "No employees match your search.",
        "dash.count": "{shown} of {total} employees",

        "col.stt": "No.",
        "col.empId": "Emp. ID",
        "col.empName": "Employee name",
        "col.dept": "Department",
        "col.toshiba": "Toshiba",
        "col.lanier": "Lanier",
        "col.ricoh": "Ricoh",
        "col.grandTotal": "Total additional",
        "col.newTotal": "Total (Print + Scan)",
        "col.prevTotal": "Previous baseline",
        "col.used": "Additional",

        "cell.notInList": "Not in directory",
        "cell.noBaseline": "No baseline",

        "printer.lastEntry": "Last entry",
        "printer.gap": "Since previous",
        "printer.entries": "Entries so far",
        "printer.never": "None yet",
        "printer.firstEntry": "First",
        "printer.inputTitle": "Paste the new counter table",
        "printer.formatLabel": "Columns detected automatically:",
        "printer.paste": "Copy the table from the printer's admin page and paste it here (Ctrl + V)",
        "printer.recordTime": "Recorded at",
        "printer.now": "Now",
        "printer.save": "Save this entry",
        "printer.exportPdf": "Export PDF",
        "printer.clear": "Delete this printer's data",

        "printer.toshiba.name": "Management Dept. Printer (Toshiba)",
        "printer.toshiba.badge": "Color - Toshiba TopAccess",
        "printer.toshiba.desc": "Paste the Counter table from Toshiba TopAccess. Total Counter = Total Printing + Total Scanning.",
        "printer.toshiba.hint": "Number | Department Name | Dept Code | Total Printing (used) | Total Scanning (used) | Fax Transmission | Fax Reception",
        "printer.lanier.name": "Production Management Dept. Printer (Lanier)",
        "printer.lanier.badge": "Black & white - Lanier",
        "printer.lanier.desc": "Paste the Counter table from the Lanier machine. The 2 sub-header rows are skipped. Total Counter = Total Prints (B & W) + Scanner (B & W + Full Color). Fax is not counted.",
        "printer.lanier.hint": "User | Name | Total Prints [B & W] (used) | Copier (3 cols) | Printer (3 cols) | Scanner B&W (used) | Scanner Full Color (used) | Fax (2 cols)",
        "printer.ricoh.name": "Engineering Dept. Printer(Ricoh)",
        "printer.ricoh.badge": "Black & white - Ricoh",
        "printer.ricoh.desc": "Paste the Counter table from the Ricoh machine. Total Counter = Total Prints (B & W) + Scanner (B & W + Full Color), Fax is not counted. Employee IDs are normalized.",
        "printer.ricoh.hint": "User | Name | Total Prints [B & W] (used) | Copier (3 cols) | Printer (3 cols) | Scanner B&W (used) | Scanner Full Color (used) | Fax (2 cols)",

        "table.title": "Counter table",
        "table.srcPreview": "Preview, not saved",
        "table.srcSaved": "Saved {date}",
        "table.srcNone": "No data yet",
        "table.empty": "No data for this printer yet. Paste a counter table above, or import a backup file from the Home tab.",

        "hist.title": "Entry history",
        "hist.note": "The time between two consecutive entries tells you how long the additional usage covers.",
        "hist.time": "Entered at",
        "hist.gap": "Since previous",
        "hist.rows": "Rows",
        "hist.used": "Total additional",
        "hist.first": "First entry",
        "hist.empty": "No entries yet.",

        "status.noScan": "No Scan column was found in the pasted table, so Total only includes Print. Paste all columns as shown above.",
        "status.parseFail": "No valid data rows were found. Check that the pasted table has the columns shown above.",
        "status.recognized": "Recognized {n} employees/groups.",
        "status.baselineOn": "Comparing against the entry from {date}.",
        "status.baselineOff": "There is no previous entry yet, so additional usage shows 0. Click \"Save this entry\" to set the first baseline.",
        "status.ifSaved": "If you save now, this entry comes {dur} after the previous one.",
        "status.saveEmpty": "No valid data to save. Paste a counter table above first.",
        "status.saved": "Saved {n} rows, recorded {date}, {dur} after the previous entry.",
        "status.savedFirst": "Saved {n} rows, recorded {date}. This is the first entry for this printer.",
        "status.saveOlder": "The recorded time must be after the latest entry ({date}).",
        "status.saveInvalidTime": "The recorded time is not valid. Pick the date and time again.",
        "status.storageFail": "Could not save to browser storage (it may be full or blocked). Download a backup and try again.",
        "status.cleared": "Deleted the data and entry history of {name}.",
        "status.clearConfirm": "Delete all data and entry history of {name}? This cannot be undone. Consider using \"Back up data\" on the Home tab first.",

        "backup.done": "Backup file downloaded.",
        "backup.nothing": "There is no data to back up yet.",

        "import.title": "Import data from a backup file",
        "import.intro": "Choose a .json file you backed up earlier, then pick the point in time to restore for each printer.",
        "import.pickFile": "Backup file",
        "import.fileInfo": "Backup created {date}.",
        "import.pointLabel": "Restore up to",
        "import.option": "{date} ({n} rows)",
        "import.latest": "latest",
        "import.warning": "Existing data of the selected printers will be replaced by the data up to the chosen time.",
        "import.cancel": "Cancel",
        "import.confirm": "Import data",
        "import.noneSelected": "Select at least one printer to import.",
        "import.done": "Imported data for {n} printers.",
        "import.errRead": "This file could not be read.",
        "import.errJson": "The file is not valid JSON.",
        "import.errFormat": "This is not a backup file from this app. Choose a file created by \"Back up data\".",
        "import.errEmpty": "The backup file contains no data.",
        "import.errTooBig": "The file is too large (5 MB maximum).",
        "import.errStorage": "Could not save to browser storage (it may be full or blocked).",

        "pdf.noData": "There is no data to export to PDF yet.",
        "pdf.summaryTitle": "Consolidated printer counter report",
        "pdf.printerTitle": "Counter report - {name}",
        "pdf.file": "Counter_Report",
        "pdf.generated": "Generated {date}",
        "pdf.preview": "Preview, not saved to the system",
        "pdf.entered": "Entered {date}",
        "pdf.gap": "{dur} after the previous entry",
        "pdf.firstEntry": "first entry",
        "pdf.noEntry": "no data yet",
        "pdf.total": "Total",
        "pdf.employees": "{n} employees/groups",

        "dur.lessMinute": "under 1 minute"
    }
};

let currentLang = detectLang();
const listeners = new Set();

function detectLang() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (SUPPORTED.includes(saved)) return saved;
    } catch { /* localStorage có thể bị chặn */ }
    const nav = (navigator.language || "vi").toLowerCase();
    return nav.startsWith("vi") ? "vi" : nav.startsWith("en") ? "en" : "vi";
}

export function getLang() {
    return currentLang;
}

export function getLocale() {
    return LOCALES[currentLang];
}

export function t(key, params = {}) {
    const str = DICT[currentLang][key] ?? DICT.vi[key] ?? key;
    return str.replace(/\{(\w+)\}/g, (_, name) => (params[name] !== undefined ? params[name] : `{${name}}`));
}

export function formatNumber(n) {
    return Number(n || 0).toLocaleString(getLocale());
}

export function formatDateTime(iso) {
    return new Date(iso).toLocaleString(getLocale(), { dateStyle: "short", timeStyle: "short" });
}

// Khoảng thời gian dễ đọc, tối đa hai đơn vị lớn nhất: "3 ngày 4 giờ" / "3 days 4 hours".
export function formatDuration(ms) {
    const mins = Math.floor(Math.abs(ms) / 60000);
    if (mins < 1) return t("dur.lessMinute");

    const unit = (n, u) => new Intl.NumberFormat(getLocale(), { style: "unit", unit: u, unitDisplay: "long" }).format(n);
    const parts = [
        [Math.floor(mins / 1440), "day"],
        [Math.floor((mins % 1440) / 60), "hour"],
        [mins % 60, "minute"]
    ].filter(([n]) => n > 0);

    return parts.slice(0, 2).map(([n, u]) => unit(n, u)).join(" ");
}

export function applyI18n(root = document) {
    document.documentElement.lang = currentLang;
    document.title = t("app.title");

    root.querySelectorAll("[data-i18n]").forEach(el => {
        el.textContent = t(el.dataset.i18n);
    });
    root.querySelectorAll("[data-i18n-html]").forEach(el => {
        // Chỉ dùng cho chuỗi do lập trình viên viết trong DICT (không phải dữ liệu người dùng).
        el.innerHTML = t(el.dataset.i18nHtml);
    });
    root.querySelectorAll("[data-i18n-placeholder]").forEach(el => {
        el.placeholder = t(el.dataset.i18nPlaceholder);
    });
    root.querySelectorAll("[data-i18n-aria-label]").forEach(el => {
        el.setAttribute("aria-label", t(el.dataset.i18nAriaLabel));
    });
    root.querySelectorAll("[data-i18n-title]").forEach(el => {
        el.title = t(el.dataset.i18nTitle);
    });

    document.querySelectorAll("[data-lang-btn]").forEach(btn => {
        const active = btn.dataset.langBtn === currentLang;
        btn.setAttribute("aria-pressed", String(active));
        btn.classList.toggle("is-active", active);
    });
}

export function setLang(lang) {
    if (!SUPPORTED.includes(lang) || lang === currentLang) return;
    currentLang = lang;
    try { localStorage.setItem(STORAGE_KEY, lang); } catch { /* bỏ qua */ }
    applyI18n();
    listeners.forEach(fn => fn(lang));
}

export function onLangChange(fn) {
    listeners.add(fn);
}
