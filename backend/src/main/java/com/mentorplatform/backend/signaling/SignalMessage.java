package com.mentorplatform.backend.signaling;

public record SignalMessage(String type, String instance, Object data) {}