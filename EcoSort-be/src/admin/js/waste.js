// ========== GLOBAL STATE ==========
let wasteCategories = [];
let wasteItems = [];
let wasteCategoryNames = [];
let editingItemId = null;
let editingCategoryId = null;

// ========== EVENT LISTENERS ==========
document.addEventListener("DOMContentLoaded", () => {
  initializeEventListeners();
  fetchAllData();
});

function initializeEventListeners() {
  // Category tab events
  const categorySearchInput = document.getElementById("categorySearchInput");
  if (categorySearchInput) {
    categorySearchInput.addEventListener("input", () => renderCategoryTable());
  }

  // Item tab events
  const itemSearchInput = document.getElementById("itemSearchInput");
  if (itemSearchInput) {
    itemSearchInput.addEventListener("input", () => renderItemTable());
  }

  const categoryFilter = document.getElementById("categoryFilter");
  if (categoryFilter) {
    categoryFilter.addEventListener("change", () => renderItemTable());
  }

  const recycleFilter = document.getElementById("recycleFilter");
  if (recycleFilter) {
    recycleFilter.addEventListener("change", () => renderItemTable());
  }

  // Select all checkboxes
  const selectAllCategories = document.getElementById("selectAllCategories");
  if (selectAllCategories) {
    selectAllCategories.addEventListener("change", () => {
      const checkboxes = document.querySelectorAll(".category-checkbox");
      checkboxes.forEach((cb) => (cb.checked = selectAllCategories.checked));
    });
  }

  const selectAllItems = document.getElementById("selectAllItems");
  if (selectAllItems) {
    selectAllItems.addEventListener("change", () => {
      const checkboxes = document.querySelectorAll(".item-checkbox");
      checkboxes.forEach((cb) => (cb.checked = selectAllItems.checked));
    });
  }

  // Refresh buttons for both tabs
  const refreshButtons = document.querySelectorAll(
    ".toolbar-actions .icon-btn",
  );
  refreshButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const icon = btn.querySelector("i");
      icon.classList.add("fa-spin");
      fetchAllData().finally(() => icon.classList.remove("fa-spin"));
    });
  });

  // Cả hai nút "Thêm mục" đều mở cùng một popup.
  document.querySelectorAll(".openAddWasteItemBtn").forEach((button) => {
    button.addEventListener("click", openAddWasteItemModal);
  });

  const newWasteItemImage = document.getElementById("newWasteItemImage");
  if (newWasteItemImage) {
    newWasteItemImage.addEventListener("change", () => {
      const preview = document.getElementById("newWasteItemImagePreview");
      const file = newWasteItemImage.files[0];
      if (file && preview) {
        preview.src = URL.createObjectURL(file);
        preview.style.display = "block";
      }
    });
  }

  const editWasteItemImage = document.getElementById("editWasteItemImage");
  if (editWasteItemImage) {
    editWasteItemImage.addEventListener("change", () => {
      const preview = document.getElementById("editWasteItemImagePreview");
      const file = editWasteItemImage.files[0];
      if (file && preview) {
        preview.src = URL.createObjectURL(file);
        preview.style.display = "block";
      }
    });
  }
}

// ========== DATA FETCHING ==========
async function fetchAllData() {
  const categoryTableBody = document.getElementById("categoryTableBody");
  const itemTableBody = document.getElementById("itemTableBody");

  categoryTableBody.innerHTML = `<tr><td colspan="6" class="text-center">Đang tải dữ liệu...</td></tr>`;
  itemTableBody.innerHTML = `<tr><td colspan="9" class="text-center">Đang tải dữ liệu...</td></tr>`;

  try {
    const result = await API.WASTE.GET_ALL();
    if (!result.success) {
      throw new Error(result.message || "Không thể lấy dữ liệu");
    }

    wasteCategories = result.data;
    wasteItems = result.data.flatMap((category) =>
      category.items.map((item) => ({
        ...item,
        category_id: item.category_id ?? category.id,
        category_name: category.name,
        category_name_vi: category.name_vi || category.name,
        description: item.description || item.item_description || "",
      })),
    );

    wasteCategoryNames = [
      ...new Set(result.data.map((category) => category.name)),
    ];

    updateCategoryStats();
    updateItemStats();
    updateItemCategoryFilter();
    updateAddWasteItemCategory();
    updateEditWasteItemCategory();
    renderCategoryTable();
    renderItemTable();
  } catch (error) {
    console.error("Lỗi khi tải dữ liệu:", error);
    categoryTableBody.innerHTML = `<tr><td colspan="4" class="text-center text-danger">Lỗi: ${error.message}</td></tr>`;
    itemTableBody.innerHTML = `<tr><td colspan="9" class="text-center text-danger">Lỗi: ${error.message}</td></tr>`;
  }
}

// ========== CATEGORY TAB FUNCTIONS ==========
function updateCategoryStats() {
  const totalCategories = wasteCategories.length;
  const totalItems = wasteCategories.reduce(
    (sum, cat) => sum + cat.items.length,
    0,
  );
  const recyclableCount = wasteCategories.reduce((sum, cat) => {
    return sum + cat.items.filter((item) => item.is_recyclable).length;
  }, 0);

  document.getElementById("categoryCount").textContent = totalCategories;
  document.getElementById("categoryItemCount").textContent = totalItems;
  document.getElementById("recyclableItemCount").textContent = recyclableCount;

  const progressFill = document.querySelector(".progress-fill");
  if (progressFill) {
    const percent =
      totalItems > 0 ? Math.round((recyclableCount / totalItems) * 100) : 0;
    progressFill.style.width = `${percent}%`;
    document.getElementById("categoryRecycleRate").textContent = `${percent}%`;
  }
}

function renderCategoryTable(filterText = "") {
  const tableBody = document.getElementById("categoryTableBody");
  tableBody.innerHTML = "";

  const searchTerm =
    filterText ||
    document.getElementById("categorySearchInput")?.value.toLowerCase() ||
    "";
  const filtered = wasteCategories.filter((category) => {
    return (
      (category.name || "").toLowerCase().includes(searchTerm) ||
      (category.name_vi || "").toLowerCase().includes(searchTerm) ||
      (category.description || "").toLowerCase().includes(searchTerm) ||
      category.items.some(
        (item) =>
          (item.name || "").toLowerCase().includes(searchTerm) ||
          (item.name_vi || "").toLowerCase().includes(searchTerm),
      )
    );
  });

  if (filtered.length === 0) {
    tableBody.innerHTML = `<tr><td colspan="6" class="text-center">Không tìm thấy nhóm phù hợp.</td></tr>`;
    return;
  }

  filtered.forEach((category) => {
    const recyclableCount = category.items.filter(
      (item) => item.is_recyclable,
    ).length;
    const tr = document.createElement("tr");
    tr.innerHTML = `
  <td><input type="checkbox" class="category-checkbox" data-id="${category.id}"></td>
  <td>
  <div class="item-name">
    <span class="item-icon-wrapper ${category.name}">
      <i class="fa-solid ${getCategoryIcon(category.name)}"></i>
    </span>
    <strong>${category.name_vi || category.name}</strong>
  </div>
</td>
  <td>${category.description || "-"}</td>
  <td>${category.items.length}</td>
  <td>
    <span class="badge-green"><i class="fa-solid fa-check"></i> ${recyclableCount}</span>
    / ${category.items.length}
  </td>
  <td>
    <button class="icon-btn" onclick="viewCategory(${category.id})" title="Xem">
      <i class="fa-solid fa-eye"></i>
    </button>
    <button class="icon-btn" onclick="editCategory(${category.id})" title="Sửa">
      <i class="fa-solid fa-pen"></i>
    </button>
    <button class="icon-btn text-danger" onclick="deleteCategory(${category.id})" title="Xóa">
      <i class="fa-solid fa-trash"></i>
    </button>
  </td>
`;
    tableBody.appendChild(tr);
  });
}

// ========== ITEM TAB FUNCTIONS ==========
function updateItemCategoryFilter() {
  const categoryFilter = document.getElementById("categoryFilter");
  if (!categoryFilter) return;

  categoryFilter.innerHTML = `
  <option value="all">Tất cả danh mục</option>
  ${wasteCategoryNames
    .map((name) => {
      const category = wasteCategories.find((cat) => cat.name === name);

      return `
        <option value="${name}">
          ${category?.name_vi || name}
        </option>
      `;
    })
    .join("")}
`;
}

function updateAddWasteItemCategory() {
  const addItemCategory = document.getElementById("newWasteItemCategory");
  if (!addItemCategory) return;

  addItemCategory.innerHTML = `
    <option value="">Chọn danh mục</option>
    ${wasteCategories
      .map(
        (category) =>
          `<option value="${category.id}">${category.name_vi || category.name}</option>`,
      )
      .join("")}
  `;
}

function updateEditWasteItemCategory() {
  const editItemCategory = document.getElementById("editWasteItemCategory");
  if (!editItemCategory) return;

  editItemCategory.innerHTML = `
    <option value="">Chọn danh mục</option>
    ${wasteCategories
      .map(
        (category) =>
          `<option value="${category.id}">${category.name_vi || category.name}</option>`,
      )
      .join("")}
  `;
}

function updateItemStats() {
  const totalItems = wasteItems.length;
  const recyclableItems = wasteItems.filter(
    (item) => item.is_recyclable,
  ).length;
  const percent =
    totalItems > 0 ? Math.round((recyclableItems / totalItems) * 100) : 0;

  document.getElementById("itemCount").textContent = totalItems;
  document.getElementById("recyclableRate").textContent = `${percent}%`;
  document.getElementById("aiLabelCount").textContent = wasteItems.filter(
    (item) => item.ai_label,
  ).length;
}

function renderItemTable() {
  const tableBody = document.getElementById("itemTableBody");
  tableBody.innerHTML = "";

  const searchValue =
    document.getElementById("itemSearchInput")?.value.toLowerCase() || "";
  const categoryValue =
    document.getElementById("categoryFilter")?.value || "all";
  const recycleValue = document.getElementById("recycleFilter")?.value || "all";

  const filteredItems = wasteItems.filter((item) => {
    const searchMatch =
      (item.name || "").toLowerCase().includes(searchValue) ||
      (item.name_vi || "").toLowerCase().includes(searchValue) ||
      (item.category_name || "").toLowerCase().includes(searchValue) ||
      (item.category_name_vi || "").toLowerCase().includes(searchValue) ||
      (item.ai_label || "").toLowerCase().includes(searchValue);

    const categoryMatch =
      categoryValue === "all" || item.category_name === categoryValue;

    const recycleMatch =
      recycleValue === "all" ||
      (recycleValue === "recyclable" && item.is_recyclable) ||
      (recycleValue === "nonrecyclable" && !item.is_recyclable);

    return searchMatch && categoryMatch && recycleMatch;
  });

  if (filteredItems.length === 0) {
    tableBody.innerHTML = `<tr><td colspan="9" class="text-center">Không tìm thấy mục phù hợp.</td></tr>`;
    return;
  }

  filteredItems.forEach((item) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
  
  <td>
    ${
      item.image_url
        ? `<img src="${item.image_url}" class="item-thumb" alt="Ảnh ${item.name}" />`
        : '<span class="no-image">Chưa có</span>'
    }
  </td>
 
  <td>${item.name_vi || item.name}</td>
  <td>
  <span class="category-badge ${item.category_name.toLowerCase()}">
    <i class="fa-solid ${getCategoryIcon(item.category_name)}"></i>
    ${item.category_name_vi || item.category_name}
  </span>
  </td>
  <td>${item.ai_label || "-"}</td>
  <td>
    <button class="btn-view-description" type="button" onclick="viewItem(${item.id})">
      Xem mô tả
    </button>
  </td>
  <td>
    ${
      item.is_recyclable
        ? '<span class="badge-green"><i class="fa-solid fa-check"></i> Có</span>'
        : '<span class="badge-gray"><i class="fa-solid fa-xmark"></i> Không</span>'
    }
  </td>
  <td>
    ${item.disposal_instruction ? `<button class="btn-view-instruction" type="button" onclick="viewItem(${item.id})">Xem hướng dẫn</button>` : "-"}
  </td>
  <td>
    <button class="icon-btn" onclick="viewItem(${item.id})" title="Xem">
      <i class="fa-solid fa-eye"></i>
    </button>
    <button class="icon-btn" onclick="editItem(${item.id})" title="Sửa">
      <i class="fa-solid fa-pen"></i>
    </button>
    <button class="icon-btn text-danger" onclick="deleteItem(${item.id})" title="Xóa">
      <i class="fa-solid fa-trash"></i>
    </button>
  </td>
`;
    tableBody.appendChild(tr);
  });
}
// ===== CATEGORY =====
function editCategory(id) {
  const category = wasteCategories.find((item) => item.id === id);
  if (!category) {
    alert("Không tìm thấy nhóm rác!");
    return;
  }

  editingCategoryId = id;
  document.getElementById("editWasteCategoryName").value = category.name || "";
  document.getElementById("editWasteCategoryNameVi").value =
    category.name_vi || "";
  document.getElementById("editWasteCategoryDescription").value =
    category.description || "";
  document.getElementById("editWasteCategoryModal").style.display = "flex";
}

function closeEditWasteCategoryModal() {
  const modal = document.getElementById("editWasteCategoryModal");
  if (!modal) return;
  modal.style.display = "none";
  editingCategoryId = null;
}

async function handleEditWasteCategorySubmit(event) {
  event.preventDefault();
  if (!editingCategoryId) return;

  try {
    const res = await API.WASTE.UPDATE_CATEGORY(editingCategoryId, {
      name: document.getElementById("editWasteCategoryName").value.trim(),
      name_vi: document.getElementById("editWasteCategoryNameVi").value.trim(),
      description: document
        .getElementById("editWasteCategoryDescription")
        .value.trim(),
    });
    if (res && res.success === false) {
      alert(res.message || "Cập nhật nhóm rác thất bại!");
      return;
    }
    closeEditWasteCategoryModal();
    await fetchAllData();
  } catch (err) {
    alert(err?.message || "Cập nhật nhóm rác thất bại!");
  }
}

async function deleteCategory(id) {
  if (!confirm("Bạn có chắc muốn xóa danh mục này?")) return;

  try {
    const res = await API.WASTE.DELETE_CATEGORY(id);
    if (res && res.success === false) {
      alert(res.message || "Xóa thất bại!");
      return;
    }
    fetchAllData();
  } catch (err) {
    alert(err?.message || "Xóa thất bại!");
  }
}

// ===== ITEM =====
function editItem(id) {
  const item = wasteItems.find((i) => i.id === id);
  if (!item) {
    alert("Không tìm thấy mục rác!");
    return;
  }

  editingItemId = id;

  // Populate form with item data
  document.getElementById("editWasteItemName").value = item.name || "";
  document.getElementById("editWasteItemNameVi").value = item.name_vi || "";
  updateEditWasteItemCategory();
  document.getElementById("editWasteItemCategory").value = String(
    item.category_id || "",
  );
  document.getElementById("editWasteItemAiLabel").value = item.ai_label || "";
  document.getElementById("editWasteItemInstruction").value =
    item.disposal_instruction || "";
  document.getElementById("editWasteItemDescription").value =
    item.description || item.item_description || "";
  document.getElementById("editWasteItemRecyclable").value = item.is_recyclable
    ? "true"
    : "false";

  const preview = document.getElementById("editWasteItemImagePreview");
  if (preview) {
    if (item.image_url) {
      preview.src = item.image_url;
      preview.style.display = "block";
    } else {
      preview.style.display = "none";
      preview.src = "";
    }
  }

  // Reset file input
  const fileInput = document.getElementById("editWasteItemImage");
  if (fileInput) {
    fileInput.value = "";
  }

  document.getElementById("editWasteItemModal").style.display = "flex";
}

function openAddWasteItemModal() {
  const modal = document.getElementById("addWasteItemModal");
  if (!modal) return;
  document.getElementById("addWasteItemForm").reset();
  const preview = document.getElementById("newWasteItemImagePreview");
  if (preview) {
    preview.style.display = "none";
    preview.src = "";
  }
  updateAddWasteItemCategory();
  modal.style.display = "flex";
}

function closeAddWasteItemModal() {
  const modal = document.getElementById("addWasteItemModal");
  if (!modal) return;
  modal.style.display = "none";
}

async function handleAddWasteItemSubmit(event) {
  event.preventDefault();
  const form = document.getElementById("addWasteItemForm");
  const formData = new FormData(form);

  try {
    const res = await API.WASTE.CREATE_ITEM(formData);
    if (res.success) {
      alert("Thêm mục rác thành công!");
      closeAddWasteItemModal();
      await fetchAllData();
    } else {
      alert("Thêm mục thất bại: " + (res.message || "Lỗi không xác định"));
    }
  } catch (err) {
    console.error("Lỗi thêm mục rác:", err);
    alert("Thêm mục thất bại!");
  }
}

function openEditWasteItemModal() {
  // This function is not needed since editItem directly opens the modal
}

function closeEditWasteItemModal() {
  const modal = document.getElementById("editWasteItemModal");
  if (!modal) return;
  modal.style.display = "none";
  editingItemId = null;
  document.getElementById("editWasteItemForm").reset();
  const preview = document.getElementById("editWasteItemImagePreview");
  if (preview) {
    preview.style.display = "none";
    preview.src = "";
  }
}

async function handleEditWasteItemSubmit(event) {
  event.preventDefault();

  if (!editingItemId) return;

  const form = document.getElementById("editWasteItemForm");
  const formData = new FormData(form);
  formData.set(
    "name",
    document.getElementById("editWasteItemName").value.trim(),
  );
  formData.set(
    "name_vi",
    document.getElementById("editWasteItemNameVi").value.trim(),
  );
  formData.set(
    "category_id",
    document.getElementById("editWasteItemCategory").value,
  );
  formData.set(
    "is_recyclable",
    document.getElementById("editWasteItemRecyclable").value,
  );
  formData.set(
    "ai_label",
    document.getElementById("editWasteItemAiLabel").value.trim(),
  );
  formData.set(
    "disposal_instruction",
    document.getElementById("editWasteItemInstruction").value,
  );
  formData.set(
    "description",
    document.getElementById("editWasteItemDescription").value,
  );

  try {
    const res = await API.WASTE.UPDATE_ITEM(editingItemId, formData);

    if (res.success) {
      alert("Cập nhật mục rác thành công!");
      closeEditWasteItemModal();
      await fetchAllData();
    } else {
      alert("Cập nhật thất bại: " + (res.message || "Vui lòng thử lại."));
    }
  } catch (err) {
    console.error("Lỗi cập nhật mục rác:", err);
    alert(err.message || "Không thể cập nhật mục rác.");
  }
}

function viewItem(id) {
  const item = wasteItems.find((i) => i.id === id);
  if (!item) {
    alert("Không tìm thấy mục rác!");
    return;
  }

  // Populate view modal with item data
  document.getElementById("viewWasteItemName").textContent =
    item.name_vi || item.name || "-";

  document.getElementById("viewWasteItemCategory").textContent =
    item.category_name_vi || item.category_name || "-";
  document.getElementById("viewWasteItemAiLabel").textContent =
    item.ai_label || "-";
  const instructionElement = document.getElementById(
    "viewWasteItemInstruction",
  );
  const instructionText = item.disposal_instruction || "";
  const instructionLines = instructionText
    .split(/\r?\n|•|‑|–|—|\u2022/)
    .map((line) => line.trim())
    .filter((line) => line);

  if (instructionLines.length > 0) {
    instructionElement.innerHTML = `
      <ul>
        ${instructionLines.map((line) => `<li>${line}</li>`).join("")}
      </ul>
    `;
  } else {
    instructionElement.textContent = "-";
  }

  document.getElementById("viewWasteItemDescription").textContent =
    item.description || item.item_description || "-";
  document.getElementById("viewWasteItemRecyclable").textContent =
    item.is_recyclable ? "Có" : "Không";

  const imageContainer = document.getElementById("viewWasteItemImage");
  if (item.image_url) {
    imageContainer.innerHTML = `<img src="${item.image_url}" alt="Ảnh ${item.name}" />`;
  } else {
    imageContainer.innerHTML =
      '<span class="no-image">Chưa có ảnh minh họa</span>';
  }

  document.getElementById("viewWasteItemModal").style.display = "flex";
}

function closeViewWasteItemModal() {
  document.getElementById("viewWasteItemModal").style.display = "none";
}

function viewCategory(id) {
  const category = wasteCategories.find((c) => c.id === id);
  if (!category) {
    alert("Không tìm thấy nhóm rác!");
    return;
  }

  // Populate view modal with category data
  document.getElementById("viewWasteCategoryName").textContent =
    category.name || "-";
  document.getElementById("viewWasteCategoryDescription").textContent =
    category.description || "-";
  document.getElementById("viewWasteCategoryItemCount").textContent =
    category.items.length;

  const recyclableCount = category.items.filter(
    (item) => item.is_recyclable,
  ).length;
  document.getElementById("viewWasteCategoryRecyclableCount").textContent =
    `${recyclableCount} / ${category.items.length}`;

  const itemsList = document.getElementById("viewWasteCategoryItems");
  if (category.items.length > 0) {
    const itemsHtml = category.items
      .map(
        (item) =>
          `<li class="${item.is_recyclable ? "item-recyclable" : "item-non-recyclable"}">
        ${item.name} ${item.is_recyclable ? "(Tái chế)" : "(Không tái chế)"}
      </li>`,
      )
      .join("");
    itemsList.innerHTML = `<ul>${itemsHtml}</ul>`;
  } else {
    itemsList.innerHTML = '<span class="no-image">Không có mục rác nào</span>';
  }

  document.getElementById("viewWasteCategoryModal").style.display = "flex";
}

function closeViewWasteCategoryModal() {
  document.getElementById("viewWasteCategoryModal").style.display = "none";
}

async function deleteItem(id) {
  if (!confirm("Bạn có chắc muốn xóa mục này?")) return;

  try {
    await API.WASTE.DELETE_ITEM(id);
    fetchAllData();
  } catch (err) {
    alert("Xóa thất bại!");
  }
}
function getCategoryIcon(category) {
  switch (category.toLowerCase()) {
    case "glass":
      return "fa-wine-bottle";
    case "hazardous":
      return "fa-skull-crossbones";
    case "metal":
      return "fa-cube";
    case "organic":
      return "fa-leaf";
    case "paper":
      return "fa-newspaper";
    case "plastic":
      return "fa-bottle-water";
    case "other":
      return "fa-trash";
    default:
      return "fa-circle-question";
  }
}
