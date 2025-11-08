const axios = require("axios");
const StreamProcessor = require("../utils/streamProcessor");
const constants = require("../config/constants");
const Match = require("../models/Match");
const Sport = require("../models/Sport");
const Stream = require("../models/Stream");

class StreamedScraper {
  constructor() {
    this.baseURL = constants.API.BASE_URL;
    this.rateLimitDelay = constants.API.RATE_LIMIT_DELAY;
    this.timeout = constants.API.TIMEOUT;
    this.targetSports = constants.SPORTS.TARGET_SPORTS;
  }

  async makeRequest(url) {
    try {
      const response = await axios.get(url, {
        timeout: this.timeout,
      });
      return response.data;
    } catch (error) {
      console.error(`Request failed for ${url}:`, error.message);
      throw error;
    }
  }

  async fetchSports() {
    try {
      const response = await axios.get(`${this.baseURL}/sports`, {
        timeout: this.timeout,
      });
      return response.data;
    } catch (error) {
      console.error("Error fetching sports:", error.message);
      return [];
    }
  }

  async fetchMatchesBySport(sportId) {
    try {
      const response = await axios.get(`${this.baseURL}/matches/${sportId}`, {
        timeout: this.timeout,
      });
      return response.data;
    } catch (error) {
      console.error(`Error fetching ${sportId} matches:`, error.message);
      return [];
    }
  }

  async fetchAllMatches() {
    try {
      const response = await axios.get(`${this.baseURL}/matches/all`, {
        timeout: this.timeout,
      });
      return response.data;
    } catch (error) {
      console.error("Error fetching all matches:", error.message);
      return [];
    }
  }

  async fetchLiveMatches() {
    try {
      const response = await axios.get(`${this.baseURL}/matches/live`, {
        timeout: this.timeout,
      });
      return response.data;
    } catch (error) {
      console.error("Error fetching live matches:", error.message);
      return [];
    }
  }

  async fetchStreams(source, id) {
    try {
      // Validate source
      if (!constants.SOURCES.VALID_SOURCES.includes(source)) {
        console.warn(`Invalid source: ${source}`);
        return [];
      }

      const response = await axios.get(
        `${this.baseURL}/stream/${source}/${id}`,
        {
          timeout: this.timeout,
        }
      );
      return response.data;
    } catch (error) {
      console.error(
        `Error fetching streams for ${source}/${id}:`,
        error.message
      );
      return [];
    }
  }

  // ========== DATABASE METHODS ==========

  async saveSportsToDB(sports) {
    try {
      for (const sport of sports) {
        await Sport.findOneAndUpdate(
          { id: sport.id },
          {
            name: sport.name,
            isActive: true,
            lastUpdated: new Date(),
          },
          { upsert: true, new: true }
        );
      }
      console.log(`✅ Successfully saved ${sports.length} sports to database`);
      return true;
    } catch (error) {
      console.error("❌ Error saving sports to DB:", error.message);
      return false;
    }
  }

  async saveMatchToDB(match) {
    try {
      const savedMatch = await Match.findOneAndUpdate(
        { externalId: match.id },
        {
          title: match.title,
          category: match.category,
          sportCategory: match.sportCategory || match.category,
          date: new Date(match.date),
          poster: match.poster,
          popular: match.popular || false,
          teams: match.teams || {},
          sources: match.sources || [],
          isLive: match.isLive || false,
          status: this.determineMatchStatus(match),
          lastStreamCheck: new Date(),
          streamAvailable: (match.sources && match.sources.length > 0) || false,
        },
        { upsert: true, new: true, runValidators: true }
      );
      return savedMatch;
    } catch (error) {
      console.error("❌ Error saving match to DB:", error.message);
      return null;
    }
  }

  async saveStreamsToDB(streams, matchId, externalMatchId) {
    try {
      let savedCount = 0;

      for (const stream of streams) {
        await Stream.findOneAndUpdate(
          {
            externalId: stream.id,
            source: stream.source,
          },
          {
            streamNo: stream.streamNo,
            language: stream.language,
            hd: stream.hd || false,
            embedUrl: stream.embedUrl,
            source: stream.source,
            matchId: matchId,
            externalMatchId: externalMatchId,
            matchTitle: stream.matchTitle,
            sportCategory: stream.sportCategory,
            quality: stream.hd ? "hd" : "sd",
            lastChecked: new Date(),
            isActive: true,
            reliability: 80,
          },
          {
            upsert: true,
            new: true,
            runValidators: true,
          }
        );
        savedCount++;
      }

      // Update match's stream availability
      await Match.findByIdAndUpdate(matchId, {
        streamAvailable: savedCount > 0,
        lastStreamCheck: new Date(),
      });

      console.log(
        `✅ Successfully saved ${savedCount} streams to database for match ${externalMatchId}`
      );
      return savedCount;
    } catch (error) {
      console.error("❌ Error saving streams to DB:", error.message);
      return 0;
    }
  }

  async getCachedMatches(sportCategory = null) {
    try {
      const query = {
        streamAvailable: true,
        date: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
      };

      if (sportCategory) {
        query.sportCategory = sportCategory;
      }

      const matches = await Match.find(query)
        .sort({ date: 1, popular: -1 })
        .limit(100)
        .lean();

      return matches;
    } catch (error) {
      console.error("Error getting cached matches:", error.message);
      return [];
    }
  }

  async getCachedStreams(matchId) {
    try {
      const streams = await Stream.find({
        matchId: matchId,
        isActive: true,
      })
        .sort({ hd: -1, language: 1 })
        .lean();

      return StreamProcessor.processStreams(streams);
    } catch (error) {
      console.error("Error getting cached streams:", error.message);
      return [];
    }
  }

  // ========== ENHANCED SCRAPING METHODS WITH DB ==========

  // Get matches for your specific sports and save to DB
  async getTargetSportsMatches(useCache = true) {
    // Try to get from cache first
    if (useCache) {
      const cachedMatches = await this.getCachedMatches();
      if (cachedMatches.length > 0) {
        console.log(`📦 Using ${cachedMatches.length} cached matches`);
        return cachedMatches;
      }
    }

    console.log("🔄 Fetching fresh matches from API...");
    let allMatches = [];

    for (const sport of this.targetSports) {
      console.log(`🔍 Fetching matches for: ${sport}`);
      try {
        const matches = await this.fetchMatchesBySport(sport);

        // Add sport category to each match for filtering
        const matchesWithSport = matches.map((match) => ({
          ...match,
          sportCategory: sport,
          sportName: constants.SPORTS.SPORT_NAMES[sport] || sport,
          isLive: this.isMatchLive(match),
        }));

        allMatches = [...allMatches, ...matchesWithSport];

        // Save each match to database
        for (const match of matchesWithSport) {
          await this.saveMatchToDB(match);
        }

        // Use rate limit delay from constants
        await new Promise((resolve) =>
          setTimeout(resolve, this.rateLimitDelay)
        );
      } catch (error) {
        console.error(
          `❌ Failed to fetch matches for ${sport}:`,
          error.message
        );
        continue;
      }
    }

    console.log(`✅ Retrieved ${allMatches.length} matches from API`);
    return allMatches;
  }

  // Get streams for a specific match and save to DB
  async getMatchStreams(match, useCache = true) {
    if (!match.sources || match.sources.length === 0) {
      return [];
    }

    // Try to get from cache first
    if (useCache && match._id) {
      const cachedStreams = await this.getCachedStreams(match._id);
      if (cachedStreams.length > 0) {
        console.log(
          `📦 Using ${cachedStreams.length} cached streams for ${match.title}`
        );
        return cachedStreams;
      }
    }

    console.log(`🔄 Fetching fresh streams for: ${match.title}`);
    let allStreams = [];

    for (const source of match.sources) {
      try {
        const streams = await this.fetchStreams(source.source, source.id);

        // Add match info to each stream
        const streamsWithMatchInfo = streams.map((stream) => ({
          ...stream,
          matchTitle: match.title,
          matchId: match.id,
          sportCategory: match.sportCategory,
          sportName: match.sportName || match.sportCategory,
        }));

        allStreams = [...allStreams, ...streamsWithMatchInfo];

        // Save streams to database if we have a DB match record
        if (match._id) {
          await this.saveStreamsToDB(streamsWithMatchInfo, match._id, match.id);
        }

        // Rate limiting between stream requests
        await new Promise((resolve) =>
          setTimeout(resolve, this.rateLimitDelay)
        );
      } catch (error) {
        console.error(
          `❌ Failed to fetch streams for ${source.source}/${source.id}:`,
          error.message
        );
        continue;
      }
    }

    console.log(`✅ Retrieved ${allStreams.length} streams for ${match.title}`);
    return allStreams;
  }

  // Get matches with preferred sources only
  async getTargetSportsMatchesWithPreferredSources(useCache = true) {
    const allMatches = await this.getTargetSportsMatches(useCache);

    return allMatches.map((match) => {
      if (match.sources && match.sources.length > 0) {
        const preferredSources = match.sources.filter((source) =>
          constants.SOURCES.PREFERRED_SOURCES.includes(source.source)
        );
        return {
          ...match,
          sources:
            preferredSources.length > 0 ? preferredSources : match.sources,
        };
      }
      return match;
    });
  }

  // Get processed streams with validation and formatting
  async getProcessedStreams(source, id) {
    try {
      const rawStreams = await this.fetchStreams(source, id);
      return StreamProcessor.processStreams(rawStreams);
    } catch (error) {
      console.error(
        `Error processing streams for ${source}/${id}:`,
        error.message
      );
      return [];
    }
  }

  // Get best stream for a match (with DB cache)
  async getBestStreamForMatch(match, useCache = true) {
    try {
      const allStreams = await this.getMatchStreams(match, useCache);
      return StreamProcessor.getBestStream(allStreams);
    } catch (error) {
      console.error(
        `Error getting best stream for match ${match.id}:`,
        error.message
      );
      return null;
    }
  }

  // Get HD streams only for a match
  async getHDStreamsForMatch(match, useCache = true) {
    try {
      const allStreams = await this.getMatchStreams(match, useCache);
      return StreamProcessor.filterByQuality(allStreams, constants.QUALITY.HD);
    } catch (error) {
      console.error(
        `Error getting HD streams for match ${match.id}:`,
        error.message
      );
      return [];
    }
  }

  // Get streams by language for a match
  async getStreamsByLanguageForMatch(
    match,
    language = constants.LANGUAGES.DEFAULT,
    useCache = true
  ) {
    try {
      const allStreams = await this.getMatchStreams(match, useCache);
      return StreamProcessor.filterByLanguage(allStreams, language);
    } catch (error) {
      console.error(
        `Error getting ${language} streams for match ${match.id}:`,
        error.message
      );
      return [];
    }
  }

  // Get all live matches from target sports
  async getLiveTargetMatches(useCache = true) {
    try {
      if (useCache) {
        const cachedLiveMatches = await Match.find({
          isLive: true,
          sportCategory: { $in: this.targetSports },
          streamAvailable: true,
        })
          .sort({ date: 1 })
          .lean();

        if (cachedLiveMatches.length > 0) {
          return cachedLiveMatches;
        }
      }

      const liveMatches = await this.fetchLiveMatches();
      const targetMatches = liveMatches
        .filter((match) => this.targetSports.includes(match.category))
        .map((match) => ({
          ...match,
          sportName:
            constants.SPORTS.SPORT_NAMES[match.category] || match.category,
          isLive: true,
        }));

      // Save live matches to DB
      for (const match of targetMatches) {
        await this.saveMatchToDB(match);
      }

      return targetMatches;
    } catch (error) {
      console.error("Error fetching live target matches:", error.message);
      return [];
    }
  }

  // ========== HELPER METHODS ==========

  determineMatchStatus(match) {
    const now = new Date();
    const matchDate = new Date(match.date);

    if (match.isLive) return "live";
    if (matchDate < now) return "finished";
    if (matchDate > now) return "upcoming";
    return "upcoming";
  }

  isMatchLive(match) {
    const now = new Date();
    const matchDate = new Date(match.date);
    const oneHourBefore = new Date(matchDate.getTime() - 60 * 60 * 1000);
    const threeHoursAfter = new Date(matchDate.getTime() + 3 * 60 * 60 * 1000);

    return now >= oneHourBefore && now <= threeHoursAfter;
  }

  // Initialize sports in database
  async initializeSports() {
    try {
      const sports = await this.fetchSports();
      await this.saveSportsToDB(sports);
      return sports;
    } catch (error) {
      console.error("Error initializing sports:", error.message);
      return [];
    }
  }

  // Clean up old data
  async cleanupOldData() {
    try {
      const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

      // Deactivate old streams
      await Stream.updateMany(
        { lastChecked: { $lt: oneWeekAgo } },
        { isActive: false }
      );

      // Remove very old matches without streams
      const twoWeeksAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);
      await Match.deleteMany({
        date: { $lt: twoWeeksAgo },
        streamAvailable: false,
      });

      console.log("✅ Cleaned up old data");
    } catch (error) {
      console.error("Error cleaning up old data:", error.message);
    }
  }
}

module.exports = new StreamedScraper();
