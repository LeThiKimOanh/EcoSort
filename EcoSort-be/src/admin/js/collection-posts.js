const tableBody = document.getElementById("postTableBody");

const totalPostsEl = document.getElementById("totalPosts");

const pendingPostsEl = document.getElementById("pendingPosts");

const completedPostsEl = document.getElementById("completedPosts");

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
    (p) => p.collection_status === "COMPLETED",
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
            ${post.approval_status}
          </span>
        </td>

        <td>
          ${post.quantity_value || 0}
          ${post.quantity_unit || ""}
        </td>

        <td>
          <span class="collector-status">
            ${post.collection_status}
          </span>
        </td>

        <td>
          ${new Date(post.created_at).toLocaleDateString()}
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
    await API.ADMIN_COLLECTION_POSTS.REJECT(id);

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
