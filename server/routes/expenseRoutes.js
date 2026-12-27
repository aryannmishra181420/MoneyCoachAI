const express = require('express')
const Expense = require('../models/Expense')
const authMiddleware = require('../middleware/authMiddleware')

const router = express.Router()

// Add a new expense
router.post('/', authMiddleware, async (req, res) => {
    try {
        const { name, amount, category, date } = req.body

        if (
            typeof name !== 'string' ||
            !name.trim() ||
            typeof amount !== 'number' ||
            !Number.isFinite(amount) ||
            amount < 0.01 ||
            !['Food', 'Shopping', 'Transport', 'Bills', 'Others'].includes(category) ||
            typeof date !== 'string' ||
            isNaN(Date.parse(date))
        ) {
            return res.status(400).json({
                message: 'Enter valid expense details'
            })
        }

        const expense = await Expense.create({
            user: req.userId,
            name: name.trim(),
            amount,
            category,
            date
        })

        res.status(201).json({
            success: true,
            message: 'Expense added successfully',
            expense
        })

    } catch (error) {
        res.status(500).json({
            message: 'Internal server error'
        })
    }
})

// Get all expenses of the logged-in user
router.get('/', authMiddleware, async (req, res) => {
    try {
        const expenses = await Expense.find({
            user: req.userId
        }).sort({ date: -1 })

        res.status(200).json({
            success: true,
            expenses
        })

    } catch (error) {
        res.status(500).json({
            message: 'Internal server error'
        })
    }
})
// Update an existing expense
router.put('/:id', authMiddleware, async (req, res) => {
    try {
        const { name, amount, category, date } = req.body

        if (
            typeof name !== 'string' ||
            !name.trim() ||
            typeof amount !== 'number' ||
            !Number.isFinite(amount) ||
            amount < 0.01 ||
            !['Food', 'Shopping', 'Transport', 'Bills', 'Others'].includes(category) ||
            typeof date !== 'string' ||
            isNaN(Date.parse(date))
        ) {
            return res.status(400).json({
                message: 'Enter valid expense details'
            })
        }

        const expense = await Expense.findOneAndUpdate(
            {
                _id: req.params.id,
                user: req.userId
            },
            {
                name: name.trim(),
                amount,
                category,
                date
            },
            {
                returnDocument: 'after',
                runValidators: true
            }
        )

        if (!expense) {
            return res.status(404).json({
                message: 'Expense not found'
            })
        }

        res.status(200).json({
            success: true,
            message: 'Expense updated successfully',
            expense
        })

    } catch (error) {
        if (error.name === 'CastError') {
            return res.status(400).json({
                message: 'Invalid expense ID'
            })
        }

        res.status(500).json({
            message: 'Internal server error'
        })
    }
})

// Delete an existing expense
router.delete('/:id', authMiddleware, async (req, res) => {
    try {
        const expense = await Expense.findOneAndDelete({
            _id: req.params.id,
            user: req.userId
        })

        if (!expense) {
            return res.status(404).json({
                message: 'Expense not found'
            })
        }

        res.status(200).json({
            success: true,
            message: 'Expense deleted successfully'
        })

    } catch (error) {
        if (error.name === 'CastError') {
            return res.status(400).json({
                message: 'Invalid expense ID'
            })
        }

        res.status(500).json({
            message: 'Internal server error'
        })
    }
})
module.exports = router