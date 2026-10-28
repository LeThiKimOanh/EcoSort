function show(text, ok) {
  const el = document.getElementById("profileMsg");
  if (!el) return;
  el.classList.remove("err", "ok");
  if (!text) {
    el.style.display = "none";
    el.textContent = "";
    return;
  }
  el.textContent = text;
  el.classList.add(ok ? "ok" : "err");
  el.style.display = "block";
}

function placeholderAvatar() {
  return "data:image/svg+xml," + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="88" height="88"><rect fill="#ecfdf5" width="88" height="88"/><text x="50%" y="52%" dominant-baseline="middle" text-anchor="middle" fill="#047857" font-family="sans-serif" font-size="28">A</text></svg>`,
  );
}

async function loadMe() {
  const img = document.getElementById("admAvatarImg");
  const full = document.getElementById("admFullName");
  const mail = document.getElementById("admEmail");
  const phone = document.getElementById("admPhone");
  img.src = placeholderAvatar();
  try {
    const me = await API.ADMIN_AUTH.ME();
    full.value = me.fullName || "";
    mail.value = me.email || "";
    phone.value = me.phone || "";
    if (me.avatarUrl) img.src = me.avatarUrl;
    window.ecosortAdminSetProfile?.(me);
  } catch (e) {
    show(e.message || "Không tải được hồ sơ", false);
    if (e.status === 401 || e.status === 403) {
      window.ecosortAdminLogout?.();
      window.location.replace("portal.html");
    }
  }
}

document.addEventListener("DOMContentLoaded", () => {
  void loadMe();

  document.getElementById("admAvatarPick")?.addEventListener("click", () => {
    document.getElementById("admAvatarInput")?.click();
  });

  document.getElementById("admAvatarInput")?.addEventListener("change", async (ev) => {
    const f = ev.target.files && ev.target.files[0];
    if (!f) return;
    const fd = new FormData();
    fd.append("avatar", f);
    show("");
    try {
      const me = await API.ADMIN_AUTH.AVATAR(fd);
      const img = document.getElementById("admAvatarImg");
      if (me.avatarUrl) img.src = me.avatarUrl;
      window.ecosortAdminSetProfile?.(me);
      show("Đã cập nhật ảnh đại diện.", true);
    } catch (e) {
      show(e.message || "Không upload được ảnh", false);
    }
    ev.target.value = "";
  });

  document.getElementById("admProfileForm")?.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    show("");
    const payload = {
      fullName: document.getElementById("admFullName")?.value?.trim(),
      email: document.getElementById("admEmail")?.value?.trim(),
      phone: document.getElementById("admPhone")?.value?.trim() || "",
    };
    try {
      const me = await API.ADMIN_AUTH.PATCH_ME(payload);
      window.ecosortAdminSetProfile?.(me);
      window.ecosortAdminSetEmailHint?.(me.email);
      document.getElementById("admFullName").value = me.fullName || "";
      document.getElementById("admEmail").value = me.email || "";
      document.getElementById("admPhone").value = me.phone || "";
      const avatar = document.getElementById("admAvatarImg");
      if (me.avatarUrl) avatar.src = me.avatarUrl;
      show("Đã lưu.", true);
    } catch (e) {
      show(e.message || "Lưu thất bại", false);
    }
  });
});
