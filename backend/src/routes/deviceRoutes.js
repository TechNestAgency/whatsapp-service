const express = require('express');
const { body, validationResult } = require('express-validator');
const router = express.Router();

// Validation middleware
const validateDevice = [
  body('deviceId').notEmpty().withMessage('Device ID is required'),
  body('deviceName').notEmpty().withMessage('Device name is required')
];

const validateMessage = [
  body('to').notEmpty().withMessage('Recipient is required'),
  body('content').notEmpty().withMessage('Message content is required')
];

// Create new device
router.post('/create', validateDevice, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { deviceId, deviceName } = req.body;
    const result = await req.deviceService.createDevice(deviceId, deviceName);
    
    if (result.success) {
      res.status(201).json(result);
    } else {
      res.status(400).json(result);
    }
  } catch (error) {
    console.error('Error creating device:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Internal server error' 
    });
  }
});

// Get all devices
router.get('/', async (req, res) => {
  try {
    const devices = await req.deviceService.getAllDevices();
    res.json({ 
      success: true, 
      devices,
      count: devices.length 
    });
  } catch (error) {
    console.error('Error fetching devices:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch devices' 
    });
  }
});

// Clear all devices
router.delete('/clear-all', async (req, res) => {
  try {
    const result = await req.deviceService.clearAllDevices();
    res.json(result);
  } catch (error) {
    console.error('Error clearing all devices:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Internal server error' 
    });
  }
});

// Get device status
router.get('/:deviceId/status', async (req, res) => {
  try {
    const { deviceId } = req.params;
    const status = await req.deviceService.getDeviceStatus(deviceId);
    
    if (status) {
      res.json({ success: true, status });
    } else {
      res.status(404).json({ 
        success: false, 
        error: 'Device not found' 
      });
    }
  } catch (error) {
    console.error('Error getting device status:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to get device status' 
    });
  }
});

// Get device messages
router.get('/:deviceId/messages', async (req, res) => {
  try {
    const { deviceId } = req.params;
    const { limit = 50, skip = 0 } = req.query;
    
    const result = await req.deviceService.getDeviceMessages(
      deviceId, 
      parseInt(limit), 
      parseInt(skip)
    );
    
    res.json(result);
  } catch (error) {
    console.error('Error fetching device messages:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch messages' 
    });
  }
});

// Get device statistics
router.get('/:deviceId/stats', async (req, res) => {
  try {
    const { deviceId } = req.params;
    const result = await req.deviceService.getDeviceStats(deviceId);
    res.json(result);
  } catch (error) {
    console.error('Error getting device stats:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to get device statistics' 
    });
  }
});

// Send message
router.post('/:deviceId/send', validateMessage, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { deviceId } = req.params;
    const { to, content, options = {} } = req.body;
    
    const result = await req.deviceService.sendMessage(deviceId, to, content, options);
    res.json(result);
  } catch (error) {
    console.error('Error sending message:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to send message' 
    });
  }
});

// Disconnect device
router.post('/:deviceId/disconnect', async (req, res) => {
  try {
    const { deviceId } = req.params;
    const result = await req.deviceService.disconnectDevice(deviceId);
    res.json(result);
  } catch (error) {
    console.error('Error disconnecting device:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to disconnect device' 
    });
  }
});

// Update device settings
router.put('/:deviceId/settings', async (req, res) => {
  try {
    const { deviceId } = req.params;
    const { settings } = req.body;
    
    // This would require updating the Device model
    // For now, return a placeholder response
    res.json({ 
      success: true, 
      message: 'Settings updated successfully' 
    });
  } catch (error) {
    console.error('Error updating device settings:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to update settings' 
    });
  }
});

// Get QR code for device
router.get('/:deviceId/qr-code', async (req, res) => {
  try {
    const { deviceId } = req.params;
    console.log(`🔍 Route: Getting QR code for device: ${deviceId}`);
    console.log(`🔍 DeviceService available: ${!!req.deviceService}`);
    console.log(`🔍 getQRCode method available: ${typeof req.deviceService.getQRCode}`);
    
    const result = await req.deviceService.getQRCode(deviceId);
    console.log(`🔍 Result:`, result);
    res.json(result);
  } catch (error) {
    console.error('Error getting QR code:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to get QR code' 
    });
  }
});

// Refresh device
router.post('/:deviceId/refresh', async (req, res) => {
  try {
    const { deviceId } = req.params;
    const result = await req.deviceService.refreshDevice(deviceId);
    res.json(result);
  } catch (error) {
    console.error('Error refreshing device:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to refresh device' 
    });
  }
});

module.exports = router;

