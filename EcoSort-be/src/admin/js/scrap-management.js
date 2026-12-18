let scrapMaterials = [];
let scrapCategories = [];
let activeScope = "ai";
let editingMaterialId = null;
let editingMaterialIsAi = false;

const $ = (id) => document.getElementById(id);

document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll(".scrap-tab").forEach((tab) => {
    tab.addEventListener("click", () =>
      switchMaterialScope(tab.dataset.scope, true),
    );
  });
  $("materialSearch").addEventListener("input", renderMaterialTable);
  $("categoryFilter").addEventListener("change", renderMaterialTable);
  $("statusFilter").addEventListener("change", renderMaterialTable);
  $("sourceFilter").addEventListener("change", renderMaterialTable);
  $("refreshMaterials").addEventListener("click", loadMaterials);
  $("addMaterialBtn").addEventListener("click", openCreateDrawer);
  $("closeDrawerBtn").addEventListener("click", closeDrawer);
  $("cancelDrawerBtn").addEventListener("click", closeDrawer);
  $("materialDrawerBackdrop").addEventListener("click", closeDrawer);
  $("materialForm").addEventListener("submit", saveMaterial);
  $("materialAiSupported").addEventListener("change", syncAiFields);
  loadCategories().then(loadMaterials);
});

function switchMaterialScope(scope, updateUrl = false) {
  activeScope = scope === "all" ? "all" : "ai";
  if (updateUrl) {
    const nextUrl = new URL(window.location.href);
    nextUrl.searchParams.set("scope", activeScope);
    window.history.replaceState({}, "", nextUrl);
    document
      .querySelectorAll("[data-scrap-scope]")
      .forEach((anchor) =>
        anchor.classList.toggle(
          "active",
          anchor.dataset.scrapScope === activeScope,
        ),
      );
  }
  document.querySelectorAll(".scrap-tab").forEach((tab) => {
    tab.classList.toggle("active", tab.dataset.scope === activeScope);
  });
  const isAi = activeScope === "ai";
  $("statusFilter").hidden = isAi;
  $("pageTitle").textContent = isAi
    ? "Quản lý giá các vật liệu có hỗ trợ AI nhận diện  "
    : "Quản lý giá danh mục phế liệu";
  $("pageDescription").textContent = isAi
    ? "Danh sách vật liệu ứng dụng đang hỗ trợ nhận diện qua AI. Quản lý giá và các thông tin liên quan."
    : "Quản lý toàn bộ vật liệu phế liệu trong hệ thống, bao gồm vật liệu hỗ trợ AI và vật liệu được thêm thủ công.";
  $("materialSearch").placeholder = isAi
    ? "Tìm theo tên vật liệu, nhãn AI..."
    : "Tìm theo tên vật liệu hoặc mô tả...";
  $("addMaterialBtn").querySelector("span").textContent = isAi
    ? "Thêm vật liệu"
    : "Thêm phế liệu";
  $("sourceFilter").hidden = isAi;
  renderMaterialTableHead();
  renderMaterialTable();
  if (isAi) $("materialAiSupported").checked = true;
}

async function loadCategories() {
  try {
    const response = await API.SCRAP_MATERIALS.CATEGORIES();
    if (!response?.success || !Array.isArray(response.data))
      throw new Error(response?.message || "Không thể tải danh mục.");
    scrapCategories = response.data;
    const options =
      '<option value="">Tất cả danh mục</option>' +
      scrapCategories
        .map(
          (category) =>
            `<option value="${Number(category.id)}">${escapeHtml(category.name)}</option>`,
        )
        .join("");
    $("categoryFilter").innerHTML = options;
    $("materialCategory").innerHTML =
      '<option value="">Chưa phân loại</option>' +
      scrapCategories
        .map(
          (category) =>
            `<option value="${Number(category.id)}">${escapeHtml(category.name)}</option>`,
        )
        .join("");
  } catch (error) {
    showToast(error.message || "Không thể tải danh mục.", true);
  }
}

async function loadMaterials() {
  $("materialTableBody").innerHTML =
    '<tr><td class="empty-state" colspan="9">Đang tải dữ liệu...</td></tr>';
  try {
    const [allResponse, aiResponse] = await Promise.all([
      API.SCRAP_MATERIALS.LIST("all"),
      API.SCRAP_MATERIALS.LIST("ai"),
    ]);
    if (!allResponse?.success || !Array.isArray(allResponse.data))
      throw new Error(
        allResponse?.message || "Không thể tải danh mục phế liệu.",
      );
    if (!aiResponse?.success || !Array.isArray(aiResponse.data))
      throw new Error(
        aiResponse?.message || "Không thể tải danh sách vật liệu AI.",
      );
    scrapMaterials = allResponse.data;
    $("allCount").textContent = scrapMaterials.length;
    $("aiCount").textContent = aiResponse.data.length;
    renderMaterialTable();
  } catch (error) {
    console.error("LOAD SCRAP MATERIALS ERROR:", error);
    $("materialTableBody").innerHTML =
      `<tr><td class="empty-state" colspan="9">${escapeHtml(error.message || "Không thể tải dữ liệu.")}</td></tr>`;
    $("tableSummary").textContent = "Không tải được dữ liệu";
  }
}

function renderMaterialTableHead() {
  const ai = activeScope === "ai";
  $("materialTableHead").innerHTML = ai
    ? "<th>STT</th><th>HÌNH ẢNH</th><th>TÊN VẬT LIỆU</th><th>DANH MỤC</th><th>NHÃN AI</th><th>GIÁ THAM KHẢO (VNĐ)</th><th>ĐƠN VỊ</th><th>TRẠNG THÁI AI</th><th>THAO TÁC</th>"
    : "<th>STT</th><th>HÌNH ẢNH</th><th>TÊN PHẾ LIỆU</th><th>DANH MỤC</th><th>ĐƠN VỊ</th><th>GIÁ THAM KHẢO (VNĐ)</th><th>HỖ TRỢ NHẬN DIỆN AI</th><th>TRẠNG THÁI</th><th>THAO TÁC</th>";
}

function renderMaterialTable() {
  renderMaterialTableHead();
  const search = $("materialSearch").value.trim().toLocaleLowerCase("vi");
  const categoryId = $("categoryFilter").value;
  const active = $("statusFilter").value;
  const source = $("sourceFilter").value;
  const rows = scrapMaterials.filter((item) => {
    if (activeScope === "ai" && !item.is_ai_supported) return false;
    if (categoryId && String(item.category_id || "") !== categoryId)
      return false;
    if (
      activeScope === "all" &&
      active !== "" &&
      String(Boolean(item.is_active)) !== active
    )
      return false;
    if (activeScope === "all" && source === "ai" && !item.is_ai_supported)
      return false;
    if (activeScope === "all" && source === "manual" && item.is_ai_supported)
      return false;
    const haystack =
      `${item.name || ""} ${item.category_name || ""} ${item.ai_label || ""} ${item.description || ""}`.toLocaleLowerCase(
        "vi",
      );
    return haystack.includes(search);
  });

  if (!rows.length) {
    $("materialTableBody").innerHTML =
      `<tr><td class="empty-state" colspan="9">${search || categoryId || active || source ? "Không tìm thấy vật liệu phù hợp." : "Chưa có dữ liệu. Hãy thêm vật liệu để bắt đầu quản lý."}</td></tr>`;
    $("tableSummary").textContent = "Hiển thị 0 vật liệu";
    return;
  }

  $("materialTableBody").innerHTML = rows
    .map((item, index) => {
      const image = item.display_image_url || item.image_url;
      const imageCell = image
        ? `<img class="material-thumb" src="${escapeAttr(image)}" alt="" loading="lazy" />`
        : '<span class="material-thumb"><i class="fa-solid fa-recycle"></i></span>';
      const price =
        item.min_price == null && item.max_price == null
          ? '<span class="price-muted">Chưa cập nhật</span>'
          : `<span class="price-text">${formatPrice(item.min_price)} – ${formatPrice(item.max_price)}</span>`;
      const category = item.category_name
        ? `<span class="category-pill" style="${categoryColorStyle(item.category_id)}">${escapeHtml(item.category_name)}</span>`
        : '<span class="price-muted">Chưa phân loại</span>';
      const status =
        activeScope === "ai"
          ? '<span class="status-pill">Đang hoạt động AI</span>'
          : item.is_active
            ? '<span class="status-pill">Đang hoạt động</span>'
            : '<span class="status-pill inactive">Đã tạm ngưng</span>';
      const statusAction =
        activeScope === "all"
          ? `<button class="row-action ${item.is_active ? "pause" : "resume"}" type="button" title="${item.is_active ? "Tạm ngưng khỏi danh mục phế liệu" : "Kích hoạt trong danh mục phế liệu"}" aria-label="${item.is_active ? "Tạm ngưng" : "Kích hoạt"} ${escapeAttr(item.name)}" onclick="toggleMaterialStatus(${Number(item.id)})"><i class="fa-solid ${item.is_active ? "fa-pause" : "fa-play"}"></i></button>`
          : "";
      const actions = `<div class="row-actions">${statusAction}<button class="row-action" type="button" title="Chỉnh sửa" onclick="editMaterial(${Number(item.id)})"><i class="fa-solid fa-pen"></i></button><button class="row-action delete" type="button" title="Xóa khỏi danh mục" onclick="deleteMaterial(${Number(item.id)})"><i class="fa-solid fa-trash"></i></button></div>`;
      if (activeScope === "ai") {
        return `<tr><td>${index + 1}</td><td>${imageCell}</td><td><div class="material-name">${escapeHtml(item.name)}</div><div class="material-sub">ID: ${Number(item.id)}</div></td><td>${category}</td><td><span class="ai-label-pill">${escapeHtml(item.ai_label || "Chưa có nhãn")}</span></td><td>${price}</td><td>${escapeHtml(item.unit || "-")}</td><td>${status}</td><td>${actions}</td></tr>`;
      }
      const sourceBadge = item.is_ai_supported
        ? '<span class="source-pill"><i class="fa-solid fa-microchip"></i> Có</span>'
        : '<span class="source-pill no-ai"><i class="fa-solid fa-minus"></i> Không</span>';
      return `<tr><td>${index + 1}</td><td>${imageCell}</td><td><div class="material-name">${escapeHtml(item.name)}</div><div class="material-sub">ID: ${Number(item.id)}</div></td><td>${category}</td><td>${escapeHtml(item.unit || "-")}</td><td>${price}</td><td>${sourceBadge}</td><td>${status}</td><td>${actions}</td></tr>`;
    })
    .join("");
  $("tableSummary").textContent =
    `Hiển thị ${rows.length} / ${scrapMaterials.filter((item) => activeScope !== "ai" || item.is_ai_supported).length} vật liệu`;
}

function openCreateDrawer() {
  editingMaterialId = null;
  editingMaterialIsAi = false;
  $("materialForm").reset();
  $("materialUnit").value = "kg";
  $("materialActive").checked = true;
  $("materialAiSupported").checked = activeScope === "ai";
  $("materialAiSupported").disabled = activeScope === "ai";
  $("drawerTitle").textContent =
    activeScope === "ai" ? "Thêm vật liệu nhận diện AI" : "Thêm phế liệu";
  $("drawerDescription").textContent =
    activeScope === "ai"
      ? "Tạo vật liệu trong danh mục phế liệu và liên kết với nhãn AI mà dịch vụ nhận diện trả về."
      : "Thêm vật liệu phế liệu vào danh mục tổng thể. Có thể bật hỗ trợ AI nếu vật liệu đã có nhãn nhận diện.";
  $("materialFormError").textContent = "";
  syncAiFields();
  openDrawer();
}

function editMaterial(id) {
  const item = scrapMaterials.find((entry) => Number(entry.id) === Number(id));
  if (!item) return;
  editingMaterialId = item.id;
  editingMaterialIsAi = Boolean(item.is_ai_supported);
  $("materialForm").reset();
  $("materialName").value = item.name || "";
  $("materialCategory").value =
    item.category_id == null ? "" : String(item.category_id);
  $("materialAiLabel").value = item.ai_label || "";
  $("materialMinPrice").value = item.min_price ?? "";
  $("materialMaxPrice").value = item.max_price ?? "";
  $("materialUnit").value = item.unit || "kg";
  $("materialDescription").value = item.description || "";
  $("materialActive").checked = Boolean(item.is_active);
  $("materialAiSupported").checked = Boolean(item.is_ai_supported);
  $("materialAiSupported").disabled = Boolean(item.is_ai_supported);
  $("materialImage").value = "";
  $("drawerTitle").textContent = item.is_ai_supported
    ? "Chỉnh sửa vật liệu nhận diện AI"
    : "Chỉnh sửa phế liệu";
  $("drawerDescription").textContent = item.is_ai_supported
    ? "Cập nhật thông tin danh mục và vật liệu liên kết với AI."
    : "Cập nhật thông tin của vật liệu trong danh mục phế liệu.";
  $("materialFormError").textContent = "";
  syncAiFields();
  openDrawer();
}

function syncAiFields() {
  const enabled =
    activeScope === "ai" ||
    $("materialAiSupported").checked ||
    editingMaterialIsAi;
  $("aiLabelField").hidden = !enabled;
  $("materialAiLabel").required = false;
  $("aiSupportRow").hidden = activeScope === "ai";
  if (activeScope === "ai") $("materialAiSupported").checked = true;
}

function openDrawer() {
  $("materialDrawer").classList.add("open");
  $("materialDrawer").setAttribute("aria-hidden", "false");
  $("materialDrawerBackdrop").classList.add("open");
}
function closeDrawer() {
  $("materialDrawer").classList.remove("open");
  $("materialDrawer").setAttribute("aria-hidden", "true");
  $("materialDrawerBackdrop").classList.remove("open");
  editingMaterialId = null;
  editingMaterialIsAi = false;
}

async function saveMaterial(event) {
  event.preventDefault();
  const errorEl = $("materialFormError");
  errorEl.textContent = "";
  const minText = $("materialMinPrice").value.trim();
  const maxText = $("materialMaxPrice").value.trim();
  const min = minText === "" ? null : Number(minText);
  const max = maxText === "" ? null : Number(maxText);
  if (
    (min !== null && (!Number.isFinite(min) || min < 0)) ||
    (max !== null && (!Number.isFinite(max) || max < 0))
  ) {
    errorEl.textContent = "Giá phải là số không âm.";
    return;
  }
  if (min !== null && max !== null && min > max) {
    errorEl.textContent = "Giá tối thiểu không được lớn hơn giá tối đa.";
    return;
  }
  const wantsAiSupport =
    activeScope === "ai" ||
    $("materialAiSupported").checked ||
    editingMaterialIsAi;
  const hasAiLabel = Boolean($("materialAiLabel").value.trim());
  const isAiSupported =
    editingMaterialIsAi || (wantsAiSupport && hasAiLabel);
  const body = new FormData();
  body.append("name", $("materialName").value.trim());
  body.append("category_id", $("materialCategory").value);
  body.append("ai_label", $("materialAiLabel").value.trim());
  body.append("min_price", min === null ? "" : String(min));
  body.append("max_price", max === null ? "" : String(max));
  body.append("unit", $("materialUnit").value.trim());
  body.append("description", $("materialDescription").value.trim());
  body.append("is_ai_supported", String(isAiSupported));
  body.append("is_recyclable", "true");
  body.append("is_active", String($("materialActive").checked));
  if ($("materialImage").files[0])
    body.append("image", $("materialImage").files[0]);

  if (isAiSupported && !$("materialCategory").value) {
    errorEl.textContent = "Vui lòng chọn danh mục rác cho vật liệu hỗ trợ AI.";
    return;
  }
  const wasEditing = Boolean(editingMaterialId);
  const showAllScopeAfterCreate =
    !wasEditing && activeScope === "ai" && !isAiSupported;
  const saveButton = $("saveMaterialBtn");
  saveButton.disabled = true;
  saveButton.innerHTML =
    '<i class="fa-solid fa-spinner fa-spin"></i> Đang lưu...';
  try {
    const response = editingMaterialId
      ? await API.SCRAP_MATERIALS.UPDATE(editingMaterialId, body)
      : await API.SCRAP_MATERIALS.CREATE(body);
    if (!response?.success)
      throw new Error(response?.message || "Không thể lưu vật liệu.");
    closeDrawer();
    if (showAllScopeAfterCreate) switchMaterialScope("all", true);
    await loadMaterials();
    showToast(
      wasEditing
        ? "Đã cập nhật vật liệu."
        : showAllScopeAfterCreate
          ? "Đã thêm phế liệu chưa liên kết nhãn AI."
          : "Đã thêm vật liệu.",
    );
  } catch (error) {
    console.error("SAVE SCRAP MATERIAL ERROR:", error);
    errorEl.textContent = error.message || "Lưu vật liệu thất bại.";
  } finally {
    saveButton.disabled = false;
    saveButton.innerHTML =
      '<i class="fa-solid fa-floppy-disk"></i> Lưu vật liệu';
  }
}

async function deleteMaterial(id) {
  const item = scrapMaterials.find((entry) => Number(entry.id) === Number(id));
  if (!item) return;
  if (item.is_ai_supported) {
    window.alert(
      "Vật liệu này đang liên kết với nhận diện AI. Để giữ lịch sử quét và cấu hình nhận diện, hãy tạm ngưng vật liệu thay vì xóa.",
    );
    return;
  }
  if (
    !window.confirm(
      `Bạn có chắc muốn xóa “${item.name}” khỏi danh mục phế liệu?`,
    )
  )
    return;
  try {
    const response = await API.SCRAP_MATERIALS.DELETE(id);
    if (!response?.success)
      throw new Error(response?.message || "Không thể xóa vật liệu.");
    await loadMaterials();
    showToast("Đã xóa vật liệu khỏi danh mục.");
  } catch (error) {
    window.alert(error.message || "Xóa vật liệu thất bại.");
  }
}

async function toggleMaterialStatus(id) {
  const item = scrapMaterials.find((entry) => Number(entry.id) === Number(id));
  if (!item) return;

  const nextActive = !item.is_active;
  const action = nextActive ? "kích hoạt lại" : "tạm ngưng";
  const message = nextActive
    ? `Kích hoạt lại “${item.name}” trong danh mục phế liệu?`
    : `Tạm ngưng “${item.name}” khỏi danh mục phế liệu?\n\nVật liệu vẫn tiếp tục hoạt động trong nhận diện AI.`;
  if (!window.confirm(message)) return;

  const body = new FormData();
  body.append("is_active", String(nextActive));
  try {
    const response = await API.SCRAP_MATERIALS.UPDATE(item.id, body);
    if (!response?.success)
      throw new Error(response?.message || `Không thể ${action} vật liệu.`);
    if (response.data) {
      scrapMaterials = scrapMaterials.map((material) =>
        Number(material.id) === Number(item.id)
          ? { ...material, ...response.data }
          : material,
      );
      renderMaterialTable();
    } else {
      await loadMaterials();
    }
    showToast(
      nextActive
        ? "Đã kích hoạt vật liệu trong danh mục phế liệu."
        : "Đã tạm ngưng khỏi danh mục; nhận diện AI vẫn hoạt động.",
    );
  } catch (error) {
    console.error("TOGGLE SCRAP MATERIAL STATUS ERROR:", error);
    window.alert(error.message || `Không thể ${action} vật liệu.`);
  }
}

function formatPrice(value) {
  if (value === null || value === undefined || value === "") return "—";
  const number = Number(value);
  return Number.isFinite(number)
    ? `${new Intl.NumberFormat("vi-VN", {
        maximumFractionDigits: 3,
      }).format(number)} VND`
    : "—";
}
function categoryColorStyle(categoryId) {
  const colorMap = {
    1: 215,
    2: 45,
    3: 275,
    4: 175,
    5: 115,
    6: 0,
    7: 325,
  };

  const hue = colorMap[Number(categoryId)];

  if (hue === undefined) return "";

  return `--category-hue: ${hue}`;
}
function escapeHtml(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ],
  );
}
function escapeAttr(value) {
  return escapeHtml(value).replace(/`/g, "&#96;");
}
function showToast(message, isError = false) {
  let toast = $("scrapToast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "scrapToast";
    toast.className = "scrap-toast";
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.toggle("error", isError);
  toast.classList.add("visible");
  window.setTimeout(() => toast.classList.remove("visible"), 2600);
}

window.editMaterial = editMaterial;
window.deleteMaterial = deleteMaterial;
window.toggleMaterialStatus = toggleMaterialStatus;
switchMaterialScope(
  new URLSearchParams(window.location.search).get("scope") || "ai",
);
