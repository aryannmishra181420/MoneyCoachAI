const { rateLimit } = require('express-rate-limit')
const MongoRateLimitStore = require('../services/mongoRateLimitStore')

const aiRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,

    standardHeaders: 'draft-8',
    legacyHeaders: false,

    keyGenerator: (req) => req.userId,

    store: new MongoRateLimitStore('ai'),

    passOnStoreError: false,

    handler: (req, res) => {
        res.status(429).json({
            success: false,
            message: 'AI request limit reached. Please try again later.'
        })
    }
})

module.exports = aiRateLimiter