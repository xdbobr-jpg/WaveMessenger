import React, { useState } from 'react';
import { Box, Modal, Typography, TextField, Button, Avatar } from '@mui/material';
import axios from 'axios';

const style = {
  position: 'absolute',
  top: '50%',
  left: '50%',
  transform: 'translate(-50%, -50%)',
  width: 400,
  bgcolor: 'background.paper',
  borderRadius: '24px', // Закругленные углы Material You
  boxShadow: 24,
  p: 4,
};

const SettingsModal = ({ open, onClose, user, setUser, serverUrl }) => {
  const [newUsername, setNewUsername] = useState(user.username);
  const [newAvatar, setNewAvatar] = useState(user.avatar);

  const handleSave = async () => {
    try {
      await axios.put(`${serverUrl}/api/users/${user._id}`, {
        username: newUsername,
        avatar: newAvatar
      });
      
      // Обновляем состояние пользователя в App.jsx
      setUser({ ...user, username: newUsername, avatar: newAvatar });
      onClose();
    } catch (error) {
      console.error("Ошибка сохранения настроек", error);
      alert("Не удалось сохранить настройки");
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      aria-labelledby="settings-modal-title"
    >
      <Box sx={style}>
        <Typography id="settings-modal-title" variant="h5" component="h2" mb={3} sx={{ fontWeight: 'bold' }}>
          Настройки профиля
        </Typography>

        <Box sx={{ display: 'flex', justifyContent: 'center', mb: 3 }}>
           <Avatar src={newAvatar} sx={{ width: 80, height: 80 }} />
        </Box>

        <TextField
          fullWidth
          label="Имя пользователя"
          variant="outlined"
          value={newUsername}
          onChange={(e) => setNewUsername(e.target.value)}
          sx={{ mb: 2 }}
        />

        <TextField
          fullWidth
          label="Ссылка на аватар (URL)"
          variant="outlined"
          value={newAvatar}
          onChange={(e) => setNewAvatar(e.target.value)}
          helperText="Вставьте прямую ссылку на изображение"
          sx={{ mb: 3 }}
        />

        <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
          <Button onClick={onClose} sx={{ borderRadius: 20 }}>
            Отмена
          </Button>
          <Button 
            variant="contained" 
            onClick={handleSave} 
            sx={{ borderRadius: 20, bgcolor: '#6750A4' }}
          >
            Сохранить
          </Button>
        </Box>
      </Box>
    </Modal>
  );
};

export default SettingsModal;