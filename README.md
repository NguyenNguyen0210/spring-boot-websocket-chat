# LiveChat — Ứng dụng Chat Hỗ Trợ Khách Hàng với Spring Boot WebSocket & STOMP

Bài tập môn **Lập trình Web**: Tìm hiểu cơ chế hoạt động của **WebSocket** và vận dụng **Spring Boot WebSocket + STOMP** xây dựng chức năng chat hỗ trợ khách hàng theo thời gian thực.

| Thông tin | Chi tiết |
| :--- | :--- |
| **Sinh viên thực hiện** | Nguyễn Nguyên |
| **Trường** | Đại học Sư phạm Kỹ thuật TP.HCM (HCMUTE) |
| **Môn học** | Lập trình Web |

---

## 1. Giới thiệu bài tập

**LiveChat** là ứng dụng web mô phỏng hệ thống chăm sóc khách hàng trực tuyến giữa hai vai trò:

- **Khách hàng (Customer)**: gửi câu hỏi, yêu cầu hỗ trợ.
- **Nhân viên hỗ trợ (Support Agent)**: tiếp nhận và phản hồi trực tiếp theo thời gian thực.

Mục tiêu của bài tập là minh họa rõ ràng cách thiết lập kết nối hai chiều (full-duplex) bằng WebSocket và giao thức nhắn tin STOMP trong Spring Boot mà không cần cơ sở dữ liệu hay các thành phần phức tạp.

---

## 2. WebSocket là gì?

**WebSocket** (chuẩn RFC 6455) là một giao thức truyền thông ở tầng ứng dụng cho phép thiết lập **kết nối hai chiều (full-duplex) và duy trì liên tục (persistent)** giữa trình duyệt (client) và máy chủ (server) chỉ trên một kết nối TCP duy nhất.

Nhờ đó, cả client và server đều có thể chủ động gửi dữ liệu cho nhau bất cứ lúc nào với độ trễ thấp, không cần client phải liên tục gửi request hỏi server.

---

## 3. Cơ chế hoạt động của WebSocket

Vòng đời của một kết nối WebSocket gồm 3 giai đoạn:

1. **Opening Handshake (Bắt tay khởi tạo)**:
   - Client gửi một HTTP GET request kèm các header đặc biệt: `Upgrade: websocket`, `Connection: Upgrade`, `Sec-WebSocket-Key`.
   - Server xác nhận và trả về mã trạng thái **`101 Switching Protocols`**.
   - Từ thời điểm này, kết nối HTTP được nâng cấp sang giao thức WebSocket (`ws://` hoặc `wss://`).
2. **Trao đổi dữ liệu (Full-Duplex Frames)**:
   - Hai bên gửi và nhận dữ liệu dưới dạng các khung (frame) rất nhẹ (header chỉ từ 2–14 byte) mà không cần lặp lại HTTP headers.
3. **Đóng kết nối (Closing Handshake)**:
   - Một trong hai bên gửi Close frame để đóng kết nối TCP gọn gàng (ví dụ khi người dùng đóng tab).

---

## 4. So sánh HTTP và WebSocket

| Tiêu chí | HTTP | WebSocket |
| :--- | :--- | :--- |
| **Mô hình giao tiếp** | Request – Response (một chiều, client chủ động hỏi) | Full-Duplex (hai chiều đồng thời, server chủ động đẩy dữ liệu) |
| **Vòng đời kết nối** | Ngắn hạn, đóng/tái sử dụng theo từng cặp request–response | Duy trì liên tục cho đến khi một bên chủ động đóng |
| **Chi phí gói tin (Overhead)** | Cao (mỗi request lặp lại đầy đủ HTTP headers, cookies) | Rất thấp (chỉ gửi header lúc handshake, sau đó truyền frame nhỏ) |
| **Độ trễ (Latency)** | Cao hơn nếu dùng polling để cập nhật dữ liệu mới | Rất thấp, phù hợp cho ứng dụng thời gian thực (real-time) |
| **Ứng dụng tiêu biểu** | REST API, tải trang web, CRUD thông thường | Chat trực tuyến, thông báo live, bảng giá chứng khoán, game online |

---

## 5. STOMP là gì và tại sao sử dụng?

**STOMP** (*Simple Text Oriented Messaging Protocol*) là một giao thức nhắn tin hướng văn bản chạy **bên trên WebSocket**.

WebSocket thuần chỉ cung cấp đường ống truyền byte/text mà không quy định định dạng tin nhắn, cách định tuyến (routing) hay cơ chế đăng ký nhận tin (publish/subscribe). Khi kết hợp **STOMP**, ứng dụng có được:

- **Định tuyến rõ ràng theo Destination**: tách biệt đường gửi lên server (`/app/chat`) và kênh lắng nghe (`/topic/messages`).
- **Mô hình Publish/Subscribe có sẵn**: dễ dàng broadcast tin nhắn tới mọi client đang subscribe cùng một topic.
- **Tích hợp tự nhiên với Spring Boot**: sử dụng trực tiếp các annotation quen thuộc như `@MessageMapping` và `@SendTo` tương tự Spring MVC.

---

## 6. Cách WebSocket hoạt động trong project này

Project sử dụng **Spring WebSocket + STOMP + Simple Message Broker** tích hợp sẵn trong bộ nhớ:

- **Endpoint kết nối**: `/ws` (khai báo trong `WebSocketConfig.java`).
- **Application Destination Prefix**: `/app` → Client gửi tin nhắn tới `/app/chat`.
- **Controller xử lý**: `ChatController.sendMessage()` gắn `@MessageMapping("/chat")` tiếp nhận JSON `ChatMessage`, kiểm tra không rỗng, gán thời gian gửi (`HH:mm`) và trả kết quả ra `@SendTo("/topic/messages")`.
- **Simple Message Broker**: tự động phát tán (broadcast) tin nhắn từ `/topic/messages` tới tất cả client đã subscribe.
- **Frontend (`chat.js`)**: sử dụng `@stomp/stompjs` mở kết nối WebSocket tới `ws://localhost:8080/ws`, subscribe `/topic/messages` để nhận tin nhắn real-time và publish tới `/app/chat` khi người dùng gửi tin.

### Cấu trúc source code

```text
src/main/
├── java/com/livechat/
│   ├── LiveChatApplication.java      # Điểm khởi chạy Spring Boot
│   ├── config/
│   │   └── WebSocketConfig.java      # Cấu hình endpoint /ws và Message Broker
│   ├── controller/
│   │   └── ChatController.java       # @MessageMapping("/chat") -> @SendTo("/topic/messages")
│   └── model/
│       └── ChatMessage.java          # Model dữ liệu tin nhắn (sender, role, content, timestamp)
└── resources/
    ├── application.properties        # Cấu hình cổng server (8080)
    └── static/
        ├── index.html                # Trang chủ chọn vai trò
        ├── chat.html                 # Giao diện phòng chat
        ├── css/style.css             # Giao diện responsive hiện đại
        └── js/chat.js                # Kết nối STOMP WebSocket và xử lý UI
```

---

## 7. Sơ đồ luồng gửi nhận tin nhắn

```mermaid
sequenceDiagram
    autonumber
    participant C as Khách hàng (Tab 1)
    participant S as Spring Boot Server<br/>(ChatController & Broker)
    participant A as Nhân viên hỗ trợ (Tab 2)

    C->>S: WebSocket Handshake (/ws) & STOMP CONNECT
    C->>S: STOMP SUBSCRIBE /topic/messages
    A->>S: WebSocket Handshake (/ws) & STOMP CONNECT
    A->>S: STOMP SUBSCRIBE /topic/messages

    C->>S: STOMP SEND /app/chat<br/>{"sender":"Khách hàng","role":"CUSTOMER","content":"Xin chào..."}
    Note over S: @MessageMapping("/chat")<br/>Kiểm tra rỗng & gán timestamp (HH:mm)
    S-->>C: Broadcast /topic/messages (JSON ChatMessage)
    S-->>A: Broadcast /topic/messages (JSON ChatMessage)

    A->>S: STOMP SEND /app/chat<br/>{"sender":"Nhân viên hỗ trợ","role":"AGENT","content":"Chào bạn..."}
    S-->>C: Broadcast /topic/messages (JSON ChatMessage)
    S-->>A: Broadcast /topic/messages (JSON ChatMessage)
```

---

## 8. Công nghệ sử dụng

- **Java 21**
- **Spring Boot 3.5** (`spring-boot-starter-websocket`)
- **STOMP** (Simple Message Broker & `@stomp/stompjs` v7)
- **HTML5, CSS3, Vanilla JavaScript**
- **Maven**

---

## 9. Chức năng ứng dụng

- Trang chủ chọn vai trò trực quan: **Tôi là khách hàng** hoặc **Tôi là nhân viên hỗ trợ**.
- Gửi và nhận tin nhắn hai chiều theo thời gian thực qua WebSocket (không tải lại trang, không dùng HTTP Polling).
- Hiển thị tên người gửi, avatar phân biệt vai trò và thời gian gửi (`HH:mm`).
- Phân biệt rõ tin nhắn của mình (bên phải, nền xanh) và đối phương (bên trái, nền xám nhạt).
- Hiển thị trạng thái kết nối WebSocket (`Đang kết nối...`, `Đã kết nối`, `Mất kết nối`).
- Tự động cuộn xuống tin nhắn mới nhất khi có tin nhắn đến.
- Nhấn **Enter** để gửi tin nhắn; chặn gửi tin nhắn rỗng ở cả frontend và backend.
- Nút quay lại trang chọn vai trò và hỗ trợ giao diện responsive trên cả Desktop & Mobile.

---

## 10. Hướng dẫn cài đặt và chạy project

### Yêu cầu môi trường

- JDK 17 trở lên (project đang cấu hình Java 21)
- Apache Maven 3.8+

### Các bước chạy

```bash
# 1. Clone repository
git clone https://github.com/NguyenNguyen0210/spring-boot-websocket-chat.git
cd spring-boot-websocket-chat

# 2. Chạy ứng dụng bằng Maven
mvn spring-boot:run
```

Hoặc build file `.jar` và chạy trực tiếp:

```bash
mvn clean package -DskipTests
java -jar target/spring-boot-websocket-chat-1.0.0.jar
```

Sau khi server khởi động thành công, truy cập trình duyệt tại: **`http://localhost:8080`**

---

## 11. Hướng dẫn mở hai tab để kiểm thử

1. Mở **Tab 1** truy cập `http://localhost:8080`, nhấn chọn **"Tôi là khách hàng"**.
2. Mở **Tab 2** truy cập `http://localhost:8080`, nhấn chọn **"Tôi là nhân viên hỗ trợ"**.
3. Kiểm tra cả hai tab đều hiển thị chấm xanh **"Đã kết nối"**.
4. Nhập tin nhắn ở Tab 1 và nhấn **Enter** → quan sát tin nhắn lập tức xuất hiện bên trái trên Tab 2 mà không cần reload trang.
5. Nhập câu trả lời ở Tab 2 và nhấn **Enter** → quan sát tin nhắn phản hồi xuất hiện ngay lập tức trên Tab 1.
6. Thử nhập toàn khoảng trắng → nút gửi bị vô hiệu hóa và không có tin nhắn rỗng nào được gửi đi.

---

## 12. Hình ảnh giao diện thực tế

### Trang chủ chọn vai trò (Desktop)
![Trang chủ chọn vai trò](docs/images/landing.png)

### Cửa sổ chat — Vai trò Khách hàng (Desktop)
![Giao diện Khách hàng](docs/images/chat-customer.png)

### Cửa sổ chat — Vai trò Nhân viên hỗ trợ (Desktop)
![Giao diện Nhân viên hỗ trợ](docs/images/chat-agent.png)

### Giao diện di động (Mobile Responsive)
<p align="center">
  <img src="docs/images/chat-mobile.png" alt="Giao diện Mobile" width="340" />
</p>

---

## 13. Hạn chế của phiên bản demo

Do phạm vi bài tập tập trung vào cơ chế WebSocket và STOMP cơ bản, phiên bản hiện tại có các giới hạn sau:

- Không lưu trữ lịch sử tin nhắn vào cơ sở dữ liệu (tải lại trang sẽ làm mới khung chat).
- Chỉ hỗ trợ một phòng chat chung (`/topic/messages`), chưa tách nhiều phiên hỗ trợ riêng biệt cho từng khách hàng.
- Không tích hợp xác thực, phân quyền người dùng (chọn vai trò trực tiếp để demo).
- Dùng Simple Message Broker trong bộ nhớ (chưa mở rộng sang External Broker như RabbitMQ/ActiveMQ khi chạy nhiều instance server).

---

## 14. Tài liệu tham khảo chính thống

- [Spring Framework — WebSocket Support](https://docs.spring.io/spring-framework/reference/web/websocket.html)
- [Spring Guides — Using WebSocket to build an interactive web application](https://spring.io/guides/gs/messaging-stomp-websocket)
- [RFC 6455 — The WebSocket Protocol](https://datatracker.ietf.org/doc/html/rfc6455)
- [STOMP Protocol Specification 1.2](https://stomp.github.io/stomp-specification-1.2.html)
- [MDN Web Docs — The WebSocket API](https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API)
