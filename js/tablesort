// Sắp xếp theo cột cho các bảng. Mỗi bảng có một state { key, dir } và danh sách cột
// { key: { type: "text" | "num", get(row) } }. Tiêu đề cột trong HTML là
// <th data-sort="key"><button data-sort-key="key">...</button></th>.

const collator = new Intl.Collator("vi", { numeric: true, sensitivity: "base" });
const isEmpty = v => v === null || v === undefined || v === "";

// Ô trống luôn xuống cuối dù sắp tăng hay giảm. Bằng nhau thì xếp theo mã nhân viên cho thứ tự ổn định.
export function sortRows(rows, state, columns, tieKey = "empId") {
    const col = columns[state.key];
    if (!col) return [...rows];

    const sign = state.dir === "asc" ? 1 : -1;
    const compare = col.type === "num" ? (a, b) => a - b : (a, b) => collator.compare(String(a), String(b));
    const tie = columns[tieKey];

    return [...rows].sort((x, y) => {
        const a = col.get(x);
        const b = col.get(y);
        if (isEmpty(a) !== isEmpty(b)) return isEmpty(a) ? 1 : -1;
        const result = isEmpty(a) ? 0 : compare(a, b);
        if (result) return sign * result;
        return tie ? collator.compare(String(tie.get(x) ?? ""), String(tie.get(y) ?? "")) : 0;
    });
}

// Bấm cột mới: cột chữ bắt đầu A→Z, cột số bắt đầu lớn→nhỏ. Bấm lại cột đang chọn: đảo chiều.
function toggle(state, key, columns) {
    if (state.key === key) {
        state.dir = state.dir === "asc" ? "desc" : "asc";
    } else {
        state.key = key;
        state.dir = columns[key].type === "num" ? "desc" : "asc";
    }
}

function markHeaders(table, state) {
    table.querySelectorAll("th[data-sort]").forEach(th => {
        const active = th.dataset.sort === state.key;
        th.setAttribute("aria-sort", active ? (state.dir === "asc" ? "ascending" : "descending") : "none");
    });
}

export function bindSort(table, state, columns, onChange) {
    markHeaders(table, state);
    table.tHead.addEventListener("click", e => {
        const btn = e.target.closest("[data-sort-key]");
        if (!btn || !columns[btn.dataset.sortKey]) return;
        toggle(state, btn.dataset.sortKey, columns);
        markHeaders(table, state);
        onChange();
    });
}
