import './About.css'
function About() {
    return (
        <section className="about" id="about">

            <h2>About MoneyCoachAI</h2>

            <p>
                MoneyCoachAI is an AI-powered personal finance platform
                designed to help users manage expenses, build better
                financial habits and achieve their savings goals.
            </p>

            <div className="about-container">

                <div className="about-card">
                    <h3>AI-Powered</h3>
                    <p>Personalised financial guidance using AI.</p>
                </div>

                <div className="about-card">
                    <h3>Financial Awareness</h3>
                    <p>Understand your income and spending habits.</p>
                </div>

                <div className="about-card">
                    <h3>Goal-Oriented</h3>
                    <p>Plan and achieve your financial goals.</p>
                </div>

            </div>

        </section>
    )
}

export default About