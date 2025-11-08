const mongoose = require('mongoose');

const teamSchema = new mongoose.Schema({
    name: String,
    badge: String
});

const sourceSchema = new mongoose.Schema({
    source: String,
    id: String
});

const matchSchema = new mongoose.Schema({
    externalId: {
        type: String,
        required: true,
        unique: true
    },
    title: {
        type: String,
        required: true
    },
    category: {
        type: String,
        required: true
    },
    sportCategory: {
        type: String,
        required: true
    },
    date: {
        type: Date,
        required: true
    },
    poster: String,
    popular: {
        type: Boolean,
        default: false
    },
    isLive: {
        type: Boolean,
        default: false
    },
    teams: {
        home: teamSchema,
        away: teamSchema
    },
    sources: [sourceSchema],
    status: {
        type: String,
        enum: ['upcoming', 'live', 'finished', 'cancelled'],
        default: 'upcoming'
    },
    score: {
        home: Number,
        away: Number
    },
    lastStreamCheck: {
        type: Date,
        default: Date.now
    },
    streamAvailable: {
        type: Boolean,
        default: false
    }
}, {
    timestamps: true
});


matchSchema.index({ externalId: 1 });
matchSchema.index({ category: 1 });
matchSchema.index({ sportCategory: 1 });
matchSchema.index({ date: 1 });
matchSchema.index({ isLive: 1 });
matchSchema.index({ status: 1 });
matchSchema.index({ streamAvailable: 1 });

// Compound indexes
matchSchema.index({ sportCategory: 1, date: 1 });
matchSchema.index({ isLive: 1, sportCategory: 1 });

module.exports = mongoose.model('Match', matchSchema);