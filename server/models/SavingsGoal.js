const mongoose = require('mongoose')

const savingsGoalSchema = new mongoose.Schema({

    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },

    name: {
        type: String,
        required: true,
        trim: true
    },

    target: {
        type: Number,
        required: true,
        min: 0.01
    },

    saved: {
        type: Number,
        default: 0,
        min: 0
    },

    date: {
        type: Date,
        required: true
    }

}, { timestamps: true })

// Compound index for user-specific savings goal queries

savingsGoalSchema.index({
    user: 1,
    date: 1,
    _id: 1
})

module.exports = mongoose.model('SavingsGoal', savingsGoalSchema)