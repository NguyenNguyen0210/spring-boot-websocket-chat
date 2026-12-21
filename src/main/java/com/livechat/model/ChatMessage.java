package com.livechat.model;

/**
 * Đối tượng biểu diễn một tin nhắn chat được trao đổi qua WebSocket (JSON).
 */
public class ChatMessage {

    private String sender;
    private String role;
    private String content;
    private String timestamp;

    public ChatMessage() {
    }

    public ChatMessage(String sender, String role, String content, String timestamp) {
        this.sender = sender;
        this.role = role;
        this.content = content;
        this.timestamp = timestamp;
    }

    public String getSender() {
        return sender;
    }

    public void setSender(String sender) {
        this.sender = sender;
    }

    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }

    public String getContent() {
        return content;
    }

    public void setContent(String content) {
        this.content = content;
    }

    public String getTimestamp() {
        return timestamp;
    }

    public void setTimestamp(String timestamp) {
        this.timestamp = timestamp;
    }
}
