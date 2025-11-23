import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css' // Можно оставить пустым или удалить, если не используешь глобальные CSS
// Шрифты Roboto обязательны для Material UI, но мы можем обойтись стандартными, 
// либо добавить ссылку в index.html. Пока оставим так.

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)