import React, { useState, useEffect, useRef } from 'react';
import { Box, Typography, Avatar, IconButton, Paper } from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import AttachFileIcon from '@mui/icons-material/AttachFile'; // Скрепка
import axios from 'axios';

const ChatWindow = ({ user, activeChat, socket, serverUrl }) => {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (activeChat) {
        socket.emit('join_room', activeChat._id);
        loadMessages();
    }
  }, [activeChat]);

  useEffect(() => {
      socket.on('receive_message', (msg) => {
          if (activeChat && msg.chatId === activeChat._id) {
              setMessages((prev) => [...prev, msg]);
          }
      });
      socket.on('error_limit', (text) => {
          setErrorMsg(text);
          setTimeout(() => setErrorMsg(''), 3000);
      });
      return () => {
          socket.off('receive_message');
          socket.off('error_limit');
      }
  }, [activeChat]);

  useEffect(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const loadMessages = async () => {
      const res = await axios.get(`${serverUrl}/api/messages/${activeChat._id}`);
      setMessages(res.data);
  };

  const sendMessage = async () => {
      if (!newMessage.trim()) return;
      
      // Отправляем через сокет
      socket.emit('send_message', {
          chatId: activeChat._id,
          senderId: user._id,
          content: newMessage
      });
      setNewMessage('');
  };

  const handleKeyPress = (e) => {
      if (e.key === 'Enter') sendMessage();
  };

  if (!activeChat) {
      return <Box sx={{ flex: 1, bgcolor: '#E3E3E3', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Typography color="text.secondary">Выберите чат, чтобы начать общение</Typography>
      </Box>;
  }

  return (
    <Box sx={{ flex: 1, bgcolor: '#E3E3E3', display: 'flex', flexDirection: 'column' }}>
      
      {/* Заголовок чата (можно стилизовать) */}
      {/* <Box sx={{ p: 2, borderBottom: '1px solid #ccc' }}>...</Box> */}

      {/* Область сообщений */}
      <Box sx={{ flexGrow: 1, p: 3, overflowY: 'auto' }}>
          {messages.map((msg, index) => {
              const isMe = msg.sender._id === user._id;
              return (
                  <Box key={index} sx={{ display: 'flex', justifyContent: isMe ? 'flex-end' : 'flex-start', mb: 2 }}>
                      {!isMe && <Avatar src={msg.sender.avatar} sx={{ mr: 1, width: 32, height: 32 }} />}
                      <Box sx={{ maxWidth: '70%' }}>
                          {!isMe && <Typography variant="caption" sx={{ ml: 1 }}>{msg.sender.username}</Typography>}
                          <Paper sx={{ 
                              p: 1.5, px: 2, 
                              bgcolor: isMe ? '#6750A4' : '#FFF', 
                              color: isMe ? '#FFF' : '#000',
                              borderRadius: isMe ? '20px 20px 0 20px' : '20px 20px 20px 0'
                          }}>
                              <Typography variant="body1">{msg.content}</Typography>
                          </Paper>
                      </Box>
                  </Box>
              )
          })}
          <div ref={messagesEndRef} />
      </Box>

      {/* Ошибка Rate Limit */}
      {errorMsg && (
          <Box sx={{ bgcolor: 'red', color: 'white', p: 1, textAlign: 'center', opacity: 0.8 }}>
              {errorMsg}
          </Box>
      )}

      {/* Инпут (как на скрине) */}
      <Box sx={{ p: 2, bgcolor: '#BBB', display: 'flex', alignItems: 'center' }}>
          <IconButton><AttachFileIcon sx={{ color: 'white' }} /></IconButton>
          <input 
             placeholder="Напишите сообщение..."
             value={newMessage}
             onChange={(e) => setNewMessage(e.target.value)}
             onKeyPress={handleKeyPress}
             style={{ 
                 flexGrow: 1, 
                 border: 'none', 
                 borderRadius: 20, 
                 padding: '10px 15px', 
                 backgroundColor: 'rgba(255,255,255,0.5)', 
                 outline: 'none',
                 color: '#000',
                 margin: '0 10px'
             }}
          />
          <IconButton onClick={sendMessage} sx={{ bgcolor: 'rgba(255,255,255,0.5)' }}><SendIcon /></IconButton>
      </Box>

    </Box>
  );
};

export default ChatWindow;