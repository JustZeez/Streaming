require('dotenv').config();

module.exports = {
    // API Configuration
    API: {
        BASE_URL: process.env.API_BASE_URL || 'https://streamed.pk/api',
        RATE_LIMIT_DELAY: parseInt(process.env.RATE_LIMIT_DELAY) || 100, 
        TIMEOUT: parseInt(process.env.REQUEST_TIMEOUT) || 10000, 
        MAX_RETRIES: 3
    },

    // Sports Configuration
    SPORTS: {
        TARGET_SPORTS: [
            'football',
            'american-football', 
            'mma',
            'ufc',
            'baseball',
            'basketball',
            'tennis',
            'hockey',
            'rugby',
            'motorsports',
            'golf',
            'cricket'
        ],
        
        SPORT_NAMES: {
            'football': 'Soccer',
            'american-football': 'American Football',
            'mma': 'MMA',
            'ufc': 'UFC',
            'baseball': 'Baseball',
            'basketball': 'Basketball',
            'tennis': 'Tennis',
            'hockey': 'Hockey',
            'rugby': 'Rugby',
            'motorsports': 'Motorsports',
            'golf': 'Golf',
            'cricket': 'Cricket'
        }
    },

    // Stream Sources
    SOURCES: {
        VALID_SOURCES: [
            'alpha', 'bravo', 'charlie', 'delta', 'echo',
            'foxtrot', 'golf', 'hotel', 'intel'
        ],
        PREFERRED_SOURCES: ['alpha', 'bravo', 'charlie']
    },

    // Stream Quality
    QUALITY: {
        HD: 'hd',
        SD: 'sd'
    },

    // Languages
    LANGUAGES: {
        SUPPORTED: ['English', 'Spanish', 'French', 'German', 'Italian'],
        DEFAULT: 'English'
    },

    // Cache Configuration
    CACHE: {
        MATCHES_TTL: parseInt(process.env.MATCHES_TTL) || 300, 
        STREAMS_TTL: parseInt(process.env.STREAMS_TTL) || 180, 
        SPORTS_TTL: parseInt(process.env.SPORTS_TTL) || 3600, 
        REDIS_URL: process.env.REDIS_URL || 'redis://localhost:6379'
    },

    // Server Configuration
    SERVER: {
        PORT: process.env.PORT || 3000,
        NODE_ENV: process.env.NODE_ENV || 'development',
        CORS_ORIGIN: process.env.CORS_ORIGIN || 'http://localhost:3000'
    },

    // Security
    SECURITY: {
        JWT_SECRET: process.env.JWT_SECRET || 'your_fallback_jwt_secret',
        RATE_LIMIT_WINDOW: parseInt(process.env.RATE_LIMIT_WINDOW) || 900000, 
        RATE_LIMIT_MAX_REQUESTS: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100
    },

    // Database
    DATABASE: {
        MONGODB_URL: process.env.MONGODB_URL,
        DB_NAME: 'Streaming'
    }
};