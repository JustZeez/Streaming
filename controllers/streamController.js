const scraper = require('../services/scraper');
const StreamProcessor = require('../utils/streamProcessor');
exports.getStreamsBySource = async (req, res) => {
    try {
        const { source, id } = req.params;
        
        if (!source || !id) {
            return res.status(400).json({
                success: false,
                error: 'Source and ID parameters are required'
            });
        }

        const streams = await scraper.fetchStreams(source, id);
        
        res.json({
            success: true,
            source: source,
            matchId: id,
            data: streams,
            count: streams.length
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
};

exports.getStreamsForMatch = async (req, res) => {
    try {
        const { matchId } = req.params;
        
        // First, get the match to find its sources
        const allMatches = await scraper.fetchAllMatches();
        const match = allMatches.find(m => m.id === matchId);
        
        if (!match) {
            return res.status(404).json({
                success: false,
                error: 'Match not found'
            });
        }

        if (!match.sources || match.sources.length === 0) {
            return res.json({
                success: true,
                match: match.title,
                data: [],
                count: 0,
                message: 'No streams available for this match'
            });
        }

        const allStreams = await scraper.getMatchStreams(match);
        
        res.json({
            success: true,
            match: {
                id: match.id,
                title: match.title,
                category: match.category,
                date: match.date
            },
            data: allStreams,
            count: allStreams.length
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
};

exports.getHDStreams = async (req, res) => {
    try {
        const { source, id } = req.params;
        const streams = await scraper.fetchStreams(source, id);
        
        const hdStreams = streams.filter(stream => stream.hd === true);
        
        res.json({
            success: true,
            source: source,
            matchId: id,
            data: hdStreams,
            count: hdStreams.length
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
};

exports.getStreamsByLanguage = async (req, res) => {
    try {
        const { source, id, language } = req.params;
        const streams = await scraper.fetchStreams(source, id);
        
        const languageStreams = streams.filter(stream => 
            stream.language.toLowerCase().includes(language.toLowerCase())
        );
        
        res.json({
            success: true,
            source: source,
            matchId: id,
            language: language,
            data: languageStreams,
            count: languageStreams.length
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
};

exports.getAllStreamsForSport = async (req, res) => {
    try {
        const { sport } = req.params;
        const matches = await scraper.fetchMatchesBySport(sport);
        
        let allStreams = [];
        
        for (const match of matches) {
            if (match.sources && match.sources.length > 0) {
                const streams = await scraper.getMatchStreams(match);
                allStreams = [...allStreams, ...streams];
            }
        }
        
        res.json({
            success: true,
            sport: sport,
            data: allStreams,
            count: allStreams.length
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
};

exports.getProcessedStreams = async (req, res) => {
    try {
        const { source, id } = req.params;
        const streams = await scraper.fetchStreams(source, id);
        
        const processedStreams = StreamProcessor.processStreams(streams);
        
        res.json({
            success: true,
            source: source,
            matchId: id,
            data: processedStreams,
            summary: {
                total: processedStreams.length,
                hdCount: processedStreams.filter(s => s.hd).length,
                validCount: processedStreams.filter(s => s.validation.isValid).length
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
};

exports.getBestStream = async (req, res) => {
    try {
        const { matchId } = req.params;
        
        const allMatches = await scraper.fetchAllMatches();
        const match = allMatches.find(m => m.id === matchId);
        
        if (!match) {
            return res.status(404).json({
                success: false,
                error: 'Match not found'
            });
        }

        const bestStream = await scraper.getBestStreamForMatch(match);
        
        res.json({
            success: true,
            match: {
                id: match.id,
                title: match.title
            },
            bestStream: bestStream,
            available: !!bestStream
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
};