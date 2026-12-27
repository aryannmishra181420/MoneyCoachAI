import './Footer.css'
function Footer() {
    return (
        <footer className="footer">

            <div className="footer-container">

                <div className="footer-brand">
                    <h3>MoneyCoachAI</h3>
                    <p>Your AI-powered personal finance coach.</p>
                </div>

                <div className="footer-links">
                    <h3>Quick Links</h3>

                    <a href="#home">Home</a>
                    <a href="#features">Features</a>
                    <a href="#about">About</a>

                </div>

            </div>

            <div className="footer-bottom">
                <p>© 2026 MoneyCoachAI. All rights reserved.</p>
            </div>

        </footer>
    )
}

export default Footer