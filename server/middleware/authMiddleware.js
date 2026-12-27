const jwt = require('jsonwebtoken')
const mongoose = require('mongoose')
const User = require('../models/User')

const {
    COOKIE_NAME,
    clearAuthCookie
} = require('../config/authCookie')

const authMiddleware = async (req, res, next) => {

    // Retrieve JWT from the HttpOnly cookie

    const token = req.cookies?.[COOKIE_NAME]

    if (typeof token !== 'string' || !token) {

        return res.status(401).json({
            message: 'Access denied. Please log in.'
        })

    }

    let decoded

    // Verify JWT signature and expiration

    try {

        decoded = jwt.verify(
            token,
            process.env.JWT_SECRET,
            { algorithms: ['HS256'] }
        )

    } catch (error) {

        clearAuthCookie(res)

        return res.status(401).json({
            message: 'Invalid or expired token'
        })

    }

    // Validate JWT payload

    if (
        !decoded ||
        typeof decoded !== 'object' ||
        typeof decoded.userId !== 'string' ||
        !mongoose.isObjectIdOrHexString(decoded.userId) ||
        !Number.isSafeInteger(decoded.exp) ||
        !Number.isSafeInteger(decoded.tokenVersion) ||
        decoded.tokenVersion < 0
    ) {

        clearAuthCookie(res)

        return res.status(401).json({
            message: 'Invalid token. Please log in again.'
        })

    }

    try {

        // Verify that the user still exists

        const user = await User.findById(decoded.userId)
            .select('_id +tokenVersion')
            .lean()

        if (!user) {

            clearAuthCookie(res)

            return res.status(401).json({
                message: 'User account no longer exists.'
            })

        }

        // Support existing MongoDB users

        const currentTokenVersion = user.tokenVersion ?? 0

        // Reject revoked or invalid sessions

        if (
            !Number.isSafeInteger(currentTokenVersion) ||
            currentTokenVersion < 0 ||
            decoded.tokenVersion !== currentTokenVersion
        ) {

            clearAuthCookie(res)

            return res.status(401).json({
                message: 'Session expired. Please log in again.'
            })

        }

        // Attach authenticated user information

        req.userId = user._id.toString()

        req.tokenVersion = currentTokenVersion

        next()

    } catch (error) {

        console.error(
            'Authentication database verification failed.'
        )

        return res.status(503).json({
            message: 'Authentication service temporarily unavailable.'
        })

    }

}

module.exports = authMiddleware