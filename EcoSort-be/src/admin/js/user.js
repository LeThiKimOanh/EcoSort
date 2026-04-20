let usersData = [];
let editingUserId = null;
let userIdMap = new Map();

function generateShortUserId(index) {
  return `USR${String(index + 1).padStart(3, "0")}`;
}

function getOriginalId(shortId) {
  return userIdMap.get(shortId);
}

async function loadUsers() {
  const tbody = document.getElementById("userTableBody");
  tbody.innerHTML = `<tr><td colspan="7" class="text-center">Đang tải dữ liệu...</td></tr>`;

  try {
    const res = await API.USERS.GET_ALL();

    if (res.success && res.data.length) {
      usersData = res.data;

      userIdMap.clear();
      usersData.forEach((user, index) => {
        const shortId = generateShortUserId(index);
        userIdMap.set(shortId, user.id);
      });

      tbody.innerHTML = res.data
        .map((user, index) => renderUserRow(user, index))
        .join("");
      updateStats();
    } else {
      tbody.innerHTML = `
        <tr>
          <td colspan="7" class="text-center text-danger">
            Không có người dùng nào.
          </td>
        </tr>`;
    }
  } catch (err) {
    console.error("Lỗi tải dữ liệu:", err);
    tbody.innerHTML = `
      <tr>
        <td colspan="7" class="text-center text-danger">
          Lỗi tải dữ liệu!
        </td>
      </tr>`;
  }
}

function updateStats() {
  const totalUsers = usersData.length;
  const activeUsers = usersData.filter((u) => u.is_active).length;
  const inactiveUsers = totalUsers - activeUsers;
  const inactivePercent =
    totalUsers > 0 ? Math.round((inactiveUsers / totalUsers) * 100) : 0;

  document.getElementById("totalUsersCount").textContent = totalUsers;
  document.getElementById("activeUsersCount").textContent = activeUsers;
  document.getElementById("inactiveUsersCount").textContent = inactiveUsers;
  document.getElementById("inactivePercentage").textContent =
    `${inactivePercent}%`;

  const progressFill = document.querySelector(".progress-fill");
  if (progressFill) {
    progressFill.style.width = `${inactivePercent}%`;
  }
}

function renderUserRow(u, index) {
  const statusClass = u.is_active ? "status-active" : "status-inactive";
  const statusText = u.is_active ? "Hoạt động" : "Bị khóa";
  const shortId = generateShortUserId(index);
  return `
    <tr>
      <td class="id-cell">${shortId}</td>
      <td>${u.full_name || u.username || "-"}</td>
      <td>${u.email}</td>
      <td>${u.phone || "-"}</td>
      <td>${u.role || "user"}</td>
      <td><span class="${statusClass}">${statusText}</span></td>
      <td>
        <div class="action-buttons">
          <button class="btn-edit" onclick="openEditModal('${shortId}')" title="Sửa">
            <i class="fa-solid fa-pen"></i>
          </button>
          <button class="btn-delete" onclick="deleteUser('${shortId}')" title="Xóa">
            <i class="fa-solid fa-trash"></i>
          </button>
        </div>
      </td>
    </tr>
  `;
}

// DELETE user
async function deleteUser(shortId) {
  const originalId = getOriginalId(shortId);
  if (!confirm("Bạn có chắc muốn xóa user này?")) return;

  try {
    await API.USERS.DELETE(originalId);
    loadUsers();
  } catch (err) {
    console.error("Lỗi xóa user:", err);
    alert("Xóa user thất bại!");
  }
}

// EDIT user modal functions
function openEditModal(shortId) {
  const originalId = getOriginalId(shortId);
  const user = usersData.find((u) => u.id === originalId);
  if (!user) {
    alert("Không tìm thấy người dùng!");
    return;
  }

  editingUserId = originalId;

  // Populate form with user data
  document.getElementById("editFullName").value = user.full_name || "";
  document.getElementById("editEmail").value = user.email || "";
  document.getElementById("editPhone").value = user.phone || "";
  document.getElementById("editRole").value = user.role || "user";
  document.getElementById("editStatus").value = user.is_active
    ? "true"
    : "false";

  // Show modal
  document.getElementById("editUserModal").style.display = "flex";
}

function closeEditModal() {
  document.getElementById("editUserModal").style.display = "none";
  editingUserId = null;
  document.getElementById("editUserForm").reset();
}

async function handleEditSubmit(event) {
  event.preventDefault();

  if (!editingUserId) return;

  const formData = {
    full_name: document.getElementById("editFullName").value,
    email: document.getElementById("editEmail").value,
    phone: document.getElementById("editPhone").value,
    role: document.getElementById("editRole").value,
    is_active: document.getElementById("editStatus").value === "true",
  };

  try {
    const res = await API.USERS.UPDATE(editingUserId, formData);

    if (res.success) {
      alert("Cập nhật thông tin người dùng thành công!");
      closeEditModal();
      loadUsers();
    } else {
      alert("Cập nhật thất bại: " + (res.message || "Lỗi không xác định"));
    }
  } catch (err) {
    console.error("Lỗi cập nhật user:", err);
    alert("Cập nhật thất bại!");
  }
}

document.addEventListener("DOMContentLoaded", () => {
  loadUsers();

  window.addEventListener("click", (event) => {
    const modal = document.getElementById("editUserModal");
    if (event.target === modal) {
      closeEditModal();
    }
  });
});
