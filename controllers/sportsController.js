const scraper = require('../services/scraper');

exports.getSports = async (req, res) => {
    try {
        const sports = await scraper.fetchSports();
        res.json({
            success: true,
            data: sports,
            count: sports.length
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
};

exports.getMatchesBySport = async (req, res) => {
    try {
        const { sport } = req.params;
        const matches = await scraper.fetchMatchesBySport(sport);
        
        res.json({
            success: true,
            sport: sport,
            data: matches,
            count: matches.length
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
};

exports.getAllTargetMatches = async (req, res) => {
    try {
        const matches = await scraper.getTargetSportsMatches();
        
        res.json({
            success: true,
            data: matches,
            count: matches.length,
            sports: ['football', 'american-football', 'mma', 'ufc', 'baseball', 'basketball', 'tennis', 'hockey', 'rugby', 'motorsports', 'golf', 'cricket']
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
};

exports.getLiveMatches = async (req, res) => {
    try {
        const matches = await scraper.fetchLiveMatches();
        res.json({
            success: true,
            data: matches,
            count: matches.length
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
};