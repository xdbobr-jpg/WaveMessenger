import React from 'react';
import { Box, Typography, Avatar, List, ListItem, ListItemAvatar, ListItemText } from '@mui/material';

const ChatList = ({ chats, activeChat, setActiveChat, user }) => {
  return (
    <List sx={{ flexGrow: 1, overflowY: 'auto', px: 1 }}>
      {chats.map((chat) => {
        // Логика определения имени и аватарки собеседника
        // Если чат приватный, ищем того, кто НЕ мы
        const partner = chat.isGroup 
            ? null 
            : chat.members.find(m => m._id !== user._id);
            
        const chatName = chat.isGroup ? chat.name : (partner?.username || 'Unknown');
        const chatAvatar = chat.isGroup ? '' : partner?.avatar;
        const isActive = activeChat?._id === chat._id;

        return (
          <ListItem 
            button 
            key={chat._id}
            onClick={() => setActiveChat(chat)}
            sx={{ 
              mb: 1, 
              borderRadius: 4, 
              bgcolor: isActive ? '#E8DEF8' : 'transparent', // Material You style (Active/Inactive)
              color: isActive ? '#1D192B' : '#49454F',
              '&:hover': {
                 bgcolor: isActive ? '#E8DEF8' : 'rgba(0,0,0,0.05)'
              }
            }}
          >
            <ListItemAvatar>
              <Avatar src={chatAvatar} alt={chatName}>
                {chatName.charAt(0).toUpperCase()}
              </Avatar>
            </ListItemAvatar>
            <ListItemText 
              primary={
                <Typography variant="body1" sx={{ fontWeight: isActive ? 'bold' : 'medium' }}>
                    {chatName}
                </Typography>
              }
              secondary={
                <Typography variant="caption" sx={{ opacity: 0.7 }} noWrap>
                  {chat.lastMessage 
                    ? (chat.lastMessage.length > 25 ? chat.lastMessage.substring(0, 25) + '...' : chat.lastMessage) 
                    : 'Нет сообщений'}
                </Typography>
              } 
            />
          </ListItem>
        );
      })}
    </List>
  );
};

export default ChatList;