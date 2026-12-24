/** Admin – Quản lý người thu gom & yêu cầu hủy tư cách */

let currentTab = "collectors";
let collectorPage = 0;
const LIMIT = 20;
let searchQuery = "";

const VIOLATION_OPTIONS = [
  "Từ chối đơn không lý do",
  "Không đến đúng hẹn nhiều lần",
  "Hành vi không đúng mực với người dùng",
  "Gian lận điểm/thanh toán",
  "Không hoàn thành đơn đã nhận",
  "Vi phạm điều khoản sử dụng",
  "Phản ánh tiêu cực từ nhiều người dùng",
  "Cung cấp thông tin giả",
];

function esc(text) {
  if (text == null) return "";
  const d = document.createElement("div");
  d.textContent = String(text);
  return d.innerHTML;
}
function fmt(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("vi-VN");
}
function initials(name) {
  if (!name) return "?";
  const parts = String(name).trim().split(" ");
  return (parts.length >= 2 ? parts[0][0] + parts[parts.length - 1][0] : name.slice(0, 2)).toUpperCase();
}
function redirectLogin() {
  window.location.replace("portal.html?next=collectors.html");
}

function revokeStatusLabel(r) {
  if (r.status === "revoked_by_admin") return "⚠ Đã tước tư cách thu gom";
  if (r.status === "approved") return "✓ Đã duyệt";
  if (r.status === "rejected") return "✗ Từ chối";
  return "⏳ Chờ duyệt";
}
function revokeStatusClass(status) {
  if (status === "revoked_by_admin") return "rs-revoked-admin";
  return `rs-${status || "pending"}`;
}
function canReviewRevokeRequest(r) {
  if (typeof r.canReview === "boolean") return r.canReview;
  return r.status === "pending";
}

/* ── TABS ─────────────────────────────────────────────── */
function switchTab(tab) {
  currentTab = tab;
  document.getElementById("panelCollectors").style.display = tab === "collectors" ? "" : "none";
  document.getElementById("panelRevokeRequests").style.display = tab === "revoke-requests" ? "" : "none";
  document.querySelectorAll(".tab-btn").forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
  if (tab === "collectors") loadCollectors();
  else loadRevokeRequests();
}

/* ── COLLECTORS LIST ───────────────────────────────────── */
async function loadCollectors() {
  const tbody = document.getElementById("collectorBody");
  tbody.innerHTML = `<tr><td colspan="8" class="text-center">Đang tải...</td></tr>`;
  try {
    const params = `limit=${LIMIT}&offset=${collectorPage * LIMIT}&search=${encodeURIComponent(searchQuery)}`;
    const data = await API.ADMIN_REVOKE.LIST_COLLECTORS(params);
    const items = data.items || [];
    if (!items.length) {
      tbody.innerHTML = `<tr><td colspan="8" class="text-center muted">Không có collector nào.</td></tr>`;
      renderPager(0);
      return;
    }
    tbody.innerHTML = items.map((c) => `
      <tr>
        <td>
          <div class="flex-center">
            <div class="avatar-circle">${esc(initials(c.full_name))}</div>
            <div>
              <div style="font-weight:600;color:#0f172a">${esc(c.full_name || "—")}</div>
              <div class="muted">#${esc(String(c.id).slice(0,8))}…</div>
            </div>
          </div>
        </td>
        <td>
          <div>${esc(c.email || "—")}</div>
          <div class="muted">${esc(c.phone || "—")}</div>
        </td>
        <td>
          <div>${esc(c.district || "—")}</div>
          <div class="muted" style="font-size:11px">${esc(c.service_area ? c.service_area.slice(0, 60) + (c.service_area.length > 60 ? "…" : "") : "—")}</div>
        </td>
        <td style="text-align:center">
          <strong>${esc(String(c.total_completed || 0))}</strong>
          <div class="muted">/ ${esc(String(c.total_collected || 0))}</div>
        </td>
        <td>${esc(ratingLabel(c))}</td>
        <td>${fmt(c.created_at)}</td>
        <td>
          <div class="muted">Từ: ${fmt(c.subscription_starts_at)}</div>
          <div class="muted">Đến: ${fmt(c.subscription_ends_at)}</div>
          <div class="muted">${esc(subscriptionStatusLabel(c.subscription_status))}</div>
        </td>
        <td class="action-col">
          <button class="btn-sm btn-blue-sm btn-view-collector" data-id="${esc(String(c.id))}" title="Xem chi tiết">
            <i class="fa-solid fa-eye"></i> Chi tiết
          </button>
          ${c.subscription_starts_at && c.subscription_ends_at ? `
          <button class="btn-sm btn-green-sm btn-edit-collector-subscription" data-id="${esc(String(c.id))}" title="Chỉnh sửa thời hạn gói">
            <i class="fa-solid fa-calendar-days"></i> Sửa thời hạn
          </button>` : ""}
          <button class="btn-sm btn-red-sm btn-revoke-collector" data-id="${esc(String(c.id))}" data-name="${esc(c.full_name || '')}" title="Thu hồi tư cách">
            <i class="fa-solid fa-user-minus"></i> Tước tư cách
          </button>
        </td>
      </tr>
    `).join("");
    tbody.querySelectorAll(".btn-view-collector").forEach((b) => {
      b.addEventListener("click", () =>
        openCollectorDetail(
          b.dataset.id,
          false,
          false,
          items.find((item) => String(item.id) === b.dataset.id),
        ),
      );
    });
    tbody.querySelectorAll(".btn-edit-collector-subscription").forEach((b) => {
      b.addEventListener("click", () =>
        openCollectorDetail(
          b.dataset.id,
          false,
          true,
          items.find((item) => String(item.id) === b.dataset.id),
        ),
      );
    });
    tbody.querySelectorAll(".btn-revoke-collector").forEach((b) => {
      b.addEventListener("click", () =>
        openCollectorDetail(
          b.dataset.id,
          true,
          false,
          items.find((item) => String(item.id) === b.dataset.id),
        ),
      );
    });
    renderPager(data.total);
  } catch (err) {
    if (err.status === 401 || err.status === 403) return redirectLogin();
    tbody.innerHTML = `<tr><td colspan="8" style="color:#b91c1c;" class="text-center">${esc(err.message)}</td></tr>`;
  }
}

function renderPager(total) {
  const pager = document.getElementById("collectorPager");
  const pages = Math.ceil(total / LIMIT);
  if (pages <= 1) { pager.innerHTML = ""; return; }
  let html = `<span class="muted">Trang ${collectorPage + 1}/${pages} (${total} người)</span>`;
  if (collectorPage > 0) html += `<button class="btn-sm btn-blue-sm" id="pgPrev">← Trước</button>`;
  if (collectorPage < pages - 1) html += `<button class="btn-sm btn-blue-sm" id="pgNext">Sau →</button>`;
  pager.innerHTML = html;
  document.getElementById("pgPrev")?.addEventListener("click", () => { collectorPage--; loadCollectors(); });
  document.getElementById("pgNext")?.addEventListener("click", () => { collectorPage++; loadCollectors(); });
}

/* ── COLLECTOR DETAIL ──────────────────────────────────── */
async function openCollectorDetail(
  userId,
  openRevokeForm = false,
  openSubscriptionEditor = false,
  knownCollector = null,
) {
  document.getElementById("drawerMask").classList.add("visible");
  const content = document.getElementById("drawerContent");
  content.innerHTML = "<p>Đang tải...</p>";
  try {
    let c = knownCollector;
    if (!c) {
      const all = await API.ADMIN_REVOKE.LIST_COLLECTORS(`limit=200&offset=0`);
      c = (all.items || []).find((x) => String(x.id) === String(userId));
    }
    if (!c) { content.innerHTML = "<p>Không tìm thấy.</p>"; return; }

    let subscriptionInfo = null;
    try {
      subscriptionInfo = await API.ADMIN_REVOKE.GET_COLLECTOR_SUBSCRIPTION(userId);
    } catch (subscriptionError) {
      subscriptionInfo = { error: subscriptionError.message };
    }
    renderCollectorDrawer(c, openRevokeForm, subscriptionInfo, openSubscriptionEditor);

    let ratings = { average: c.rating_average, count: c.rating_count, items: [] };
    try {
      const ratingData = await API.ADMIN_REVOKE.RATINGS(userId);
      ratings = {
        average: ratingData.average,
        count: ratingData.count,
        items: ratingData.items || [],
      };
    } catch {
      /* bảng đánh giá chưa có thì vẫn mở được hồ sơ */
    }
    renderCollectorDrawer(
      c,
      openRevokeForm,
      subscriptionInfo,
      openSubscriptionEditor,
      ratings,
    );

  } catch (err) {
    content.innerHTML = `<p style="color:#dc2626">${esc(err.message)}</p>`;
  }
}


function subscriptionStatusLabel(status) {
  const labels = {
    TRIAL: "Đang dùng thử",
    ACTIVE: "Đang hoạt động",
    EXPIRED: "Hết hạn",
    CANCELLED: "Đã hủy",
  };
  return labels[status] || "Chưa kích hoạt gói";
}

function toDateTimeInput(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}

function subscriptionSection(c, info, openEditor = false) {
  const subscription = info?.subscription;
  if (!subscription) {
    return `
      <div class="section-title"><i class="fa-solid fa-calendar-days"></i> Thời hạn gói</div>
      <p class="muted">${esc(info?.error || "Collector chưa có gói dịch vụ được kích hoạt.")}</p>
    `;
  }
  const adjustments = info.adjustments || [];
  const history = adjustments.length
    ? adjustments.map((item) => `
        <div class="subscription-history-item">
          <strong>${esc(fmt(item.adjustedAt))} · ${esc(item.adjustedBy)}</strong>
          <div class="muted">Bắt đầu: ${esc(fmt(item.oldStartsAt))} → ${esc(fmt(item.newStartsAt))}</div>
          <div class="muted">Kết thúc: ${esc(fmt(item.oldEndsAt))} → ${esc(fmt(item.newEndsAt))}</div>
          <div class="muted">Lý do: ${esc(item.reason)}</div>
        </div>
      `).join("")
    : `<p class="muted">Chưa có lịch sử điều chỉnh.</p>`;
  return `
    <div class="section-title"><i class="fa-solid fa-calendar-days"></i> Thời hạn gói dịch vụ</div>
    <div class="info-grid">
      <div class="info-cell"><div class="lbl">Gói</div><div class="val">Người thu gom</div></div>
      <div class="info-cell"><div class="lbl">Trạng thái</div><div class="val">${esc(subscriptionStatusLabel(subscription.status))}</div></div>
      <div class="info-cell"><div class="lbl">Ngày bắt đầu</div><div class="val">${esc(fmt(subscription.startsAt))}</div></div>
      <div class="info-cell"><div class="lbl">Ngày kết thúc</div><div class="val">${esc(fmt(subscription.endsAt))}</div></div>
    </div>
    <button class="btn-sm btn-blue-sm" id="btnEditSubscriptionDates" type="button" style="margin-top:12px">
      <i class="fa-solid fa-pen-to-square"></i> Chỉnh sửa thời hạn gói
    </button>
    <div class="subscription-edit" id="subscriptionDateEditor" style="display:${openEditor ? "block" : "none"}">
      <strong>Điều chỉnh thời hạn gói</strong>
      <p class="muted">Dùng khi cần hỗ trợ đặc biệt. Lý do bắt buộc và mọi lần thay đổi đều được lưu vào lịch sử.</p>
      <label for="subscriptionStartsAt">Ngày bắt đầu *</label>
      <input id="subscriptionStartsAt" type="datetime-local" value="${esc(toDateTimeInput(subscription.startsAt))}">
      <label for="subscriptionEndsAt">Ngày kết thúc *</label>
      <input id="subscriptionEndsAt" type="datetime-local" value="${esc(toDateTimeInput(subscription.endsAt))}">
      <label for="subscriptionAdjustmentReason">Lý do điều chỉnh *</label>
      <textarea id="subscriptionAdjustmentReason" rows="3" maxlength="1000" placeholder="Nhập lý do cần điều chỉnh"></textarea>
      <button class="btn-sm btn-green-sm" id="btnSaveSubscriptionDates" type="button" data-user-id="${esc(String(c.id))}">
        Lưu thời hạn
      </button>
    </div>
    <details class="subscription-history">
      <summary>Lịch sử điều chỉnh (${adjustments.length})</summary>
      ${history}
    </details>
  `;
}

function ratingLabel(c) {
  const count = Number(c?.rating_count || c?.count || 0);
  if (!count) return "Chưa có";
  const average = Number(c?.rating_average ?? c?.average);
  const shown = Number.isFinite(average) ? average.toFixed(1).replace(".", ",") : "—";
  return `${shown} · ${count} lượt`;
}

function renderCollectorDrawer(
  c,
  openRevokeForm,
  subscriptionInfo,
  openSubscriptionEditor = false,
  ratings = null,
) {
  const ratingView = ratings || {
    average: c.rating_average,
    count: c.rating_count,
    items: [],
  };

  const content = document.getElementById("drawerContent");
  const appInfo = c.vehicle_type ? `
    <div class="info-cell"><div class="lbl">Phương tiện</div><div class="val">${esc(c.vehicle_type)}</div></div>
    <div class="info-cell"><div class="lbl">Khu vực phục vụ</div><div class="val">${esc(c.service_area || "—")}${serviceAreaButton(c)}</div></div>
    <div class="info-cell"><div class="lbl">Đơn đã nhận</div><div class="val">${esc(String(c.total_collected || 0))}</div></div>
    <div class="info-cell"><div class="lbl">Đơn hoàn tất</div><div class="val">${esc(String(c.total_completed || 0))}</div></div>
    <div class="info-cell"><div class="lbl">Ngày đăng ký</div><div class="val">${fmt(c.app_created_at)}</div></div>
  ` : "<p class='muted'>Chưa có thông tin đăng ký.</p>";

  const violationChips = VIOLATION_OPTIONS.map((v, i) =>
    `<span class="vio-chip" data-vio="${esc(v)}" id="vio${i}">${esc(v)}</span>`
  ).join("");

  content.innerHTML = `
    <h2>${esc(c.full_name || "Người thu gom")}</h2>
    <span class="badge-active">● Đang active</span>

    <div class="section-title"><i class="fa-solid fa-user"></i> Thông tin cá nhân</div>
    <div class="info-grid">
      <div class="info-cell"><div class="lbl">Họ tên</div><div class="val">${esc(c.full_name || "—")}</div></div>
      <div class="info-cell"><div class="lbl">Email</div><div class="val">${esc(c.email || "—")}</div></div>
      <div class="info-cell"><div class="lbl">Số điện thoại</div><div class="val">${esc(c.phone || "—")}</div></div>
      <div class="info-cell"><div class="lbl">Quận/Huyện</div><div class="val">${esc(c.district || "—")}</div></div>
      <div class="info-cell"><div class="lbl">Địa chỉ</div><div class="val">${esc(c.address || "—")}</div></div>
      <div class="info-cell"><div class="lbl">Tham gia từ</div><div class="val">${fmt(c.created_at)}</div></div>
    </div>

    <div class="section-title"><i class="fa-solid fa-truck"></i> Thông tin thu gom</div>
    <div class="info-grid">${appInfo}</div>


    ${subscriptionSection(c, subscriptionInfo, openSubscriptionEditor)}

    <div class="section-title"><i class="fa-solid fa-star"></i> Đánh giá dịch vụ</div>
    <div class="info-grid">
      <div class="info-cell"><div class="lbl">Điểm trung bình</div><div class="val">${esc(ratingLabel(ratingView))}</div></div>
    </div>
    ${(ratingView.items || []).length ? (ratingView.items || []).map((item) => `
      <div class="info-cell" style="margin-top:8px;">
        <div class="lbl">${esc(item.residentName || "Người dân")} · đơn ${esc(item.orderCode || "")} · ${esc(String(item.stars || 0))} sao</div>
        <div class="val">${esc(item.comment || "Không viết nhận xét")}</div>
      </div>
    `).join("") : `<p class="muted">Chưa có đánh giá nào.</p>`}


    <div class="section-title" style="margin-top:20px;"><i class="fa-solid fa-user-minus"></i> Thu hồi tư cách</div>
    <button class="btn-sm btn-red-sm" id="btnToggleRevokeForm" style="margin-bottom:8px;">
      <i class="fa-solid fa-triangle-exclamation"></i> Mở form thu hồi tư cách
    </button>

    <div class="revoke-form ${openRevokeForm ? "visible" : ""}" id="revokeFormBlock">
      <label>Vi phạm liên quan (có thể chọn nhiều):</label>
      <div class="violation-list" id="violationChips">${violationChips}</div>

      <label style="margin-top:10px;">Lý do thu hồi tư cách *<br>
        <span style="font-weight:400;color:#92400E;font-size:11px">Chọn lý do gợi ý để điền sẵn, hoặc tự nhập. Tối thiểu 20 ký tự. Lý do sẽ gửi đến collector.</span>
      </label>
      <textarea id="revokeReasonInput" rows="5" placeholder="VD: Trong 30 ngày qua, tài khoản của bạn đã nhận nhiều phản ánh tiêu cực về việc từ chối đơn không lý do và không đến đúng hẹn, gây ảnh hưởng đến trải nghiệm người dùng…"></textarea>

      <div style="display:flex;gap:10px;margin-top:12px;">
        <button class="btn-sm" style="background:#f1f5f9;border:1px solid #cbd5e1;color:#475569;" id="btnCancelRevoke">Hủy</button>
        <button class="btn-sm" style="background:#DC2626;color:#fff;" id="btnConfirmRevoke" data-uid="${esc(String(c.id))}">
          <i class="fa-solid fa-gavel"></i> Xác nhận thu hồi
        </button>
      </div>
    </div>
  `;

  // Violation chips toggle
  content.querySelectorAll(".vio-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      chip.classList.toggle("selected");
      syncRevokeReasonFromChips();
    });
  });
  document.getElementById("btnToggleRevokeForm").addEventListener("click", () => {
    const form = document.getElementById("revokeFormBlock");
    form.classList.toggle("visible");
  });
  document.getElementById("btnCancelRevoke").addEventListener("click", () => {
    document.getElementById("revokeFormBlock").classList.remove("visible");
  });
  document.getElementById("btnConfirmRevoke").addEventListener("click", () =>
    confirmDirectRevoke(c.id),
  );
  document.getElementById("btnEditSubscriptionDates")?.addEventListener("click", () => {
    const editor = document.getElementById("subscriptionDateEditor");
    editor.style.display = editor.style.display === "none" ? "block" : "none";
  });
  document.getElementById("btnSaveSubscriptionDates")?.addEventListener("click", () =>
    saveSubscriptionDates(c.id),
  );
  document.getElementById("btnViewServiceArea")?.addEventListener("click", () =>
    openStoredServiceArea(c),
  );
}

async function saveSubscriptionDates(userId) {
  const startsAt = document.getElementById("subscriptionStartsAt")?.value;
  const endsAt = document.getElementById("subscriptionEndsAt")?.value;
  const reason = document.getElementById("subscriptionAdjustmentReason")?.value.trim();
  if (!startsAt || !endsAt || !reason) {
    alert("Vui lòng nhập ngày bắt đầu, ngày kết thúc và lý do điều chỉnh.");
    return;
  }
  const startDate = new Date(startsAt);
  const endDate = new Date(endsAt);
  if (
    Number.isNaN(startDate.getTime()) ||
    Number.isNaN(endDate.getTime()) ||
    endDate <= startDate
  ) {
    alert("Ngày kết thúc phải sau ngày bắt đầu.");
    return;
  }
  const button = document.getElementById("btnSaveSubscriptionDates");
  button.disabled = true;
  try {
    await API.ADMIN_REVOKE.ADJUST_COLLECTOR_SUBSCRIPTION(userId, {
      startsAt: startDate.toISOString(),
      endsAt: endDate.toISOString(),
      reason,
    });
    alert("Đã cập nhật thời hạn và lưu lịch sử điều chỉnh.");
    openCollectorDetail(userId);
  } catch (error) {
    alert(error.message || "Không thể điều chỉnh thời hạn gói.");
  } finally {
    button.disabled = false;
  }
}

function syncRevokeReasonFromChips() {
  const textarea = document.getElementById("revokeReasonInput");
  if (!textarea) return;
  const known = new Set(VIOLATION_OPTIONS);
  const selected = [];
  document.querySelectorAll("#violationChips .vio-chip.selected").forEach((chip) => {
    if (chip.dataset.vio) selected.push(chip.dataset.vio);
  });
  const extras = textarea.value
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => {
      const text = line.replace(/^[•\-]\s*/, "");
      return text && !known.has(text);
    });
  textarea.value = [...selected.map((reason) => `• ${reason}`), ...extras].join("\n");
}

function serviceAreaButton(row) {
  const lat = Number(row.service_lat);
  const lng = Number(row.service_lng);
  const diameter = Number(row.service_diameter_km);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || !(diameter > 0)) return "";
  return `<div><button type="button" class="btn-sm btn-blue-sm" id="btnViewServiceArea" style="margin-top:8px">Xem phạm vi trên bản đồ</button></div>`;
}

function openStoredServiceArea(row) {
  if (typeof window.ecosortOpenServiceArea !== "function") return;
  window.ecosortOpenServiceArea({
    latitude: row.service_lat,
    longitude: row.service_lng,
    diameterKm: row.service_diameter_km,
    description: row.service_area || "",
  });
}

async function confirmDirectRevoke(userId) {
  const reason = (document.getElementById("revokeReasonInput")?.value || "").trim();
  if (!reason || reason.length < 20) {
    alert("Lý do thu hồi phải có ít nhất 20 ký tự.");
    return;
  }
  const violations = [];
  document.querySelectorAll(".vio-chip.selected").forEach((c) => violations.push(c.dataset.vio));

  if (!confirm(`Xác nhận thu hồi tư cách thu gom?\n\nLý do: ${reason}`)) return;

  try {
    await API.ADMIN_REVOKE.DIRECT_REVOKE(userId, reason, violations);
    alert("Đã thu hồi tư cách. Thông báo đã gửi đến collector.");
    document.getElementById("drawerMask").classList.remove("visible");
    loadCollectors();
    loadRevokeRequests();
  } catch (e) {
    alert(e.message || "Lỗi thu hồi");
  }
}

/* ── REVOKE REQUESTS LIST ──────────────────────────────── */
async function loadRevokeRequests() {
  const tbody = document.getElementById("revokeBody");
  tbody.innerHTML = `<tr><td colspan="5" class="text-center">Đang tải...</td></tr>`;
  try {
    const data = await API.ADMIN_REVOKE.LIST_REQUESTS();
    const items = data.items || [];
    const badge = document.getElementById("badgePending");
    const pendingCount = data.pendingActionable ?? items.filter((r) => canReviewRevokeRequest(r)).length;
    if (pendingCount > 0) { badge.style.display = ""; badge.textContent = pendingCount; }
    else badge.style.display = "none";

    if (!items.length) {
      tbody.innerHTML = `<tr><td colspan="5" class="text-center muted">Không có yêu cầu hủy tư cách.</td></tr>`;
      return;
    }
    tbody.innerHTML = items.map((r) => `
      <tr>
        <td>
          <div style="font-weight:600">${esc(r.full_name || "—")}</div>
          <div class="muted">${esc(r.email || "—")} · ${esc(r.phone || "—")}</div>
        </td>
        <td style="max-width:220px;"><div style="white-space:pre-wrap;font-size:12px;line-height:1.5">${esc((r.reason || "").slice(0, 120))}${(r.reason || "").length > 120 ? "…" : ""}</div></td>
        <td><span class="revoke-status ${revokeStatusClass(r.status)}">${esc(revokeStatusLabel(r))}</span></td>
        <td>${fmt(r.created_at)}</td>
        <td class="action-col">
          <button class="btn-sm btn-blue-sm btn-view-revoke" data-id="${r.id}"><i class="fa-solid fa-eye"></i> Chi tiết</button>
          ${canReviewRevokeRequest(r) ? `
            <button class="btn-sm btn-green-sm btn-approve-revoke" data-id="${r.id}"><i class="fa-solid fa-check"></i> Duyệt</button>
            <button class="btn-sm btn-red-sm btn-reject-revoke" data-id="${r.id}"><i class="fa-solid fa-xmark"></i> Từ chối</button>
          ` : ""}
        </td>
      </tr>
    `).join("");
    tbody.querySelectorAll(".btn-view-revoke").forEach((b) =>
      b.addEventListener("click", () => openRevokeDetail(Number(b.dataset.id))),
    );
    tbody.querySelectorAll(".btn-approve-revoke").forEach((b) =>
      b.addEventListener("click", () => approveRevoke(Number(b.dataset.id))),
    );
    tbody.querySelectorAll(".btn-reject-revoke").forEach((b) =>
      b.addEventListener("click", () => openRejectRevokePrompt(Number(b.dataset.id))),
    );
  } catch (err) {
    if (err.status === 401 || err.status === 403) return redirectLogin();
    tbody.innerHTML = `<tr><td colspan="5" style="color:#b91c1c;" class="text-center">${esc(err.message)}</td></tr>`;
  }
}

async function openRevokeDetail(id) {
  document.getElementById("revokeDrawerMask").classList.add("visible");
  const content = document.getElementById("revokeDrawerContent");
  content.innerHTML = "<p>Đang tải...</p>";
  try {
    const res = await API.ADMIN_REVOKE.GET_DETAIL(id);
    const r = res.data;
    const statusLabel =
      r.status === "approved"
        ? "Đã chấp thuận"
        : r.status === "rejected"
          ? "Bị từ chối"
          : r.status === "revoked_by_admin"
            ? "Đã tước tư cách thu gom"
            : "Chờ duyệt";
    const statusCls =
      r.status === "approved"
        ? "badge-active"
        : r.status === "rejected"
          ? "badge-rejected"
          : r.status === "revoked_by_admin"
            ? "badge-revoked-admin"
            : "badge-pending";
    const reviewable = canReviewRevokeRequest(r);
    content.innerHTML = `
      <h2>Yêu cầu hủy tư cách #${r.id}</h2>
      <span class="${statusCls}">${esc(statusLabel)}</span>

      <div class="section-title">Người gửi</div>
      <div class="info-grid">
        <div class="info-cell"><div class="lbl">Họ tên</div><div class="val">${esc(r.full_name)}</div></div>
        <div class="info-cell"><div class="lbl">Email</div><div class="val">${esc(r.email)}</div></div>
        <div class="info-cell"><div class="lbl">SĐT</div><div class="val">${esc(r.phone || "—")}</div></div>
        <div class="info-cell"><div class="lbl">Khu vực</div><div class="val">${esc(r.district || "—")}</div></div>
      </div>

      <div class="section-title">Nội dung đơn</div>
      <div class="info-grid" style="grid-template-columns:1fr;">
        <div class="info-cell"><div class="lbl">Lý do hủy</div><div class="val" style="white-space:pre-wrap">${esc(r.reason)}</div></div>
        ${r.contact_note ? `<div class="info-cell"><div class="lbl">Liên hệ bổ sung</div><div class="val">${esc(r.contact_note)}</div></div>` : ""}
        ${r.additional_info ? `<div class="info-cell"><div class="lbl">Thông tin thêm</div><div class="val" style="white-space:pre-wrap">${esc(r.additional_info)}</div></div>` : ""}
        <div class="info-cell"><div class="lbl">Xác nhận không còn đơn dở</div><div class="val">${r.pending_orders_confirm ? "✓ Đã xác nhận" : "Chưa xác nhận"}</div></div>
        <div class="info-cell"><div class="lbl">Gửi lúc</div><div class="val">${fmt(r.created_at)}</div></div>
      </div>

      ${r.vehicle_type ? `
        <div class="section-title">Thông tin thu gom</div>
        <div class="info-grid">
          <div class="info-cell"><div class="lbl">Phương tiện</div><div class="val">${esc(r.vehicle_type)}</div></div>
          <div class="info-cell"><div class="lbl">Khu vực</div><div class="val">${esc(r.service_area || "—")}</div></div>
        </div>
      ` : ""}

      ${r.admin_note ? `
        <div class="section-title">${r.status === "rejected" ? "Ghi chú admin" : "Ghi chú xử lý"}</div>
        <div class="info-grid" style="grid-template-columns:1fr;">
          <div class="info-cell" style="background:${r.status === "rejected" ? "#FFF5F5" : "#EEF2FF"};border:1px solid ${r.status === "rejected" ? "#FCA5A5" : "#C7D2FE"};">
            <div class="lbl" style="color:${r.status === "rejected" ? "#DC2626" : "#3730A3"}">${r.status === "rejected" ? "Lý do từ chối" : "Ghi chú"}</div>
            <div class="val" style="white-space:pre-wrap;color:${r.status === "rejected" ? "#7F1D1D" : "#312E81"}">${esc(r.admin_note)}</div>
          </div>
        </div>
      ` : ""}

      ${r.status === "revoked_by_admin" ? `
        <div style="margin-top:14px;padding:12px 14px;background:#EEF2FF;border:1px solid #C7D2FE;border-radius:10px;color:#3730A3;font-size:13px;line-height:1.5;">
          <i class="fa-solid fa-circle-info"></i>
          Admin đã tước tư cách thu gom trực tiếp. Đơn yêu cầu hủy tư cách này không thể duyệt hoặc từ chối thêm.
        </div>
      ` : ""}

      ${reviewable ? `
        <div style="display:flex;gap:10px;margin-top:18px;">
          <button class="btn-sm btn-green-sm" id="btnDrwApprove" data-id="${r.id}"><i class="fa-solid fa-check"></i> Chấp thuận yêu cầu</button>
          <button class="btn-sm btn-red-sm" id="btnDrwReject" data-id="${r.id}"><i class="fa-solid fa-xmark"></i> Từ chối</button>
        </div>
      ` : ""}
    `;
    document.getElementById("btnDrwApprove")?.addEventListener("click", () => approveRevoke(r.id));
    document.getElementById("btnDrwReject")?.addEventListener("click", () => openRejectRevokePrompt(r.id));
  } catch (err) {
    content.innerHTML = `<p style="color:#dc2626">${esc(err.message)}</p>`;
  }
}

async function approveRevoke(id) {
  if (!confirm(`Chấp thuận yêu cầu #${id}?\nTài khoản collector sẽ trở về người dùng thông thường.`)) return;
  try {
    await API.ADMIN_REVOKE.APPROVE(id);
    alert("Đã chấp thuận. Tài khoản đã được chuyển về người dùng.");
    document.getElementById("revokeDrawerMask").classList.remove("visible");
    loadRevokeRequests();
  } catch (e) { alert(e.message || "Lỗi"); }
}

async function openRejectRevokePrompt(id) {
  const note = prompt(`Từ chối yêu cầu #${id}\n\nNhập lý do từ chối (tối thiểu 10 ký tự):`);
  if (note == null) return;
  if (!note.trim() || note.trim().length < 10) { alert("Lý do tối thiểu 10 ký tự."); return; }
  try {
    await API.ADMIN_REVOKE.REJECT(id, note.trim());
    alert("Đã từ chối yêu cầu. Thông báo gửi đến collector.");
    document.getElementById("revokeDrawerMask").classList.remove("visible");
    loadRevokeRequests();
  } catch (e) { alert(e.message || "Lỗi"); }
}

/* ── INIT ─────────────────────────────────────────────── */
document.addEventListener("DOMContentLoaded", () => {
  if (!window.ecosortAdminGetJwt?.()) return redirectLogin();

  document.getElementById("tabCollectors").addEventListener("click", () => switchTab("collectors"));
  document.getElementById("tabRevokeRequests").addEventListener("click", () => switchTab("revoke-requests"));
  document.getElementById("btnReload").addEventListener("click", () => { if (currentTab === "collectors") loadCollectors(); else loadRevokeRequests(); });
  document.getElementById("btnSearch").addEventListener("click", () => { searchQuery = document.getElementById("searchInput").value.trim(); collectorPage = 0; loadCollectors(); });
  document.getElementById("searchInput").addEventListener("keydown", (e) => { if (e.key === "Enter") { searchQuery = e.target.value.trim(); collectorPage = 0; loadCollectors(); } });

  document.getElementById("drawerMask").addEventListener("click", (e) => { if (e.target.id === "drawerMask") document.getElementById("drawerMask").classList.remove("visible"); });
  document.getElementById("drawerClose").addEventListener("click", () => document.getElementById("drawerMask").classList.remove("visible"));
  document.getElementById("revokeDrawerMask").addEventListener("click", (e) => { if (e.target.id === "revokeDrawerMask") document.getElementById("revokeDrawerMask").classList.remove("visible"); });
  document.getElementById("revokeDrawerClose").addEventListener("click", () => document.getElementById("revokeDrawerMask").classList.remove("visible"));

  loadCollectors();
  // Pre-load pending count
  API.ADMIN_REVOKE.LIST_REQUESTS().then((d) => {
    const badge = document.getElementById("badgePending");
    const pendingCount = d.pendingActionable ?? (d.items || []).filter((r) => canReviewRevokeRequest(r)).length;
    if (pendingCount > 0) { badge.style.display = ""; badge.textContent = pendingCount; }
  }).catch(() => {});
});
