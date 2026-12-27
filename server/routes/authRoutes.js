const express = require('express')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const User = require('../models/User')
const authMiddleware = require('../middleware/authMiddleware')

const {
    setAuthCookie,
    clearAuthCookie
} = require('../config/authCookie')

const {
    loginRateLimiter,
    registerRateLimiter,
    accountSecurityRateLimiter
} = require('../middleware/authRateLimiter')

const router = express.Router()


// HELPER: MATCH CURRENT TOKEN VERSION

const getVersionFilter = (version) => {

    if (version === 0) {
        return {
            $or: [
                { tokenVersion: 0 },
                { tokenVersion: { $exists: false } }
            ]
        }
    }

    return { tokenVersion: version }

}


// 1. REGISTER USER

router.post('/register', registerRateLimiter, async (req, res) => {

    try {

        const { name, email, password } = req.body || {}

        if (
            typeof name !== 'string' ||
            typeof email !== 'string' ||
            typeof password !== 'string' ||
            !name.trim() ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                message: 'All fields are required'
            })
        }

        const normalizedEmail = email.trim().toLowerCase()

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
            return res.status(400).json({
                message: 'Enter a valid email address'
            })
        }

        if (
            password.length < 8 ||
            Buffer.byteLength(password, 'utf8') > 72
        ) {
            return res.status(400).json({
                message: 'Password must have at least 8 characters and at most 72 bytes'
            })
        }

        const existingUser = await User.findOne({
            email: normalizedEmail
        })

        if (existingUser) {
            return res.status(409).json({
                message: 'User already exists'
            })
        }

        const hashedPassword = await bcrypt.hash(password, 12)

        await User.create({
            name: name.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            tokenVersion: 0
        })

        res.status(201).json({
            success: true,
            message: 'User registered successfully'
        })

    } catch (error) {

        if (error.code === 11000) {
            return res.status(409).json({
                message: 'User already exists'
            })
        }

        res.status(500).json({
            message: 'Internal server error'
        })

    }

})


// 2. LOGIN USER WITH HTTPONLY COOKIE

router.post('/login', loginRateLimiter, async (req, res) => {

    try {

        const { email, password } = req.body || {}

        if (
            typeof email !== 'string' ||
            typeof password !== 'string' ||
            !email.trim() ||
            !password ||
            Buffer.byteLength(password, 'utf8') > 72
        ) {
            return res.status(400).json({
                message: 'Enter a valid email and password'
            })
        }

        const user = await User.findOne({
            email: email.trim().toLowerCase()
        }).select('+password +tokenVersion')

        if (!user) {
            return res.status(401).json({
                message: 'Invalid email or password'
            })
        }

        const isMatch = await bcrypt.compare(
            password,
            user.password
        )

        if (!isMatch) {
            return res.status(401).json({
                message: 'Invalid email or password'
            })
        }

        const tokenVersion = user.tokenVersion ?? 0

        if (
            !Number.isSafeInteger(tokenVersion) ||
            tokenVersion < 0
        ) {
            return res.status(500).json({
                message: 'Unable to create a secure session'
            })
        }

        const token = jwt.sign(
            {
                userId: user._id.toString(),
                tokenVersion: tokenVersion
            },
            process.env.JWT_SECRET,
            {
                expiresIn: '1d',
                algorithm: 'HS256'
            }
        )

        // Store JWT inside HttpOnly cookie

        setAuthCookie(res, token)

        // Do not expose JWT in the response body

        res.status(200).json({
            success: true,
            message: 'Login successful',
            user: {
                id: user._id,
                name: user.name,
                email: user.email
            }
        })

    } catch (error) {

        res.status(500).json({
            message: 'Internal server error'
        })

    }

})


// 3. GET USER PROFILE

router.get('/profile', authMiddleware, async (req, res) => {

    try {

        const user = await User.findById(req.userId)
            .select('-password -tokenVersion')

        if (!user) {

            clearAuthCookie(res)

            return res.status(404).json({
                message: 'User not found'
            })

        }

        res.status(200).json({
            success: true,
            user: user
        })

    } catch (error) {

        res.status(500).json({
            message: 'Internal server error'
        })

    }

})


// 4. UPDATE USER PROFILE

router.put(
    '/profile',
    authMiddleware,
    accountSecurityRateLimiter,
    async (req, res) => {

        try {

            const {
                name,
                email,
                currentPassword
            } = req.body || {}

            if (
                typeof name !== 'string' ||
                typeof email !== 'string' ||
                !name.trim() ||
                !email.trim()
            ) {
                return res.status(400).json({
                    message: 'Name and email are required'
                })
            }

            const normalizedEmail = email.trim().toLowerCase()

            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
                return res.status(400).json({
                    message: 'Enter a valid email address'
                })
            }

            const user = await User.findById(req.userId)
                .select('+password +tokenVersion')

            if (!user) {

                clearAuthCookie(res)

                return res.status(404).json({
                    message: 'User not found'
                })

            }

            const currentTokenVersion = user.tokenVersion ?? 0

            if (currentTokenVersion !== req.tokenVersion) {

                clearAuthCookie(res)

                return res.status(401).json({
                    message: 'Session expired. Please log in again.'
                })

            }

            const emailChanged = normalizedEmail !== user.email

            // Verify password before changing email

            if (emailChanged) {

                if (
                    typeof currentPassword !== 'string' ||
                    !currentPassword ||
                    Buffer.byteLength(currentPassword, 'utf8') > 72
                ) {
                    return res.status(400).json({
                        message: 'Current password is required to change email'
                    })
                }

                const isMatch = await bcrypt.compare(
                    currentPassword,
                    user.password
                )

                if (!isMatch) {
                    return res.status(403).json({
                        message: 'Current password is incorrect'
                    })
                }

                const existingUser = await User.findOne({
                    email: normalizedEmail,
                    _id: { $ne: req.userId }
                })

                if (existingUser) {
                    return res.status(409).json({
                        message: 'Email address is already in use'
                    })
                }

            }

            const updateData = {
                $set: {
                    name: name.trim(),
                    email: normalizedEmail
                }
            }

            // Invalidate all previous tokens if email changes

            if (emailChanged) {

                if (!Number.isSafeInteger(currentTokenVersion + 1)) {
                    return res.status(500).json({
                        message: 'Unable to update account security'
                    })
                }

                updateData.$inc = {
                    tokenVersion: 1
                }

            }

            const updatedUser = await User.findOneAndUpdate(
                {
                    _id: req.userId,
                    email: user.email,
                    password: user.password,
                    ...getVersionFilter(req.tokenVersion)
                },
                updateData,
                {
                    returnDocument: 'after',
                    runValidators: true
                }
            ).select('-password -tokenVersion')

            if (!updatedUser) {
                return res.status(409).json({
                    message: 'Account details changed. Please try again.'
                })
            }

            // Clear authentication cookie after email change

            if (emailChanged) {

                clearAuthCookie(res)

            }

            res.status(200).json({
                success: true,
                message: emailChanged
                    ? 'Email updated successfully. Please log in again.'
                    : 'Profile updated successfully',
                requiresLogin: emailChanged,
                user: updatedUser
            })

        } catch (error) {

            if (error.code === 11000) {
                return res.status(409).json({
                    message: 'Email address is already in use'
                })
            }

            res.status(500).json({
                message: 'Internal server error'
            })

        }

    }

)


// 5. UPDATE USER PREFERENCES

router.patch('/preferences', authMiddleware, async (req, res) => {

    try {

        const {
            currency,
            notifications,
            reminders
        } = req.body || {}

        const allowedCurrencies = ['INR', 'USD', 'EUR']

        if (
            !allowedCurrencies.includes(currency) ||
            typeof notifications !== 'boolean' ||
            typeof reminders !== 'boolean'
        ) {
            return res.status(400).json({
                message: 'Invalid preference values'
            })
        }

        const user = await User.findOneAndUpdate(

            {
                _id: req.userId,
                ...getVersionFilter(req.tokenVersion)
            },

            {
                $set: {
                    'preferences.currency': currency,
                    'preferences.notifications': notifications,
                    'preferences.reminders': reminders
                }
            },

            {
                returnDocument: 'after',
                runValidators: true
            }

        ).select('-password -tokenVersion')

        if (!user) {

            clearAuthCookie(res)

            return res.status(401).json({
                message: 'Session expired. Please log in again.'
            })

        }

        res.status(200).json({
            success: true,
            message: 'Preferences updated successfully',
            preferences: user.preferences
        })

    } catch (error) {

        res.status(500).json({
            message: 'Internal server error'
        })

    }

})


// 6. CHANGE USER PASSWORD

router.patch(
    '/change-password',
    authMiddleware,
    accountSecurityRateLimiter,
    async (req, res) => {

        try {

            const {
                currentPassword,
                newPassword
            } = req.body || {}

            if (
                typeof currentPassword !== 'string' ||
                typeof newPassword !== 'string' ||
                !currentPassword ||
                !newPassword ||
                Buffer.byteLength(currentPassword, 'utf8') > 72
            ) {
                return res.status(400).json({
                    message: 'Current and new passwords are required'
                })
            }

            if (
                newPassword.length < 8 ||
                Buffer.byteLength(newPassword, 'utf8') > 72
            ) {
                return res.status(400).json({
                    message: 'New password must have at least 8 characters and at most 72 bytes'
                })
            }

            const user = await User.findById(req.userId)
                .select('+password +tokenVersion')

            if (!user) {

                clearAuthCookie(res)

                return res.status(404).json({
                    message: 'User not found'
                })

            }

            const currentTokenVersion = user.tokenVersion ?? 0

            if (currentTokenVersion !== req.tokenVersion) {

                clearAuthCookie(res)

                return res.status(401).json({
                    message: 'Session expired. Please log in again.'
                })

            }

            const isMatch = await bcrypt.compare(
                currentPassword,
                user.password
            )

            if (!isMatch) {
                return res.status(403).json({
                    message: 'Current password is incorrect'
                })
            }

            const isSamePassword = await bcrypt.compare(
                newPassword,
                user.password
            )

            if (isSamePassword) {
                return res.status(400).json({
                    message: 'New password must be different from current password'
                })
            }

            if (!Number.isSafeInteger(currentTokenVersion + 1)) {
                return res.status(500).json({
                    message: 'Unable to update account security'
                })
            }

            const hashedPassword = await bcrypt.hash(
                newPassword,
                12
            )

            // Update password and invalidate tokens atomically

            const result = await User.updateOne(
                {
                    _id: req.userId,
                    password: user.password,
                    ...getVersionFilter(req.tokenVersion)
                },
                {
                    $set: {
                        password: hashedPassword
                    },
                    $inc: {
                        tokenVersion: 1
                    }
                },
                {
                    runValidators: true
                }
            )

            if (result.matchedCount === 0) {
                return res.status(409).json({
                    message: 'Account security details changed. Please log in again.'
                })
            }

            // Remove authentication cookie

            clearAuthCookie(res)

            res.status(200).json({
                success: true,
                message: 'Password changed successfully. Please log in again.',
                requiresLogin: true
            })

        } catch (error) {

            res.status(500).json({
                message: 'Internal server error'
            })

        }

    }

)


// 7. SECURE SERVER-SIDE LOGOUT

router.post('/logout', authMiddleware, async (req, res) => {

    try {

        if (!Number.isSafeInteger(req.tokenVersion + 1)) {
            return res.status(500).json({
                message: 'Unable to revoke session'
            })
        }

        const result = await User.updateOne(
            {
                _id: req.userId,
                ...getVersionFilter(req.tokenVersion)
            },
            {
                $inc: {
                    tokenVersion: 1
                }
            }
        )

        if (result.matchedCount === 0) {

            clearAuthCookie(res)

            return res.status(401).json({
                message: 'Session is no longer valid'
            })

        }

        // Remove cookie after successful session revocation

        clearAuthCookie(res)

        res.status(200).json({
            success: true,
            message: 'Logged out successfully from all sessions'
        })

    } catch (error) {

        res.status(500).json({
            message: 'Unable to log out securely. Please try again.'
        })

    }

})


module.exports = router