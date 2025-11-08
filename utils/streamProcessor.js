const constants = require("../config/constants");

class StreamProcessor {
  // Filter streams by quality
  static filterByQuality(streams, quality) {
    return streams.filter((stream) => {
      if (quality === constants.QUALITY.HD) {
        return stream.hd === true;
      } else if (quality === constants.QUALITY.SD) {
        return stream.hd === false;
      }
      return true;
    });
  }

  // Filter streams by language
  static filterByLanguage(streams, language) {
    return streams.filter((stream) =>
      stream.language.toLowerCase().includes(language.toLowerCase())
    );
  }

  // Sort streams by quality (HD first)
  static sortByQuality(streams) {
    return streams.sort((a, b) => {
      if (a.hd && !b.hd) return -1;
      if (!a.hd && b.hd) return 1;
      return 0;
    });
  }

  // Sort streams by stream number
  static sortByStreamNumber(streams) {
    return streams.sort((a, b) => a.streamNo - b.streamNo);
  }

  // Group streams by language
  static groupByLanguage(streams) {
    return streams.reduce((groups, stream) => {
      const lang = stream.language;
      if (!groups[lang]) {
        groups[lang] = [];
      }
      groups[lang].push(stream);
      return groups;
    }, {});
  }

  // Get unique languages from streams
  static getAvailableLanguages(streams) {
    const languages = [...new Set(streams.map((stream) => stream.language))];
    return languages.sort();
  }

  // Validate embed URL and add protocol if missing
  static processEmbedUrl(stream) {
    if (!stream.embedUrl) return stream;

    let processedUrl = stream.embedUrl;

    // Add https:// if no protocol is present
    if (!processedUrl.startsWith("http")) {
      processedUrl = "https://" + processedUrl;
    }

    // Ensure it's a secure connection
    processedUrl = processedUrl.replace("http://", "https://");

    return {
      ...stream,
      embedUrl: processedUrl,
      safeUrl: this.encodeUrl(processedUrl),
    };
  }

  // URL encode for safe embedding
  static encodeUrl(url) {
    return encodeURIComponent(url);
  }

  // Extract domain from embed URL for display
  static getStreamSourceDomain(embedUrl) {
    try {
      const url = new URL(embedUrl);
      return url.hostname;
    } catch (error) {
      return "unknown";
    }
  }

  // Check if stream is working (basic validation)
  static validateStream(stream) {
    const issues = [];

    if (!stream.embedUrl) {
      issues.push("Missing embed URL");
    }

    if (!stream.language) {
      issues.push("Missing language");
    }

    if (typeof stream.hd !== "boolean") {
      issues.push("Invalid HD flag");
    }

    return {
      isValid: issues.length === 0,
      issues: issues,
      stream: stream,
    };
  }

  // Process multiple streams with validation
  static processStreams(streams) {
    return streams.map((stream) => {
      const processedStream = this.processEmbedUrl(stream);
      const validation = this.validateStream(processedStream);

      return {
        ...processedStream,
        validation: validation,
        sourceDomain: this.getStreamSourceDomain(processedStream.embedUrl),
      };
    });
  }

  // Get best stream based on multiple factors
  static getBestStream(streams) {
    if (streams.length === 0) return null;

    const validStreams = streams.filter(
      (stream) => this.validateStream(stream).isValid
    );

    if (validStreams.length === 0) return null;

    // Sort by: HD first, then stream number
    const sortedStreams = this.sortByQuality(validStreams);

    // Prefer English streams
    const englishStreams = this.filterByLanguage(sortedStreams, "english");
    if (englishStreams.length > 0) {
      return englishStreams[0];
    }

    return sortedStreams[0];
  }

  // Format streams for frontend display
  static formatForFrontend(streams, matchInfo = null) {
    const processedStreams = this.processStreams(streams);
    const bestStream = this.getBestStream(streams);
    const availableLanguages = this.getAvailableLanguages(streams);
    const groupedStreams = this.groupByLanguage(streams);

    return {
      match: matchInfo,
      streams: processedStreams,
      bestStream: bestStream ? this.processEmbedUrl(bestStream) : null,
      summary: {
        total: processedStreams.length,
        hdCount: processedStreams.filter((s) => s.hd).length,
        languages: availableLanguages,
        validCount: processedStreams.filter((s) => s.validation.isValid).length,
      },
      grouped: groupedStreams,
    };
  }

  // Generate M3U8 playlist from streams
  static generateM3UPlaylist(streams, playlistName = "Sports Streams") {
    let m3uContent = "#EXTM3U\n";
    m3uContent += `#PLAYLIST:${playlistName}\n\n`;

    streams.forEach((stream) => {
      const quality = stream.hd ? "HD" : "SD";
      m3uContent += `#EXTINF:-1, ${stream.language} - ${quality} - ${
        stream.matchTitle || "Stream"
      }\n`;
      m3uContent += `${stream.embedUrl}\n\n`;
    });

    return m3uContent;
  }
}

module.exports = StreamProcessor;
