package com.mentorplatform.backend.signaling;

public record SignalEvent(String from, String type, String instance, Object data) {}