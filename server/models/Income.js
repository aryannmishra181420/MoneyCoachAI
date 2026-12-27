const mongoose = require('mongoose')

const incomeSchema = new mongoose.Schema({

    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },

    source: {
        type: String,
        required: true,
        trim: true
    },

    amount: {
        type: Number,
        required: true,
        min: 0.01
    },

    category: {
        type: String,
        required: true,
        enum: ['Salary', 'Freelancing', 'Business', 'Investments', 'Others']
    },

    date: {
        type: Date,
        required: true
    }

}, { timestamps: true })

// Compound index for user-specific income queries

incomeSchema.index({
    user: 1,
    date: -1
})

module.exports = mongoose.model('Income', incomeSchema)