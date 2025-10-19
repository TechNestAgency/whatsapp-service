import React, { useState, useEffect } from 'react';
import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Avatar,
  Chip,
  Paper,
  IconButton,
  InputAdornment,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  LinearProgress,
} from '@mui/material';
import {
  Search,
  Send,
  AttachFile,
  PhoneAndroid,
  Message,
  FilterList,
  Refresh,
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import { toast } from 'react-toastify';
import { useSocket } from '../../services/SocketService';
import { messageService, deviceService } from '../../services/apiService';
import { formatDistanceToNow } from 'date-fns';

const MessageItem = ({ message, isOwn }) => (
  <motion.div
    initial={{ opacity: 0, x: isOwn ? 20 : -20 }}
    animate={{ opacity: 1, x: 0 }}
    transition={{ duration: 0.3 }}
  >
    <Box
      display="flex"
      justifyContent={isOwn ? 'flex-end' : 'flex-start'}
      mb={2}
    >
      <Paper
        sx={{
          p: 2,
          maxWidth: '70%',
          bgcolor: isOwn ? 'primary.main' : 'grey.100',
          color: isOwn ? 'white' : 'text.primary',
        }}
      >
        <Typography variant="body1">{message.content.text}</Typography>
        <Typography 
          variant="caption" 
          sx={{ 
            opacity: 0.7, 
            display: 'block', 
            mt: 1,
            textAlign: 'right'
          }}
        >
          {message.timestamp ? formatDistanceToNow(new Date(message.timestamp), { addSuffix: true }) : 'Unknown'}
        </Typography>
      </Paper>
    </Box>
  </motion.div>
);

const ContactItem = ({ contact, isSelected, onClick }) => (
  <ListItem
    button
    selected={isSelected}
    onClick={onClick}
    sx={{
      borderRadius: 2,
      mb: 1,
      '&.Mui-selected': {
        backgroundColor: 'primary.main',
        color: 'white',
        '&:hover': {
          backgroundColor: 'primary.dark',
        },
      },
    }}
  >
    <ListItemAvatar>
      <Avatar sx={{ bgcolor: 'primary.main' }}>
        <Message />
      </Avatar>
    </ListItemAvatar>
    <ListItemText
      primary={contact.name || contact.number}
      secondary={contact.lastMessage}
    />
    {contact.unreadCount > 0 && (
      <Chip
        label={contact.unreadCount}
        size="small"
        color="error"
      />
    )}
  </ListItem>
);

const Messages = () => {
  const [devices, setDevices] = useState([]);
  const [selectedDevice, setSelectedDevice] = useState('');
  const [contacts, setContacts] = useState([]);
  const [selectedContact, setSelectedContact] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [sendDialog, setSendDialog] = useState(false);
  const [sendTo, setSendTo] = useState('');
  const [sendMessage, setSendMessage] = useState('');
  const socket = useSocket();

  useEffect(() => {
    fetchDevices();
    
    if (socket && socket.connected && typeof socket.on === 'function') {
      socket.on('new-message', handleNewMessage);
      socket.on('message-sent', handleMessageSent);
    }

    return () => {
      if (socket && typeof socket.removeListener === 'function') {
        socket.removeListener('new-message');
        socket.removeListener('message-sent');
      }
    };
  }, [socket]);

  // Separate effect to set up listeners when socket connects
  useEffect(() => {
    if (socket && socket.connected && typeof socket.on === 'function') {
      socket.on('new-message', handleNewMessage);
      socket.on('message-sent', handleMessageSent);
    }
  }, [socket?.connected]);

  useEffect(() => {
    if (selectedDevice) {
      fetchMessages();
    }
  }, [selectedDevice]);

  const fetchDevices = async () => {
    try {
      const response = await deviceService.getAllDevices();
      if (response.success) {
        setDevices(response.devices);
        if (response.devices.length > 0) {
          setSelectedDevice(response.devices[0].deviceId);
        }
      }
    } catch (error) {
      console.error('Error fetching devices:', error);
      toast.error('Failed to fetch devices');
    } finally {
      setLoading(false);
    }
  };

  const fetchMessages = async () => {
    if (!selectedDevice) return;

    try {
      setLoading(true);
      const response = await messageService.getMessages(selectedDevice);
      if (response.success) {
        setMessages(response.messages);
        // Group messages by contact
        const contactMap = new Map();
        response.messages.forEach(message => {
          const contact = message.from === selectedDevice ? message.to : message.from;
          if (!contactMap.has(contact)) {
            contactMap.set(contact, {
              number: contact,
              name: contact,
              lastMessage: message.content.text,
              lastMessageTime: message.timestamp,
              unreadCount: message.direction === 'incoming' ? 1 : 0,
            });
          }
        });
        setContacts(Array.from(contactMap.values()));
      }
    } catch (error) {
      console.error('Error fetching messages:', error);
      toast.error('Failed to fetch messages');
    } finally {
      setLoading(false);
    }
  };

  const handleNewMessage = (data) => {
    if (data.deviceId === selectedDevice) {
      setMessages(prev => [data.message, ...prev]);
      // Update contact list
      const contact = data.message.from;
      setContacts(prev => {
        const existing = prev.find(c => c.number === contact);
        if (existing) {
          return prev.map(c => 
            c.number === contact 
              ? { ...c, lastMessage: data.message.content.text, unreadCount: c.unreadCount + 1 }
              : c
          );
        }
        return [...prev, {
          number: contact,
          name: contact,
          lastMessage: data.message.content.text,
          lastMessageTime: data.message.timestamp,
          unreadCount: 1,
        }];
      });
    }
  };

  const handleMessageSent = (data) => {
    if (data.deviceId === selectedDevice) {
      setMessages(prev => [data.message, ...prev]);
    }
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedContact) return;

    try {
      setSending(true);
      const response = await messageService.sendMessage(
        selectedDevice,
        selectedContact.number,
        newMessage
      );
      
      if (response.success) {
        setNewMessage('');
        toast.success('Message sent successfully');
      } else {
        toast.error(response.error || 'Failed to send message');
      }
    } catch (error) {
      console.error('Error sending message:', error);
      toast.error('Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const handleSendToNewContact = async () => {
    if (!sendMessage.trim() || !sendTo.trim()) return;

    try {
      setSending(true);
      const response = await messageService.sendMessage(
        selectedDevice,
        sendTo,
        sendMessage
      );
      
      if (response.success) {
        setSendDialog(false);
        setSendTo('');
        setSendMessage('');
        toast.success('Message sent successfully');
        fetchMessages();
      } else {
        toast.error(response.error || 'Failed to send message');
      }
    } catch (error) {
      console.error('Error sending message:', error);
      toast.error('Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const getContactMessages = (contactNumber) => {
    return messages.filter(msg => 
      msg.from === contactNumber || msg.to === contactNumber
    ).sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
  };

  const filteredContacts = contacts.filter(contact => {
    const matchesSearch = contact.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         contact.number.includes(searchQuery);
    return matchesSearch;
  });

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4" fontWeight="bold">
          Messages
        </Typography>
        <Button
          variant="contained"
          startIcon={<Send />}
          onClick={() => setSendDialog(true)}
        >
          Send Message
        </Button>
      </Box>

      <Grid container spacing={3}>
        {/* Device Selection & Contacts */}
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Typography variant="h6" mb={2}>
                Select Device
              </Typography>
              <FormControl fullWidth sx={{ mb: 2 }}>
                <InputLabel>Device</InputLabel>
                <Select
                  value={selectedDevice}
                  onChange={(e) => setSelectedDevice(e.target.value)}
                >
                  {devices.map((device) => (
                    <MenuItem key={device.deviceId} value={device.deviceId}>
                      <Box display="flex" alignItems="center">
                        <PhoneAndroid sx={{ mr: 1 }} />
                        {device.name}
                      </Box>
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <TextField
                fullWidth
                placeholder="Search contacts..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Search />
                    </InputAdornment>
                  ),
                }}
                sx={{ mb: 2 }}
              />

              <Typography variant="h6" mb={2}>
                Conversations
              </Typography>
              
              {loading ? (
                <LinearProgress />
              ) : (
                <List>
                  {filteredContacts.map((contact, index) => (
                    <ContactItem
                      key={index}
                      contact={contact}
                      isSelected={selectedContact?.number === contact.number}
                      onClick={() => setSelectedContact(contact)}
                    />
                  ))}
                </List>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Messages */}
        <Grid item xs={12} md={8}>
          <Card sx={{ height: '70vh', display: 'flex', flexDirection: 'column' }}>
            <CardContent sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
              {selectedContact ? (
                <>
                  <Box display="flex" alignItems="center" mb={2}>
                    <Avatar sx={{ bgcolor: 'primary.main', mr: 2 }}>
                      <Message />
                    </Avatar>
                    <Box>
                      <Typography variant="h6">{selectedContact.name}</Typography>
                      <Typography variant="body2" color="text.secondary">
                        {selectedContact.number}
                      </Typography>
                    </Box>
                  </Box>

                  <Box 
                    sx={{ 
                      flexGrow: 1, 
                      overflow: 'auto', 
                      mb: 2,
                      p: 1,
                      bgcolor: 'grey.50',
                      borderRadius: 2
                    }}
                  >
                    {getContactMessages(selectedContact.number).map((message, index) => (
                      <MessageItem
                        key={index}
                        message={message}
                        isOwn={message.direction === 'outgoing'}
                      />
                    ))}
                  </Box>

                  <Box display="flex" gap={1}>
                    <TextField
                      fullWidth
                      placeholder="Type a message..."
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                      disabled={sending}
                    />
                    <IconButton color="primary">
                      <AttachFile />
                    </IconButton>
                    <Button
                      variant="contained"
                      onClick={handleSendMessage}
                      disabled={!newMessage.trim() || sending}
                    >
                      <Send />
                    </Button>
                  </Box>
                </>
              ) : (
                <Box 
                  display="flex" 
                  alignItems="center" 
                  justifyContent="center" 
                  height="100%"
                  flexDirection="column"
                >
                  <Message sx={{ fontSize: 80, color: 'text.secondary', mb: 2 }} />
                  <Typography variant="h6" color="text.secondary" mb={1}>
                    Select a conversation
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Choose a contact to start messaging
                  </Typography>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Send Message Dialog */}
      <Dialog open={sendDialog} onClose={() => setSendDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Send New Message</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="Phone Number"
            placeholder="e.g., +1234567890"
            fullWidth
            variant="outlined"
            value={sendTo}
            onChange={(e) => setSendTo(e.target.value)}
            sx={{ mb: 2 }}
          />
          <TextField
            margin="dense"
            label="Message"
            placeholder="Type your message here..."
            fullWidth
            multiline
            rows={4}
            variant="outlined"
            value={sendMessage}
            onChange={(e) => setSendMessage(e.target.value)}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSendDialog(false)} disabled={sending}>
            Cancel
          </Button>
          <Button 
            onClick={handleSendToNewContact} 
            variant="contained" 
            disabled={!sendMessage.trim() || !sendTo.trim() || sending}
          >
            {sending ? 'Sending...' : 'Send'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Messages;
