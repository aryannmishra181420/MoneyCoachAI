const { randomUUID } = require('crypto')

const AIRequestLock = require('../models/AIRequestLock')

const LOCK_DURATION_MS = 5 * 60 * 1000

// Acquire a shared AI request lock

const acquireLock = async (userId) => {

    const lockToken = randomUUID()

    const isExpired = {
        $lte: [
            {
                $ifNull: ['$expiresAt', new Date(0)]
            },
            '$$NOW'
        ]
    }

    const update = [
        {
            $set: {

                lockToken: {
                    $cond: [
                        isExpired,
                        lockToken,
                        '$lockToken'
                    ]
                },

                expiresAt: {
                    $cond: [
                        isExpired,
                        {
                            $add: [
                                '$$NOW',
                                LOCK_DURATION_MS
                            ]
                        },
                        '$expiresAt'
                    ]
                }

            }
        }
    ]

    for (let attempt = 0; attempt < 3; attempt++) {

        try {

            const lock =
                await AIRequestLock.collection.findOneAndUpdate(

                    {
                        _id: String(userId)
                    },

                    update,

                    {
                        upsert: true,
                        returnDocument: 'after',
                        includeResultMetadata: false
                    }

                )

            if (!lock || lock.lockToken !== lockToken) {

                return null

            }

            return lockToken

        } catch (error) {

            if (error.code !== 11000 || attempt === 2) {

                throw error

            }

        }

    }

    return null

}

// Release only the lock owned by the current request

const releaseLock = async (userId, lockToken) => {

    if (!lockToken) {

        return false

    }

    const result = await AIRequestLock.deleteOne({

        _id: String(userId),

        lockToken: lockToken

    })

    return result.deletedCount === 1

}

module.exports = {

    acquireLock,

    releaseLock

}