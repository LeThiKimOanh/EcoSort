const UNIT_LABEL = { kg: "kg", ta: "tạ", tan: "tấn" };
const PAGE_SIZE = 20;
let offset = 0;
let total = 0;

const money = (value) =>
  `${Math.round(Number(value) || 0).toLocaleString("vi-VN")}đ`;

const weightText = (value) =>
  Number(value).toLocaleString("vi-VN", { maximumFractionDigits: 3 });

const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const rangeText = (line) => {
  const min = line.minPriceVnd;
  const max = line.maxPriceVnd;
  if (min && max) return `Khung admin ${money(min)} – ${money(max)}/kg`;
  if (min) return `Khung admin từ ${money(min)}/kg`;
  if (max) return `Khung admin đến ${money(max)}/kg`;
  return "Chưa lưu khung giá";
};

const readFilters = () => ({
  from: document.getElementById("fromDate").value,
  to: document.getElementById("toDate").value,
  collector: document.getElementById("collectorQuery").value.trim(),
  resident: document.getElementById("residentQuery").value.trim(),
  q: document.getElementById("searchQuery").value.trim(),
});

const setDrawer = (open) => {
  document.getElementById("drawerBackdrop").classList.toggle("open", open);
  document.getElementById("receiptDrawer").classList.toggle("open", open);
  document.getElementById("receiptDrawer").setAttribute("aria-hidden", open ? "false" : "true");
};

const loadList = async () => {
  const filters = readFilters();
  if (filters.from && filters.to && filters.from > filters.to) {
    window.alert("Ngày bắt đầu đang sau ngày kết thúc.");
    return;
  }
  const params = new URLSearchParams({
    limit: String(PAGE_SIZE),
    offset: String(offset),
  });
  if (filters.from) params.set("from", filters.from);
  if (filters.to) params.set("to", filters.to);
  if (filters.collector) params.set("collector", filters.collector);
  if (filters.resident) params.set("resident", filters.resident);
  if (filters.q) params.set("q", filters.q);

  const body = document.getElementById("receiptBody");
  try {
    const data = await API.ADMIN_RECEIPTS.LIST(params.toString());
    total = data.total || 0;
    const items = data.items || [];
    body.innerHTML = items.length
      ? items
          .map((item) => {
            const date = item.completedAt ? new Date(item.completedAt) : null;
            const when = date
              ? `${date.toLocaleDateString("vi-VN")} · ${date.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}`
              : "—";
            const materials = String(item.materialSummary || "").trim() || "—";
            const code = String(item.id || "").slice(0, 8).toUpperCase();
            const person = (name, phone) =>
              `<td class="tx-person"><strong>${escapeHtml(name || "—")}</strong><span>${escapeHtml(phone || "Chưa có số")}</span></td>`;
            return `<tr>
              <td class="tx-code">${escapeHtml(code)}</td>
              <td class="tx-when">${escapeHtml(when)}</td>
              ${person(item.collectorName, item.collectorPhone)}
              ${person(item.residentName, item.residentPhone)}
              <td class="tx-clip" title="${escapeHtml(item.address || "")}">${escapeHtml(item.address || "—")}</td>
              <td class="tx-clip" title="${escapeHtml(materials)}">${escapeHtml(materials)}</td>
              <td class="tx-money">${money(item.totalAmount)}</td>
              <td><button class="row-action" type="button" data-id="${escapeHtml(item.id)}"><i class="fa-solid fa-receipt"></i> Xem</button></td>
            </tr>`;
          })
          .join("")
      : `<tr><td class="empty-state" colspan="8">Chưa có biên lai nào khớp bộ lọc.</td></tr>`;
    const page = Math.floor(offset / PAGE_SIZE) + 1;
    const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    document.getElementById("pageInfo").textContent = total === 0 ? "" : `Trang ${page} / ${pages}`;
    document.getElementById("btnPrev").disabled = offset <= 0;
    document.getElementById("btnNext").disabled = offset + PAGE_SIZE >= total;
  } catch (error) {
    body.innerHTML = `<tr><td class="empty-state" colspan="8">${escapeHtml(error.message || "Không tải được danh sách.")}</td></tr>`;
  }
};

const openReceipt = async (id) => {
  const content = document.getElementById("drawerContent");
  setDrawer(true);
  content.textContent = "Đang tải...";
  try {
    const res = await API.ADMIN_RECEIPTS.GET(id);
    const receipt = res.data;
    const when = receipt.completedAt
      ? new Date(receipt.completedAt).toLocaleString("vi-VN")
      : "";
    const lines = (receipt.lines || [])
      .map(
        (line) => `<tr>
          <td>
            <strong>${escapeHtml(line.materialName)}</strong>
            <div class="range">${escapeHtml(rangeText(line))}</div>
          </td>
          <td>${weightText(line.weight)} ${UNIT_LABEL[line.unit] || escapeHtml(line.unit)}<br>${money(line.unitPriceVnd)}/kg</td>
          <td class="amount">${money(line.lineAmount)}</td>
        </tr>`,
      )
      .join("");
    const photo = receipt.photos?.[0]?.imageUrl || "";
    const phone = (value) =>
      value
        ? `<a href="tel:${escapeHtml(value)}">${escapeHtml(value)}</a>`
        : `<em>Chưa có số</em>`;
    content.innerHTML = `<article class="paper">
      <div class="paper-brand">
        <div class="paper-mark"><i class="fa-solid fa-leaf"></i></div>
        <h3>Biên lai thu gom</h3>
        <div class="code">Mã ${escapeHtml(String(receipt.id).slice(0, 8).toUpperCase())}</div>
        <div class="when">${escapeHtml(when)}</div>
      </div>
      <div class="dash"></div>
      <div class="parties">
        <div class="party-card"><span>Người thu gom</span><strong>${escapeHtml(receipt.collectorName)}</strong>${phone(receipt.collectorPhone)}</div>
        <div class="party-card"><span>Người dân</span><strong>${escapeHtml(receipt.residentName)}</strong>${phone(receipt.residentPhone)}</div>
      </div>
      <div class="dash"></div>
      <div class="address-label">Địa chỉ thu gom</div>
      <div class="address-value">${escapeHtml(receipt.address || "—")}</div>
      <div class="dash"></div>
      <table class="line-table">
        <thead><tr><th>Phế liệu</th><th>Cân</th><th></th></tr></thead>
        <tbody>${lines || `<tr><td colspan="3">Chưa có dòng cân.</td></tr>`}</tbody>
      </table>
      <div class="dash"></div>
      <div class="total-row"><span>Tổng cộng</span><b>${money(receipt.totalAmount)}</b></div>
      <div class="pay-pill">Thanh toán tiền mặt</div>
      ${
        photo
          ? `<img class="proof" src="${escapeHtml(photo)}" alt="Ảnh minh chứng giao dịch" data-full="${escapeHtml(photo)}" />
             <div class="proof-caption">Ảnh minh chứng giao dịch · bấm để phóng to</div>`
          : ""
      }
      <div class="paper-foot">Mã đơn ${escapeHtml(receipt.id)}</div>
    </article>`;
  } catch (error) {
    content.textContent = error.message || "Không tải được biên lai.";
  }
};

document.getElementById("btnSearch").addEventListener("click", () => {
  offset = 0;
  loadList();
});
document.getElementById("btnClear").addEventListener("click", () => {
  ["fromDate", "toDate", "collectorQuery", "residentQuery", "searchQuery"].forEach((id) => {
    document.getElementById(id).value = "";
  });
  offset = 0;
  loadList();
});
["searchQuery", "collectorQuery", "residentQuery"].forEach((id) => {
  document.getElementById(id).addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      offset = 0;
      loadList();
    }
  });
});
document.getElementById("btnPrev").addEventListener("click", () => {
  offset = Math.max(0, offset - PAGE_SIZE);
  loadList();
});
document.getElementById("btnNext").addEventListener("click", () => {
  if (offset + PAGE_SIZE < total) {
    offset += PAGE_SIZE;
    loadList();
  }
});
document.getElementById("receiptBody").addEventListener("click", (event) => {
  const button = event.target.closest("button[data-id]");
  if (button) openReceipt(button.dataset.id);
});
document.getElementById("closeDrawerBtn").addEventListener("click", () => setDrawer(false));
document.getElementById("drawerBackdrop").addEventListener("click", () => setDrawer(false));
document.getElementById("drawerContent").addEventListener("click", (event) => {
  const photo = event.target.closest(".proof");
  if (!photo) return;
  const box = document.getElementById("photoLightbox");
  document.getElementById("photoLightboxImg").src = photo.dataset.full || photo.src;
  box.classList.add("open");
});
document.getElementById("photoLightbox").addEventListener("click", (event) => {
  event.currentTarget.classList.remove("open");
});

loadList();
