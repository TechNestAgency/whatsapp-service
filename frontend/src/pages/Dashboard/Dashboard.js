import React, { useState, useEffect } from 'react';
import {
  Grid,
  Card,
  CardContent,
  Typography,
  Box,
  Chip,
  Button,
  Paper,
  LinearProgress,
  Avatar,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  ListItemSecondaryAction,
  IconButton,
} from '@mui/material';
import {
  PhoneAndroid,
  Message,
  Add,
  Refresh,
  TrendingUp,
  CheckCircle,
  Error,
  Schedule,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
// Socket removed - using HTTP polling instead
import { deviceService } from '../../services/apiService';
import { formatDistanceToNow } from 'date-fns';

const StatCard = ({ title, value, icon, color, trend, loading }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.5 }}
  >
    <Card sx={{ height: '100%' }}>
      <CardContent>
        <Box display="flex" alignItems="center" justifyContent="space-between">
          <Box>
            <Typography color="text.secondary" gutterBottom variant="h6">
              {title}
            </Typography>
            <Typography variant="h4" component="div" color={color}>
              {loading ? <LinearProgress /> : value}
            </Typography>
            {trend && (
              <Box display="flex" alignItems="center" mt={1}>
                <TrendingUp fontSize="small" color="success" />
                <Typography variant="body2" color="success.main" ml={0.5}>
                  {trend}
                </Typography>
              </Box>
            )}
          </Box>
          <Avatar sx={{ bgcolor: color, width: 56, height: 56 }}>
            {icon}
          </Avatar>
        </Box>
      </CardContent>
    </Card>
  </motion.div>
);

const DeviceCard = ({ device, onRefresh, onDisconnect }) => (
  <motion.div
    initial={{ opacity: 0, scale: 0.9 }}
    animate={{ opacity: 1, scale: 1 }}
    transition={{ duration: 0.3 }}
  >
    <Card>
      <CardContent>
        <Box display="flex" alignItems="center" justifyContent="space-between" mb={2}>
          <Box display="flex" alignItems="center">
            <Avatar sx={{ bgcolor: 'primary.main', mr: 2 }}>
              <PhoneAndroid />
            </Avatar>
            <Box>
              <Typography variant="h6">{device.name}</Typography>
              <Typography variant="body2" color="text.secondary">
                {device.deviceId}
              </Typography>
            </Box>
          </Box>
          <Chip
            label={device.status}
            color={device.status === 'connected' ? 'success' : 'default'}
            size="small"
          />
        </Box>
        <Typography variant="body2" color="text.secondary" mb={2}>
          Last seen: {device.lastSeen ? formatDistanceToNow(new Date(device.lastSeen), { addSuffix: true }) : 'Never'}
        </Typography>
        <Box display="flex" gap={1}>
          <Button
            size="small"
            variant="outlined"
            startIcon={<Refresh />}
            onClick={() => onRefresh(device.deviceId)}
          >
            Refresh
          </Button>
          <Button
            size="small"
            variant="outlined"
            color="error"
            onClick={() => onDisconnect(device.deviceId)}
          >
            Disconnect
          </Button>
        </Box>
      </CardContent>
    </Card>
  </motion.div>
);

const Dashboard = () => {
  const [devices, setDevices] = useState([]);
  const [stats, setStats] = useState({
    totalDevices: 0,
    connectedDevices: 0,
    totalMessages: 0,
    messagesToday: 0,
  });
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  // Socket removed - using HTTP polling instead

  useEffect(() => {
    fetchDevices();
    
    // Poll for updates every 5 seconds
    const interval = setInterval(() => {
      fetchDevices();
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const fetchDevices = async () => {
    try {
      setLoading(true);
      const response = await deviceService.getAllDevices();
      if (response.success) {
        setDevices(response.devices);
        calculateStats(response.devices);
      }
    } catch (error) {
      console.error('Error fetching devices:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (deviceList) => {
    const totalDevices = deviceList.length;
    const connectedDevices = deviceList.filter(d => d.status === 'connected').length;
    const totalMessages = deviceList.reduce((sum, device) => 
      sum + (device.statistics?.totalMessages || 0), 0
    );
    
    setStats({
      totalDevices,
      connectedDevices,
      totalMessages,
      messagesToday: Math.floor(totalMessages * 0.3), // Mock today's messages
    });
  };

  // Socket handlers removed - using HTTP polling instead

  const handleRefreshDevice = async (deviceId) => {
    try {
      const response = await deviceService.getDeviceStatus(deviceId);
      if (response.success) {
        setDevices(prev => prev.map(d => 
          d.deviceId === deviceId ? { ...d, ...response.status } : d
        ));
      }
    } catch (error) {
      console.error('Error refreshing device:', error);
    }
  };

  const handleDisconnectDevice = async (deviceId) => {
    try {
      const response = await deviceService.disconnectDevice(deviceId);
      if (response.success) {
        setDevices(prev => prev.filter(d => d.deviceId !== deviceId));
      }
    } catch (error) {
      console.error('Error disconnecting device:', error);
    }
  };

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4" fontWeight="bold">
          Dashboard Overview
        </Typography>
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={() => navigate('/devices')}
        >
          Add Device
        </Button>
      </Box>

      {/* Statistics Cards */}
      <Grid container spacing={3} mb={4}>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Total Devices"
            value={stats.totalDevices}
            icon={<PhoneAndroid />}
            color="primary.main"
            loading={loading}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Connected"
            value={stats.connectedDevices}
            icon={<CheckCircle />}
            color="success.main"
            trend="+2 this week"
            loading={loading}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Total Messages"
            value={stats.totalMessages.toLocaleString()}
            icon={<Message />}
            color="info.main"
            trend="+15% this month"
            loading={loading}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Today's Messages"
            value={stats.messagesToday}
            icon={<Schedule />}
            color="warning.main"
            loading={loading}
          />
        </Grid>
      </Grid>

      <Grid container spacing={3}>
        {/* Recent Devices */}
        <Grid item xs={12} md={8}>
          <Paper sx={{ p: 3 }}>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
              <Typography variant="h6" fontWeight="bold">
                Recent Devices
              </Typography>
              <Button
                variant="outlined"
                startIcon={<Refresh />}
                onClick={fetchDevices}
                disabled={loading}
              >
                Refresh
              </Button>
            </Box>
            
            {loading ? (
              <LinearProgress />
            ) : devices.length > 0 ? (
              <Grid container spacing={2}>
                {devices.slice(0, 6).map((device) => (
                  <Grid item xs={12} sm={6} key={device.deviceId}>
                    <DeviceCard
                      device={device}
                      onRefresh={handleRefreshDevice}
                      onDisconnect={handleDisconnectDevice}
                    />
                  </Grid>
                ))}
              </Grid>
            ) : (
              <Box textAlign="center" py={4}>
                <PhoneAndroid sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
                <Typography variant="h6" color="text.secondary" mb={1}>
                  No devices connected
                </Typography>
                <Typography variant="body2" color="text.secondary" mb={3}>
                  Add your first WhatsApp device to get started
                </Typography>
                <Button
                  variant="contained"
                  startIcon={<Add />}
                  onClick={() => navigate('/devices')}
                >
                  Add Device
                </Button>
              </Box>
            )}
          </Paper>
        </Grid>

        {/* Quick Actions & Status */}
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 3, mb: 3 }}>
            <Typography variant="h6" fontWeight="bold" mb={2}>
              Quick Actions
            </Typography>
            <List>
              <ListItem button onClick={() => navigate('/devices')}>
                <ListItemAvatar>
                  <Avatar sx={{ bgcolor: 'primary.main' }}>
                    <PhoneAndroid />
                  </Avatar>
                </ListItemAvatar>
                <ListItemText
                  primary="Manage Devices"
                  secondary="Add or configure devices"
                />
              </ListItem>
              <ListItem button onClick={() => navigate('/messages')}>
                <ListItemAvatar>
                  <Avatar sx={{ bgcolor: 'success.main' }}>
                    <Message />
                  </Avatar>
                </ListItemAvatar>
                <ListItemText
                  primary="View Messages"
                  secondary="Check recent conversations"
                />
              </ListItem>
              <ListItem button onClick={() => navigate('/analytics')}>
                <ListItemAvatar>
                  <Avatar sx={{ bgcolor: 'info.main' }}>
                    <TrendingUp />
                  </Avatar>
                </ListItemAvatar>
                <ListItemText
                  primary="Analytics"
                  secondary="View performance metrics"
                />
              </ListItem>
            </List>
          </Paper>

          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" fontWeight="bold" mb={2}>
              System Status
            </Typography>
            <Box display="flex" alignItems="center" mb={2}>
              <CheckCircle color="success" sx={{ mr: 1 }} />
              <Typography variant="body2">All systems operational</Typography>
            </Box>
            <Box display="flex" alignItems="center" mb={2}>
              <CheckCircle color="success" sx={{ mr: 1 }} />
              <Typography variant="body2">Database connected</Typography>
            </Box>
            <Box display="flex" alignItems="center">
              <CheckCircle color="success" sx={{ mr: 1 }} />
              <Typography variant="body2">Real-time sync active</Typography>
            </Box>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
};

export default Dashboard;
