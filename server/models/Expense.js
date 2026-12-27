const mongoose = require('mongoose')

const expenseSchema = new mongoose.Schema({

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

    amount: {
        type: Number,
        required: true,
        min: 0.01
    },

    category: {
        type: String,
        required: true,
        enum: ['Food', 'Shopping', 'Transport', 'Bills', 'Others']
    },

    date: {
        type: Date,
        required: true
    }

}, { timestamps: true })

// Compound index for user-specific expense queries

expenseSchema.index({
    user: 1,
    date: -1
})

module.exports = mongoose.model('Expense', expenseSchema)