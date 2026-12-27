const mongoose = require('mongoose')

const aiRequestLockSchema = new mongoose.Schema(
    {
        _id: {
            type: String,
            required: true
        },

        lockToken: {
            type: String,
            required: true
        },

        expiresAt: {
            type: Date,
            required: true
        }
    },
    {
        versionKey: false,
        collection: 'ai_request_locks'
    }
)

aiRequestLockSchema.index(
    { expiresAt: 1 },
    { expireAfterSeconds: 0 }
)

module.exports = mongoose.model(
    'AIRequestLock',
    aiRequestLockSchema
)