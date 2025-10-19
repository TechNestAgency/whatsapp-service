import React, { useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Switch,
  FormControlLabel,
  TextField,
  Button,
  Grid,
  Divider,
  Alert,
  Paper,
} from '@mui/material';
import { motion } from 'framer-motion';
import { toast } from 'react-toastify';

const Settings = () => {
  const [settings, setSettings] = useState({
    notifications: true,
    autoReply: false,
    workingHours: false,
    startTime: '09:00',
    endTime: '17:00',
    timezone: 'UTC',
    maxDevices: 10,
    messageRetention: 30,
  });

  const handleSettingChange = (key, value) => {
    setSettings(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const handleSave = () => {
    // Implement save logic
    toast.success('Settings saved successfully!');
  };

  const handleReset = () => {
    setSettings({
      notifications: true,
      autoReply: false,
      workingHours: false,
      startTime: '09:00',
      endTime: '17:00',
      timezone: 'UTC',
      maxDevices: 10,
      messageRetention: 30,
    });
    toast.info('Settings reset to defaults');
  };

  return (
    <Box>
      <Typography variant="h4" fontWeight="bold" mb={3}>
        Settings
      </Typography>

      <Grid container spacing={3}>
        {/* General Settings */}
        <Grid item xs={12} md={6}>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <Card>
              <CardContent>
                <Typography variant="h6" mb={3}>
                  General Settings
                </Typography>
                
                <FormControlLabel
                  control={
                    <Switch
                      checked={settings.notifications}
                      onChange={(e) => handleSettingChange('notifications', e.target.checked)}
                    />
                  }
                  label="Enable Notifications"
                />
                
                <FormControlLabel
                  control={
                    <Switch
                      checked={settings.autoReply}
                      onChange={(e) => handleSettingChange('autoReply', e.target.checked)}
                    />
                  }
                  label="Auto Reply"
                />
                
                <FormControlLabel
                  control={
                    <Switch
                      checked={settings.workingHours}
                      onChange={(e) => handleSettingChange('workingHours', e.target.checked)}
                    />
                  }
                  label="Working Hours"
                />

                {settings.workingHours && (
                  <Box mt={2}>
                    <Grid container spacing={2}>
                      <Grid item xs={6}>
                        <TextField
                          label="Start Time"
                          type="time"
                          value={settings.startTime}
                          onChange={(e) => handleSettingChange('startTime', e.target.value)}
                          fullWidth
                        />
                      </Grid>
                      <Grid item xs={6}>
                        <TextField
                          label="End Time"
                          type="time"
                          value={settings.endTime}
                          onChange={(e) => handleSettingChange('endTime', e.target.value)}
                          fullWidth
                        />
                      </Grid>
                    </Grid>
                  </Box>
                )}

                <TextField
                  label="Timezone"
                  select
                  value={settings.timezone}
                  onChange={(e) => handleSettingChange('timezone', e.target.value)}
                  fullWidth
                  sx={{ mt: 2 }}
                >
                  <option value="UTC">UTC</option>
                  <option value="America/New_York">Eastern Time</option>
                  <option value="America/Los_Angeles">Pacific Time</option>
                  <option value="Europe/London">London</option>
                  <option value="Asia/Tokyo">Tokyo</option>
                </TextField>
              </CardContent>
            </Card>
          </motion.div>
        </Grid>

        {/* Device Settings */}
        <Grid item xs={12} md={6}>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            <Card>
              <CardContent>
                <Typography variant="h6" mb={3}>
                  Device Settings
                </Typography>
                
                <TextField
                  label="Maximum Devices"
                  type="number"
                  value={settings.maxDevices}
                  onChange={(e) => handleSettingChange('maxDevices', parseInt(e.target.value))}
                  fullWidth
                  sx={{ mb: 2 }}
                  helperText="Maximum number of devices that can be connected"
                />
                
                <TextField
                  label="Message Retention (days)"
                  type="number"
                  value={settings.messageRetention}
                  onChange={(e) => handleSettingChange('messageRetention', parseInt(e.target.value))}
                  fullWidth
                  helperText="How long to keep messages in the database"
                />
              </CardContent>
            </Card>
          </motion.div>
        </Grid>

        {/* System Information */}
        <Grid item xs={12}>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <Card>
              <CardContent>
                <Typography variant="h6" mb={3}>
                  System Information
                </Typography>
                
                <Grid container spacing={2}>
                  <Grid item xs={12} sm={6} md={3}>
                    <Paper sx={{ p: 2, textAlign: 'center' }}>
                      <Typography variant="h4" color="primary.main">
                        v1.0.0
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Version
                      </Typography>
                    </Paper>
                  </Grid>
                  <Grid item xs={12} sm={6} md={3}>
                    <Paper sx={{ p: 2, textAlign: 'center' }}>
                      <Typography variant="h4" color="success.main">
                        99.9%
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Uptime
                      </Typography>
                    </Paper>
                  </Grid>
                  <Grid item xs={12} sm={6} md={3}>
                    <Paper sx={{ p: 2, textAlign: 'center' }}>
                      <Typography variant="h4" color="info.main">
                        2.3s
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Avg Response
                      </Typography>
                    </Paper>
                  </Grid>
                  <Grid item xs={12} sm={6} md={3}>
                    <Paper sx={{ p: 2, textAlign: 'center' }}>
                      <Typography variant="h4" color="warning.main">
                        0.1%
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Error Rate
                      </Typography>
                    </Paper>
                  </Grid>
                </Grid>

                <Divider sx={{ my: 3 }} />

                <Alert severity="info" sx={{ mb: 2 }}>
                  <Typography variant="body2">
                    <strong>System Status:</strong> All systems operational. 
                    Last backup: {new Date().toLocaleDateString()}
                  </Typography>
                </Alert>

                <Box display="flex" gap={2}>
                  <Button variant="contained" onClick={handleSave}>
                    Save Settings
                  </Button>
                  <Button variant="outlined" onClick={handleReset}>
                    Reset to Defaults
                  </Button>
                </Box>
              </CardContent>
            </Card>
          </motion.div>
        </Grid>
      </Grid>
    </Box>
  );
};

export default Settings;

