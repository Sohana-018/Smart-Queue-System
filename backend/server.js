const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const Ticket = require('./models/Ticket');

const app = express();
app.use(cors());
app.use(express.json());

// --- CORE ROUTES ---
app.get('/api/news', (req, res) => {
    res.json(["Welcome to the Smart Queue System", "Real-time updates active"]);
});

// Join Queue (Atomic auto-increment based on highest ticketNumber)
app.post('/api/tickets', async (req, res) => {
    try {
        const lastTicket = await Ticket.findOne().sort({ ticketNumber: -1 });
        const nextTicketNumber = lastTicket && lastTicket.ticketNumber ? lastTicket.ticketNumber + 1 : 1;
        
        const newTicket = new Ticket({
            ticketNumber: nextTicketNumber,
            customerName: req.body?.customerName || "Customer"
        });
        await newTicket.save();
        res.status(201).json(newTicket);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get all tickets (for admin/staff dashboard)
app.get('/api/tickets', async (req, res) => {
    try {
        const tickets = await Ticket.find().sort({ joinedAt: 1 });
        res.json(tickets);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get single ticket by ID (for customer polling without full queue exposure)
app.get('/api/tickets/:id', async (req, res) => {
    try {
        const ticket = await Ticket.findById(req.params.id);
        if (!ticket) {
            return res.status(404).json({ error: 'Ticket not found' });
        }
        res.json(ticket);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Update ticket status
app.patch('/api/tickets/:id', async (req, res) => {
    try {
        const updateData = { status: req.body.status };
        if (req.body.status === 'Completed') {
            updateData.completedAt = new Date();
        }
        const updated = await Ticket.findByIdAndUpdate(
            req.params.id,
            updateData,
            { new: true, runValidators: true }
        );
        if (!updated) {
            return res.status(404).json({ error: 'Ticket not found' });
        }
        res.json(updated);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/digital_queue_db';

mongoose.connect(MONGO_URI)
    .then(() => {
        console.log("MongoDB Connected!");
        app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
    })
    .catch((err) => {
        console.error("MongoDB Connection Error:", err.message);
    });
