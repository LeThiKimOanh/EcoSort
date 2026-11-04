function topbarAvatarPlaceholder() {
  return (
    "data:image/svg+xml," +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect fill="#ecfdf5" width="40" height="40" rx="20"/><text x="50%" y="52%" dominant-baseline="middle" text-anchor="middle" fill="#047857" font-family="sans-serif" font-size="14">A</text></svg>`,
    )
  );
}

const NAVBAR_CACHE_KEY = "ecosort-admin-navbar-v4";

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
  } catch {
    /* im lặng: trang có thể chưa đăng nhập */
  }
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
    "admin-profile.html",
    "collection-posts.html",
  ];
  const activeKey = known.includes(path) ? path : "dashboard.html";
  document.querySelectorAll(".nav-menu > .nav-item").forEach((item) => {
    const anchor = item.querySelector(":scope > a");
    if (!anchor) return;
    const hrefPath = (anchor.getAttribute("href") || "").split("?")[0];
    item.classList.toggle("active", hrefPath === activeKey);
  });
  const scope =
    new URLSearchParams(window.location.search).get("scope") || "ai";
  document.querySelectorAll("[data-scrap-scope]").forEach((anchor) => {
    anchor.classList.toggle(
      "active",
      path === "scrap-management.html" && anchor.dataset.scrapScope === scope,
    );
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
