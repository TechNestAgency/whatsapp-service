const express = require('express');
const { body, validationResult } = require('express-validator');
const router = express.Router();

// Validation middleware
const validateMessage = [
  body('to').notEmpty().withMessage('Recipient is required'),
  body('content').notEmpty().withMessage('Message content is required')
];

// Get all messages
router.get('/', async (req, res) => {
  try {
    res.json({ 
      success: true, 
      messages: [],
      count: 0,
      message: 'No messages found'
    });
  } catch (error) {
    console.error('Error fetching messages:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch messages' 
    });
  }
});

// Get messages by device
router.get('/device/:deviceId', async (req, res) => {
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
      error: 'Failed to fetch device messages' 
    });
  }
});

// Send message
router.post('/send', validateMessage, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { deviceId, to, content, options = {} } = req.body;
    
    if (!deviceId) {
      return res.status(400).json({
        success: false,
        error: 'Device ID is required'
      });
    }
    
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

// Get message statistics
router.get('/stats', async (req, res) => {
  try {
    const { deviceId } = req.query;
    
    if (!deviceId) {
      return res.status(400).json({
        success: false,
        error: 'Device ID is required'
      });
    }
    
    const result = await req.deviceService.getDeviceStats(deviceId);
    res.json(result);
  } catch (error) {
    console.error('Error getting message stats:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to get message statistics' 
    });
  }
});

// Search messages
router.get('/search', async (req, res) => {
  try {
    const { deviceId, query, limit = 50 } = req.query;
    
    if (!deviceId || !query) {
      return res.status(400).json({
        success: false,
        error: 'Device ID and search query are required'
      });
    }
    
    // Mock search results
    res.json({
      success: true,
      query,
      results: [],
      count: 0,
      message: 'Search functionality not implemented in mock service'
    });
  } catch (error) {
    console.error('Error searching messages:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to search messages' 
    });
  }
});

module.exports = router;
