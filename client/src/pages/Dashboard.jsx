import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import './Dashboard.css'
import Sidebar from '../components/Sidebar'
import FinanceCard from '../components/FinanceCard'
import ExpenseChart from '../components/ExpenseChart'
import ExpensePieChart from '../components/ExpensePieChart'
import AICoach from '../components/AICoach'
import api from '../services/api'

function Dashboard() {

    const navigate = useNavigate()

    const [backendStatus, setBackendStatus] = useState('Connecting...')

    const [expenses, setExpenses] = useState([])
    const [incomes, setIncomes] = useState([])
    const [goals, setGoals] = useState([])

    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    // Check backend connection status

    useEffect(() => {

        const checkBackendStatus = async () => {

            try {

                const response = await api.get('/status')

                setBackendStatus(response.data.status)

            } catch (error) {

                console.error(error)

                setBackendStatus('Disconnected')

            }
        }

        checkBackendStatus()

    }, [])

    // Retrieve financial data from MongoDB

    useEffect(() => {

        const fetchDashboardData = async () => {

            try {

                setLoading(true)
                setError('')

                const [
                    expensesResponse,
                    incomeResponse,
                    savingsResponse
                ] = await Promise.all([

                    api.get('/expenses'),
                    api.get('/income'),
                    api.get('/savings')

                ])

                setExpenses(expensesResponse.data.expenses)

                setIncomes(incomeResponse.data.incomes)

                setGoals(savingsResponse.data.goals)

            } catch (error) {

                if (error.response?.status === 401) {

                    localStorage.removeItem('token')
                    localStorage.removeItem('user')

                    navigate('/login', { replace: true })

                    return
                }

                setError(
                    error.response?.data?.message ||
                    'Failed to load dashboard data'
                )

            } finally {

                setLoading(false)

            }
        }

        fetchDashboardData()

    }, [navigate])

    // Calculate total expenses

    const totalExpenses = expenses.reduce(
        (total, expense) => total + expense.amount, 0
    )

    // Calculate total income

    const totalIncome = incomes.reduce(
        (total, income) => total + income.amount, 0
    )

    // Calculate total balance

    const totalBalance = totalIncome - totalExpenses

    // Calculate total savings

    const totalSavings = goals.reduce(
        (total, goal) => total + goal.saved, 0
    )

    // Get current month and year

    const currentDate = new Date()

    const currentMonth = currentDate.getMonth() + 1

    const currentYear = currentDate.getFullYear()

    // Calculate current monthly income

    const monthlyIncome = incomes
        .filter(income => {

            const [year, month] = income.date
                .split('-')
                .map(Number)

            return (
                year === currentYear &&
                month === currentMonth
            )

        })
        .reduce(
            (total, income) => total + income.amount, 0
        )

    return (
        <div className="dashboard">

            <Sidebar />

            <div className="dashboard-content">

                <h1>MoneyCoachAI Dashboard</h1>

                <div className="backend-status">

                    <span
                        className={
                            backendStatus === 'Connected'
                                ? 'status-dot connected'
                                : 'status-dot disconnected'
                        }
                    ></span>

                    Backend Status: {backendStatus}

                </div>

                <h2>Welcome Back!</h2>

                <p>
                    Manage your finances and track your financial goals.
                </p>

                {loading && (
                    <p>Loading your financial data...</p>
                )}

                {error && (
                    <p style={{ color: 'red' }}>
                        {error}
                    </p>
                )}

                {!loading && !error && (

                    <>

                        <div className="finance-cards">

                            <FinanceCard
                                title="Total Balance"
                                amount={`₹${totalBalance.toFixed(2)}`}
                            />

                            <FinanceCard
                                title="Monthly Income"
                                amount={`₹${monthlyIncome.toFixed(2)}`}
                            />

                            <FinanceCard
                                title="Total Expenses"
                                amount={`₹${totalExpenses.toFixed(2)}`}
                            />

                            <FinanceCard
                                title="Total Savings"
                                amount={`₹${totalSavings.toFixed(2)}`}
                            />

                        </div>

                        <div className="dashboard-charts">

                            <ExpenseChart
                                expenses={expenses}
                                incomes={incomes}
                            />

                            <ExpensePieChart
                                expenses={expenses}
                            />

                        </div>

                        <AICoach />

                    </>

                )}

            </div>

        </div>
    )
}

export default Dashboard