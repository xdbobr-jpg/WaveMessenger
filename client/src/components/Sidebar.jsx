// client/src/components/Sidebar.jsx

import React, { useState, useEffect } from 'react';
import { Box, Typography, Avatar, IconButton, List, ListItem, ListItemAvatar, ListItemText } from '@mui/material';
import SettingsIcon from '@mui/icons-material/Settings';
import SearchIcon from '@mui/icons-material/Search';
import axios from 'axios';

// Импортируем наши новые компоненты
import ChatList from './ChatList';
import SettingsModal from './SettingsModal';

const Sidebar = ({ user, setUser, activeChat, setActiveChat, serverUrl }) => {
  const [chats, setChats] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // Загрузка чатов
  const fetchChats = async () => {
    try {
      const res = await axios.get(`${serverUrl}/api/chats/${user._id}`);
      setChats(res.data);
    } catch (e) {
      console.error("Ошибка загрузки чатов", e);
    }
  };

  useEffect(() => {
    fetchChats();
    // Можно добавить интервал для polling-а обновлений списка чатов, если хочется
  }, [user, activeChat]);

  // Поиск
  const handleSearch = async (e) => {
    setSearchQuery(e.target.value);
    if (e.target.value.length > 0) {
      try {
        const res = await axios.get(`${serverUrl}/api/users/search?query=${e.target.value}`);
        setSearchResults(res.data);
      } catch (e) { console.error(e); }
    } else {
      setSearchResults([]);
    }
  };

  // Начало нового чата из поиска
  const startChat = async (partnerId) => {
    try {
      const res = await axios.post(`${serverUrl}/api/chats`, {
        myId: user._id,
        partnerId: partnerId,
        isGroup: false
      });
      setSearchQuery('');
      setSearchResults([]);
      setActiveChat(res.data);
      fetchChats(); // Обновить список, чтобы новый чат появился
    } catch (e) { console.error(e); }
  };

  return (
    <Box sx={{ width: 320, bgcolor: '#F3F3F3', display: 'flex', flexDirection: 'column', borderRight: '1px solid #E0E0E0' }}>
      
      {/* Логотип */}
      <Box sx={{ height: 114, display: 'flex', alignItems: 'center', pl: 2 }}>
          <img src="/logo.png" alt="Wave" style={{ height: '50%', objectFit: 'contain' }} />
      </Box>

      {/* Карточка текущего пользователя */}
      <Box sx={{ mx: 2, mb: 2, p: 1.5, bgcolor: '#E8DEF8', borderRadius: 4, display: 'flex', alignItems: 'center' }}>
        <Avatar src={user.avatar} sx={{ mr: 2 }} />
        <Box sx={{ flexGrow: 1, overflow: 'hidden' }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 'bold' }}>{user.username}</Typography>
        </Box>
        <IconButton size="small" onClick={() => setIsSettingsOpen(true)}>
            <SettingsIcon sx={{ color: '#49454F' }} />
        </IconButton>
      </Box>

      {/* Поле поиска */}
      <Box sx={{ px: 2, mb: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', bgcolor: '#E0E0E0', borderRadius: 5, px: 2, py: 1 }}>
            <SearchIcon sx={{ color: '#555', mr: 1 }} />
            <input 
                placeholder="Поиск чатов..." 
                style={{ border: 'none', background: 'transparent', outline: 'none', width: '100%', fontSize: '14px' }}
                value={searchQuery}
                onChange={handleSearch}
            />
          </Box>
      </Box>

      {/* Результаты поиска (появляются над списком чатов) */}
      {searchResults.length > 0 && (
          <List sx={{ bgcolor: '#FFF', mx: 2, mb: 2, borderRadius: 2, maxHeight: 150, overflow: 'auto', boxShadow: 2 }}>
              {searchResults.map(u => (
                  <ListItem button key={u._id} onClick={() => startChat(u._id)}>
                      <ListItemAvatar><Avatar src={u.avatar}/></ListItemAvatar>
                      <ListItemText primary={u.username} />
                  </ListItem>
              ))}
          </List>
      )}

      {/* СПИСОК ЧАТОВ (Вынесенный компонент) */}
      <ChatList 
        chats={chats} 
        activeChat={activeChat} 
        setActiveChat={setActiveChat} 
        user={user} 
      />

      {/* МОДАЛКА НАСТРОЕК (Вынесенный компонент) */}
      <SettingsModal 
        open={isSettingsOpen} 
        onClose={() => setIsSettingsOpen(false)} 
        user={user}
        setUser={setUser}
        serverUrl={serverUrl}
      />

    </Box>
  );
};

export default Sidebar;