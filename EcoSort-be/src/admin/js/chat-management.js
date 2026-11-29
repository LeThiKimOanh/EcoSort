const CHAT_PAGE_SIZE = 30;
const MESSAGE_PAGE_SIZE = 50;

const chatTableBody = document.getElementById("chatTableBody");
const chatResultCount = document.getElementById("chatResultCount");
const chatLoadError = document.getElementById("chatLoadError");
const chatPageLabel = document.getElementById("chatPageLabel");
const previousPageButton = document.getElementById("previousPage");
const nextPageButton = document.getElementById("nextPage");
const chatModal = document.getElementById("chatModal");
const chatDetailContent = document.getElementById("chatDetailContent");
const chatMessages = document.getElementById("chatMessages");
const chatHistoryError = document.getElementById("chatHistoryError");
const loadOlderMessagesButton = document.getElementById("loadOlderMessages");

let pageOffset = 0;
let totalChats = 0;
let activeConversationId = null;
let activeChatCollectorId = null;
let loadedMessages = [];
let messageOffset = 0;
let hasOlderMessages = false;
let detailRequestId = 0;

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });
}

function safeHttpsUrl(value) {
  try {
    const url = new URL(String(value));
    return url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
}

function formatDateTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" });
}

function getStatusMarkup(status) {
  const normalized = String(status || "").toUpperCase();
  const active = normalized === "ACTIVE";
  const label = active ? "Đang hoạt động" : "Đã đóng";
  return `<span class="chat-status ${active ? "chat-status-active" : "chat-status-closed"}">${label}</span>`;
}

function getLastMessageText(chat) {
  if (chat.last_message) return chat.last_message;
  if (chat.last_message_type === "image" || chat.last_image_url) {
    return "Ảnh đính kèm";
  }
  return "Chưa có tin nhắn";
}

function renderChatRows(chats) {
  if (!chats.length) {
    chatTableBody.innerHTML =
      '<tr><td colspan="8" class="chat-empty">Không tìm thấy phòng chat phù hợp.</td></tr>';
    return;
  }

  chatTableBody.innerHTML = chats
    .map(
      (chat) => `
        <tr>
          <td><span class="chat-code">${escapeHtml(chat.conversation_id)}</span></td>
          <td class="chat-person-cell">
            <div class="chat-person-name">${escapeHtml(chat.owner_name || "—")}</div>
            <span class="chat-person-secondary">${escapeHtml(chat.owner_phone || "Chưa có số điện thoại")}</span>
          </td>
          <td class="chat-person-cell">
            <div class="chat-person-name">${escapeHtml(chat.collector_name || "—")}</div>
            <span class="chat-person-secondary">${escapeHtml(chat.collector_phone || "Chưa có số điện thoại")}</span>
          </td>
          <td><span class="chat-code">${escapeHtml(chat.post_id)}</span></td>
          <td><span class="chat-last-message">${escapeHtml(getLastMessageText(chat))}</span></td>
          <td>${escapeHtml(formatDateTime(chat.last_message_at))}</td>
          <td>${getStatusMarkup(chat.status)}</td>
          <td>
            <button class="chat-button chat-button-secondary" type="button" data-open-chat="${escapeHtml(chat.conversation_id)}">
              <i class="fa-regular fa-eye"></i> Xem
            </button>
          </td>
        </tr>
      `,
    )
    .join("");
}

async function loadChats() {
  chatLoadError.hidden = true;
  chatLoadError.textContent = "";
  chatTableBody.innerHTML =
    '<tr><td colspan="8" class="chat-empty">Đang tải dữ liệu...</td></tr>';

  const params = new URLSearchParams({
    limit: String(CHAT_PAGE_SIZE),
    offset: String(pageOffset),
    search: document.getElementById("chatSearch").value.trim(),
    status: document.getElementById("chatStatus").value,
  });
  params.set("_", String(Date.now()));

  try {
    const result = await API.ADMIN_CHATS.LIST(params.toString());
    const chats = Array.isArray(result.data) ? result.data : [];
    totalChats = Number(result.pagination?.total || 0);
    chatResultCount.textContent = `${totalChats.toLocaleString("vi-VN")} phòng chat`;
    renderChatRows(chats);

    const firstItem = totalChats ? pageOffset + 1 : 0;
    const lastItem = Math.min(pageOffset + chats.length, totalChats);
    chatPageLabel.textContent = `${firstItem}–${lastItem} / ${totalChats}`;
    previousPageButton.disabled = pageOffset <= 0;
    nextPageButton.disabled = pageOffset + chats.length >= totalChats;
  } catch (error) {
    console.error("ADMIN CHAT LIST ERROR:", error);
    chatTableBody.innerHTML =
      '<tr><td colspan="8" class="chat-empty">Không thể tải danh sách phòng chat.</td></tr>';
    chatLoadError.textContent = error.message || "Không thể tải danh sách chat.";
    chatLoadError.hidden = false;
    chatResultCount.textContent = "Tải dữ liệu thất bại";
    chatPageLabel.textContent = "";
    previousPageButton.disabled = true;
    nextPageButton.disabled = true;
  }
}

function detailItem(label, value) {
  return `
    <div class="chat-info-item">
      <span>${escapeHtml(label)}</span>
      <strong>${escapeHtml(value || "—")}</strong>
    </div>
  `;
}

function participantCard(title, person) {
  const name = person.name || "Chưa cập nhật";
  const avatarUrl = safeHttpsUrl(person.avatar_url);
  const avatar = avatarUrl
    ? `<img class="chat-avatar" src="${escapeHtml(avatarUrl)}" alt="" />`
    : `<div class="chat-avatar-placeholder" aria-hidden="true">${escapeHtml(name.charAt(0).toUpperCase())}</div>`;
  return `
    <article class="chat-detail-card">
      <h3>${escapeHtml(title)}</h3>
      <div class="chat-participant">
        ${avatar}
        <div>
          <div class="chat-participant-name">${escapeHtml(name)}</div>
          <div class="chat-participant-info">
            ID: ${escapeHtml(person.id)}<br />
            SĐT: ${escapeHtml(person.phone || "Chưa có")}
          </div>
        </div>
      </div>
    </article>
  `;
}

function renderChatDetails(chat) {
  chatDetailContent.innerHTML = `
    <div class="chat-detail-grid">
      ${participantCard("Người dân", {
        id: chat.owner_id,
        name: chat.owner_name,
        phone: chat.owner_phone,
        avatar_url: chat.owner_avatar_url,
      })}
      ${participantCard("Người thu gom", {
        id: chat.collector_id,
        name: chat.collector_name,
        phone: chat.collector_phone,
        avatar_url: chat.collector_avatar_url,
      })}
      <article class="chat-detail-card">
        <h3>Thông tin giao dịch</h3>
        <div class="chat-info-list">
          ${detailItem("Mã phòng chat", chat.conversation_id)}
          ${detailItem("Mã offer", chat.offer_code)}
          ${detailItem("Mã đơn thu gom", chat.post_id)}
          ${detailItem("Loại rác", chat.waste_type)}
          ${detailItem(
            "Khối lượng",
            [chat.quantity_value, chat.quantity_unit].filter(Boolean).join(" "),
          )}
          ${detailItem("Địa chỉ", chat.address)}
          ${detailItem("Trạng thái giao dịch", chat.transaction_status)}
          ${detailItem("Thời gian tạo đơn", formatDateTime(chat.post_created_at))}
          ${detailItem("Người thu gom đến", formatDateTime(chat.collector_arrived_at))}
          ${detailItem("Thời gian hoàn tất", formatDateTime(chat.collector_completed_at))}
          ${detailItem("Người dân xác nhận", formatDateTime(chat.resident_confirmed_at))}
        </div>
      </article>
      <article class="chat-detail-card">
        <h3>Trạng thái phòng</h3>
        ${getStatusMarkup(chat.status)}
        <div class="chat-detail-meta">
          Tạo lúc: ${escapeHtml(formatDateTime(chat.created_at))}<br />
          Đóng lúc: ${escapeHtml(formatDateTime(chat.closed_at))}
        </div>
      </article>
    </div>
  `;
}

function renderMessages(messages) {
  if (!messages.length) {
    chatMessages.innerHTML =
      '<p class="chat-empty">Phòng chat chưa có tin nhắn.</p>';
    return;
  }
  chatMessages.innerHTML = messages
    .map((message) => {
      const senderClass =
        String(message.sender_id) === String(activeChatCollectorId)
          ? "chat-message-collector"
          : "";
      const imageUrl = safeHttpsUrl(message.image_url);
      const attachment =
        message.message_type === "image" && imageUrl
          ? `<a href="${escapeHtml(imageUrl)}" target="_blank" rel="noopener noreferrer"><img class="chat-message-image" src="${escapeHtml(imageUrl)}" alt="Ảnh đính kèm" loading="lazy" /></a>`
          : "";
      const text = message.message
        ? `<div class="chat-message-text">${escapeHtml(message.message)}</div>`
        : "";
      return `
        <article class="chat-message ${senderClass}">
          <div class="chat-message-head">
            <span class="chat-message-sender">${escapeHtml(message.sender_name || "Người dùng")}</span>
            <time class="chat-message-time">${escapeHtml(formatDateTime(message.created_at))}</time>
          </div>
          ${text}
          ${attachment}
        </article>
      `;
    })
    .join("");
}

async function loadMessagePage({ older = false } = {}) {
  if (!activeConversationId) return;
  const requestedConversationId = activeConversationId;
  chatHistoryError.hidden = true;
  chatHistoryError.textContent = "";
  loadOlderMessagesButton.disabled = true;
  const requestOffset = older ? messageOffset : 0;
  const params = new URLSearchParams({
    limit: String(MESSAGE_PAGE_SIZE),
    offset: String(requestOffset),
    _: String(Date.now()),
  });

  try {
    const result = await API.ADMIN_CHATS.MESSAGES(
      requestedConversationId,
      params.toString(),
    );
    if (requestedConversationId !== activeConversationId) return;
    const items = Array.isArray(result.data) ? result.data : [];
    if (older) {
      const previousScrollHeight = chatMessages.scrollHeight;
      const previousScrollTop = chatMessages.scrollTop;
      loadedMessages = [...items, ...loadedMessages];
      messageOffset += items.length;
      renderMessages(loadedMessages);
      chatMessages.scrollTop =
        previousScrollTop + chatMessages.scrollHeight - previousScrollHeight;
    } else {
      loadedMessages = items;
      messageOffset = items.length;
      renderMessages(loadedMessages);
      chatMessages.scrollTop = chatMessages.scrollHeight;
    }
    hasOlderMessages = Boolean(result.pagination?.hasMore);
    loadOlderMessagesButton.hidden = !hasOlderMessages;
  } catch (error) {
    if (requestedConversationId !== activeConversationId) return;
    console.error("ADMIN CHAT HISTORY ERROR:", error);
    chatHistoryError.textContent =
      error.message || "Không thể tải lịch sử tin nhắn.";
    chatHistoryError.hidden = false;
  } finally {
    if (requestedConversationId === activeConversationId) {
      loadOlderMessagesButton.disabled = false;
    }
  }
}

async function openChat(conversationId) {
  activeConversationId = conversationId;
  loadedMessages = [];
  messageOffset = 0;
  hasOlderMessages = false;
  detailRequestId += 1;
  const requestId = detailRequestId;
  chatModal.hidden = false;
  document.body.style.overflow = "hidden";
  chatDetailContent.innerHTML =
    '<p class="chat-empty">Đang tải thông tin phòng chat...</p>';
  chatMessages.innerHTML = '<p class="chat-empty">Đang tải hội thoại...</p>';
  loadOlderMessagesButton.hidden = true;
  chatHistoryError.hidden = true;

  try {
    const detailResult = await API.ADMIN_CHATS.DETAIL(conversationId);
    if (requestId !== detailRequestId) return;
    const chat = detailResult.data;
    activeChatCollectorId = chat.collector_id;
    renderChatDetails(chat);
    await loadMessagePage();
  } catch (error) {
    if (requestId !== detailRequestId) return;
    console.error("ADMIN CHAT DETAIL ERROR:", error);
    chatDetailContent.innerHTML =
      '<p class="chat-history-error">Không thể tải thông tin phòng chat.</p>';
    chatMessages.innerHTML =
      '<p class="chat-empty">Không thể tải lịch sử tin nhắn.</p>';
  }
}

function closeChatModal() {
  detailRequestId += 1;
  activeConversationId = null;
  activeChatCollectorId = null;
  chatModal.hidden = true;
  document.body.style.overflow = "";
}

document.getElementById("chatFilters").addEventListener("submit", (event) => {
  event.preventDefault();
  pageOffset = 0;
  loadChats();
});

document.getElementById("chatStatus").addEventListener("change", () => {
  pageOffset = 0;
  loadChats();
});

document.getElementById("reloadChats").addEventListener("click", () => {
  loadChats();
});

previousPageButton.addEventListener("click", () => {
  pageOffset = Math.max(pageOffset - CHAT_PAGE_SIZE, 0);
  loadChats();
});

nextPageButton.addEventListener("click", () => {
  if (pageOffset + CHAT_PAGE_SIZE < totalChats) {
    pageOffset += CHAT_PAGE_SIZE;
    loadChats();
  }
});

chatTableBody.addEventListener("click", (event) => {
  const button = event.target.closest("[data-open-chat]");
  if (button) openChat(button.dataset.openChat);
});

document
  .getElementById("closeChatModal")
  .addEventListener("click", closeChatModal);
chatModal.addEventListener("click", (event) => {
  if (event.target.matches("[data-close-chat]")) closeChatModal();
});
loadOlderMessagesButton.addEventListener("click", () =>
  loadMessagePage({ older: true }),
);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !chatModal.hidden) closeChatModal();
});

void loadChats();
