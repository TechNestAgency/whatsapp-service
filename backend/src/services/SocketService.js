class SocketService {
  constructor(io) {
    this.io = io;
  }

  emitToDevice(deviceId, event, data) {
    if (this.io) {
      console.log(`🔌 Emitting ${event} to device-${deviceId}:`, data);
      this.io.to(`device-${deviceId}`).emit(event, data);
    } else {
      console.log('❌ Socket.io not available');
    }
  }

  emitToAll(event, data) {
    if (this.io) {
      this.io.emit(event, data);
    }
  }

  emitToRoom(room, event, data) {
    if (this.io) {
      this.io.to(room).emit(event, data);
    }
  }

  getConnectedClients() {
    if (this.io) {
      return this.io.sockets.sockets.size;
    }
    return 0;
  }

  getDeviceRooms() {
    if (this.io) {
      const rooms = [];
      this.io.sockets.adapter.rooms.forEach((_, roomName) => {
        if (roomName.startsWith('device-')) {
          rooms.push(roomName);
        }
      });
      return rooms;
    }
    return [];
  }
}

module.exports = SocketService;
