// axios sends a typed array's whole underlying buffer, which can contain extra bytes.
// Copy exactly the bytes we mean to send.
export const toArrayBuffer = (u8) =>
  u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength);