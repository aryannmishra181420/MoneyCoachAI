import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import Sidebar from '../components/Sidebar'
import FinanceCard from '../components/FinanceCard'
import ExpenseChart from '../components/ExpenseChart'
import ExpensePieChart from '../components/ExpensePieChart'
import api from '../services/api'
import './Dashboard.css'
import './Analytics.css'

function Analytics() {

    const navigate = useNavigate()

    const [selectedMonth, setSelectedMonth] = useState('all')

    const [selectedYear, setSelectedYear] = useState(
        String(new Date().getFullYear())
    )

    const [allIncomes, setAllIncomes] = useState([])
    const [allExpenses, setAllExpenses] = useState([])

    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    // Retrieve financial data from MongoDB

    useEffect(() => {

        const fetchAnalyticsData = async () => {

            try {

                setLoading(true)
                setError('')

                const [
                    incomeResponse,
                    expensesResponse
                ] = await Promise.all([

                    api.get('/income'),
                    api.get('/expenses')

                ])

                setAllIncomes(incomeResponse.data.incomes)
                setAllExpenses(expensesResponse.data.expenses)

            } catch (error) {

                if (error.response?.status === 401) {

                    localStorage.removeItem('token')
                    localStorage.removeItem('user')

                    navigate('/login', { replace: true })

                    return
                }

                setError(
                    error.response?.data?.message ||
                    'Failed to load financial analytics'
                )

            } finally {

                setLoading(false)

            }
        }

        fetchAnalyticsData()

    }, [navigate])

    // Retrieve available years from financial records

    const years = [...new Set([

        String(new Date().getFullYear()),

        ...allIncomes.map(
            income => income.date.split('-')[0]
        ),

        ...allExpenses.map(
            expense => expense.date.split('-')[0]
        )

    ])].sort((a, b) => Number(b) - Number(a))

    // Filter transactions by month and year

    const filterTransactions = (transaction) => {

        const [year, month] = transaction.date.split('-')

        return (

            (selectedYear === 'all' ||
                year === selectedYear) &&

            (selectedMonth === 'all' ||
                Number(month) === Number(selectedMonth))

        )
    }

    const incomes = allIncomes.filter(filterTransactions)

    const expenses = allExpenses.filter(filterTransactions)

    // Calculate total income

    const totalIncome = incomes.reduce(
        (total, income) => total + income.amount, 0
    )

    // Calculate total expenses

    const totalExpenses = expenses.reduce(
        (total, expense) => total + expense.amount, 0
    )

    // Calculate savings rate

    const savingsRate = totalIncome > 0
        ? ((totalIncome - totalExpenses) / totalIncome) * 100
        : 0

    // Calculate expense ratio

    const expenseRatio = totalIncome > 0
        ? (totalExpenses / totalIncome) * 100
        : 0

    // Expense categories

    const categories = [
        'Food',
        'Shopping',
        'Transport',
        'Bills',
        'Others'
    ]

    // Calculate expenses for each category

    const categoryExpenses = categories.map(category => ({

        name: category,

        amount: expenses
            .filter(expense => expense.category === category)
            .reduce(
                (total, expense) => total + expense.amount, 0
            )

    }))

    // Calculate category-wise spending percentages

    const categoryAnalysis = categoryExpenses.map(category => ({

        ...category,

        percentage: totalExpenses > 0
            ? (category.amount / totalExpenses) * 100
            : 0

    })).sort((a, b) => b.amount - a.amount)

    // Find the highest spending category

    const highestCategory = categoryExpenses.reduce(

        (highest, category) =>
            category.amount > highest.amount
                ? category
                : highest

    )

    // Calculate remaining balance

    const remainingBalance = totalIncome - totalExpenses

    // Generate financial insights

    const insights = []

    if (totalIncome === 0) {

        insights.push(
            'Add your income records to analyse your finances.'
        )

    } else if (totalExpenses > totalIncome) {

        insights.push(
            'Your expenses are higher than your recorded income.'
        )

    } else if (savingsRate >= 20) {

        insights.push(
            'At least 20% of your recorded income remains after expenses.'
        )

    } else {

        insights.push(
            'Less than 20% of your recorded income remains after expenses.'
        )

    }

    if (highestCategory.amount > 0) {

        insights.push(
            `Your highest spending category is ${highestCategory.name}, with ₹${highestCategory.amount.toFixed(2)} spent.`
        )

    }

    if (totalIncome > 0) {

        insights.push(
            `${expenseRatio.toFixed(1)}% of your recorded income has been spent.`
        )

    }

    insights.push(
        `Your remaining recorded balance is ₹${remainingBalance.toFixed(2)}.`
    )

    return (
        <div className="dashboard">

            <Sidebar />

            <div className="dashboard-content">

                <h1>Financial Analytics</h1>

                <p>
                    Understand your spending habits and financial performance.
                </p>

                {loading && (
                    <p>Loading your financial analytics...</p>
                )}

                {error && (
                    <p style={{ color: 'red' }}>
                        {error}
                    </p>
                )}

                {!loading && !error && (

                    <>

                        <div className="analytics-filters">

                            <div className="filter-group">

                                <label htmlFor="month">
                                    Select Month
                                </label>

                                <select
                                    id="month"
                                    value={selectedMonth}
                                    onChange={(e) =>
                                        setSelectedMonth(e.target.value)
                                    }
                                >

                                    <option value="all">All Months</option>
                                    <option value="1">January</option>
                                    <option value="2">February</option>
                                    <option value="3">March</option>
                                    <option value="4">April</option>
                                    <option value="5">May</option>
                                    <option value="6">June</option>
                                    <option value="7">July</option>
                                    <option value="8">August</option>
                                    <option value="9">September</option>
                                    <option value="10">October</option>
                                    <option value="11">November</option>
                                    <option value="12">December</option>

                                </select>

                            </div>

                            <div className="filter-group">

                                <label htmlFor="year">
                                    Select Year
                                </label>

                                <select
                                    id="year"
                                    value={selectedYear}
                                    onChange={(e) =>
                                        setSelectedYear(e.target.value)
                                    }
                                >

                                    <option value="all">
                                        All Years
                                    </option>

                                    {years.map(year => (

                                        <option key={year} value={year}>
                                            {year}
                                        </option>

                                    ))}

                                </select>

                            </div>

                            <button
                                className="reset-filter-btn"
                                onClick={() => {

                                    setSelectedMonth('all')

                                    setSelectedYear(
                                        String(new Date().getFullYear())
                                    )

                                }}
                            >
                                Reset Filters
                            </button>

                        </div>

                        <div className="finance-cards">

                            <FinanceCard
                                title="Total Income"
                                amount={`₹${totalIncome.toFixed(2)}`}
                            />

                            <FinanceCard
                                title="Total Expenses"
                                amount={`₹${totalExpenses.toFixed(2)}`}
                            />

                            <FinanceCard
                                title="Savings Rate"
                                amount={
                                    totalIncome > 0
                                        ? `${savingsRate.toFixed(1)}%`
                                        : 'N/A'
                                }
                            />

                            <FinanceCard
                                title="Expense Ratio"
                                amount={
                                    totalIncome > 0
                                        ? `${expenseRatio.toFixed(1)}%`
                                        : 'N/A'
                                }
                            />

                        </div>

                        <div className="analytics-charts">

                            <ExpenseChart
                                expenses={expenses}
                                incomes={incomes}
                                selectedYear={selectedYear}
                                selectedMonth={selectedMonth}
                            />

                            <ExpensePieChart expenses={expenses} />

                        </div>

                        <div className="category-analysis">

                            <h2>
                                Category-wise Spending Analysis
                            </h2>

                            <p>
                                Understand where your money is being spent.
                            </p>

                            {totalExpenses === 0 && (

                                <p>
                                    No expenses recorded for the selected period.
                                </p>

                            )}

                            {categoryAnalysis.map(category => (

                                <div
                                    className="category-item"
                                    key={category.name}
                                >

                                    <div className="category-header">

                                        <h3>{category.name}</h3>

                                        <span>
                                            ₹{category.amount.toFixed(2)}
                                        </span>

                                    </div>

                                    <div className="category-progress">

                                        <div
                                            className="category-progress-fill"
                                            style={{
                                                width: `${category.percentage}%`
                                            }}
                                        />

                                    </div>

                                    <p>
                                        {category.percentage.toFixed(1)}%
                                        {' '}of total expenses
                                    </p>

                                </div>

                            ))}

                        </div>

                        <div className="financial-insights">

                            <h2>💡 Financial Insights</h2>

                            <p>
                                Insights based on your financial activity.
                            </p>

                            {insights.map((insight, index) => (

                                <div
                                    className="insight-card"
                                    key={index}
                                >

                                    <span>📊</span>

                                    <p>{insight}</p>

                                </div>

                            ))}

                        </div>

                    </>

                )}

            </div>

        </div>
    )
}

export default Analytics