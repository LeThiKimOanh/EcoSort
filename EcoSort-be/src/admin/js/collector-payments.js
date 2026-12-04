let paymentStatus = "ALL";
let activeManagementPanel = "payments";

function escapePaymentText(value) {
  const node = document.createElement("span");
  node.textContent = value == null ? "" : String(value);
  return node.innerHTML.replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function paymentStatusText(status) {
  if (status === "PENDING_CONFIRMATION") return "Chờ xác nhận";
  if (status === "PAID") return "Đã thanh toán";
  if (status === "REJECTED") return "Bị từ chối";
  return "Chưa gửi xác nhận";
}

function paymentStatusClass(status) {
  if (status === "PENDING_CONFIRMATION") return "pending";
  if (status === "PAID") return "paid";
  if (status === "REJECTED") return "rejected";
  return "";
}

function formatPaymentDate(value) {
  return value ? new Date(value).toLocaleString("vi-VN") : "—";
}

function formatPaymentAmount(value) {
  return `${Number(value || 0).toLocaleString("vi-VN")} VNĐ`;
}

async function loadCollectorPayments() {
  const tbody = document.getElementById("paymentRows");
  tbody.innerHTML = `<tr><td colspan="10">Đang tải giao dịch...</td></tr>`;
  try {
    const data = await API.ADMIN_COLLECTOR_PAYMENTS.LIST(paymentStatus);
    const payments = data.payments || [];
    if (!payments.length) {
      tbody.innerHTML = `<tr><td colspan="10" style="text-align:center;color:#64748b">Không có giao dịch.</td></tr>`;
      return;
    }
    tbody.innerHTML = payments.map((payment) => `
      <tr>
        <td><strong>${escapePaymentText(payment.paymentCode)}</strong></td>
        <td>${escapePaymentText(payment.collectorName || "—")}<div class="payment-muted">${escapePaymentText(payment.phone || "—")}</div></td>
        <td>${escapePaymentText(payment.packageName)}<div class="payment-muted">1 tháng</div></td>
        <td>${formatPaymentAmount(payment.amount)}${payment.amountReceived == null ? "" : `<div class="payment-muted">Thực nhận: ${formatPaymentAmount(payment.amountReceived)}</div>`}</td>
        <td>${payment.subscriptionStartsAt ? `Từ: ${formatPaymentDate(payment.subscriptionStartsAt)}<div class="payment-muted">Đến: ${formatPaymentDate(payment.subscriptionEndsAt)}</div>` : "Chưa kích hoạt"}</td>
        <td>${escapePaymentText(payment.bankTransactionId || "—")}</td>
        <td>${payment.receiptUrl ? `<a class="receipt-link" href="${escapePaymentText(payment.receiptUrl)}" target="_blank" rel="noopener noreferrer">Xem ảnh</a>` : "—"}</td>
        <td>${formatPaymentDate(payment.submittedAt || payment.createdAt)}</td>
        <td><span class="payment-badge ${paymentStatusClass(payment.status)}">${paymentStatusText(payment.status)}</span>${payment.rejectionReason ? `<div class="payment-muted">${escapePaymentText(payment.rejectionReason)}</div>` : ""}</td>
        <td>${payment.status === "PENDING_CONFIRMATION" ? `<div class="payment-actions"><button type="button" class="payment-confirm" data-action="confirm" data-id="${payment.id}">Đã nhận tiền</button><button type="button" class="payment-reject" data-action="reject" data-id="${payment.id}">Từ chối</button></div>` : payment.status === "PAID" ? "Đã xử lý" : payment.status === "REJECTED" ? "Đã từ chối" : "Chưa gửi xác nhận"}</td>
      </tr>
    `).join("");
    tbody.querySelectorAll("[data-action='confirm']").forEach((button) => {
      button.addEventListener("click", () => confirmCollectorPayment(button.dataset.id));
    });
    tbody.querySelectorAll("[data-action='reject']").forEach((button) => {
      button.addEventListener("click", () => rejectCollectorPayment(button.dataset.id));
    });
  } catch (error) {
    if (error.status === 401 || error.status === 403) {
      window.location.replace("portal.html?next=collector-payments.html");
      return;
    }
    tbody.innerHTML = `<tr><td colspan="10" style="color:#b91c1c">${escapePaymentText(error.message)}</td></tr>`;
  }
}

async function loadTrialSubscriptions() {
  const tbody = document.getElementById("trialRows");
  tbody.innerHTML = `<tr><td colspan="6">Đang tải danh sách dùng thử...</td></tr>`;
  try {
    const data = await API.ADMIN_COLLECTOR_SUBSCRIPTIONS.TRIALS();
    const trials = data.trials || [];
    document.getElementById("trialCount").textContent = `(${trials.length})`;
    if (!trials.length) {
      tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;color:#64748b">Không có Collector nào đang hoặc đã dùng thử mà chưa phát sinh yêu cầu thanh toán.</td></tr>`;
      return;
    }
    tbody.innerHTML = trials.map((trial) => `
      <tr>
        <td>${escapePaymentText(trial.fullName || "—")}<div class="payment-muted">${escapePaymentText(trial.phone || "—")}</div></td>
        <td>Collector<div class="payment-muted">Miễn phí tháng đầu</div></td>
        <td><span class="payment-badge ${trial.status === "EXPIRED" ? "expired" : "pending"}">${trial.status === "EXPIRED" ? "Đã hết hạn" : "Đang dùng thử"}</span></td>
        <td>${formatPaymentDate(trial.startsAt)}</td>
        <td>${formatPaymentDate(trial.endsAt)}</td>
        <td>${trial.status === "EXPIRED" ? "0 ngày" : `${Number(trial.remainingDays)} ngày`}</td>
      </tr>
    `).join("");
  } catch (error) {
    if (error.status === 401 || error.status === 403) {
      window.location.replace("portal.html?next=collector-payments.html");
      return;
    }
    tbody.innerHTML = `<tr><td colspan="6" style="color:#b91c1c">${escapePaymentText(error.message)}</td></tr>`;
  }
}

async function confirmCollectorPayment(id) {
  const input = window.prompt("Nhập số tiền thực tế đã nhận (VNĐ):", "29000");
  if (input === null) return;
  const amountReceived = Number(input.replace(/[,.\\s]/g, ""));
  if (!Number.isInteger(amountReceived) || amountReceived <= 0) {
    window.alert("Số tiền không hợp lệ.");
    return;
  }
  if (!window.confirm("Xác nhận đã nhận đủ tiền? Thao tác này sẽ gia hạn gói thêm một tháng.")) return;
  try {
    await API.ADMIN_COLLECTOR_PAYMENTS.CONFIRM(id, amountReceived);
    window.alert("Đã xác nhận thanh toán và gia hạn gói.");
    await loadCollectorPayments();
  } catch (error) {
    window.alert(error.message || "Không thể xác nhận thanh toán.");
  }
}

async function rejectCollectorPayment(id) {
  const reason = window.prompt("Nhập lý do từ chối (ít nhất 5 ký tự):");
  if (reason === null) return;
  if (reason.trim().length < 5) {
    window.alert("Lý do cần có ít nhất 5 ký tự.");
    return;
  }
  try {
    await API.ADMIN_COLLECTOR_PAYMENTS.REJECT(id, reason.trim());
    window.alert("Đã từ chối yêu cầu thanh toán.");
    await loadCollectorPayments();
  } catch (error) {
    window.alert(error.message || "Không thể từ chối thanh toán.");
  }
}

document.querySelectorAll(".subscription-management-tab").forEach((button) => {
  button.addEventListener("click", (event) => {
    event.preventDefault();
    activeManagementPanel = button.dataset.panel;
    document.querySelectorAll(".subscription-management-tab").forEach((tab) => {
      const selected = tab === button;
      tab.classList.toggle("active", selected);
      tab.setAttribute("aria-selected", String(selected));
    });
    document.getElementById("trialPanel").style.display =
      activeManagementPanel === "trials" ? "" : "none";
    document.getElementById("paymentsPanel").style.display =
      activeManagementPanel === "payments" ? "" : "none";
    if (activeManagementPanel === "trials") {
      void loadTrialSubscriptions();
    } else {
      void loadCollectorPayments();
    }
  });
});
document.querySelectorAll(".payment-tab").forEach((button) => {
  button.addEventListener("click", (event) => {
    event.preventDefault();
    paymentStatus = button.dataset.status;
    document.querySelectorAll(".payment-tab").forEach((tab) =>
      tab.classList.toggle("active", tab === button),
    );
    void loadCollectorPayments();
  });
});
document.getElementById("reloadPayments").addEventListener("click", () => {
  if (activeManagementPanel === "trials") {
    void loadTrialSubscriptions();
  } else {
    void loadCollectorPayments();
  }
});
void loadCollectorPayments();
