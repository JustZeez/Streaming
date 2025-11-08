const mongoose = require('mongoose');

const sportSchema = new mongoose.Schema({
    id: {
        type: String,
        required: true,
        unique: true
    },
    name: {
        type: String,
        required: true
    },
    isActive: {
        type: Boolean,
        default: true
    },
    displayOrder: {
        type: Number,
        default: 0
    },
    lastUpdated: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

// Index for faster queries
sportSchema.index({ id: 1 });
sportSchema.index({ isActive: 1 });

module.exports = mongoose.model('Sport', sportSchema);