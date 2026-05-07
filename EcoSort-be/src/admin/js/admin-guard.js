/**
 * Trang quản trị chỉ vào được khi có JWT phiên `/api/admin-auth` trong sessionStorage.
 */
(function adminRouteGuard() {
  try {
    const token =
      typeof window.ecosortAdminGetJwt === "function"
        ? window.ecosortAdminGetJwt()
        : false;
    if (token) return;

    const path = window.location.pathname.split("/").pop() || "";
    const nextSafe = /^[a-zA-Z0-9._-]+\.html$/i.test(path) ? path : "dashboard.html";

    window.location.replace(`portal.html?next=${encodeURIComponent(nextSafe)}`);
  } catch {
    window.location.replace("portal.html");
  }
})();
