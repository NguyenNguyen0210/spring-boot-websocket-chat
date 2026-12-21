/**
 * Xử lý kết nối WebSocket (STOMP) và tương tác giao diện cho phòng chat LiveChat.
 */
(function () {
    "use strict";

    // Biểu tượng SVG tối giản cho từng vai trò (Lucide style)
    const ICONS = {
        CUSTOMER: `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24"
            fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/>
            <circle cx="12" cy="7" r="4"/>
        </svg>`,
        AGENT: `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24"
            fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M3 11h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-5Zm0 0a9 9 0 1 1 18 0m0 0v5a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3Z"/>
            <path d="M21 16v2a4 4 0 0 1-4 4h-5"/>
        </svg>`
    };

    // Lấy vai trò từ URL (?role=customer hoặc ?role=agent)
    const params = new URLSearchParams(window.location.search);
    const roleParam = (params.get("role") || "").toLowerCase();

    if (roleParam !== "customer" && roleParam !== "agent") {
        window.location.replace("index.html");
        return;
    }

    const isCustomer = roleParam === "customer";
    const currentUser = {
        role: isCustomer ? "CUSTOMER" : "AGENT",
        name: isCustomer ? "Khách hàng" : "Nhân viên hỗ trợ"
    };

    const peerUser = {
        role: isCustomer ? "AGENT" : "CUSTOMER",
        name: isCustomer ? "Nhân viên hỗ trợ" : "Khách hàng"
    };

    // Các phần tử DOM chính
    const peerAvatarEl = document.getElementById("peer-avatar");
    const peerNameEl = document.getElementById("peer-name");
    const roleBadgeEl = document.getElementById("role-badge");
    const connectionStatusEl = document.getElementById("connection-status");
    const statusTextEl = document.getElementById("status-text");
    const welcomeStateEl = document.getElementById("welcome-state");
    const welcomeTitleEl = document.getElementById("welcome-title");
    const welcomeDescEl = document.getElementById("welcome-desc");
    const chatMessagesEl = document.getElementById("chat-messages");
    const chatFormEl = document.getElementById("chat-form");
    const messageInputEl = document.getElementById("message-input");
    const sendBtnEl = document.getElementById("send-btn");

    let stompClient = null;
    let isConnected = false;

    /**
     * Khởi tạo thông tin giao diện phù hợp với vai trò đã chọn.
     */
    function initRoleUI() {
        peerNameEl.textContent = peerUser.name;
        peerAvatarEl.innerHTML = ICONS[peerUser.role];
        roleBadgeEl.textContent = "Bạn: " + currentUser.name;
        document.title = `LiveChat — ${currentUser.name}`;

        if (isCustomer) {
            welcomeTitleEl.textContent = "Chào mừng bạn đến với LiveChat";
            welcomeDescEl.textContent = "Hãy nhập câu hỏi bên dưới, nhân viên hỗ trợ sẽ phản hồi ngay lập tức.";
        } else {
            welcomeTitleEl.textContent = "Phòng hỗ trợ đã sẵn sàng";
            welcomeDescEl.textContent = "Tin nhắn từ khách hàng sẽ xuất hiện tại đây theo thời gian thực.";
        }
    }

    /**
     * Cập nhật trạng thái kết nối WebSocket trên header.
     */
    function updateConnectionStatus(state, label) {
        isConnected = state === "connected";
        connectionStatusEl.setAttribute("data-state", state);
        statusTextEl.textContent = label;
        updateSendButtonState();
    }

    /**
     * Chỉ cho phép bấm nút gửi khi đã kết nối WebSocket và ô nhập không rỗng.
     */
    function updateSendButtonState() {
        const hasText = messageInputEl.value.trim().length > 0;
        sendBtnEl.disabled = !isConnected || !hasText;
    }

    /**
     * Thiết lập kết nối WebSocket sử dụng giao thức STOMP.
     */
    function connectWebSocket() {
        updateConnectionStatus("connecting", "Đang kết nối...");

        // Tự động chọn ws:// hoặc wss:// tương ứng với giao thức hiện tại của trang
        const wsProtocol = window.location.protocol === "https:" ? "wss:" : "ws:";
        const brokerURL = `${wsProtocol}//${window.location.host}/ws`;

        stompClient = new StompJs.Client({
            brokerURL: brokerURL,
            reconnectDelay: 3000, // Tự động kết nối lại sau 3 giây nếu mất mạng
            heartbeatIncoming: 10000,
            heartbeatOutgoing: 10000,

            // Gọi khi bắt tay WebSocket và STOMP CONNECT thành công
            onConnect: function () {
                updateConnectionStatus("connected", "Đã kết nối");

                // Đăng ký lắng nghe (subscribe) kênh /topic/messages để nhận tin nhắn real-time
                stompClient.subscribe("/topic/messages", function (frame) {
                    const message = JSON.parse(frame.body);
                    renderMessage(message);
                });
            },

            // Gọi khi kết nối WebSocket bị đóng
            onWebSocketClose: function () {
                updateConnectionStatus("disconnected", "Mất kết nối — đang thử lại...");
            },

            // Gọi khi có lỗi ở tầng giao thức STOMP
            onStompError: function (frame) {
                console.error("Lỗi STOMP:", frame.headers["message"]);
                updateConnectionStatus("disconnected", "Lỗi kết nối");
            },

            // Gọi khi không thể mở kết nối WebSocket
            onWebSocketError: function (event) {
                console.error("Lỗi WebSocket:", event);
                updateConnectionStatus("disconnected", "Không thể kết nối");
            }
        });

        stompClient.activate();
    }

    /**
     * Gửi tin nhắn lên server thông qua đích STOMP "/app/chat".
     */
    function sendMessage(event) {
        event.preventDefault();

        const content = messageInputEl.value.trim();
        if (!content || !isConnected || !stompClient) {
            return;
        }

        const payload = {
            sender: currentUser.name,
            role: currentUser.role,
            content: content
        };

        // Gửi frame STOMP SEND tới @MessageMapping("/chat") phía Spring Boot
        stompClient.publish({
            destination: "/app/chat",
            body: JSON.stringify(payload)
        });

        messageInputEl.value = "";
        updateSendButtonState();
        messageInputEl.focus();
    }

    /**
     * Hiển thị một tin nhắn mới lên khung chat và tự động cuộn xuống cuối.
     */
    function renderMessage(message) {
        if (!message || !message.content) {
            return;
        }

        // Ẩn màn hình chào mừng khi có tin nhắn đầu tiên
        welcomeStateEl.classList.add("hidden");

        const isOwnMessage = message.role === currentUser.role;

        const row = document.createElement("div");
        row.className = "message-row " + (isOwnMessage ? "outgoing" : "incoming");

        const avatar = document.createElement("div");
        avatar.className = "msg-avatar";
        avatar.setAttribute("aria-hidden", "true");
        avatar.innerHTML = ICONS[message.role] || ICONS.CUSTOMER;

        const body = document.createElement("div");
        body.className = "msg-body";

        const senderEl = document.createElement("span");
        senderEl.className = "msg-sender";
        senderEl.textContent = message.sender || (isOwnMessage ? currentUser.name : peerUser.name);

        const bubble = document.createElement("div");
        bubble.className = "msg-bubble";
        bubble.textContent = message.content;

        const timeEl = document.createElement("span");
        timeEl.className = "msg-time";
        timeEl.textContent = message.timestamp || "";

        body.appendChild(senderEl);
        body.appendChild(bubble);
        body.appendChild(timeEl);

        row.appendChild(avatar);
        row.appendChild(body);

        chatMessagesEl.appendChild(row);
        chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;
    }

    // Đăng ký sự kiện giao diện
    chatFormEl.addEventListener("submit", sendMessage);
    messageInputEl.addEventListener("input", updateSendButtonState);

    // Đóng kết nối gọn gàng khi rời khỏi trang
    window.addEventListener("beforeunload", function () {
        if (stompClient && stompClient.active) {
            stompClient.deactivate();
        }
    });

    // Khởi chạy
    initRoleUI();
    connectWebSocket();
})();
