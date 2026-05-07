function qs(name) {
  const u = new URL(window.location.href);
  return u.searchParams.get(name) || "";
}

function safeNextPage(raw) {
  const d = raw && /^[a-zA-Z0-9._-]+\.html$/i.test(raw) ? raw : "dashboard.html";
  return d;
}

function showMsg(elId, text, kind) {
  const el = document.getElementById(elId);
  if (!el) return;
  el.classList.remove("err", "ok");
  if (!text) {
    el.style.display = "none";
    el.textContent = "";
    return;
  }
  el.textContent = text;
  el.classList.add(kind === "ok" ? "ok" : "err");
  el.style.display = "block";
}

function afterAuthRedirect() {
  const next = safeNextPage(qs("next"));
  window.location.replace(next);
}

document.addEventListener("DOMContentLoaded", () => {
  if (typeof window.ecosortAdminGetJwt === "function" && window.ecosortAdminGetJwt()) {
    afterAuthRedirect();
    return;
  }

  const verifyPanel = document.getElementById("verifyPanel");
  let pendingRegEmail = "";

  document.getElementById("loginForm")?.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    showMsg("loginMsg", "");
    const email = document.getElementById("loginEmail")?.value?.trim();
    const password = document.getElementById("loginPassword")?.value ?? "";
    const btn = document.getElementById("btnLogin");
    btn.disabled = true;
    try {
      const data = await API.ADMIN_AUTH.LOGIN(email, password);
      const token = data.token;
      const adminEmail = data.admin?.email || email;
      window.ecosortAdminSaveSession?.(token, adminEmail);
      afterAuthRedirect();
    } catch (e) {
      showMsg("loginMsg", e.message || "Đăng nhập thất bại", "err");
      btn.disabled = false;
    }
  });

  document.getElementById("registerForm")?.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    showMsg("regMsg", "");
    const fullName = document.getElementById("regName")?.value?.trim();
    const email = document.getElementById("regEmail")?.value?.trim();
    const phone = document.getElementById("regPhone")?.value?.trim() || "";
    const password = document.getElementById("regPassword")?.value ?? "";
    const btn = document.getElementById("btnRegister");
    btn.disabled = true;
    try {
      await API.ADMIN_AUTH.REGISTER({ fullName, email, phone, password });
      pendingRegEmail = email;
      document.getElementById("verifyEmailLabel").textContent = email;
      verifyPanel?.classList.add("visible");
      showMsg(
        "regMsg",
        "Đã gửi OTP — kiểm tra hộp thư (và spam). Điền mã bên dưới để hoàn tất.",
        "ok",
      );
    } catch (e) {
      showMsg("regMsg", e.message || "Đăng ký thất bại", "err");
    } finally {
      btn.disabled = false;
    }
  });

  document.getElementById("btnVerify")?.addEventListener("click", async () => {
    showMsg("regMsg", "");
    const email = pendingRegEmail || document.getElementById("regEmail")?.value?.trim();
    const otp = document.getElementById("otpInput")?.value?.trim();
    const btn = document.getElementById("btnVerify");
    btn.disabled = true;
    try {
      await API.ADMIN_AUTH.VERIFY_EMAIL({ email, otp });
      showMsg("regMsg", "Xác thực xong — bạn có thể đăng nhập cột trái.", "ok");
    } catch (e) {
      showMsg("regMsg", e.message || "OTP không đúng", "err");
    } finally {
      btn.disabled = false;
    }
  });

  document.getElementById("btnResend")?.addEventListener("click", async () => {
    showMsg("regMsg", "");
    const email = pendingRegEmail || document.getElementById("regEmail")?.value?.trim();
    const btn = document.getElementById("btnResend");
    btn.disabled = true;
    try {
      await API.ADMIN_AUTH.RESEND_OTP(email);
      showMsg("regMsg", "Đã gửi lại OTP.", "ok");
    } catch (e) {
      showMsg("regMsg", e.message || "Không gửi lại được", "err");
    } finally {
      btn.disabled = false;
    }
  });
});
