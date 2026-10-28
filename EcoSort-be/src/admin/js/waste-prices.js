let priceItems = [];
let editingPriceItemId = null;

document.addEventListener("DOMContentLoaded", () => {
  document
    .getElementById("priceSearch")
    ?.addEventListener("input", renderPrices);
  document
    .getElementById("addPriceBtn")
    ?.addEventListener("click", openNewPriceEditor);
  document
    .getElementById("priceItemSelect")
    ?.addEventListener("change", syncSelectedPriceItem);
  document
    .getElementById("refreshPrices")
    ?.addEventListener("click", loadPrices);
  document
    .getElementById("cancelPriceEdit")
    ?.addEventListener("click", closePriceModal);
  document
    .getElementById("priceEditModal")
    ?.addEventListener("click", (event) => {
      if (event.target.id === "priceEditModal") closePriceModal();
    });
  document.getElementById("priceForm")?.addEventListener("submit", savePrice);
  loadPrices();
});

async function loadPrices() {
  const body = document.getElementById("priceTableBody");
  body.innerHTML =
    '<tr><td colspan="7" class="text-center">Đang tải dữ liệu...</td></tr>';
  try {
    const response = await API.WASTE.GET_PRICES();
    if (!response?.success || !Array.isArray(response.data))
      throw new Error(response?.message || "Không thể tải bảng giá.");
    priceItems = response.data;
    renderPrices();
    populatePriceItemSelect();
  } catch (error) {
    console.error("LOAD WASTE PRICES ERROR:", error);
    body.innerHTML = `<tr><td colspan="7" class="text-center text-danger">${escapePriceHtml(error.message || "Lỗi tải bảng giá.")}</td></tr>`;
  }
}

function renderPrices() {
  const body = document.getElementById("priceTableBody");
  const search = (document.getElementById("priceSearch")?.value || "")
    .trim()
    .toLocaleLowerCase("vi");
  const filtered = priceItems.filter((item) =>
    `${item.name || ""} ${item.category_name || ""}`
      .toLocaleLowerCase("vi")
      .includes(search),
  );
  if (!filtered.length) {
    body.innerHTML =
      '<tr><td colspan="7" class="text-center">Không có vật liệu phù hợp.</td></tr>';
    return;
  }
  body.innerHTML = filtered
    .map((item) => {
      const hasPrice =
        (item.min_price !== null && item.min_price !== undefined) ||
        (item.max_price !== null && item.max_price !== undefined);
      return `<tr>
      <td>${escapePriceHtml(item.name || "-")}</td><td>${escapePriceHtml(item.category_name || "-")}</td>
      <td>${formatVnd(item.min_price)}</td><td>${formatVnd(item.max_price)}</td><td>${escapePriceHtml(item.unit || "-")}</td>
      <td>${item.price_updated_at ? escapePriceHtml(new Date(item.price_updated_at).toLocaleString("vi-VN")) : hasPrice ? "Chưa rõ thời điểm" : "Chưa cập nhật"}</td>
      <td><button class="btn-primary" type="button" onclick="openPriceEditor(${Number(item.id)})"><i class="fa-solid fa-pen"></i> ${hasPrice ? "Sửa giá" : "Thêm giá"}</button></td></tr>`;
    })
    .join("");
}

function openNewPriceEditor() {
  if (!priceItems.length) {
    window.alert(
      "Chưa có vật liệu để thiết lập giá. Vui lòng kiểm tra danh mục vật liệu trước.",
    );
    return;
  }
  editingPriceItemId = null;
  populatePriceItemSelect();
  const select = document.getElementById("priceItemSelect");
  select.disabled = false;
  select.value = "";
  document.getElementById("priceItemName").textContent =
    "Chọn vật liệu cần thêm hoặc cập nhật giá.";
  document.getElementById("priceMin").value = "";
  document.getElementById("priceMax").value = "";
  document.getElementById("priceUnit").value = "kg";
  document.getElementById("priceFormError").textContent = "";
  document.getElementById("priceModalTitle").textContent = "Thêm giá phế liệu";
  document.getElementById("priceEditModal").style.display = "flex";
}

function openPriceEditor(id) {
  const item = priceItems.find((entry) => Number(entry.id) === Number(id));
  if (!item) return;
  editingPriceItemId = item.id;
  populatePriceItemSelect();
  const select = document.getElementById("priceItemSelect");
  select.value = String(item.id);
  select.disabled = true;
  document.getElementById("priceItemName").textContent =
    `${item.name} · ${item.category_name || "Chưa phân loại"}`;
  document.getElementById("priceMin").value = item.min_price ?? "";
  document.getElementById("priceMax").value = item.max_price ?? "";
  document.getElementById("priceUnit").value = item.unit || "";
  document.getElementById("priceFormError").textContent = "";
  document.getElementById("priceModalTitle").textContent =
    "Cập nhật giá phế liệu";
  document.getElementById("priceEditModal").style.display = "flex";
}

function populatePriceItemSelect() {
  const select = document.getElementById("priceItemSelect");
  if (!select) return;
  const previous = select.value;
  select.innerHTML =
    '<option value="">-- Chọn vật liệu --</option>' +
    priceItems
      .map(
        (item) =>
          `<option value="${Number(item.id)}">${escapePriceHtml(item.name || `Vật liệu #${item.id}`)}${item.category_name ? ` — ${escapePriceHtml(item.category_name)}` : ""}</option>`,
      )
      .join("");
  if (previous && priceItems.some((item) => String(item.id) === previous))
    select.value = previous;
}

function syncSelectedPriceItem() {
  const select = document.getElementById("priceItemSelect");
  const item = priceItems.find((entry) => String(entry.id) === select?.value);
  editingPriceItemId = item ? item.id : null;
  document.getElementById("priceItemName").textContent = item
    ? `${item.name} · ${item.category_name || "Chưa phân loại"}`
    : "Chọn vật liệu cần thêm hoặc cập nhật giá.";
  if (item) {
    document.getElementById("priceMin").value = item.min_price ?? "";
    document.getElementById("priceMax").value = item.max_price ?? "";
    document.getElementById("priceUnit").value = item.unit || "kg";
  }
}

function closePriceModal() {
  document.getElementById("priceEditModal").style.display = "none";
  editingPriceItemId = null;
  const select = document.getElementById("priceItemSelect");
  if (select) select.disabled = false;
}

async function savePrice(event) {
  event.preventDefault();
  if (!editingPriceItemId) return;
  const selectedId = document.getElementById("priceItemSelect").value;
  if (!selectedId) {
    document.getElementById("priceFormError").textContent =
      "Vui lòng chọn vật liệu.";
    return;
  }
  editingPriceItemId = Number(selectedId);
  const minText = document.getElementById("priceMin").value.trim();
  const maxText = document.getElementById("priceMax").value.trim();
  const unit = document.getElementById("priceUnit").value.trim();
  const min = minText === "" ? null : Number(minText);
  const max = maxText === "" ? null : Number(maxText);
  const error = document.getElementById("priceFormError");
  if (
    (min !== null && (!Number.isFinite(min) || min < 0)) ||
    (max !== null && (!Number.isFinite(max) || max < 0))
  ) {
    error.textContent = "Giá phải là số không âm.";
    return;
  }
  if (min !== null && max !== null && min > max) {
    error.textContent = "Giá tối thiểu không được lớn hơn giá tối đa.";
    return;
  }
  if (!unit) {
    error.textContent = "Vui lòng nhập đơn vị tính.";
    return;
  }
  const button = document.getElementById("savePriceBtn");
  button.disabled = true;
  button.textContent = "Đang lưu...";
  error.textContent = "";
  try {
    const result = await API.WASTE.UPDATE_PRICE(editingPriceItemId, {
      min_price: min,
      max_price: max,
      unit,
    });
    if (!result?.success)
      throw new Error(result?.message || "Không thể cập nhật giá.");
    closePriceModal();
    await loadPrices();
  } catch (err) {
    error.textContent = err.message || "Cập nhật giá thất bại.";
  } finally {
    button.disabled = false;
    button.textContent = "Lưu giá";
  }
}

function formatVnd(value) {
  if (value === null || value === undefined || value === "")
    return "Chưa cập nhật";
  const number = Number(value);
  return Number.isFinite(number)
    ? `${new Intl.NumberFormat("vi-VN").format(number)} ₫`
    : "Chưa cập nhật";
}
function escapePriceHtml(value) {
  return String(value).replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ],
  );
}
