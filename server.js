const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const http = require('http');
const socketIo = require('socket.io');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "http://localhost:3000",
    methods: ["GET", "POST"]
  }
});

// Middleware
app.use(cors());
app.use(express.json());

// MongoDB Connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/service_chatbot', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

// MongoDB Models
const Chat = require('./models/Chat');
const Ticket = require('./models/Ticket');
const Client = require('./models/Client');

// Routes
app.use('/api/chat', require('./routes/chat'));
app.use('/api/tickets', require('./routes/tickets'));
app.use('/api/clients', require('./routes/clients'));

// Socket.io for real-time chat
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);
  
  socket.on('join-chat', (chatId) => {
    socket.join(chatId);
  });
  
  socket.on('send-message', async (data) => {
    try {
      const chat = await Chat.findById(data.chatId);
      chat.messages.push({
        sender: data.sender,
        content: data.content,
        timestamp: new Date()
      });
      await chat.save();
      
      io.to(data.chatId).emit('receive-message', chat.messages[chat.messages.length - 1]);
    } catch (error) {
      console.error('Error sending message:', error);
    }
  });
  
  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});