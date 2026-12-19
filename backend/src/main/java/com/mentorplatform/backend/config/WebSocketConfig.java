package com.mentorplatform.backend.config;

import com.mentorplatform.backend.editor.EditorHandshakeInterceptor;
import com.mentorplatform.backend.editor.EditorWebSocketHandler;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.socket.config.annotation.*;
import org.springframework.web.socket.server.standard.ServletServerContainerFactoryBean;

@Configuration
@EnableWebSocket
@RequiredArgsConstructor
public class WebSocketConfig implements WebSocketConfigurer {

    private final EditorWebSocketHandler editorHandler;
    private final EditorHandshakeInterceptor handshakeInterceptor;

    @Override
    public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
        registry.addHandler(editorHandler, "/ws/editor/*")
                .addInterceptors(handshakeInterceptor)
                .setAllowedOrigins("http://localhost:5173");
    }

    // Default binary buffer is small; Yjs sync messages can be bigger
    @Bean
    public ServletServerContainerFactoryBean createWebSocketContainer() {
        ServletServerContainerFactoryBean container = new ServletServerContainerFactoryBean();
        container.setMaxBinaryMessageBufferSize(512 * 1024);
        return container;
    }
}
