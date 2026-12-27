const express = require('express')
const SavingsGoal = require('../models/SavingsGoal')
const authMiddleware = require('../middleware/authMiddleware')

const router = express.Router()
router.post('/', authMiddleware, async (req, res) => {
    try {
        const { name, target, date } = req.body

        if (
            typeof name !== 'string' ||
            !name.trim() ||
            typeof target !== 'number' ||
            !Number.isFinite(target) ||
            target < 0.01 ||
            typeof date !== 'string' ||
            isNaN(Date.parse(date))
        ) {
            return res.status(400).json({
                message: 'Enter valid savings goal details'
            })
        }

        const goal = await SavingsGoal.create({
            user: req.userId,
            name: name.trim(),
            target: target,
            saved: 0,
            date: date
        })

        res.status(201).json({
            success: true,
            message: 'Savings goal created successfully',
            goal: goal
        })

    } catch (error) {
        res.status(500).json({
            message: 'Internal server error'
        })
    }
})
router.get('/', authMiddleware, async (req, res) => {
    try {
        const goals = await SavingsGoal.find({
            user: req.userId
        }).sort({ date: 1 })

        res.status(200).json({
            success: true,
            goals: goals
        })

    } catch (error) {
        res.status(500).json({
            message: 'Internal server error'
        })
    }
})
router.put('/:id', authMiddleware, async (req, res) => {
    try {
        const { name, target, date } = req.body

        if (
            typeof name !== 'string' ||
            !name.trim() ||
            typeof target !== 'number' ||
            !Number.isFinite(target) ||
            target < 0.01 ||
            typeof date !== 'string' ||
            isNaN(Date.parse(date))
        ) {
            return res.status(400).json({
                message: 'Enter valid savings goal details'
            })
        }

        const goal = await SavingsGoal.findOneAndUpdate(
            {
                _id: req.params.id,
                user: req.userId,
                saved: { $lte: target }
            },
            {
                name: name.trim(),
                target: target,
                date: date
            },
            {
                returnDocument: 'after',
                runValidators: true
            }
        )

        if (!goal) {
            return res.status(404).json({
                message: 'Savings goal not found or target is below saved amount'
            })
        }

        res.status(200).json({
            success: true,
            message: 'Savings goal updated successfully',
            goal: goal
        })

    } catch (error) {
        if (error.name === 'CastError') {
            return res.status(400).json({
                message: 'Invalid savings goal ID'
            })
        }

        res.status(500).json({
            message: 'Internal server error'
        })
    }
})
router.patch('/:id/add', authMiddleware, async (req, res) => {
    try {
        const { amount } = req.body

        if (
            typeof amount !== 'number' ||
            !Number.isFinite(amount) ||
            amount < 0.01
        ) {
            return res.status(400).json({
                message: 'Enter a valid savings amount'
            })
        }

        const goal = await SavingsGoal.findOneAndUpdate(
            {
                _id: req.params.id,
                user: req.userId,
                $expr: {
                    $lte: [
                        { $add: ['$saved', amount] },
                        '$target'
                    ]
                }
            },
            {
                $inc: { saved: amount }
            },
            {
                returnDocument: 'after',
                runValidators: true
            }
        )

        if (!goal) {
            return res.status(404).json({
                message: 'Savings goal not found or amount exceeds target'
            })
        }

        res.status(200).json({
            success: true,
            message: 'Savings amount added successfully',
            goal: goal
        })

    } catch (error) {
        if (error.name === 'CastError') {
            return res.status(400).json({
                message: 'Invalid savings goal ID'
            })
        }

        res.status(500).json({
            message: 'Internal server error'
        })
    }
})
router.delete('/:id', authMiddleware, async (req, res) => {
    try {
        const goal = await SavingsGoal.findOneAndDelete({
            _id: req.params.id,
            user: req.userId
        })

        if (!goal) {
            return res.status(404).json({
                message: 'Savings goal not found'
            })
        }

        res.status(200).json({
            success: true,
            message: 'Savings goal deleted successfully'
        })

    } catch (error) {
        if (error.name === 'CastError') {
            return res.status(400).json({
                message: 'Invalid savings goal ID'
            })
        }

        res.status(500).json({
            message: 'Internal server error'
        })
    }
})
module.exports = router