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
  } catch (error) {
    console.error("Failed to load navbar:", error);
  }
}

function setActiveNavLink() {
  const path = window.location.pathname.split("/").pop();
  const activeKey = ["waste.html", "users.html"].includes(path)
    ? path
    : "users.html";
  const items = document.querySelectorAll(".nav-menu .nav-item");

  items.forEach((item) => {
    const anchor = item.querySelector("a");
    if (!anchor) return;

    if (anchor.getAttribute("href") === activeKey) {
      item.classList.add("active");
    } else {
      item.classList.remove("active");
    }
  });
}

document.addEventListener("DOMContentLoaded", loadNavbar);
