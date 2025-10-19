// Debug script to test socket connection
import io from 'socket.io-client';

const socket = io('http://localhost:5001', {
  transports: ['websocket', 'polling'],
  autoConnect: true,
  timeout: 20000,
  forceNew: true,
});

socket.on('connect', () => {
  console.log('🔌 Debug: Connected to server');
});

socket.on('disconnect', (reason) => {
  console.log('🔌 Debug: Disconnected from server:', reason);
});

socket.on('qr-code', (data) => {
  console.log('🔗 Debug: Received QR code:', data);
});

socket.on('device-connected', (data) => {
  console.log('🔗 Debug: Device connected:', data);
});

socket.on('device-disconnected', (data) => {
  console.log('🔗 Debug: Device disconnected:', data);
});

// Test joining a device room
setTimeout(() => {
  if (socket.connected) {
    console.log('🔌 Debug: Joining device room: test-device');
    socket.emit('join-device', 'test-device');
  }
}, 2000);

export default socket;
