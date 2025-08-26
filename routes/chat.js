const express = require('express');
const router = express.Router();
const Chat = require('../models/Chat');
const Ticket = require('../models/Ticket');
const Client = require('../models/Client');
const { v4: uuidv4 } = require('uuid');

// Start a new chat session
router.post('/start', async (req, res) => {
  try {
    const sessionId = uuidv4();
    const chat = new Chat({
      sessionId,
      messages: [{
        sender: 'bot',
        content: 'Hello! How can I assist you today? I can help with client management, ticket management, and general service inquiries.',
        timestamp: new Date()
      }]
    });
    
    await chat.save();
    res.json({ sessionId, messages: chat.messages });
  } catch (error) {
    res.status(500).json({ error: 'Failed to start chat session' });
  }
});

// Get chat history
router.get('/:sessionId', async (req, res) => {
  try {
    const chat = await Chat.findOne({ sessionId: req.params.sessionId });
    if (!chat) {
      return res.status(404).json({ error: 'Chat session not found' });
    }
    res.json(chat.messages);
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve chat history' });
  }
});

// Process message and generate response
router.post('/:sessionId/message', async (req, res) => {
  try {
    const { content } = req.body;
    const chat = await Chat.findOne({ sessionId: req.params.sessionId });
    
    if (!chat) {
      return res.status(404).json({ error: 'Chat session not found' });
    }
    
    // Add user message to chat
    chat.messages.push({
      sender: 'user',
      content,
      timestamp: new Date()
    });
    
    // Generate bot response based on content
    let botResponse = await generateBotResponse(content, chat);
    
    // Add bot response to chat
    chat.messages.push({
      sender: 'bot',
      content: botResponse,
      timestamp: new Date()
    });
    
    chat.updatedAt = new Date();
    await chat.save();
    
    res.json({ message: botResponse });
  } catch (error) {
    console.error('Error processing message:', error);
    res.status(500).json({ error: 'Failed to process message' });
  }
});

// Enhanced response generator with action handling
async function generateBotResponse(message, chat) {
  const lowerMsg = message.toLowerCase();
  
  // Handle ticket creation requests
  if (lowerMsg.includes('raise') || lowerMsg.includes('create') || lowerMsg.includes('new') || lowerMsg.includes('open')) {
    if (lowerMsg.includes('ticket') || lowerMsg.includes('issue') || lowerMsg.includes('problem')) {
      // Check if we have enough information in the chat history
      const clientInfo = extractClientInfo(chat.messages);
      
      if (clientInfo.name && clientInfo.email && clientInfo.issue) {
        try {
          // Create the ticket
          const ticket = new Ticket({
            ticketId: 'TKT-' + uuidv4().substring(0, 8).toUpperCase(),
            clientName: clientInfo.name,
            clientEmail: clientInfo.email,
            issue: clientInfo.issue,
            priority: clientInfo.priority || 'medium',
            status: 'open'
          });
          
          await ticket.save();
          return `I've successfully created a new support ticket for you! Ticket ID: ${ticket.ticketId}. Our team will contact you at ${clientInfo.email} shortly. Is there anything else I can help you with?`;
        } catch (error) {
          console.error('Error creating ticket:', error);
          return "I encountered an error while creating your ticket. Please try again or contact support directly.";
        }
      } else {
        // Ask for missing information
        let missingInfo = [];
        if (!clientInfo.name) missingInfo.push("your name");
        if (!clientInfo.email) missingInfo.push("your email address");
        if (!clientInfo.issue) missingInfo.push("a description of the issue");
        
        return `I'd be happy to help you create a support ticket. To get started, I need ${missingInfo.join(', ')}. Could you please provide this information?`;
      }
    }
  }
  
  // Handle client management requests
  if (lowerMsg.includes('client') || lowerMsg.includes('customer')) {
    if (lowerMsg.includes('add') || lowerMsg.includes('create') || lowerMsg.includes('new')) {
      return "To add a new client, I'll need some information. Please provide: client name, email, company, and phone number.";
    } else if (lowerMsg.includes('list') || lowerMsg.includes('show') || lowerMsg.includes('all')) {
      return "I can show you the list of clients. Would you like to see all clients or search for a specific one?";
    } else if (lowerMsg.includes('update') || lowerMsg.includes('edit') || lowerMsg.includes('modify')) {
      return "I can help you update client information. Please provide the client email and what information you'd like to update.";
    } else {
      return "I can help with client management. I can add new clients, list existing ones, or update client information. What would you like to do?";
    }
  }
  
  // Handle ticket management requests
  if (lowerMsg.includes('ticket') || lowerMsg.includes('issue') || lowerMsg.includes('problem')) {
    if (lowerMsg.includes('status') || lowerMsg.includes('check')) {
      return "I can check the status of a ticket for you. Please provide the ticket ID or client email.";
    } else if (lowerMsg.includes('update') || lowerMsg.includes('change')) {
      return "I can update a ticket's status or assign it to someone. Please provide the ticket ID and what you'd like to update.";
    } else if (!lowerMsg.includes('create') && !lowerMsg.includes('new') && !lowerMsg.includes('raise')) {
      return "I can help with ticket management. I can create new tickets, check ticket status, or update existing tickets. What would you like to do?";
    }
  }
  
  // Handle greetings
  if (lowerMsg.includes('hello') || lowerMsg.includes('hi') || lowerMsg.includes('hey')) {
    return "Hello! How can I assist you today? I can help with client management, ticket management, and general service inquiries.";
  }
  
  // Handle thanks
  if (lowerMsg.includes('thank')) {
    return "You're welcome! Is there anything else I can help you with?";
  }
  
  // Default response
  return "I'm here to help with client management, ticket management, and service inquiries. How can I assist you today?";
}

// Helper function to extract client information from chat history
function extractClientInfo(messages) {
  const info = { name: '', email: '', issue: '', priority: 'medium' };
  
  // Look for information in the chat history
  for (const message of messages) {
    const content = message.content.toLowerCase();
    
    // Extract name (simple heuristic)
    if (content.includes('name is') && !info.name) {
      info.name = message.content.split('name is')[1].trim();
    }
    
    // Extract email
    const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
    const emailMatch = message.content.match(emailRegex);
    if (emailMatch && !info.email) {
      info.email = emailMatch[0];
    }
    
    // Extract issue (if the message is longer and doesn't contain other patterns)
    if (message.sender === 'user' && message.content.length > 10 && 
        !content.includes('name') && !content.includes('email') && 
        !content.includes('@') && !info.issue) {
      info.issue = message.content;
    }
    
    // Extract priority
    if (content.includes('high priority') || content.includes('urgent')) {
      info.priority = 'high';
    } else if (content.includes('low priority')) {
      info.priority = 'low';
    }
  }
  
  return info;
}

module.exports = router;