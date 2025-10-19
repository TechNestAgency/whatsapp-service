import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Grid,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Chip,
  Avatar,
  IconButton,
  Tooltip,
  CircularProgress,
  Alert,
  Snackbar,
  LinearProgress
} from '@mui/material';
import {
  Add as AddIcon,
  QrCode as QrCodeIcon,
  Refresh as RefreshIcon,
  Delete as DeleteIcon,
  Phone as PhoneIcon,
  CheckCircle as CheckCircleIcon,
  Error as ErrorIcon,
  Warning as WarningIcon,
  Schedule as ScheduleIcon
} from '@mui/icons-material';
import { formatDistanceToNow } from 'date-fns';
import { deviceService } from '../../services/apiService';

const DeviceManager = () => {
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [qrDialog, setQrDialog] = useState(false);
  const [qrCode, setQrCode] = useState('');
  const [selectedDevice, setSelectedDevice] = useState(null);
  const [newDevice, setNewDevice] = useState({ deviceId: '', deviceName: '' });
  const [isCreating, setIsCreating] = useState(false);
  const [isGeneratingQR, setIsGeneratingQR] = useState(false);
  const [openDialog, setOpenDialog] = useState(false);

  // Fetch devices on component mount
  useEffect(() => {
    fetchDevices();
  }, []);

  // Poll for device status updates every 5 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      fetchDevices();
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const fetchDevices = async () => {
    try {
      const response = await deviceService.getAllDevices();
      if (response.success) {
        setDevices(response.devices || []);
      }
    } catch (error) {
      console.error('Error fetching devices:', error);
    }
  };

  const handleCreateDevice = async () => {
    if (!newDevice.deviceId.trim() || !newDevice.deviceName.trim()) {
      setError('Please fill in all fields');
      return;
    }

    setIsCreating(true);
    try {
      const response = await deviceService.createDevice(newDevice.deviceId, newDevice.deviceName);
      if (response.success) {
        setSuccess('Device created successfully');
        setNewDevice({ deviceId: '', deviceName: '' });
        setOpenDialog(false);
        fetchDevices();
      } else {
        setError(response.message || 'Failed to create device');
      }
    } catch (error) {
      setError('Error creating device: ' + error.message);
    } finally {
      setIsCreating(false);
    }
  };

  const handleGenerateQR = async (deviceId) => {
    setIsGeneratingQR(true);
    try {
      // First, create/refresh the device to ensure it exists
      const createResponse = await deviceService.createDevice(deviceId, `Device ${deviceId}`);
      if (createResponse.success) {
        // Then get the QR code
        const qrResponse = await deviceService.getQRCode(deviceId);
        if (qrResponse.success && qrResponse.qrCode) {
          setQrCode(qrResponse.qrCode);
          setSelectedDevice(deviceId);
          setQrDialog(true);
        } else {
          setError('Failed to generate QR code');
        }
      } else {
        setError('Failed to create device');
      }
    } catch (error) {
      setError('Error generating QR code: ' + error.message);
    } finally {
      setIsGeneratingQR(false);
    }
  };

  const handleRefreshDevice = async (deviceId) => {
    try {
      const response = await deviceService.createDevice(deviceId, `Device ${deviceId}`);
      if (response.success) {
        setSuccess('Device refreshed successfully');
        fetchDevices();
      } else {
        setError('Failed to refresh device');
      }
    } catch (error) {
      setError('Error refreshing device: ' + error.message);
    }
  };

  const handleDisconnectDevice = async (deviceId) => {
    try {
      const response = await deviceService.disconnectDevice(deviceId);
      if (response.success) {
        setSuccess('Device disconnected successfully');
        fetchDevices();
      } else {
        setError('Failed to disconnect device');
      }
    } catch (error) {
      setError('Error disconnecting device: ' + error.message);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'connected': return 'success';
      case 'connecting': return 'warning';
      case 'disconnected': return 'error';
      default: return 'default';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'connected': return <CheckCircleIcon />;
      case 'connecting': return <ScheduleIcon />;
      case 'disconnected': return <ErrorIcon />;
      default: return <WarningIcon />;
    }
  };

  const handleCloseSnackbar = () => {
    setError(null);
    setSuccess(null);
  };

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Device Manager
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => setOpenDialog(true)}
          sx={{ minWidth: 120 }}
        >
          Add Device
        </Button>
      </Box>

      {/* Devices Grid */}
      <Grid container spacing={3}>
        {devices.map((device) => (
          <Grid item xs={12} sm={6} md={4} key={device.deviceId}>
            <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
              <CardContent sx={{ flexGrow: 1 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                  <Avatar sx={{ bgcolor: 'primary.main', mr: 2 }}>
                    {getStatusIcon(device.status)}
                  </Avatar>
                  <Box sx={{ flexGrow: 1 }}>
                    <Typography variant="h6" noWrap>
                      {device.deviceName || device.name}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      ID: {device.deviceId}
                    </Typography>
                  </Box>
                </Box>

                <Box sx={{ mb: 2 }}>
                  <Chip
                    icon={getStatusIcon(device.status)}
                    label={device.status}
                    color={getStatusColor(device.status)}
                    size="small"
                    sx={{ mb: 1 }}
                  />
                  {device.phoneNumber && (
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                      Phone: {device.phoneNumber}
                    </Typography>
                  )}
                  {device.profileName && (
                    <Typography variant="body2" color="text.secondary">
                      Profile: {device.profileName}
                    </Typography>
                  )}
                  <Typography variant="body2" color="text.secondary">
                    Last seen: {device.lastSeen ? formatDistanceToNow(new Date(device.lastSeen), { addSuffix: true }) : 'Never'}
                  </Typography>
                </Box>

                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  <Button
                    size="small"
                    variant="outlined"
                    startIcon={<QrCodeIcon />}
                    onClick={() => handleGenerateQR(device.deviceId)}
                    disabled={isGeneratingQR}
                    sx={{ flex: 1, minWidth: 100 }}
                  >
                    {isGeneratingQR ? 'Generating...' : 'QR Code'}
                  </Button>
                  <Button
                    size="small"
                    variant="outlined"
                    startIcon={<RefreshIcon />}
                    onClick={() => handleRefreshDevice(device.deviceId)}
                    sx={{ flex: 1, minWidth: 100 }}
                  >
                    Refresh
                  </Button>
                  <Button
                    size="small"
                    variant="outlined"
                    color="error"
                    startIcon={<DeleteIcon />}
                    onClick={() => handleDisconnectDevice(device.deviceId)}
                    sx={{ flex: 1, minWidth: 100 }}
                  >
                    Disconnect
                  </Button>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Add Device Dialog */}
      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Add New Device</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="Device ID"
            placeholder="e.g., device-001"
            fullWidth
            variant="outlined"
            value={newDevice.deviceId}
            onChange={(e) => setNewDevice({...newDevice, deviceId: e.target.value})}
            sx={{ mb: 2 }}
            helperText="Unique identifier for this device"
          />
          <TextField
            margin="dense"
            label="Device Name"
            placeholder="e.g., My WhatsApp Business"
            fullWidth
            variant="outlined"
            value={newDevice.deviceName}
            onChange={(e) => setNewDevice({...newDevice, deviceName: e.target.value})}
            helperText="Friendly name for this device"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDialog(false)} disabled={isCreating}>
            Cancel
          </Button>
          <Button 
            onClick={handleCreateDevice} 
            variant="contained" 
            disabled={isCreating || !newDevice.deviceId || !newDevice.deviceName}
          >
            {isCreating ? 'Creating...' : 'Create Device'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* QR Code Dialog */}
      <Dialog open={qrDialog} onClose={() => setQrDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          QR Code for {selectedDevice}
        </DialogTitle>
        <DialogContent>
          {qrCode ? (
            <Box sx={{ textAlign: 'center', py: 2 }}>
              <img
                src={qrCode}
                alt="QR Code"
                style={{ maxWidth: '100%', height: 'auto' }}
              />
              <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
                Scan this QR code with WhatsApp to connect your device
              </Typography>
            </Box>
          ) : (
            <Box sx={{ textAlign: 'center', py: 4 }}>
              <CircularProgress />
              <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
                Generating QR code...
              </Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setQrDialog(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar for notifications */}
      <Snackbar
        open={!!error}
        autoHideDuration={6000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Alert onClose={handleCloseSnackbar} severity="error">
          {error}
        </Alert>
      </Snackbar>

      <Snackbar
        open={!!success}
        autoHideDuration={6000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Alert onClose={handleCloseSnackbar} severity="success">
          {success}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default DeviceManager;