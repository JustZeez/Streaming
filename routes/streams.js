const express = require('express');
const router = express.Router();
const {
    getStreamsBySource,
    getStreamsForMatch,
    getHDStreams,
    getStreamsByLanguage,
    getAllStreamsForSport,
    getProcessedStreams,
    getBestStream 
} = require('../controllers/streamController');

// Basic stream routes
router.get('/:source/:id', getStreamsBySource);
router.get('/match/:matchId', getStreamsForMatch);

// Filtered stream routes
router.get('/:source/:id/hd', getHDStreams);
router.get('/:source/:id/language/:language', getStreamsByLanguage);
router.get('/:source/:id/processed', getProcessedStreams);
router.get('/match/:matchId/best', getBestStream);
// Bulk stream routes
router.get('/sport/:sport/all', getAllStreamsForSport);

module.exports = router;