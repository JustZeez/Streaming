const mongoose = require('mongoose');

const streamSchema = new mongoose.Schema({
    externalId: {
        type: String,
        required: true
    },
    streamNo: {
        type: Number,
        required: true
    },
    language: {
        type: String,
        required: true
    },
    hd: {
        type: Boolean,
        default: false
    },
    embedUrl: {
        type: String,
        required: true
    },
    source: {
        type: String,
        required: true
    },
    matchId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Match',
        required: true
    },
    externalMatchId: {
        type: String,
        required: true
    },
    matchTitle: String,
    sportCategory: String,
    isActive: {
        type: Boolean,
        default: true
    },
    lastChecked: {
        type: Date,
        default: Date.now
    },
    quality: {
        type: String,
        enum: ['hd', 'sd', 'auto'],
        default: 'auto'
    },
    reliability: {
        type: Number,
        min: 0,
        max: 100,
        default: 80
    },
    views: {
        type: Number,
        default: 0
    }
}, {
    timestamps: true
});

// Indexes for faster queries
streamSchema.index({ externalId: 1 });
streamSchema.index({ matchId: 1 });
streamSchema.index({ source: 1 });
streamSchema.index({ language: 1 });
streamSchema.index({ hd: 1 });
streamSchema.index({ isActive: 1 });
streamSchema.index({ sportCategory: 1 });

// Compound indexes
streamSchema.index({ matchId: 1, isActive: 1 });
streamSchema.index({ source: 1, isActive: 1 });
streamSchema.index({ sportCategory: 1, isActive: 1 });

module.exports = mongoose.model('Stream', streamSchema);