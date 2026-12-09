// Đa ngôn ngữ Việt - Anh cho toàn bộ giao diện.
// HTML dùng: data-i18n (text), data-i18n-html (có thẻ <strong>), data-i18n-placeholder, data-i18n-aria-label, data-i18n-title.
// JS dùng: t("key", { biến }).

const STORAGE_KEY = "counter_lang_v1";
const SUPPORTED = ["vi", "en"];
const LOCALES = { vi: "vi-VN", en: "en-US" };

const DICT = {
    vi: {
        "app.title": "Hệ Thống Quản Lý Counter Máy In Tổng Hợp",
        "app.heading": "Quản Lý Counter Máy In Tập Trung",
        "app.subtitle": "Theo dõi & tổng hợp Total Counter nhân viên qua các phòng ban",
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

        "stat.grand": "Tổng Dùng Thêm Toàn Công Ty",
        "stat.grandNote": "Tổng counter phát sinh kỳ này",
        "stat.notSaved": "Chưa lưu dữ liệu kỳ này",
        "stat.updated": "Cập nhật: {date}",

        "dash.title": "Bảng Thống Kê Counter Theo Từng Nhân Viên (Kỳ Này)",
        "dash.note": "Khi xuất Excel sẽ tự động bổ sung <strong>Tên nhân viên</strong>, <strong>Phòng ban</strong> và sắp xếp tăng dần theo <strong>Mã nhân viên</strong>.",
        "dash.search": "Tìm mã NV, tên hoặc phòng ban...",
        "dash.searchLabel": "Tìm nhân viên",
        "dash.export": "Xuất Excel Tổng Hợp",
        "dash.empty": "Chưa có dữ liệu kỳ này. Hãy chọn từng tab máy in ở trên, dán dữ liệu và bấm \"Lưu Mốc Kỳ Này\".",
        "dash.noMatch": "Không tìm thấy nhân viên phù hợp với từ khóa tìm kiếm.",
        "dash.exportEmpty": "Chưa có dữ liệu tổng hợp nào để xuất Excel.",
        "dash.count": "{shown} / {total} nhân viên",

        "col.stt": "STT",
        "col.empId": "Mã NV",
        "col.empName": "Tên Nhân Viên",
        "col.dept": "Phòng Ban",
        "col.toshiba": "Toshiba",
        "col.lanier": "Lanier",
        "col.ricoh": "Ricoh",
        "col.grandTotal": "Tổng Dùng Thêm",
        "col.newTotal": "Total Counter Mới",
        "col.prevTotal": "Mốc Kỳ Trước",
        "col.used": "Dùng Thêm (Kỳ Này)",

        "cell.notInList": "Chưa có trong DS",
        "cell.noBaseline": "(Chưa có mốc)",

        "printer.lastSaved": "Mốc lưu gần nhất:",
        "printer.never": "Chưa có mốc lưu",
        "printer.formatLabel": "Định dạng cột nhận diện tự động:",
        "printer.paste": "Dán toàn bộ bảng dữ liệu copy từ trang quản trị máy in vào đây (Ctrl + V)...",
        "printer.pasteLabel": "Dữ liệu counter dán từ máy in",
        "printer.preview": "1. Xem Trước Dữ Liệu Mới",
        "printer.save": "2. Lưu Mốc Kỳ Này & Cập Nhật Trang Chủ",
        "printer.export": "Xuất Excel Riêng Máy Này",
        "printer.clear": "Xóa Mốc Máy Này",

        "printer.toshiba.name": "Máy In Phòng Quản Lý (Toshiba)",
        "printer.toshiba.badge": "Máy In Màu • Toshiba TopAccess",
        "printer.toshiba.desc": "Dán bảng Counter từ Toshiba TopAccess. Hệ thống lấy cột Total Printing làm Total Counter.",
        "printer.toshiba.hint": "Number | Department Name | Dept Code | Total Printing (Lấy cột này) | Total Scanning | ...",
        "printer.lanier.name": "Máy In Phòng Quản Lý Sản Xuất (Lanier)",
        "printer.lanier.badge": "Trắng Đen • Lanier",
        "printer.lanier.desc": "Dán bảng Counter từ máy Lanier. Tự động bỏ qua 2 dòng tiêu đề con và lấy cột Total Prints (B & W).",
        "printer.lanier.hint": "User | Name | Total Prints [B & W] (Lấy cột này) | Copier | Printer | Scanner | Fax",
        "printer.ricoh.name": "Máy In Phòng Kỹ Thuật (Ricoh / Nicoh)",
        "printer.ricoh.badge": "Trắng Đen • Ricoh / Nicoh",
        "printer.ricoh.desc": "Dán bảng Counter từ máy Ricoh/Nicoh. Tự động lấy cột Total Prints (B & W) và chuẩn hóa mã nhân viên.",
        "printer.ricoh.hint": "User | Name | Total Prints [B & W] (Lấy cột này) | Copier | Printer | Scanner | Fax",

        "status.parseFail": "Không đọc được dòng dữ liệu hợp lệ. Hãy kiểm tra lại định dạng bảng đã dán.",
        "status.recognized": "Đã nhận diện {n} nhân viên/bộ phận.",
        "status.baselineOn": "Đang đối chiếu với mốc lưu ngày {date}.",
        "status.baselineOff": "Chưa có mốc kỳ trước — bấm nút xanh để lưu mốc lần đầu.",
        "status.saveEmpty": "Chưa có dữ liệu hợp lệ để lưu.",
        "status.saved": "Đã lưu mốc mới ({n} dòng) và đồng bộ số counter dùng thêm lên Trang Chủ!",
        "status.exportEmpty": "Chưa có dữ liệu hợp lệ để xuất Excel.",
        "status.cleared": "Đã xóa mốc lưu trữ và dữ liệu kỳ này của {name}.",

        "xls.sheetDetail": "Counter_Detail",
        "xls.sheetSummary": "Tong_Hop_Nhan_Vien",
        "xls.fileSummary": "Bao_Cao_Counter_Tong_Hop",
        "xls.empIdFull": "Mã Nhân Viên",
        "xls.grandTotal": "Tổng Counter Dùng Thêm"
    },

    en: {
        "app.title": "Consolidated Printer Counter Management System",
        "app.heading": "Centralized Printer Counter Management",
        "app.subtitle": "Track and consolidate employee Total Counters across departments",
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

        "stat.grand": "Company-wide Additional Usage",
        "stat.grandNote": "Total counter generated this period",
        "stat.notSaved": "No data saved for this period",
        "stat.updated": "Updated: {date}",

        "dash.title": "Counter Statistics by Employee (This Period)",
        "dash.note": "Excel export automatically adds <strong>Employee name</strong> and <strong>Department</strong>, sorted ascending by <strong>Employee ID</strong>.",
        "dash.search": "Search ID, name or department...",
        "dash.searchLabel": "Search employees",
        "dash.export": "Export Summary to Excel",
        "dash.empty": "No data for this period yet. Open each printer tab above, paste the data and click \"Save This Period's Baseline\".",
        "dash.noMatch": "No employees match your search.",
        "dash.exportEmpty": "There is no summary data to export to Excel yet.",
        "dash.count": "{shown} / {total} employees",

        "col.stt": "No.",
        "col.empId": "Emp. ID",
        "col.empName": "Employee Name",
        "col.dept": "Department",
        "col.toshiba": "Toshiba",
        "col.lanier": "Lanier",
        "col.ricoh": "Ricoh",
        "col.grandTotal": "Total Additional",
        "col.newTotal": "New Total Counter",
        "col.prevTotal": "Previous Baseline",
        "col.used": "Additional (This Period)",

        "cell.notInList": "Not in directory",
        "cell.noBaseline": "(No baseline)",

        "printer.lastSaved": "Last saved baseline:",
        "printer.never": "No baseline saved",
        "printer.formatLabel": "Auto-detected column format:",
        "printer.paste": "Paste the whole data table copied from the printer admin page here (Ctrl + V)...",
        "printer.pasteLabel": "Counter data pasted from the printer",
        "printer.preview": "1. Preview New Data",
        "printer.save": "2. Save This Period's Baseline & Update Home",
        "printer.export": "Export This Printer to Excel",
        "printer.clear": "Clear This Printer's Baseline",

        "printer.toshiba.name": "Management Dept. Printer (Toshiba)",
        "printer.toshiba.badge": "Color Printer • Toshiba TopAccess",
        "printer.toshiba.desc": "Paste the Counter table from Toshiba TopAccess. The system uses the Total Printing column as the Total Counter.",
        "printer.toshiba.hint": "Number | Department Name | Dept Code | Total Printing (use this column) | Total Scanning | ...",
        "printer.lanier.name": "Production Management Dept. Printer (Lanier)",
        "printer.lanier.badge": "Black & White • Lanier",
        "printer.lanier.desc": "Paste the Counter table from the Lanier machine. The 2 sub-header rows are skipped automatically and the Total Prints (B & W) column is used.",
        "printer.lanier.hint": "User | Name | Total Prints [B & W] (use this column) | Copier | Printer | Scanner | Fax",
        "printer.ricoh.name": "Engineering Dept. Printer (Ricoh / Nicoh)",
        "printer.ricoh.badge": "Black & White • Ricoh / Nicoh",
        "printer.ricoh.desc": "Paste the Counter table from the Ricoh/Nicoh machine. The Total Prints (B & W) column is taken automatically and employee IDs are normalized.",
        "printer.ricoh.hint": "User | Name | Total Prints [B & W] (use this column) | Copier | Printer | Scanner | Fax",

        "status.parseFail": "No valid data rows could be read. Please check the format of the pasted table.",
        "status.recognized": "Recognized {n} employees/groups.",
        "status.baselineOn": "Comparing against the baseline saved on {date}.",
        "status.baselineOff": "No previous baseline yet — click the green button to save the first one.",
        "status.saveEmpty": "No valid data to save.",
        "status.saved": "New baseline saved ({n} rows) and additional usage synced to Home!",
        "status.exportEmpty": "No valid data to export to Excel.",
        "status.cleared": "Cleared the saved baseline and this period's data for {name}.",

        "xls.sheetDetail": "Counter_Detail",
        "xls.sheetSummary": "Employee_Summary",
        "xls.fileSummary": "Counter_Summary_Report",
        "xls.empIdFull": "Employee ID",
        "xls.grandTotal": "Total Additional Counter"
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
    return new Date(iso).toLocaleString(getLocale());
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
