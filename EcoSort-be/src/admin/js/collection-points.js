/** Admin — Quản lý điểm thu gom cố định (hiển thị trên bản đồ của người dân) */

const POINT_TYPE_LABEL = {
  SCRAP_BUYER: "Điểm thu mua phế liệu",
  RECYCLING: "Trạm tái chế",
  BIN: "Thùng rác phân loại",
  OTHER: "Khác",
};

const WASTE_LABEL = {
  plastic: "Nhựa",
  paper: "Giấy",
  metal: "Kim loại",
  glass: "Thủy tinh",
  organic: "Hữu cơ",
  electronic: "Điện tử",
  general: "Khác",
};

let points = [];
let editingId = null;

const bodyEl = document.getElementById("pointBody");
const modalEl = document.getElementById("pointModal");
const formEl = document.getElementById("pointForm");
const errEl = document.getElementById("formError");

function esc(text) {
  if (text == null) return "";
  const d = document.createElement("div");
  d.textContent = String(text);
  return d.innerHTML;
}

function redirectLogin() {
  window.location.replace("portal.html?next=collection-points.html");
}

function buildWasteChecks() {
  document.getElementById("wasteChecks").innerHTML = Object.entries(WASTE_LABEL)
    .map(
      ([key, label]) =>
        `<label><input type="checkbox" name="waste" value="${key}" /> ${esc(label)}</label>`,
    )
    .join("");
}

async function loadPoints() {
  try {
    const q = document.getElementById("searchInput").value.trim();
    const res = await adminRequest(
      `/collection-points${q ? `?q=${encodeURIComponent(q)}` : ""}`,
    );
    points = res.data || [];
    renderPoints();
  } catch (e) {
    if (e.status === 401 || e.status === 403) return redirectLogin();
    bodyEl.innerHTML = `<tr><td colspan="7" style="color:#b91c1c">${esc(
      e.message || "Không tải được dữ liệu",
    )}</td></tr>`;
  }
}

function renderPoints() {
  if (!points.length) {
    bodyEl.innerHTML =
      '<tr><td colspan="7" class="muted">Chưa có cơ sở thu gom nào. Bấm “Thêm cơ sở” để tạo.</td></tr>';
    return;
  }

  bodyEl.innerHTML = points
    .map((p) => {
      const chips = (p.waste_types || [])
        .map((t) => `<span class="chip">${esc(WASTE_LABEL[t] || t)}</span>`)
        .join("");
      return `
      <tr>
        <td><b>${esc(p.name)}</b></td>
        <td><span class="type-badge">${esc(POINT_TYPE_LABEL[p.point_type] || p.point_type)}</span></td>
        <td>
          ${esc(p.address)}
          <div class="muted">${Number(p.latitude).toFixed(5)}, ${Number(p.longitude).toFixed(5)}</div>
        </td>
        <td>
          ${esc(p.phone || "—")}
          <div class="muted">${esc(p.opening_hours || "")}</div>
        </td>
        <td>${chips || '<span class="muted">Chưa chọn</span>'}</td>
        <td>${
          p.is_active
            ? '<span class="badge-on">Hoạt động</span>'
            : '<span class="badge-off">Đang ẩn</span>'
        }</td>
        <td>
          <div class="action-col">
            <button class="btn-sm btn-blue-sm" data-act="edit" data-id="${esc(p.id)}">Sửa</button>
            <button class="btn-sm btn-gray-sm" data-act="toggle" data-id="${esc(p.id)}">${
              p.is_active ? "Ẩn" : "Hiện"
            }</button>
            <button class="btn-sm btn-red-sm" data-act="delete" data-id="${esc(p.id)}">Xóa</button>
          </div>
        </td>
      </tr>`;
    })
    .join("");
}

function showError(msg) {
  errEl.textContent = msg || "";
  errEl.classList.toggle("visible", !!msg);
}

function openModal(point) {
  editingId = point ? point.id : null;
  document.getElementById("modalTitle").textContent = point
    ? "Sửa cơ sở thu gom"
    : "Thêm cơ sở thu gom";
  document.getElementById("fName").value = point?.name || "";
  document.getElementById("fType").value = point?.point_type || "SCRAP_BUYER";
  document.getElementById("fPhone").value = point?.phone || "";
  document.getElementById("fAddress").value = point?.address || "";
  document.getElementById("fLat").value = point?.latitude ?? "";
  document.getElementById("fLng").value = point?.longitude ?? "";
  document.getElementById("fHours").value = point?.opening_hours || "";
  document.getElementById("fDesc").value = point?.description || "";
  document.getElementById("fActive").checked = point ? !!point.is_active : true;
  const selected = new Set(point?.waste_types || []);
  document
    .querySelectorAll('#wasteChecks input[name="waste"]')
    .forEach((cb) => (cb.checked = selected.has(cb.value)));
  showError("");
  modalEl.classList.add("visible");
}

function closeModal() {
  modalEl.classList.remove("visible");
}

async function savePoint(e) {
  e.preventDefault();
  showError("");
  const payload = {
    name: document.getElementById("fName").value,
    pointType: document.getElementById("fType").value,
    phone: document.getElementById("fPhone").value,
    address: document.getElementById("fAddress").value,
    latitude: document.getElementById("fLat").value,
    longitude: document.getElementById("fLng").value,
    openingHours: document.getElementById("fHours").value,
    description: document.getElementById("fDesc").value,
    isActive: document.getElementById("fActive").checked,
    wasteTypes: Array.from(
      document.querySelectorAll('#wasteChecks input[name="waste"]:checked'),
    ).map((cb) => cb.value),
  };

  const btn = document.getElementById("btnSave");
  btn.disabled = true;
  try {
    await adminRequest(
      editingId ? `/collection-points/${editingId}` : "/collection-points",
      {
        method: editingId ? "PUT" : "POST",
        body: JSON.stringify(payload),
      },
    );
    closeModal();
    await loadPoints();
  } catch (err) {
    if (err.status === 401 || err.status === 403) return redirectLogin();
    showError(err.message || "Lưu thất bại");
  } finally {
    btn.disabled = false;
  }
}

async function toggleActive(point) {
  try {
    await adminRequest(`/collection-points/${point.id}`, {
      method: "PUT",
      body: JSON.stringify({
        name: point.name,
        pointType: point.point_type,
        phone: point.phone,
        address: point.address,
        latitude: point.latitude,
        longitude: point.longitude,
        openingHours: point.opening_hours,
        description: point.description,
        imageUrl: point.image_url,
        wasteTypes: point.waste_types || [],
        isActive: !point.is_active,
      }),
    });
    await loadPoints();
  } catch (err) {
    alert(err.message || "Không đổi được trạng thái");
  }
}

async function deletePoint(point) {
  if (!confirm(`Xóa điểm “${point.name}”?`)) return;
  try {
    await adminRequest(`/collection-points/${point.id}`, { method: "DELETE" });
    await loadPoints();
  } catch (err) {
    alert(err.message || "Xóa thất bại");
  }
}

function useCurrentLocation() {
  if (!navigator.geolocation) {
    showError("Trình duyệt không hỗ trợ định vị.");
    return;
  }
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      document.getElementById("fLat").value = pos.coords.latitude.toFixed(7);
      document.getElementById("fLng").value = pos.coords.longitude.toFixed(7);
      showError("");
    },
    () => showError("Không lấy được vị trí. Hãy cho phép định vị hoặc nhập tay."),
    { enableHighAccuracy: true, timeout: 10000 },
  );
}

buildWasteChecks();

document.getElementById("btnAdd").addEventListener("click", () => openModal(null));
document.getElementById("btnCancel").addEventListener("click", closeModal);
document.getElementById("btnGeo").addEventListener("click", useCurrentLocation);
document.getElementById("btnSearch").addEventListener("click", loadPoints);
document.getElementById("searchInput").addEventListener("keydown", (e) => {
  if (e.key === "Enter") loadPoints();
});
modalEl.addEventListener("mousedown", (e) => {
  if (e.target === modalEl) closeModal();
});
formEl.addEventListener("submit", savePoint);

bodyEl.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-act]");
  if (!btn) return;
  const point = points.find((p) => String(p.id) === btn.dataset.id);
  if (!point) return;
  if (btn.dataset.act === "edit") openModal(point);
  else if (btn.dataset.act === "toggle") toggleActive(point);
  else if (btn.dataset.act === "delete") deletePoint(point);
});

loadPoints();
