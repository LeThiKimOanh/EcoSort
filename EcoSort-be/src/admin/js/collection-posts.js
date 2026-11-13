const tableBody = document.getElementById("postTableBody");

const totalPostsEl = document.getElementById("totalPosts");

const pendingPostsEl = document.getElementById("pendingPosts");

const completedPostsEl = document.getElementById("completedPosts");

const COLLECTION_FLOW_STATUS_VI = {
  WAITING_COLLECTOR: "Chờ người nhận",
  COLLECTING: "Đang thu gom",
  COMPLETED: "Đã hoàn tất",
  CANCELLED: "Đã hủy",
};

function formatCollectionFlowStatus(raw) {
  if (!raw) return "—";
  return COLLECTION_FLOW_STATUS_VI[raw] || raw;
}

function collectionFlowKey(post) {
  const s = String(post.collection_status || post.status || "").toUpperCase();
  if (s === "OPEN" || s === "PENDING_USER_CONFIRM") return "WAITING_COLLECTOR";
  if (s === "ASSIGNED" || s === "COLLECTED") return "COLLECTING";
  if (
    s === "WAITING_COLLECTOR" ||
    s === "COLLECTING" ||
    s === "COMPLETED" ||
    s === "CANCELLED"
  )
    return s;
  return s || "WAITING_COLLECTOR";
}

/* =========================
   LOAD POSTS
========================= */
async function loadPosts() {
  try {
    const res = await API.ADMIN_COLLECTION_POSTS.LIST();

    const posts = res.data || [];

    renderDashboard(posts);

    renderPosts(posts);
  } catch (error) {
    console.error(error);
  }
}

/* =========================
   DASHBOARD
========================= */
function renderDashboard(posts) {
  totalPostsEl.textContent = posts.length;

  pendingPostsEl.textContent = posts.filter(
    (p) => p.approval_status === "PENDING",
  ).length;

  completedPostsEl.textContent = posts.filter(
    (p) => collectionFlowKey(p) === "COMPLETED",
  ).length;
}

/* =========================
   BADGE COLOR
========================= */
function getApprovalClass(status) {
  switch (status) {
    case "APPROVED":
      return "approved";

    case "REJECTED":
      return "rejected";

    default:
      return "pending";
  }
}
function formatApprovalStatus(status) {
  const statusMap = {
    PENDING: "Chờ duyệt",
    APPROVED: "Đã duyệt",
    REJECTED: "Từ chối",
  };

  return statusMap[status] || status || "—";
}
/* =========================
   RENDER POSTS
========================= */
function renderPosts(posts) {
  tableBody.innerHTML = posts
    .map((post) => {
      const image =
        post.images?.[0] || post.image_url || "https://placehold.co/100x100";

      return `
      <tr>
        <td>
          <img
            src="${image}"
            class="post-image"
          />
        </td>

        <td>
          <div class="post-title">
            ${post.title}
          </div>
        </td>

        <td>
          <span class="waste-badge">
            ${post.waste_type || "-"}
          </span>
        </td>

        <td>
          <div class="user-name">
            ${post.full_name || "-"}
          </div>
        </td>

        <td>
          <div class="user-email">
            ${post.email || "-"}
          </div>
        </td>

        <td>
          <span class="status-badge ${getApprovalClass(post.approval_status)}">
           ${formatApprovalStatus(post.approval_status)}
          </span>
        </td>

        <td>
          ${post.quantity_value || 0}
          ${post.quantity_unit || ""}
        </td>

        <td>
          <span class="collector-status">
            ${formatCollectionFlowStatus(collectionFlowKey(post))}
          </span>
        </td>

        <td>
          ${
            post.created_at
              ? new Date(post.created_at).toLocaleDateString("vi-VN")
              : "—"
          }
        </td>

        <td>
          <div class="action-buttons">
            ${
              post.approval_status === "PENDING"
                ? `
              <button
                class="btn-action btn-approve"
                onclick="approvePost('${post.id}')"
              >
                <i class="fa-solid fa-check"></i>
                Duyệt
              </button>

              <button
                class="btn-action btn-reject"
                onclick="rejectPost('${post.id}')"
              >
                <i class="fa-solid fa-xmark"></i>
                Từ chối
              </button>
            `
                : ""
            }

            <button
              class="btn-action btn-delete"
              onclick="deletePost('${post.id}')"
            >
              <i class="fa-solid fa-trash"></i>
              Xóa
            </button>
          </div>
        </td>
      </tr>
    `;
    })
    .join("");
}
/* =========================
   APPROVE
========================= */
async function approvePost(id) {
  try {
    await API.ADMIN_COLLECTION_POSTS.APPROVE(id);

    loadPosts();
  } catch (err) {
    console.error(err);
  }
}

/* =========================
   REJECT
========================= */
async function rejectPost(id) {
  try {
    // Lý do không bắt buộc; bấm Cancel thì hủy thao tác. Lý do sẽ gửi kèm thông báo cho người đăng.
    const reason = prompt("Lý do từ chối (có thể để trống):", "");
    if (reason === null) return;

    await API.ADMIN_COLLECTION_POSTS.REJECT(id, reason.trim());

    loadPosts();
  } catch (err) {
    console.error(err);
  }
}

/* =========================
   DELETE
========================= */
async function deletePost(id) {
  try {
    const ok = confirm("Delete this post?");

    if (!ok) return;

    await API.ADMIN_COLLECTION_POSTS.DELETE(id);

    loadPosts();
  } catch (err) {
    console.error(err);
  }
}

loadPosts();
