import './FinanceCard.css'
function FinanceCard({ title, amount }) {
    return (
        <div className="finance-card">

            <h3>{title}</h3>

            <h2>{amount}</h2>

        </div>
    )
}

export default FinanceCard