function topbarAvatarPlaceholder() {
  return (
    "data:image/svg+xml," +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect fill="#ecfdf5" width="40" height="40" rx="20"/><text x="50%" y="52%" dominant-baseline="middle" text-anchor="middle" fill="#047857" font-family="sans-serif" font-size="14">A</text></svg>`,
    )
  );
}

async function refreshTopbarAdmin() {
  const nameEl = document.getElementById("topbarAdminName");
  const img = document.getElementById("topbarAdminAvatar");
  if (!nameEl || !img) return;
  img.src = topbarAvatarPlaceholder();

  try {
    if (typeof API === "undefined" || !window.ecosortAdminGetJwt?.()) return;
    const me = await API.ADMIN_AUTH.ME();
    nameEl.textContent = me.fullName || "Admin";
    if (me.avatarUrl) img.src = me.avatarUrl;
    window.ecosortAdminSetEmailHint?.(me.email);
  } catch {
    /* im lặng: trang có thể chưa đăng nhập */
  }
}

async function loadNavbar() {
  try {
    const response = await fetch("navbar.html");
    const html = await response.text();
    const template = document.createElement("template");
    template.innerHTML = html.trim();

    const sidebar = template.content.querySelector("aside.sidebar");
    const topbar = template.content.querySelector("header.topbar");

    const sidebarPlaceholder = document.getElementById("navbarContainer");
    const topbarPlaceholder = document.getElementById("topbarContainer");

    if (sidebar && sidebarPlaceholder) {
      sidebarPlaceholder.replaceWith(sidebar);
    }

    if (topbar && topbarPlaceholder) {
      topbarPlaceholder.replaceWith(topbar);
    }

    setActiveNavLink();

    document.getElementById("sidebarLogout")?.addEventListener("click", (e) => {
      e.preventDefault();
      window.ecosortAdminLogout?.();
      window.location.replace("portal.html");
    });

    await refreshTopbarAdmin();
  } catch (error) {
    console.error("Failed to load navbar:", error);
  }
}

function setActiveNavLink() {
  const path = window.location.pathname.split("/").pop();
  const known = [
    "dashboard.html",
    "users.html",
    "waste.html",
    "collector-applications.html",
    "admin-profile.html",
  ];
  const activeKey = known.includes(path) ? path : "dashboard.html";
  const items = document.querySelectorAll(".nav-menu .nav-item");

  items.forEach((item) => {
    const anchor = item.querySelector("a");
    if (!anchor) return;

    const href = anchor.getAttribute("href");
    if (href === "#") return;

    if (href === activeKey) {
      item.classList.add("active");
    } else {
      item.classList.remove("active");
    }
  });
}

document.addEventListener("DOMContentLoaded", loadNavbar);
