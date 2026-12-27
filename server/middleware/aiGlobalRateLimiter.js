const { rateLimit } = require('express-rate-limit')
const MongoRateLimitStore = require('../services/mongoRateLimitStore')

const aiGlobalRateLimiter = rateLimit({
    windowMs: 24 * 60 * 60 * 1000,
    limit: 200,

    standardHeaders: 'draft-8',
    legacyHeaders: false,

    keyGenerator: () => 'moneycoachai-global',

    store: new MongoRateLimitStore('ai-global'),

    passOnStoreError: false,

    handler: (req, res) => {
        res.status(429).json({
            success: false,
            message: 'MoneyCoachAI has reached its daily AI usage limit. Please try again after the limit resets.'
        })
    }
})

module.exports = aiGlobalRateLimiter