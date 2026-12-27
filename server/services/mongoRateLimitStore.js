const RateLimit = require('../models/RateLimit')

class MongoRateLimitStore {
    constructor(prefix) {
        if (typeof prefix !== 'string' || !prefix.trim()) {
            throw new Error('Rate limit prefix is required')
        }

        this.prefix = prefix
        this.localKeys = false
        this.windowMs = null
    }

    init(options) {
        this.windowMs = options.windowMs
    }

    getKey(key) {
        return `${this.prefix}:${key}`
    }

    async get(key) {
        const record = await RateLimit.findOne({
            _id: this.getKey(key),
            resetTime: { $gt: new Date() }
        }).lean()

        if (!record) {
            return undefined
        }

        return {
            totalHits: record.totalHits,
            resetTime: record.resetTime
        }
    }

    async increment(key) {
        const id = this.getKey(key)

        const update = [
            {
                $set: {
                    totalHits: {
                        $cond: [
                            {
                                $gt: ['$resetTime', '$$NOW']
                            },
                            {
                                $add: [
                                    { $ifNull: ['$totalHits', 0] },
                                    1
                                ]
                            },
                            1
                        ]
                    },

                    resetTime: {
                        $cond: [
                            {
                                $gt: ['$resetTime', '$$NOW']
                            },
                            '$resetTime',
                            {
                                $add: ['$$NOW', this.windowMs]
                            }
                        ]
                    }
                }
            }
        ]

        let record

        for (let attempt = 0; attempt < 3; attempt++) {
            try {
                record = await RateLimit.collection.findOneAndUpdate(
                    { _id: id },
                    update,
                    {
                        upsert: true,
                        returnDocument: 'after'
                    }
                )

                break
            } catch (error) {
                if (error.code !== 11000 || attempt === 2) {
                    throw error
                }
            }
        }

        if (!record) {
            throw new Error('Unable to update rate limit')
        }

        return {
            totalHits: record.totalHits,
            resetTime: record.resetTime
        }
    }

    async decrement(key) {
        await RateLimit.collection.updateOne(
            {
                _id: this.getKey(key),
                resetTime: { $gt: new Date() },
                totalHits: { $gt: 0 }
            },
            {
                $inc: { totalHits: -1 }
            }
        )
    }

    async resetKey(key) {
        await RateLimit.deleteOne({
            _id: this.getKey(key)
        })
    }
}

module.exports = MongoRateLimitStore