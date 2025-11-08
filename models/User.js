const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    username: {
        type: String,
        required: true,
        unique: true
    },
    email: {
        type: String,
        required: true,
        unique: true
    },
    password: {
        type: String,
        required: true
    },
    preferences: {
        favoriteSports: [String],
        preferredLanguage: {
            type: String,
            default: 'English'
        },
        quality: {
            type: String,
            enum: ['hd', 'sd', 'auto'],
            default: 'auto'
        }
    },
    watchHistory: [{
        match: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Match'
        },
        stream: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Stream'
        },
        watchedAt: {
            type: Date,
            default: Date.now
        },
        duration: Number
    }],
    isActive: {
        type: Boolean,
        default: true
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('User', userSchema);