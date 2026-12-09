// Chế độ sáng / tối. Chưa chọn thủ công thì theo cài đặt hệ điều hành.
// Script chống nháy màu nằm trong <head> của index.html (cùng khóa lưu trữ).

const STORAGE_KEY = "counter_theme_v1";
const media = window.matchMedia("(prefers-color-scheme: dark)");

function readSaved() {
    try {
        const v = localStorage.getItem(STORAGE_KEY);
        return v === "light" || v === "dark" ? v : null;
    } catch {
        return null;
    }
}

export function getTheme() {
    return readSaved() ?? (media.matches ? "dark" : "light");
}

function paint(theme) {
    const root = document.documentElement;
    root.classList.toggle("dark", theme === "dark");
    root.style.colorScheme = theme;

    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = theme === "dark" ? "#020617" : "#f8fafc";

    document.querySelectorAll("[data-theme-toggle]").forEach(btn => {
        btn.setAttribute("aria-pressed", String(theme === "dark"));
    });
}

export function setTheme(theme) {
    try { localStorage.setItem(STORAGE_KEY, theme); } catch { /* bỏ qua */ }
    paint(theme);
}

export function toggleTheme() {
    setTheme(getTheme() === "dark" ? "light" : "dark");
}

export function initTheme() {
    paint(getTheme());
    // Chỉ bám theo hệ điều hành khi người dùng chưa chọn thủ công.
    media.addEventListener("change", () => {
        if (!readSaved()) paint(getTheme());
    });
}
