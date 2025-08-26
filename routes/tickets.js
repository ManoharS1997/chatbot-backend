const express = require('express');
const router = express.Router();
const Ticket = require('../models/Ticket');
const { v4: uuidv4 } = require('uuid');

// Create a new ticket
router.post('/', async (req, res) => {
  try {
    const { clientName, clientEmail, issue, priority } = req.body;
    
    const ticket = new Ticket({
      ticketId: 'TKT-' + uuidv4().substring(0, 8).toUpperCase(),
      clientName,
      clientEmail,
      issue,
      priority: priority || 'medium',
      status: 'open'
    });
    
    await ticket.save();
    res.json(ticket);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create ticket' });
  }
});

// Get all tickets
router.get('/', async (req, res) => {
  try {
    const tickets = await Ticket.find().sort({ createdAt: -1 });
    res.json(tickets);
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve tickets' });
  }
});

// Get ticket by ID
router.get('/:ticketId', async (req, res) => {
  try {
    const ticket = await Ticket.findOne({ ticketId: req.params.ticketId });
    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found' });
    }
    res.json(ticket);
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve ticket' });
  }
});

// Update ticket
router.put('/:ticketId', async (req, res) => {
  try {
    const { status, assignedTo, priority } = req.body;
    const ticket = await Ticket.findOneAndUpdate(
      { ticketId: req.params.ticketId },
      { status, assignedTo, priority, updatedAt: new Date() },
      { new: true }
    );
    
    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found' });
    }
    
    res.json(ticket);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update ticket' });
  }
});

module.exports = router;