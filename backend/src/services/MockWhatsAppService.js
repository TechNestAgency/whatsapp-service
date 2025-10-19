const QRCode = require('qrcode');
const pino = require('pino');

class MockWhatsAppService {
  constructor() {
    this.devices = new Map();
    this.socketService = null;
    this.logger = pino({ level: 'info' });
  }

  setSocketService(socketService) {
    this.socketService = socketService;
    console.log('🔌 MockWhatsAppService: SocketService set');
  }

  async createDevice(deviceId, deviceName, userId = null) {
    try {
      this.logger.info(`Creating mock device: ${deviceId}`);

      // Simulate device creation delay
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Create mock device data
      const mockDevice = {
        deviceId,
        deviceName,
        status: 'connecting',
        phoneNumber: null,
        profileName: null,
        connectionInfo: {
          platform: 'Mock Node.js',
          browser: 'Mock WhatsApp Manager',
          version: '1.0.0'
        },
        statistics: {
          totalMessages: 0,
          sentMessages: 0,
          receivedMessages: 0
        }
      };

      // Store mock device
      this.devices.set(deviceId, {
        device: mockDevice,
        isConnected: false,
        mockMessages: []
      });

      // Simulate QR code generation after a delay
      setTimeout(async () => {
        await this.generateMockQRCode(deviceId);
      }, 2000);

      this.logger.info(`Mock device ${deviceId} created successfully`);
      return { success: true, deviceId, deviceName };

    } catch (error) {
      this.logger.error(`Error creating mock device ${deviceId}:`, error);
      return { success: false, error: error.message };
    }
  }

  async generateMockQRCode(deviceId) {
    try {
      console.log(`🔗 Generating mock QR code for device: ${deviceId}`);
      
      // Create a mock QR code data
      const mockQRData = `https://wa.me/qr/${deviceId}-${Date.now()}`;
      
      // Generate QR code image
      const qrCode = await QRCode.toDataURL(mockQRData, {
        width: 300,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#FFFFFF'
        }
      });

      console.log(`📱 Mock QR Code generated for device: ${deviceId}`);
      
      // Emit QR code to frontend
      this.socketService?.emitToDevice(deviceId, 'qr-code', { 
        deviceId, 
        qrCode 
      });

      // Simulate connection after QR scan (after 10 seconds)
      setTimeout(() => {
        this.simulateConnection(deviceId);
      }, 10000);

    } catch (error) {
      console.error(`❌ Error generating mock QR code for ${deviceId}:`, error);
    }
  }

  async simulateConnection(deviceId) {
    try {
      const deviceInfo = this.devices.get(deviceId);
      if (!deviceInfo) return;

      console.log(`🔗 Simulating connection for device: ${deviceId}`);
      
      // Update device status
      deviceInfo.isConnected = true;
      deviceInfo.device.status = 'connected';
      deviceInfo.device.phoneNumber = `+1234567890${Math.floor(Math.random() * 1000)}`;
      deviceInfo.device.profileName = `Mock User ${deviceId}`;
      deviceInfo.device.lastSeen = new Date();

      // Emit connection event
      this.socketService?.emitToDevice(deviceId, 'device-connected', {
        deviceId,
        deviceName: deviceInfo.device.deviceName,
        phoneNumber: deviceInfo.device.phoneNumber,
        profileName: deviceInfo.device.profileName
      });

      console.log(`✅ Mock device ${deviceId} connected successfully`);

      // Simulate incoming messages
      this.simulateIncomingMessages(deviceId);

    } catch (error) {
      console.error(`❌ Error simulating connection for ${deviceId}:`, error);
    }
  }

  async simulateIncomingMessages(deviceId) {
    const deviceInfo = this.devices.get(deviceId);
    if (!deviceInfo) return;

    // Simulate incoming messages every 30 seconds
    const messageInterval = setInterval(() => {
      if (!deviceInfo.isConnected) {
        clearInterval(messageInterval);
        return;
      }

      const mockMessages = [
        "Hello! This is a mock message from WhatsApp.",
        "How are you doing today?",
        "This is a test message from the mock service.",
        "Mock WhatsApp is working perfectly!",
        "You can test your application with these mock messages."
      ];

      const randomMessage = mockMessages[Math.floor(Math.random() * mockMessages.length)];
      const fromNumber = `+123456789${Math.floor(Math.random() * 1000)}`;

      const mockMessage = {
        deviceId,
        messageId: `mock_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        from: fromNumber,
        to: deviceInfo.device.phoneNumber,
        content: {
          text: randomMessage,
          type: 'text'
        },
        direction: 'incoming',
        status: 'delivered',
        timestamp: new Date(),
        metadata: {
          isGroup: false,
          isForwarded: false,
          replyTo: null
        }
      };

      // Store mock message
      deviceInfo.mockMessages.push(mockMessage);
      deviceInfo.device.statistics.receivedMessages++;
      deviceInfo.device.statistics.totalMessages++;

      // Emit to frontend
      this.socketService?.emitToDevice(deviceId, 'new-message', {
        deviceId,
        message: mockMessage,
        timestamp: new Date()
      });

      console.log(`📨 Mock message sent to device ${deviceId}: ${randomMessage}`);

    }, 30000); // Every 30 seconds
  }

  async sendMessage(deviceId, to, content, options = {}) {
    try {
      const deviceInfo = this.devices.get(deviceId);
      if (!deviceInfo || !deviceInfo.isConnected) {
        throw new Error('Mock device not found or not connected');
      }

      console.log(`📤 Sending mock message from ${deviceId} to ${to}: ${content}`);

      // Simulate message sending delay
      await new Promise(resolve => setTimeout(resolve, 1000));

      const mockMessage = {
        deviceId,
        messageId: `mock_sent_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        from: deviceInfo.device.phoneNumber,
        to,
        content: typeof content === 'string' ? { text: content, type: 'text' } : content,
        direction: 'outgoing',
        status: 'sent',
        timestamp: new Date()
      };

      // Store mock message
      deviceInfo.mockMessages.push(mockMessage);
      deviceInfo.device.statistics.sentMessages++;
      deviceInfo.device.statistics.totalMessages++;

      // Emit to frontend
      this.socketService?.emitToDevice(deviceId, 'message-sent', {
        deviceId,
        message: mockMessage,
        timestamp: new Date()
      });

      console.log(`✅ Mock message sent successfully: ${content}`);
      return { success: true, messageId: mockMessage.messageId };

    } catch (error) {
      console.error(`❌ Error sending mock message from ${deviceId}:`, error);
      return { success: false, error: error.message };
    }
  }

  async getDeviceStatus(deviceId) {
    const deviceInfo = this.devices.get(deviceId);
    if (!deviceInfo) {
      return null;
    }

    return {
      deviceId,
      name: deviceInfo.device.deviceName,
      status: deviceInfo.device.status,
      lastSeen: deviceInfo.device.lastSeen,
      isConnected: deviceInfo.isConnected,
      phoneNumber: deviceInfo.device.phoneNumber,
      profileName: deviceInfo.device.profileName
    };
  }

  async getAllDevices() {
    const devices = [];
    for (const [deviceId, deviceInfo] of this.devices) {
      devices.push({
        deviceId,
        name: deviceInfo.device.deviceName,
        status: deviceInfo.device.status,
        lastSeen: deviceInfo.device.lastSeen,
        phoneNumber: deviceInfo.device.phoneNumber,
        profileName: deviceInfo.device.profileName,
        statistics: deviceInfo.device.statistics
      });
    }
    return devices;
  }

  async disconnectDevice(deviceId) {
    try {
      const deviceInfo = this.devices.get(deviceId);
      if (deviceInfo) {
        deviceInfo.isConnected = false;
        deviceInfo.device.status = 'disconnected';
        this.devices.delete(deviceId);
        
        this.socketService?.emitToDevice(deviceId, 'device-disconnected', { deviceId });
        console.log(`🔌 Mock device ${deviceId} disconnected`);
        return { success: true };
      }
      return { success: false, error: 'Mock device not found' };
    } catch (error) {
      console.error(`❌ Error disconnecting mock device ${deviceId}:`, error);
      return { success: false, error: error.message };
    }
  }

  async getDeviceMessages(deviceId, limit = 50, skip = 0) {
    try {
      const deviceInfo = this.devices.get(deviceId);
      if (!deviceInfo) {
        return { success: false, error: 'Mock device not found' };
      }

      const messages = deviceInfo.mockMessages
        .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
        .slice(skip, skip + limit);

      return { success: true, messages };
    } catch (error) {
      console.error(`❌ Error getting mock messages for ${deviceId}:`, error);
      return { success: false, error: error.message };
    }
  }

  async getDeviceStats(deviceId) {
    try {
      const deviceInfo = this.devices.get(deviceId);
      if (!deviceInfo) {
        return { success: false, error: 'Mock device not found' };
      }

      return {
        success: true,
        stats: {
          device: deviceInfo.device.statistics,
          messages: {
            total: deviceInfo.mockMessages.length,
            sent: deviceInfo.device.statistics.sentMessages,
            received: deviceInfo.device.statistics.receivedMessages
          }
        }
      };
    } catch (error) {
      console.error(`❌ Error getting mock stats for ${deviceId}:`, error);
      return { success: false, error: error.message };
    }
  }

  async getQRCode(deviceId) {
    console.log(`🚀 getQRCode method called for device: ${deviceId}`);
    try {
      console.log(`🔍 Getting QR code for device: ${deviceId}`);
      const deviceInfo = this.devices.get(deviceId);
      if (!deviceInfo) {
        console.log(`❌ Device not found: ${deviceId}`);
        return { success: false, error: 'Mock device not found' };
      }

      console.log(`✅ Device found: ${deviceId}`);
      
      // Generate a new QR code directly (not via socket)
      const mockQRData = `https://wa.me/qr/${deviceId}-${Date.now()}`;
      console.log(`🔗 Generating QR code with data: ${mockQRData}`);
      
      const qrCode = await QRCode.toDataURL(mockQRData, {
        width: 300,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#FFFFFF'
        }
      });

      console.log(`📱 Mock QR Code generated for device: ${deviceId}`);
      console.log(`📱 QR Code length: ${qrCode.length}`);
      
      return {
        success: true,
        qrCode: qrCode,
        deviceId: deviceId
      };
    } catch (error) {
      console.error(`❌ Error getting QR code for ${deviceId}:`, error);
      return { success: false, error: error.message };
    }
  }

  async refreshDevice(deviceId) {
    try {
      const deviceInfo = this.devices.get(deviceId);
      if (!deviceInfo) {
        return { success: false, error: 'Mock device not found' };
      }

      // Reset device status to connecting
      deviceInfo.device.status = 'connecting';
      deviceInfo.isConnected = false;

      // Generate new QR code
      await this.generateMockQRCode(deviceId);

      return {
        success: true,
        message: 'Mock device refreshed successfully',
        deviceId: deviceId
      };
    } catch (error) {
      console.error(`❌ Error refreshing mock device ${deviceId}:`, error);
      return { success: false, error: error.message };
    }
  }
}

module.exports = MockWhatsAppService;

