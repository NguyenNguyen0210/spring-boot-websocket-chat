package com.livechat.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;

/**
 * Cấu hình WebSocket và giao thức STOMP cho ứng dụng LiveChat.
 */
@Configuration
@EnableWebSocketMessageBroker
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {

    /**
     * Cấu hình Message Broker để định tuyến tin nhắn giữa Client và Server.
     */
    @Override
    public void configureMessageBroker(MessageBrokerRegistry registry) {
        // Kích hoạt Simple Message Broker trong bộ nhớ.
        // Các client subscribe vào đường dẫn bắt đầu bằng "/topic" (vd: /topic/messages)
        // sẽ nhận được tin nhắn được broadcast từ server.
        registry.enableSimpleBroker("/topic");

        // Tiền tố cho các tin nhắn gửi từ client lên server.
        // Ví dụ: client gửi tới "/app/chat" sẽ được chuyển tới @MessageMapping("/chat").
        registry.setApplicationDestinationPrefixes("/app");
    }

    /**
     * Đăng ký điểm kết nối (Endpoint) WebSocket để trình duyệt thực hiện Handshake.
     */
    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        // Client sẽ mở kết nối WebSocket tới địa chỉ: ws://localhost:8080/ws
        registry.addEndpoint("/ws")
                .setAllowedOriginPatterns("*");
    }
}
