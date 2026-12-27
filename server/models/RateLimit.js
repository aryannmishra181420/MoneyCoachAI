const mongoose = require('mongoose')

const rateLimitSchema = new mongoose.Schema(
    {
        _id: {
            type: String,
            required: true
        },

        totalHits: {
            type: Number,
            required: true,
            default: 0,
            min: 0
        },

        resetTime: {
            type: Date,
            required: true
        }
    },
    {
        versionKey: false,
        collection: 'rate_limits'
    }
)

rateLimitSchema.index(
    { resetTime: 1 },
    { expireAfterSeconds: 0 }
)

module.exports = mongoose.model(
    'RateLimit',
    rateLimitSchema
)