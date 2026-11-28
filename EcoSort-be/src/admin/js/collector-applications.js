/** @global API, window.ecosortAdminLogout, window.ecosortAdminGetJwt */

let pendingRejectApplicationId = null;

function escapeHtml(text) {
  if (text == null) return "";
  const div = document.createElement("div");
  div.textContent = String(text);
  return div.innerHTML;
}

let scrapNameById = new Map();

async function ensureScrapNames() {
  try {
    const data = await API.SCRAP_MATERIALS.LIST("all");
    const items = Array.isArray(data?.data) ? data.data : [];
    scrapNameById = new Map(
      items.map((item) => [Number(item.id), String(item.name || "").trim()]),
    );
  } catch {
    scrapNameById = new Map();
  }
}

function formatCategories(ids) {
  if (ids == null) return "-";
  if (!Array.isArray(ids)) {
    if (typeof ids === "object") return escapeHtml(JSON.stringify(ids));
    return escapeHtml(String(ids));
  }
  if (!ids.length) return "-";
  return escapeHtml(
    ids
      .map((id) => scrapNameById.get(Number(id)) || `#${id}`)
      .join(", "),
  );
}

function formatDate(iso) {
  if (!iso) return "-";
  try {
    const d = new Date(iso);
    return escapeHtml(d.toLocaleString("vi-VN"));
  } catch {
    return escapeHtml(String(iso));
  }
}

function redirectToAdminLogin() {
  const next = "collector-applications.html";
  window.location.replace(`portal.html?next=${encodeURIComponent(next)}`);
}

function readAdminEmailHint() {
  try {
    return sessionStorage.getItem("ecosort_admin_email") || "";
  } catch {
    return "";
  }
}

function updateSessionBar() {
  const span = document.getElementById("adminSessionText");
  if (!span) return;
  const em = readAdminEmailHint();
  span.textContent = em
    ? `Đăng nhập: ${em}`
    : "Đã đăng nhập quản trị (JWT trong session).";
}

async function loadList() {
  const tbody = document.getElementById("collectorBody");

  if (!window.ecosortAdminGetJwt || !window.ecosortAdminGetJwt()) {
    redirectToAdminLogin();
    return;
  }

  tbody.innerHTML = `<tr><td colspan="7" class="text-center">Đang tải...</td></tr>`;

  try {
    await ensureScrapNames();
    const data = await API.ADMIN_COLLECTOR.LIST();
    const items = Array.isArray(data.items) ? data.items : [];

    if (!items.length) {
      tbody.innerHTML = `
        <tr><td colspan="7" class="text-center muted">
          Không có đơn chờ duyệt.
        </td></tr>`;
      return;
    }

    tbody.innerHTML = items
      .map((row) => {
        const name = `${escapeHtml(row.fullName || "")}`.trim();
        const emailPhone = `
          <div>${escapeHtml(row.email || "-")}</div>
          <div class="muted" style="font-size:11px">${escapeHtml(row.phone || "-")}</div>`;
        const lat = Number(row.serviceLat);
        const lng = Number(row.serviceLng);
        const diameter = Number(row.serviceDiameterKm);
        const hasArea =
          Number.isFinite(lat) && Number.isFinite(lng) && diameter > 0;
        const area = `
          <strong>${escapeHtml(row.vehicleType || "-")}</strong>
          <div class="muted" style="font-size:12px;margin-top:4px;line-height:1.4">${escapeHtml(
            row.serviceArea || "",
          )}</div>
          ${
            hasArea
              ? `<button type="button" class="btn-map btn-area" data-id="${escapeHtml(String(row.id))}">Xem phạm vi trên bản đồ</button>`
              : `<div class="muted" style="margin-top:6px">Đơn này chưa lưu vị trí bản đồ.</div>`
          }
          <div class="muted" style="font-size:11px;margin-top:4px">${escapeHtml(row.district || "")} · ${escapeHtml(
            row.address || "",
          )}</div>`;
        const cats = `<span class="cats-preview">${formatCategories(row.acceptedCategoryIds)}</span>`;
        const notes = row.notes
          ? `<div class="muted" style="font-size:11px;margin-top:6px">Ghi chú: ${escapeHtml(row.notes)}</div>`
          : "";

        return `
          <tr>
            <td><span class="badge-pending">${escapeHtml(String(row.status || "pending"))}</span><br>#${escapeHtml(String(row.id))}</td>
            <td>${name || "-"} ${notes}</td>
            <td>${emailPhone}</td>
            <td>${area}</td>
            <td>${cats}</td>
            <td>${formatDate(row.createdAt)}</td>
            <td class="collector-actions">
              <button type="button" class="btn-green btn-approve" data-id="${row.id}"><i class="fa-solid fa-check"></i> Duyệt</button>
              <button type="button" class="btn-red-outline btn-reject" data-id="${row.id}"><i class="fa-solid fa-xmark"></i> Từ chối</button>
            </td>
          </tr>`;
      })
      .join("");

    const picks = new Map(items.map((row) => [String(row.id), row]));
    tbody.querySelectorAll(".btn-area").forEach((btn) => {
      btn.addEventListener("click", () => {
        const row = picks.get(btn.getAttribute("data-id"));
        if (!row || typeof window.ecosortOpenServiceArea !== "function") return;
        window.ecosortOpenServiceArea({
          latitude: row.serviceLat,
          longitude: row.serviceLng,
          diameterKm: row.serviceDiameterKm,
          description: row.serviceArea || "",
        });
      });
    });
    tbody.querySelectorAll(".btn-approve").forEach((btn) => {
      btn.addEventListener("click", () => approveOne(Number(btn.getAttribute("data-id"))));
    });
    tbody.querySelectorAll(".btn-reject").forEach((btn) => {
      btn.addEventListener("click", () => openRejectModal(Number(btn.getAttribute("data-id"))));
    });
  } catch (err) {
    const st = err.status;
    if (st === 401 || st === 403) {
      if (typeof window.ecosortAdminLogout === "function") window.ecosortAdminLogout();
      redirectToAdminLogin();
      return;
    }
    tbody.innerHTML = `
      <tr><td colspan="7" class="text-center" style="color:#b91c1c;">
        ${escapeHtml(err.message || "Lỗi tải danh sách")}
      </td></tr>`;
  }
}

async function approveOne(id) {
  if (!confirm(`Duyệt đơn #${id}? Người dùng trở thành collector.`)) return;
  try {
    await API.ADMIN_COLLECTOR.APPROVE(id);
    alert("Đã duyệt.");
    loadList();
  } catch (e) {
    if (e.status === 401 || e.status === 403) {
      if (typeof window.ecosortAdminLogout === "function") window.ecosortAdminLogout();
      redirectToAdminLogin();
      return;
    }
    alert(e.message || "Lỗi duyệt");
  }
}

function openRejectModal(id) {
  pendingRejectApplicationId = id;
  document.getElementById("rejectModalId").textContent = String(id);
  document.getElementById("rejectReason").value = "";
  document.getElementById("rejectModal").classList.add("visible");
}

function closeRejectModal() {
  pendingRejectApplicationId = null;
  document.getElementById("rejectModal").classList.remove("visible");
}

async function confirmReject() {
  const reason = document.getElementById("rejectReason").value.trim();
  if (!reason || reason.length < 5) {
    alert("Nhập lý do ít nhất 5 ký tự.");
    return;
  }
  if (!pendingRejectApplicationId) return;
  try {
    await API.ADMIN_COLLECTOR.REJECT(pendingRejectApplicationId, reason);
    alert("Đã từ chối.");
    closeRejectModal();
    loadList();
  } catch (e) {
    if (e.status === 401 || e.status === 403) {
      if (typeof window.ecosortAdminLogout === "function") window.ecosortAdminLogout();
      redirectToAdminLogin();
      return;
    }
    alert(e.message || "Lỗi từ chối");
  }
}

document.addEventListener("DOMContentLoaded", () => {
  if (!window.ecosortAdminGetJwt || !window.ecosortAdminGetJwt()) {
    redirectToAdminLogin();
    return;
  }

  updateSessionBar();

  document.getElementById("btnAdminLogout")?.addEventListener("click", () => {
    if (typeof window.ecosortAdminLogout === "function") window.ecosortAdminLogout();
    redirectToAdminLogin();
  });
  document.getElementById("btnAdminLoginAgain")?.addEventListener("click", () => {
    if (typeof window.ecosortAdminLogout === "function") window.ecosortAdminLogout();
    redirectToAdminLogin();
  });

  document.getElementById("btnReload")?.addEventListener("click", loadList);
  document.getElementById("rejectCancel")?.addEventListener("click", closeRejectModal);
  document.getElementById("rejectConfirm")?.addEventListener("click", () => void confirmReject());
  document.getElementById("rejectModal")?.addEventListener("click", (e) => {
    if (e.target.id === "rejectModal") closeRejectModal();
  });

  loadList();
});
