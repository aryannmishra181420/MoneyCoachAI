import './ExpensePieChart.css'

import {
    PieChart,
    Pie,
    Cell,
    Tooltip,
    Legend,
    ResponsiveContainer
} from 'recharts'

const COLORS = [
    '#22c55e',
    '#3b82f6',
    '#f59e0b',
    '#a855f7',
    '#ef4444'
]

function ExpensePieChart({ expenses }) {

    const categories = [
        'Food',
        'Shopping',
        'Transport',
        'Bills',
        'Others'
    ]

    const data = categories.map((category, index) => ({
        name: category,

        value: expenses
            .filter(expense => expense.category === category)
            .reduce((total, expense) => total + expense.amount, 0),

        color: COLORS[index]

    })).filter(item => item.value > 0)

    return (
        <div className="expense-pie-chart">

            <h2>Expense Breakdown</h2>

            {data.length === 0 ? (

                <p>No expenses added yet.</p>

            ) : (

                <ResponsiveContainer width="100%" height={300}>

                    <PieChart>

                        <Pie
                            data={data}
                            dataKey="value"
                            nameKey="name"
                            cx="50%"
                            cy="50%"
                            innerRadius={60}
                            outerRadius={100}
                        >

                            {data.map(entry => (
                                <Cell
                                    key={entry.name}
                                    fill={entry.color}
                                />
                            ))}

                        </Pie>

                        <Tooltip
                            formatter={(value) => `₹${Number(value).toFixed(2)}`}
                        />

                        <Legend />

                    </PieChart>

                </ResponsiveContainer>

            )}

        </div>
    )
}

export default ExpensePieChart