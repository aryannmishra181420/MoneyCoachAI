import './FinancialSummary.css'

// Format monetary values in Indian Rupees

const formatCurrency = (value) => {

    if (!Number.isFinite(value)) {

        return 'N/A'

    }

    return new Intl.NumberFormat('en-IN', {

        style: 'currency',

        currency: 'INR',

        minimumFractionDigits: 2,

        maximumFractionDigits: 2

    }).format(value)

}

// Format percentage values

const formatPercentage = (value) => {

    if (!Number.isFinite(value)) {

        return 'N/A'

    }

    return `${value.toFixed(2)}%`

}

function FinancialSummary({ summary }) {

    // Do not display a summary if backend data is unavailable

    if (!summary || typeof summary !== 'object') {

        return null

    }

    // Prepare overall financial figures

    const financialItems = [

        {
            label: 'Total Recorded Income',
            value: formatCurrency(summary.totalIncome)
        },

        {
            label: 'Total Recorded Expenses',
            value: formatCurrency(summary.totalExpenses)
        },

        {
            label: 'Recorded Balance',
            value: formatCurrency(summary.balance)
        },

        {
            label: 'Total Tracked Savings',
            value: formatCurrency(summary.totalSavings)
        },

        {
            label: 'Overall Expense Ratio',
            value: formatPercentage(summary.expenseRatio)
        },

        {
            label: 'Overall Remaining Income Rate',
            value: formatPercentage(summary.remainingIncomeRate)
        }

    ]

    // Prepare current month financial figures

    const monthlyItems = [

        {
            label: 'Monthly Income',
            value: formatCurrency(summary.monthlyIncome)
        },

        {
            label: 'Monthly Expenses',
            value: formatCurrency(summary.monthlyExpenses)
        },

        {
            label: 'Monthly Balance',
            value: formatCurrency(summary.monthlyBalance)
        }

    ]

    return (

        <section
            className="financial-summary"
            aria-label="Recorded financial summary"
        >

            <h3>Recorded Financial Summary</h3>

            <p className="financial-summary-description">

                Calculated directly from your recorded financial
                data by the MoneyCoachAI backend.

            </p>

            {summary.hasFinancialRecords === false && (

                <p className="financial-summary-notice">

                    No financial records are currently available.
                    This does not mean you have no income,
                    expenses or savings outside the application.

                </p>

            )}

            <h4>Overall Financial Summary</h4>

            <div className="financial-summary-grid">

                {financialItems.map(item => (

                    <div
                        className="financial-summary-card"
                        key={item.label}
                    >

                        <span>{item.label}</span>

                        <strong>{item.value}</strong>

                    </div>

                ))}

            </div>

            <h4>

                Current Month

                {summary.currentMonth
                    ? ` (${summary.currentMonth})`
                    : ''}

            </h4>

            <div className="financial-summary-grid">

                {monthlyItems.map(item => (

                    <div
                        className="financial-summary-card"
                        key={item.label}
                    >

                        <span>{item.label}</span>

                        <strong>{item.value}</strong>

                    </div>

                ))}

            </div>

            <h4>Savings Goals</h4>

            <div className="financial-summary-grid">

                <div className="financial-summary-card">

                    <span>Recorded Savings Goals</span>

                    <strong>

                        {Number.isInteger(summary.savingsGoalCount)
                            ? summary.savingsGoalCount
                            : 'N/A'}

                    </strong>

                </div>

                <div className="financial-summary-card">

                    <span>Total Savings Target</span>

                    <strong>

                        {formatCurrency(summary.totalSavingsTarget)}

                    </strong>

                </div>

            </div>

            <p className="financial-summary-note">

                Recorded balance is not a verified bank balance.
                Remaining income rate is not your actual savings
                rate. These figures reflect your recorded data
                when this AI request was processed.

            </p>

        </section>

    )

}

export default FinancialSummary