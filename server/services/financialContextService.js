const mongoose = require('mongoose')

const Income = require('../models/Income')
const Expense = require('../models/Expense')
const SavingsGoal = require('../models/SavingsGoal')

// Maximum savings goals included in AI context

const MAX_SAVINGS_GOALS = 20

// Generate user-specific financial context

const getFinancialContext = async (userId) => {

    // Convert user ID into MongoDB ObjectId

    const userObjectId = new mongoose.Types.ObjectId(userId)

    // Identify current month and year (India time)

    const currentMonth = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Kolkata',
        year: 'numeric',
        month: '2-digit'
    }).formatToParts(new Date())

    const year = currentMonth.find(
        part => part.type === 'year'
    ).value

    const month = currentMonth.find(
        part => part.type === 'month'
    ).value

    const monthKey = `${year}-${month}`

    // Calculate month boundaries for date-only records

    const monthStart = new Date(
        Date.UTC(Number(year), Number(month) - 1, 1)
    )

    const monthEnd = new Date(
        Date.UTC(Number(year), Number(month), 1)
    )

    // Perform financial calculations directly in MongoDB

    const [
        incomeResult,
        expenseResult,
        categoryResult,
        savingsResult
    ] = await Promise.all([

        // Income aggregation

        Income.aggregate([

            {
                $match: { user: userObjectId }
            },

            {
                $group: {

                    _id: null,

                    totalIncome: { $sum: '$amount' },

                    incomeRecordCount: { $sum: 1 },

                    monthlyIncome: {

                        $sum: {

                            $cond: [

                                {
                                    $and: [
                                        { $gte: ['$date', monthStart] },
                                        { $lt: ['$date', monthEnd] }
                                    ]
                                },

                                '$amount',

                                0

                            ]

                        }

                    }

                }

            }

        ]),

        // Expense aggregation

        Expense.aggregate([

            {
                $match: { user: userObjectId }
            },

            {
                $group: {

                    _id: null,

                    totalExpenses: { $sum: '$amount' },

                    expenseRecordCount: { $sum: 1 },

                    monthlyExpenses: {

                        $sum: {

                            $cond: [

                                {
                                    $and: [
                                        { $gte: ['$date', monthStart] },
                                        { $lt: ['$date', monthEnd] }
                                    ]
                                },

                                '$amount',

                                0

                            ]

                        }

                    }

                }

            }

        ]),

        // Expense category aggregation

        Expense.aggregate([

            {
                $match: {
                    user: userObjectId,
                    category: {
                        $in: [
                            'Food',
                            'Shopping',
                            'Transport',
                            'Bills',
                            'Others'
                        ]
                    }
                }
            },

            {
                $group: {
                    _id: '$category',
                    total: { $sum: '$amount' }
                }
            }

        ]),

        // Savings goal aggregation

        SavingsGoal.aggregate([

            {
                $match: { user: userObjectId }
            },

            {
                $facet: {

                    summary: [

                        {
                            $group: {

                                _id: null,

                                totalSavings: { $sum: '$saved' },

                                totalSavingsTarget: { $sum: '$target' },

                                savingsGoalCount: { $sum: 1 }

                            }
                        }

                    ],

                    goals: [

                        {
                            $sort: { date: 1, _id: 1 }
                        },

                        {
                            $limit: MAX_SAVINGS_GOALS
                        },

                        {
                            $project: {
                                _id: 0,
                                target: 1,
                                saved: 1,
                                date: 1
                            }
                        }

                    ]

                }

            }

        ])

    ])

    // Extract income summary

    const incomeSummary = incomeResult[0] || {}

    const totalIncome = incomeSummary.totalIncome ?? 0

    const monthlyIncome = incomeSummary.monthlyIncome ?? 0

    const incomeRecordCount =
        incomeSummary.incomeRecordCount ?? 0

    // Extract expense summary

    const expenseSummary = expenseResult[0] || {}

    const totalExpenses = expenseSummary.totalExpenses ?? 0

    const monthlyExpenses =
        expenseSummary.monthlyExpenses ?? 0

    const expenseRecordCount =
        expenseSummary.expenseRecordCount ?? 0

    // Calculate recorded balance

    const balance = totalIncome - totalExpenses

    // Prepare expense categories

    const expenseCategories = {

        Food: 0,
        Shopping: 0,
        Transport: 0,
        Bills: 0,
        Others: 0

    }

    categoryResult.forEach(category => {

        if (Object.hasOwn(expenseCategories, category._id)) {

            expenseCategories[category._id] = category.total

        }

    })

    // Extract savings summary

    const savingsData = savingsResult[0] || {}

    const savingsSummary = savingsData.summary?.[0] || {}

    const totalSavings = savingsSummary.totalSavings ?? 0

    const totalSavingsTarget =
        savingsSummary.totalSavingsTarget ?? 0

    const savingsGoalCount =
        savingsSummary.savingsGoalCount ?? 0

    const goals = savingsData.goals || []

    // Calculate expense ratio

    const expenseRatio = totalIncome > 0

        ? Number(
            ((totalExpenses / totalIncome) * 100).toFixed(2)
        )

        : null

    // Calculate remaining income percentage

    const remainingIncomeRate = totalIncome > 0

        ? Number(
            ((balance / totalIncome) * 100).toFixed(2)
        )

        : null

    // Prepare limited savings goal details

    const savingsGoals = goals.map((goal, index) => ({

        goalNumber: index + 1,

        target: goal.target,

        saved: goal.saved,

        remaining: Math.max(goal.target - goal.saved, 0),

        progress: goal.target > 0

            ? Number(
                ((goal.saved / goal.target) * 100).toFixed(2)
            )

            : null,

        targetDate: goal.date.toISOString().split('T')[0]

    }))

    // Calculate number of omitted savings goals

    const omittedSavingsGoalCount = Math.max(

        savingsGoalCount - savingsGoals.length,

        0

    )

    // Return optimized financial context

    return {

        currency: 'INR',

        hasFinancialRecords:

            incomeRecordCount > 0 ||
            expenseRecordCount > 0 ||
            savingsGoalCount > 0,

        incomeRecordCount,

        expenseRecordCount,

        totalIncome,

        totalExpenses,

        balance,

        totalSavings,

        totalSavingsTarget,

        currentMonth: monthKey,

        monthlyIncome,

        monthlyExpenses,

        monthlyBalance: monthlyIncome - monthlyExpenses,

        expenseRatio,

        remainingIncomeRate,

        expenseCategories,

        savingsGoalCount,

        includedSavingsGoalCount: savingsGoals.length,

        omittedSavingsGoalCount,

        savingsGoalsTruncated: omittedSavingsGoalCount > 0,

        savingsGoals

    }

}

module.exports = { getFinancialContext }