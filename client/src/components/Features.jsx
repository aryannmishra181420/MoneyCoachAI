import './Features.css'
function Features() {
    return (
        <section className="features" id="features">

            <h2>Why Choose MoneyCoachAI?</h2>

            <div className="features-container">

                <div className="feature-card">
                    <h3>Expense Tracking</h3>
                    <p>Track your daily income and expenses.</p>
                </div>

                <div className="feature-card">
                    <h3>AI Finance Coach</h3>
                    <p>Get personalised financial guidance.</p>
                </div>

                <div className="feature-card">
                    <h3>Savings Goals</h3>
                    <p>Set and track your financial goals.</p>
                </div>

            </div>

        </section>
    )
}

export default Features