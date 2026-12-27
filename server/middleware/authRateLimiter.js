const { rateLimit } = require('express-rate-limit')
const MongoRateLimitStore = require('../services/mongoRateLimitStore')

const loginRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,

    standardHeaders: 'draft-8',
    legacyHeaders: false,

    store: new MongoRateLimitStore('login'),

    skipSuccessfulRequests: false,
    passOnStoreError: false,

    handler: (req, res) => {
        res.status(429).json({
            success: false,
            message: 'Too many login attempts. Please try again later.'
        })
    }
})

const registerRateLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 5,

    standardHeaders: 'draft-8',
    legacyHeaders: false,

    store: new MongoRateLimitStore('register'),

    passOnStoreError: false,

    handler: (req, res) => {
        res.status(429).json({
            success: false,
            message: 'Too many registration attempts. Please try again later.'
        })
    }
})

const accountSecurityRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,

    standardHeaders: 'draft-8',
    legacyHeaders: false,

    keyGenerator: (req) => req.userId,

    store: new MongoRateLimitStore('account-security'),

    skipSuccessfulRequests: false,
    passOnStoreError: false,

    handler: (req, res) => {
        res.status(429).json({
            success: false,
            message: 'Too many account update attempts. Please try again later.'
        })
    }
})

module.exports = {
    loginRateLimiter,
    registerRateLimiter,
    accountSecurityRateLimiter
}