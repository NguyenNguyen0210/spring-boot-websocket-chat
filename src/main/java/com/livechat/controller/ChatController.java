package com.livechat.controller;

import com.livechat.model.ChatMessage;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.SendTo;
import org.springframework.stereotype.Controller;

import java.time.LocalTime;
import java.time.format.DateTimeFormatter;

/**
 * Controller tiếp nhận tin nhắn STOMP từ client và phát tán (broadcast)
 * tới tất cả các client đang lắng nghe phòng chat.
 */
@Controller
public class ChatController {

    private static final DateTimeFormatter TIME_FORMATTER = DateTimeFormatter.ofPattern("HH:mm");

    /**
     * Nhận tin nhắn khi client gửi tới đích "/app/chat"
     * và tự động phát lại tới tất cả client đang subscribe "/topic/messages".
     */
    @MessageMapping("/chat")
    @SendTo("/topic/messages")
    public ChatMessage sendMessage(ChatMessage message) {
        // Bỏ qua nếu tin nhắn rỗng hoặc chỉ chứa khoảng trắng
        if (message == null || message.getContent() == null || message.getContent().trim().isEmpty()) {
            return null;
        }

        // Làm sạch nội dung và gán thời gian gửi thống nhất từ phía server
        message.setContent(message.getContent().trim());
        message.setTimestamp(LocalTime.now().format(TIME_FORMATTER));

        return message;
    }
}
