import './ExpenseChart.css'

import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer
} from 'recharts'

function ExpenseChart({
    expenses,
    incomes,
    selectedYear = String(new Date().getFullYear()),
    selectedMonth = 'all'
}) {

    const months = [
        'Jan', 'Feb', 'Mar', 'Apr',
        'May', 'Jun', 'Jul', 'Aug',
        'Sep', 'Oct', 'Nov', 'Dec'
    ]

    const matchesPeriod = (transaction, monthIndex) => {

        const [year, month] = transaction.date.split('-')

        return (
            (selectedYear === 'all' || year === selectedYear) &&
            Number(month) === monthIndex + 1
        )
    }

    const data = months.map((month, index) => ({

        month: month,

        income: incomes
            .filter(income => matchesPeriod(income, index))
            .reduce((total, income) => total + income.amount, 0),

        expenses: expenses
            .filter(expense => matchesPeriod(expense, index))
            .reduce((total, expense) => total + expense.amount, 0)

    })).filter((item, index) =>
        selectedMonth === 'all' ||
        index + 1 === Number(selectedMonth)
    )

    return (
        <div className="expense-chart">

            <h2>
                Monthly Income vs Expenses
                ({selectedYear === 'all' ? 'All Years' : selectedYear})
            </h2>

            <ResponsiveContainer width="100%" height={300}>

                <BarChart data={data}>

                    <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="#334155"
                    />

                    <XAxis dataKey="month" stroke="#94a3b8" />

                    <YAxis stroke="#94a3b8" />

                    <Tooltip
                        formatter={(value) =>
                            `₹${Number(value).toFixed(2)}`
                        }
                    />

                    <Legend />

                    <Bar
                        dataKey="income"
                        fill="#22c55e"
                        name="Income"
                        maxBarSize={50}
                    />

                    <Bar
                        dataKey="expenses"
                        fill="#f97316"
                        name="Expenses"
                        maxBarSize={50}
                    />

                </BarChart>

            </ResponsiveContainer>

        </div>
    )
}

export default ExpenseChart