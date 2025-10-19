const request = require('supertest');
const app = require('../src/server');

describe('Device API', () => {
  describe('POST /api/devices/create', () => {
    it('should create a new device', async () => {
      const deviceData = {
        deviceId: 'test-device-001',
        deviceName: 'Test Device'
      };

      const response = await request(app)
        .post('/api/devices/create')
        .send(deviceData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.deviceId).toBe(deviceData.deviceId);
    });

    it('should return error for missing device ID', async () => {
      const deviceData = {
        deviceName: 'Test Device'
      };

      const response = await request(app)
        .post('/api/devices/create')
        .send(deviceData)
        .expect(400);

      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/devices', () => {
    it('should return list of devices', async () => {
      const response = await request(app)
        .get('/api/devices')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.devices)).toBe(true);
    });
  });

  describe('GET /api/devices/:deviceId/status', () => {
    it('should return device status', async () => {
      const deviceId = 'test-device-001';
      
      const response = await request(app)
        .get(`/api/devices/${deviceId}/status`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.status).toBeDefined();
    });
  });
});

