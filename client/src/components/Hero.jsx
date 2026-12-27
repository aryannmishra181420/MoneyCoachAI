import { Link } from 'react-router-dom'

function Hero() {
    return (
        <section className="hero" id="home">

            <h1>Welcome to MoneyCoachAI</h1>

            <h2>Your AI-Powered Personal Finance Coach</h2>

            <p>
                Track your expenses, manage your savings goals
                and understand your finances with AI.
            </p>

            <Link to="/signup">
                <button type="button">Get Started</button>
            </Link>

        </section>
    )
}

export default Hero