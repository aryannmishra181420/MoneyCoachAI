const { rateLimit } = require('express-rate-limit')
const MongoRateLimitStore = require('../services/mongoRateLimitStore')

const aiDailyRateLimiter = rateLimit({
    windowMs: 24 * 60 * 60 * 1000,
    limit: 50,

    standardHeaders: 'draft-8',
    legacyHeaders: false,

    keyGenerator: (req) => req.userId,

    store: new MongoRateLimitStore('ai-daily'),

    passOnStoreError: false,

    handler: (req, res) => {
        res.status(429).json({
            success: false,
            message: 'Daily AI request limit reached. Please try again after your limit resets.'
        })
    }
})

module.exports = aiDailyRateLimiter