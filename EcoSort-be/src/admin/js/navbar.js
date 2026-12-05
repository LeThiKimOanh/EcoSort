function topbarAvatarPlaceholder() {
  return (
    "data:image/svg+xml," +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect fill="#ecfdf5" width="40" height="40" rx="20"/><text x="50%" y="52%" dominant-baseline="middle" text-anchor="middle" fill="#047857" font-family="sans-serif" font-size="14">A</text></svg>`,
    )
  );
}

const NAVBAR_CACHE_KEY = "ecosort-admin-navbar-v9";

function renderNavbar(html) {
  const template = document.createElement("template");
  template.innerHTML = html.trim();

  const sidebar = template.content.querySelector("aside.sidebar");
  const topbar = template.content.querySelector("header.topbar");

  if (!sidebar || !topbar) {
    throw new Error("Navbar template is missing the sidebar or topbar.");
  }

  const sidebarPlaceholder = document.getElementById("navbarContainer");
  const topbarPlaceholder = document.getElementById("topbarContainer");

  if (sidebarPlaceholder) {
    sidebarPlaceholder.replaceWith(sidebar);
  } else {
    document
      .querySelector(".dashboard-wrapper > aside.sidebar")
      ?.replaceWith(sidebar);
  }

  if (topbarPlaceholder) {
    topbarPlaceholder.replaceWith(topbar);
  } else {
    document
      .querySelector(".main-content > header.topbar")
      ?.replaceWith(topbar);
  }

  setActiveNavLink();

  const logoutLink = document.getElementById("sidebarLogout");
  if (logoutLink) {
    logoutLink.onclick = (event) => {
      event.preventDefault();
      window.ecosortAdminLogout?.();
      window.location.replace("portal.html");
    };
  }
}

function readCachedNavbar() {
  try {
    return sessionStorage.getItem(NAVBAR_CACHE_KEY) || "";
  } catch (error) {
    console.warn("Unable to read cached navbar:", error);
    return "";
  }
}

async function refreshTopbarAdmin() {
  const nameEl = document.getElementById("topbarAdminName");
  const img = document.getElementById("topbarAdminAvatar");
  if (!nameEl || !img) return;

  img.src = topbarAvatarPlaceholder();

  const hasSession =
    typeof API !== "undefined" && window.ecosortAdminGetJwt?.();
  const cachedProfile = hasSession ? window.ecosortAdminGetProfile?.() : null;
  if (cachedProfile) {
    nameEl.textContent = cachedProfile.fullName || "Admin";
    if (cachedProfile.avatarUrl) img.src = cachedProfile.avatarUrl;
  }

  if (cachedProfile || !hasSession) {
    return;
  }

  try {
    const me = await API.ADMIN_AUTH.ME();
    nameEl.textContent = me.fullName || "Admin";
    if (me.avatarUrl) img.src = me.avatarUrl;
    window.ecosortAdminSetProfile?.(me);
    window.ecosortAdminSetEmailHint?.(me.email);
  } catch {}
}

async function loadNavbar() {
  const cachedHtml = readCachedNavbar();
  if (cachedHtml) {
    try {
      renderNavbar(cachedHtml);
      void refreshTopbarAdmin();
      return;
    } catch (error) {
      console.warn("Ignoring invalid cached navbar:", error);
    }
  }

  const navbarUrl = new URL("navbar.html", window.location.href);
  navbarUrl.searchParams.set("_t", Date.now().toString());

  console.log("NAVBAR URL:", navbarUrl.href);
  let lastError = null;

  for (let attempt = 1; attempt <= 2; attempt += 1) {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch(navbarUrl, {
        signal: controller.signal,
        cache: "no-cache",
      });
      if (!response.ok) {
        throw new Error(
          `Navbar request failed with status ${response.status}.`,
        );
      }
      const html = await response.text();
      renderNavbar(html);
      void refreshTopbarAdmin();
      try {
        sessionStorage.setItem(NAVBAR_CACHE_KEY, html);
      } catch (error) {
        console.warn("Unable to cache navbar:", error);
      }
      return;
    } catch (error) {
      lastError = error;
      if (attempt === 1) {
        console.warn("Retrying navbar load...");
      }
    } finally {
      window.clearTimeout(timeoutId);
    }
  }

  console.error("Failed to load navbar after retry:", lastError);
}

function setActiveNavLink() {
  const path = window.location.pathname.split("/").pop();

  const known = [
    "dashboard.html",
    "users.html",
    "waste.html",
    "scrap-management.html",
    "collector-applications.html",
    "collectors.html",
    "collector-payments.html",
    "admin-profile.html",
    "collection-posts.html",
    "transaction-history.html",
    "chat-management.html",
    "collection-points.html",
  ];

  const activeKey = known.includes(path) ? path : "dashboard.html";

  // Reset active states
  document.querySelectorAll(".nav-item").forEach((item) => {
    item.classList.remove("active", "open");
  });

  document.querySelectorAll(".nav-menu a").forEach((anchor) => {
    anchor.classList.remove("active");
  });

  // Active main navigation
  document.querySelectorAll(".nav-menu > .nav-item > a").forEach((anchor) => {
    const hrefPath = (anchor.getAttribute("href") || "").split("?")[0];

    if (hrefPath === activeKey) {
      const parent = anchor.closest(".nav-item");
      parent?.classList.add("active");
    }
  });

  // Scrap submenu
  if (path === "scrap-management.html") {
    const scope =
      new URLSearchParams(window.location.search).get("scope") || "ai";

    const selectedSubmenu = document.querySelector(
      `[data-scrap-scope="${scope}"]`,
    );

    selectedSubmenu?.classList.add("active");

    const parent = selectedSubmenu?.closest(".nav-item");

    parent?.classList.add("active", "open");
  }

  // Auto open submenu when active
  document.querySelectorAll(".nav-item-with-submenu > a").forEach((anchor) => {
    anchor.addEventListener("click", (event) => {
      const parent = anchor.closest(".nav-item-with-submenu");

      if (!parent) return;

      parent.classList.toggle("open");

      // Nếu đang ở trang quản lý phế liệu thì không chuyển trang
      if (path === "scrap-management.html") {
        event.preventDefault();
      }
    });
  });
}

function prefetchAdminPages() {
  const links = document.querySelectorAll('.nav-menu a[href$=".html"]');
  links.forEach((link) => {
    link.addEventListener(
      "pointerenter",
      () => {
        const href = link.getAttribute("href")?.split("?")[0];
        if (!href) return;
        fetch(href, { cache: "force-cache" }).catch(() => {});
      },
      { once: true },
    );
  });
}

void loadNavbar().then(() => {
  prefetchAdminPages();
});
