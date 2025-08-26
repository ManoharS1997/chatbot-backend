const express = require('express');
const router = express.Router();
const Client = require('../models/Client');

// Create a new client
router.post('/', async (req, res) => {
  try {
    const { name, email, company, phone } = req.body;
    
    const client = new Client({
      name,
      email,
      company,
      phone
    });
    
    await client.save();
    res.json(client);
  } catch (error) {
    if (error.code === 11000) {
      res.status(400).json({ error: 'Client with this email already exists' });
    } else {
      res.status(500).json({ error: 'Failed to create client' });
    }
  }
});

// Get all clients
router.get('/', async (req, res) => {
  try {
    const clients = await Client.find().sort({ name: 1 });
    res.json(clients);
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve clients' });
  }
});

// Get client by email
router.get('/:email', async (req, res) => {
  try {
    const client = await Client.findOne({ email: req.params.email });
    if (!client) {
      return res.status(404).json({ error: 'Client not found' });
    }
    res.json(client);
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve client' });
  }
});

// Update client
router.put('/:email', async (req, res) => {
  try {
    const { name, company, phone } = req.body;
    const client = await Client.findOneAndUpdate(
      { email: req.params.email },
      { name, company, phone, updatedAt: new Date() },
      { new: true }
    );
    
    if (!client) {
      return res.status(404).json({ error: 'Client not found' });
    }
    
    res.json(client);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update client' });
  }
});

module.exports = router;