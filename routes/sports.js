const express = require('express');
const router = express.Router();
const {
    getSports,
    getMatchesBySport,
    getAllTargetMatches,
    getLiveMatches
} = require('../controllers/sportsController');

router.get('/', getSports);
router.get('/matches/:sport', getMatchesBySport);
router.get('/all-matches', getAllTargetMatches);
router.get('/live', getLiveMatches);

module.exports = router;