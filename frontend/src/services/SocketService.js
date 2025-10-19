import { createContext, useContext, useEffect, useState } from 'react';
import io from 'socket.io-client';

const SocketContext = createContext();

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    const socketUrl = process.env.REACT_APP_SOCKET_URL || 'http://localhost:5001';
    console.log('🔌 Connecting to socket:', socketUrl);
    
    const newSocket = io(socketUrl, {
      transports: ['websocket', 'polling'],
      autoConnect: true,
      timeout: 20000,
      forceNew: true,
    });
    
    console.log('🔌 Socket created:', newSocket);
    console.log('🔌 Socket type:', typeof newSocket);
    console.log('🔌 Socket emit function:', typeof newSocket.emit);

    // Ensure socket is properly initialized
    if (newSocket && typeof newSocket.on === 'function') {
      newSocket.on('connect', () => {
        console.log('🔌 Connected to server');
        console.log('🔌 Socket ID:', newSocket.id);
        setConnected(true);
        setIsInitialized(true);
      });

      // Add global listeners for debugging
      newSocket.on('qr-code', (data) => {
        console.log('🔗 Global QR code received:', data);
      });

      newSocket.on('device-connected', (data) => {
        console.log('🔗 Global device connected:', data);
      });

      newSocket.on('disconnect', (reason) => {
        console.log('🔌 Disconnected from server:', reason);
        setConnected(false);
      });

      newSocket.on('connect_error', (error) => {
        console.error('❌ Connection error:', error);
        setConnected(false);
      });

      newSocket.on('reconnect', (attemptNumber) => {
        console.log('🔌 Reconnected after', attemptNumber, 'attempts');
        setConnected(true);
        setIsInitialized(true);
      });

      newSocket.on('reconnect_error', (error) => {
        console.error('❌ Reconnection error:', error);
      });

      setSocket(newSocket);
      setIsInitialized(true);
      console.log('🔌 Socket initialized:', newSocket);
    } else {
      console.error('❌ Failed to create socket or socket.on is not a function');
    }

    return () => {
      if (newSocket) {
        newSocket.close();
      }
    };
  }, []);

  const joinDevice = (deviceId) => {
    if (socket && socket.connected) {
      console.log('🔌 Joining device room:', deviceId);
      socket.emit('join-device', deviceId);
      return true;
    } else {
      console.log('❌ Cannot join device room - socket not connected');
      return false;
    }
  };

  const leaveDevice = (deviceId) => {
    if (socket && socket.connected) {
      socket.emit('leave-device', deviceId);
      return true;
    } else {
      console.log('❌ Cannot leave device room - socket not connected');
      return false;
    }
  };

  const value = {
    socket,
    connected,
    isInitialized,
    joinDevice,
    leaveDevice,
    isReady: socket && socket.connected && isInitialized,
  };

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
};
