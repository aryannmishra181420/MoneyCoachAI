const express = require('express')
const Income = require('../models/Income')
const authMiddleware = require('../middleware/authMiddleware')

const router = express.Router()

// Add new income
router.post('/', authMiddleware, async (req, res) => {
    try {
        const { source, amount, category, date } = req.body

        if (
            typeof source !== 'string' ||
            !source.trim() ||
            typeof amount !== 'number' ||
            !Number.isFinite(amount) ||
            amount < 0.01 ||
            !['Salary', 'Freelancing', 'Business', 'Investments', 'Others'].includes(category) ||
            typeof date !== 'string' ||
            isNaN(Date.parse(date))
        ) {
            return res.status(400).json({
                message: 'Enter valid income details'
            })
        }

        const income = await Income.create({
            user: req.userId,
            source: source.trim(),
            amount,
            category,
            date
        })

        res.status(201).json({
            success: true,
            message: 'Income added successfully',
            income
        })

    } catch (error) {
        res.status(500).json({
            message: 'Internal server error'
        })
    }
})

// Get all income records of the logged-in user
router.get('/', authMiddleware, async (req, res) => {
    try {
        const incomes = await Income.find({
            user: req.userId
        }).sort({ date: -1 })

        res.status(200).json({
            success: true,
            incomes
        })

    } catch (error) {
        res.status(500).json({
            message: 'Internal server error'
        })
    }
})
// Update an existing income
router.put('/:id', authMiddleware, async (req, res) => {
    try {
        const { source, amount, category, date } = req.body

        if (
            typeof source !== 'string' ||
            !source.trim() ||
            typeof amount !== 'number' ||
            !Number.isFinite(amount) ||
            amount < 0.01 ||
            !['Salary', 'Freelancing', 'Business', 'Investments', 'Others'].includes(category) ||
            typeof date !== 'string' ||
            isNaN(Date.parse(date))
        ) {
            return res.status(400).json({
                message: 'Enter valid income details'
            })
        }

        const income = await Income.findOneAndUpdate(
            {
                _id: req.params.id,
                user: req.userId
            },
            {
                source: source.trim(),
                amount,
                category,
                date
            },
            {
                returnDocument: 'after',
                runValidators: true
            }
        )

        if (!income) {
            return res.status(404).json({
                message: 'Income not found'
            })
        }

        res.status(200).json({
            success: true,
            message: 'Income updated successfully',
            income
        })

    } catch (error) {
        if (error.name === 'CastError') {
            return res.status(400).json({
                message: 'Invalid income ID'
            })
        }

        res.status(500).json({
            message: 'Internal server error'
        })
    }
})

// Delete an existing income
router.delete('/:id', authMiddleware, async (req, res) => {
    try {
        const income = await Income.findOneAndDelete({
            _id: req.params.id,
            user: req.userId
        })

        if (!income) {
            return res.status(404).json({
                message: 'Income not found'
            })
        }

        res.status(200).json({
            success: true,
            message: 'Income deleted successfully'
        })

    } catch (error) {
        if (error.name === 'CastError') {
            return res.status(400).json({
                message: 'Invalid income ID'
            })
        }

        res.status(500).json({
            message: 'Internal server error'
        })
    }
})
module.exports = router