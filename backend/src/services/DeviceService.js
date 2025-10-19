const { default: makeWASocket, DisconnectReason, useMultiFileAuthState } = require('@whiskeysockets/baileys');
const QRCode = require('qrcode');
const fs = require('fs');
const path = require('path');
const pino = require('pino');

const Device = require('../models/Device');
const Message = require('../models/Message');

class DeviceService {
  constructor() {
    this.devices = new Map();
    this.socketService = null;
    this.logger = pino({ level: 'info' });
  }

  setSocketService(socketService) {
    this.socketService = socketService;
    console.log('🔌 SocketService set in DeviceService:', !!socketService);
  }

  async createDevice(deviceId, deviceName, userId = null) {
    try {
      this.logger.info(`Creating device: ${deviceId}`);

      // Check if device already exists
      const existingDevice = await Device.findByDeviceId(deviceId);
      if (existingDevice && existingDevice.status === 'connected') {
        throw new Error('Device already exists and is connected');
      }

      // Add delay to prevent rate limiting
      await new Promise(resolve => setTimeout(resolve, 5000));

      // Create or update device in database
      const deviceData = {
        deviceId,
        deviceName,
        status: 'connecting',
        connectionInfo: {
          platform: 'Node.js',
          browser: process.env.WHATSAPP_BROWSER_NAME || 'WhatsApp Manager',
          version: process.env.WHATSAPP_BROWSER_VERSION || '1.0.0'
        }
      };

      let device = existingDevice;
      if (device) {
        Object.assign(device, deviceData);
        await device.save();
      } else {
        device = new Device(deviceData);
        await device.save();
      }

      // Create auth directory
      const authDir = path.join(__dirname, '../../auth', deviceId);
      if (!fs.existsSync(authDir)) {
        fs.mkdirSync(authDir, { recursive: true });
      }

      // Initialize WhatsApp socket
      const { state, saveCreds } = await useMultiFileAuthState(authDir);
      
      const socket = makeWASocket({
        auth: state,
        printQRInTerminal: false,
        logger: pino({ level: 'silent' }),
        browser: [
          'WhatsApp Manager',
          'Chrome',
          '1.0.0'
        ],
        generateHighQualityLinkPreview: false,
        markOnlineOnConnect: false,
        connectTimeoutMs: 60000,
        keepAliveIntervalMs: 30000,
        retryRequestDelayMs: 20000,
        maxMsgRetryCount: 1,
        defaultQueryTimeoutMs: 60000,
        shouldSyncHistoryMessage: () => false,
        shouldIgnoreJid: () => false,
        getMessage: async (key) => {
          return {
            conversation: 'test'
          }
        },
        // Add these options to help with connection issues
        fetchAgent: undefined,
        patchMessageBeforeSending: (message) => {
          return message;
        }
      });

      // Store device socket
      this.devices.set(deviceId, {
        socket,
        device,
        authDir
      });

      // Handle connection updates
      socket.ev.on('connection.update', async (update) => {
        console.log(`🔗 Connection update for ${deviceId}:`, JSON.stringify(update, null, 2));
        await this.handleConnectionUpdate(deviceId, update);
      });

      // Handle credentials update
      socket.ev.on('creds.update', saveCreds);

      // Handle messages
      socket.ev.on('messages.upsert', async (m) => {
        await this.handleMessages(deviceId, m);
      });

      // Handle message updates
      socket.ev.on('messages.update', async (updates) => {
        await this.handleMessageUpdates(deviceId, updates);
      });

      // Handle presence updates
      socket.ev.on('presence.update', async (presence) => {
        await this.handlePresenceUpdate(deviceId, presence);
      });

      this.logger.info(`Device ${deviceId} created successfully`);
      return { success: true, deviceId, deviceName };

    } catch (error) {
      this.logger.error(`Error creating device ${deviceId}:`, error);
      return { success: false, error: error.message };
    }
  }

  async handleConnectionUpdate(deviceId, update) {
    const { connection, lastDisconnect, qr } = update;
    const deviceInfo = this.devices.get(deviceId);
    
    if (!deviceInfo) return;

    try {
      if (qr) {
        console.log(`🔗 QR Code received for device: ${deviceId}`);
        console.log(`📱 QR Code for ${deviceId}:`, qr);
        try {
          // Generate QR code
          const qrCode = await QRCode.toDataURL(qr);
          console.log(`🔗 QR Code generated successfully for device: ${deviceId}`);
          
          // Store QR code in database
          deviceInfo.device.qrCode = qrCode;
          await deviceInfo.device.save();
          
          this.socketService?.emitToDevice(deviceId, 'qr-code', { deviceId, qrCode });
          
          await deviceInfo.device.updateStatus('connecting');
          this.logger.info(`QR code generated for device: ${deviceId}`);
          console.log(`🔗 QR Code generated for device: ${deviceId}`);
        } catch (error) {
          console.error(`❌ Error generating QR code for ${deviceId}:`, error);
        }
      }

      if (connection === 'close') {
        const shouldReconnect = (lastDisconnect?.error)?.output?.statusCode !== DisconnectReason.loggedOut;
        const errorCode = lastDisconnect?.error?.output?.statusCode;
        
        // Don't reconnect for certain error codes
        if (errorCode === 405 || errorCode === 429) {
          this.logger.info(`Device ${deviceId} disconnected due to rate limiting (${errorCode}), waiting longer...`);
          await deviceInfo.device.updateStatus('disconnected');
          this.devices.delete(deviceId);
          this.socketService?.emitToDevice(deviceId, 'device-disconnected', { deviceId });
          return;
        }
        
        if (shouldReconnect) {
          this.logger.info(`Device ${deviceId} disconnected, attempting reconnect...`);
          await deviceInfo.device.updateStatus('connecting');
          // Add much longer delay to avoid rate limiting
          setTimeout(() => {
            this.createDevice(deviceId, deviceInfo.device.deviceName);
          }, 60000); // 60 seconds delay
        } else {
          this.logger.info(`Device ${deviceId} logged out`);
          await deviceInfo.device.updateStatus('disconnected');
          this.devices.delete(deviceId);
          this.socketService?.emitToDevice(deviceId, 'device-disconnected', { deviceId });
        }
      } else if (connection === 'open') {
        this.logger.info(`Device ${deviceId} connected successfully`);
        await deviceInfo.device.updateStatus('connected');
        this.socketService?.emitToDevice(deviceId, 'device-connected', { 
          deviceId, 
          deviceName: deviceInfo.device.deviceName 
        });
      }
    } catch (error) {
      this.logger.error(`Error handling connection update for ${deviceId}:`, error);
      await deviceInfo.device.updateStatus('error');
    }
  }

  async handleMessages(deviceId, messageData) {
    try {
      const deviceInfo = this.devices.get(deviceId);
      if (!deviceInfo) return;

      for (const message of messageData.messages) {
        if (message.key.fromMe) continue; // Skip outgoing messages

        const messageDoc = {
          deviceId,
          messageId: message.key.id,
          from: message.key.remoteJid,
          to: deviceInfo.device.phoneNumber || 'unknown',
          content: this.extractMessageContent(message),
          direction: 'incoming',
          status: 'delivered',
          timestamp: new Date(message.messageTimestamp * 1000),
          metadata: {
            isGroup: message.key.remoteJid.includes('@g.us'),
            isForwarded: message.message?.contextInfo?.forwardingScore > 0,
            replyTo: message.message?.contextInfo?.quotedMessage?.key?.id
          }
        };

        await Message.create(messageDoc);
        await deviceInfo.device.incrementMessageCount('received');

        // Emit to frontend
        this.socketService?.emitToDevice(deviceId, 'new-message', {
          deviceId,
          message: messageDoc,
          timestamp: new Date()
        });
      }
    } catch (error) {
      this.logger.error(`Error handling messages for ${deviceId}:`, error);
    }
  }

  extractMessageContent(message) {
    const msg = message.message;
    if (!msg) return { text: '', type: 'text' };

    if (msg.conversation || msg.extendedTextMessage?.text) {
      return {
        text: msg.conversation || msg.extendedTextMessage.text,
        type: 'text'
      };
    }

    if (msg.imageMessage) {
      return {
        text: msg.imageMessage.caption || '',
        type: 'image',
        caption: msg.imageMessage.caption,
        mimeType: msg.imageMessage.mimetype
      };
    }

    if (msg.videoMessage) {
      return {
        text: msg.videoMessage.caption || '',
        type: 'video',
        caption: msg.videoMessage.caption,
        mimeType: msg.videoMessage.mimetype
      };
    }

    if (msg.audioMessage) {
      return {
        text: '',
        type: 'audio',
        mimeType: msg.audioMessage.mimetype
      };
    }

    if (msg.documentMessage) {
      return {
        text: msg.documentMessage.caption || '',
        type: 'document',
        fileName: msg.documentMessage.fileName,
        caption: msg.documentMessage.caption,
        mimeType: msg.documentMessage.mimetype
      };
    }

    return { text: '', type: 'text' };
  }

  async handleMessageUpdates(deviceId, updates) {
    try {
      for (const update of updates) {
        await Message.findOneAndUpdate(
          { messageId: update.key.id },
          { status: update.update }
        );
      }
    } catch (error) {
      this.logger.error(`Error handling message updates for ${deviceId}:`, error);
    }
  }

  async handlePresenceUpdate(deviceId, presence) {
    // Handle presence updates if needed
    this.logger.debug(`Presence update for ${deviceId}:`, presence);
  }

  async sendMessage(deviceId, to, content, options = {}) {
    try {
      const deviceInfo = this.devices.get(deviceId);
      if (!deviceInfo) {
        throw new Error('Device not found or not connected');
      }

      const socket = deviceInfo.socket;
      let messageContent;

      // Prepare message content based on type
      if (typeof content === 'string') {
        messageContent = { text: content };
      } else if (content.type === 'image' && content.mediaUrl) {
        messageContent = {
          image: { url: content.mediaUrl },
          caption: content.caption || ''
        };
      } else if (content.type === 'document' && content.mediaUrl) {
        messageContent = {
          document: { url: content.mediaUrl },
          fileName: content.fileName,
          caption: content.caption || ''
        };
      } else {
        messageContent = { text: content.text || content };
      }

      // Send message
      const result = await socket.sendMessage(to, messageContent, options);
      
      // Save to database
      const messageDoc = {
        deviceId,
        messageId: result.key.id,
        from: deviceInfo.device.phoneNumber || 'unknown',
        to,
        content: typeof content === 'string' ? { text: content, type: 'text' } : content,
        direction: 'outgoing',
        status: 'sent',
        timestamp: new Date()
      };

      await Message.create(messageDoc);
      await deviceInfo.device.incrementMessageCount('sent');

      // Emit to frontend
      this.socketService?.emitToDevice(deviceId, 'message-sent', {
        deviceId,
        message: messageDoc,
        timestamp: new Date()
      });

      return { success: true, messageId: result.key.id };
    } catch (error) {
      this.logger.error(`Error sending message from ${deviceId}:`, error);
      return { success: false, error: error.message };
    }
  }

  async getDeviceStatus(deviceId) {
    const deviceInfo = this.devices.get(deviceId);
    if (!deviceInfo) {
      const device = await Device.findByDeviceId(deviceId);
      return device ? {
        deviceId,
        name: device.deviceName,
        status: device.status,
        lastSeen: device.lastSeen,
        isConnected: false
      } : null;
    }

    return {
      deviceId,
      name: deviceInfo.device.deviceName,
      status: deviceInfo.device.status,
      lastSeen: deviceInfo.device.lastSeen,
      isConnected: true
    };
  }

  async getAllDevices() {
    const devices = await Device.find({ isActive: true }).sort({ lastSeen: -1 });
    return devices.map(device => ({
      deviceId: device.deviceId,
      name: device.deviceName,
      status: device.status,
      lastSeen: device.lastSeen,
      phoneNumber: device.phoneNumber,
      profileName: device.profileName,
      statistics: device.statistics
    }));
  }

  async clearAllDevices() {
    try {
      // Disconnect all active devices
      for (const [deviceId, deviceInfo] of this.devices) {
        try {
          if (deviceInfo.socket) {
            await deviceInfo.socket.logout();
          }
        } catch (error) {
          this.logger.error(`Error disconnecting device ${deviceId}:`, error);
        }
      }
      
      // Clear the devices map
      this.devices.clear();
      
      // Delete all devices from database
      await Device.deleteMany({});
      
      // Clear all auth directories
      const authDir = path.join(__dirname, '..', '..', 'auth');
      if (fs.existsSync(authDir)) {
        const authFolders = fs.readdirSync(authDir);
        for (const folder of authFolders) {
          const folderPath = path.join(authDir, folder);
          if (fs.statSync(folderPath).isDirectory()) {
            fs.rmSync(folderPath, { recursive: true, force: true });
          }
        }
      }
      
      this.logger.info('All devices cleared successfully');
      return { success: true, message: 'All devices cleared successfully' };
    } catch (error) {
      this.logger.error('Error clearing all devices:', error);
      return { success: false, error: error.message };
    }
  }

  async disconnectDevice(deviceId) {
    try {
      const deviceInfo = this.devices.get(deviceId);
      if (deviceInfo) {
        await deviceInfo.socket.logout();
        this.devices.delete(deviceId);
        await deviceInfo.device.updateStatus('disconnected');
        this.logger.info(`Device ${deviceId} disconnected successfully`);
        return { success: true };
      }
      return { success: false, error: 'Device not found' };
    } catch (error) {
      this.logger.error(`Error disconnecting device ${deviceId}:`, error);
      return { success: false, error: error.message };
    }
  }

  async getDeviceMessages(deviceId, limit = 50, skip = 0) {
    try {
      const messages = await Message.findByDevice(deviceId, limit, skip);
      return { success: true, messages };
    } catch (error) {
      this.logger.error(`Error getting messages for ${deviceId}:`, error);
      return { success: false, error: error.message };
    }
  }

  async getDeviceStats(deviceId) {
    try {
      const device = await Device.findByDeviceId(deviceId);
      if (!device) {
        return { success: false, error: 'Device not found' };
      }

      const stats = await Message.getMessageStats(deviceId);
      return {
        success: true,
        stats: {
          device: device.statistics,
          messages: stats
        }
      };
    } catch (error) {
      this.logger.error(`Error getting stats for ${deviceId}:`, error);
      return { success: false, error: error.message };
    }
  }

  async getQRCode(deviceId) {
    try {
      const device = await Device.findByDeviceId(deviceId);
      if (!device) {
        return { success: false, error: 'Device not found' };
      }

      // Check if device has a stored QR code
      if (device.qrCode) {
        return {
          success: true,
          qrCode: device.qrCode,
          deviceId: deviceId
        };
      }

      // If no QR code stored, return error
      return { success: false, error: 'No QR code available. Please create a new device session.' };
    } catch (error) {
      this.logger.error(`Error getting QR code for ${deviceId}:`, error);
      return { success: false, error: error.message };
    }
  }

  async refreshDevice(deviceId) {
    try {
      const device = await Device.findByDeviceId(deviceId);
      if (!device) {
        return { success: false, error: 'Device not found' };
      }

      // Disconnect existing device if connected
      if (this.devices.has(deviceId)) {
        const socket = this.devices.get(deviceId);
        if (socket) {
          await socket.logout();
        }
        this.devices.delete(deviceId);
      }

      // Update device status
      device.status = 'connecting';
      device.qrCode = null;
      await device.save();

      // Create new device session
      await this.createDevice(deviceId, device.deviceName);

      return {
        success: true,
        message: 'Device refreshed successfully',
        deviceId: deviceId
      };
    } catch (error) {
      this.logger.error(`Error refreshing device ${deviceId}:`, error);
      return { success: false, error: error.message };
    }
  }
}

module.exports = DeviceService;
