const mongoose = require('mongoose');

const ticketSchema = new mongoose.Schema({
    ticketNumber: { type: Number, required: true, unique: true },
    customerName: { type: String, default: "Customer" },
    status: { 
        type: String, 
        enum: ['Waiting', 'Serving', 'Completed', 'Dropped'], 
        default: 'Waiting' 
    },
    joinedAt: { type: Date, default: Date.now },
    completedAt: { type: Date }
});

module.exports = mongoose.model('Ticket', ticketSchema);
