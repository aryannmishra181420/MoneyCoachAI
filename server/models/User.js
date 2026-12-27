const mongoose = require('mongoose')

const userSchema = new mongoose.Schema({

    name: {
        type: String,
        required: true,
        trim: true
    },

    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },

    password: {
        type: String,
        required: true,
        select: false
    },

    // Used to invalidate previously issued JWT tokens

    tokenVersion: {
        type: Number,
        default: 0,
        min: 0,
        select: false,
        validate: {
            validator: Number.isSafeInteger,
            message: 'Token version must be a valid integer'
        }
    },

    preferences: {

        currency: {
            type: String,
            enum: ['INR', 'USD', 'EUR'],
            default: 'INR'
        },

        notifications: {
            type: Boolean,
            default: true
        },

        reminders: {
            type: Boolean,
            default: true
        }

    }

}, { timestamps: true })

module.exports = mongoose.model('User', userSchema)