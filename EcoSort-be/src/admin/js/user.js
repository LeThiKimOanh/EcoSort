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
      <td>${shortId}</td>
      <td>${u.full_name || u.username || "-"}</td>
      <td>${u.email}</td>
      <td>${u.phone || "-"}</td>
      <td>${u.role || "user"}</td>
      <td><span class="${statusClass}">${statusText}</span></td>
      <td>
        <div class="action-buttons">

        <button class="btn-icon btn-view" onclick="openUserProfile('${shortId}')">
  <i class="fa-solid fa-eye"></i>
</button>

          <button class="btn-edit" onclick="openEditModal('${shortId}')">
            <i class="fa-solid fa-pen"></i>
          </button>

          <button class="btn-delete" onclick="deleteUser('${shortId}')">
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
    const res = await API.USERS.DELETE(originalId);
    if (res && res.success === false) {
      alert(res.message || "Xóa user thất bại!");
      return;
    }
    loadUsers();
  } catch (err) {
    console.error("Lỗi xóa user:", err);
    alert(err?.message || "Xóa user thất bại!");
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
async function openUserProfile(shortId) {
  const userId = getOriginalId(shortId);

  try {
    const res = await API.USERS.GET_BY_ID(userId);

    if (!res.success) {
      alert("Không tìm thấy user");
      return;
    }

    const user = res.data;

    // BASIC INFO
    document.getElementById("p-name").innerText = user.full_name || "-";
    document.getElementById("p-email").innerText = user.email || "-";
    document.getElementById("p-phone").innerText = user.phone || "-";
    document.getElementById("p-role").innerText = user.role || "-";
    document.getElementById("p-status").innerText = user.is_active
      ? "Active"
      : "Inactive";

    // FULL INFO (NEW TABLE FIELDS)
    document.getElementById("p-code").innerText = user.user_code || "-";
    document.getElementById("p-dob").innerText = user.date_of_birth || "-";
    document.getElementById("p-district").innerText = user.district || "-";
    document.getElementById("p-address").innerText = user.address || "-";
    document.getElementById("p-collector").innerText =
      user.collector_status || "-";

    // SHOW MODAL
    document.getElementById("userProfileModal").style.display = "flex";
  } catch (err) {
    console.error(err);
    alert("Lỗi load profile");
  }
}
function closeUserProfile() {
  document.getElementById("userProfileModal").style.display = "none";
}
window.addEventListener("click", (e) => {
  const modal = document.getElementById("userProfileModal");
  if (e.target === modal) {
    closeUserProfile();
  }
});
window.openUserProfile = openUserProfile;
window.closeUserProfile = closeUserProfile;
