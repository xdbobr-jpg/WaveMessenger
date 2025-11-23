import React, { useState, useEffect } from 'react';
import { Box, CssBaseline, ThemeProvider, Modal, TextField, Button, Typography } from '@mui/material';
import theme from './theme';
import Sidebar from './components/Sidebar';
import ChatWindow from './components/ChatWindow';
import io from 'socket.io-client';
import axios from 'axios';

// Укажи URL своего бэкенда на Render
const SOCKET_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001'; 
const socket = io(SOCKET_URL);

function App() {
  const [user, setUser] = useState(null); // Текущий пользователь
  const [activeChat, setActiveChat] = useState(null);
  
  // Для логина
  const [usernameInput, setUsernameInput] = useState('');

  const handleLogin = async () => {
    if (!usernameInput) return;
    try {
        const res = await axios.post(`${SOCKET_URL}/api/login`, { username: usernameInput });
        setUser(res.data);
        localStorage.setItem('userId', res.data._id);
        socket.emit('join_chat', res.data._id);
    } catch (err) {
        console.error(err);
    }
  };

  // Стиль мессенджера
  if (!user) {
      return (
          <Box sx={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#E3E3E3' }}>
              <Box sx={{ p: 4, bgcolor: 'white', borderRadius: 4, textAlign: 'center' }}>
                  <Typography variant="h5" mb={2}>Wave Messenger</Typography>
                  <TextField label="Введите ник" value={usernameInput} onChange={(e)=>setUsernameInput(e.target.value)} fullWidth />
                  <Button variant="contained" fullWidth sx={{ mt: 2 }} onClick={handleLogin}>Войти</Button>
              </Box>
          </Box>
      )
  }

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box sx={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
        {/* Левая панель (Sidebar) */}
        <Sidebar 
            user={user} 
            setUser={setUser}
            socket={socket} 
            activeChat={activeChat} 
            setActiveChat={setActiveChat} 
            serverUrl={SOCKET_URL}
        />

        {/* Правая панель (Чат) */}
        <ChatWindow 
            user={user} 
            activeChat={activeChat} 
            socket={socket} 
            serverUrl={SOCKET_URL}
        />
      </Box>
    </ThemeProvider>
  );
}

export default App;