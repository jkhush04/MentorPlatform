package com.mentorplatform.backend.editor;

import org.springframework.stereotype.Component;
import org.springframework.web.socket.BinaryMessage;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.WebSocketHandler;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.BinaryWebSocketHandler;

import java.io.IOException;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;


@Component
public class EditorWebSocketHandler extends BinaryWebSocketHandler {



    private final ConcurrentHashMap<UUID, Set<WebSocketSession>> rooms = new ConcurrentHashMap<>();

    @Override
    public void afterConnectionEstablished(WebSocketSession session){
        rooms.computeIfAbsent(sessionId(session), id-> ConcurrentHashMap.newKeySet()).add(session);
    }

    protected void handleBinaryMessage(WebSocketSession sender, BinaryMessage message){
        Set<WebSocketSession> room = rooms.get(sessionId(sender));
        if (room == null) return;
        for (WebSocketSession peer : room) {
            if (peer.equals(sender) || !peer.isOpen()) continue;
            try {
                synchronized (peer) {   // WebSocketSession.sendMessage is not thread-safe
                    peer.sendMessage(new BinaryMessage(message.getPayload().asReadOnlyBuffer()));
                }
            } catch (IOException ignored) {
                // that peer will be cleaned up in afterConnectionClosed
            }
        }
    }

    private UUID sessionId(WebSocketSession session) {
        return (UUID) session.getAttributes().get("sessionId");
    }

    public void closeRoom(UUID sessionId){
        Set<WebSocketSession> room  = rooms.remove(sessionId);
        if(room == null) return;

        for(WebSocketSession s : room){
            try{
                if(s.isOpen()) s.close(new CloseStatus(4410, "Session ended"));
            }catch(IOException ignored){}
        }
    }
}
