import './Signup.css'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../services/api'

function Signup() {

    const navigate = useNavigate()

    const [name, setName] = useState('')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')

    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')
    const [loading, setLoading] = useState(false)

    const handleSignup = async (e) => {

        e.preventDefault()

        setError('')
        setSuccess('')

        if (loading) return

        if (password !== confirmPassword) {
            setError('Passwords do not match')
            return
        }

        if (password.length < 8) {
            setError('Password must contain at least 8 characters')
            return
        }

        try {

            setLoading(true)

            const response = await api.post('/auth/register', {
                name: name.trim(),
                email: email.trim(),
                password
            })

            setSuccess(response.data.message)

            setTimeout(() => {
                navigate('/login')
            }, 1500)

        } catch (error) {

            setError(
                error.response?.data?.message ||
                'Registration failed. Please try again.'
            )

            setLoading(false)

        }
    }

    return (
        <div className="signup-page">

            <div className="signup-card">

                <h2>Create Account</h2>

                <p>Start your financial journey with MoneyCoachAI</p>

                {error && (
                    <p style={{ color: 'red' }}>{error}</p>
                )}

                {success && (
                    <p style={{ color: 'green' }}>{success}</p>
                )}

                <form onSubmit={handleSignup}>

                    <label>Full Name</label>
                    <input
                        type="text"
                        placeholder="Enter your full name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                    />

                    <label>Email Address</label>
                    <input
                        type="email"
                        placeholder="Enter your email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                    />

                    <label>Password</label>
                    <input
                        type="password"
                        placeholder="Create a password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                    />

                    <label>Confirm Password</label>
                    <input
                        type="password"
                        placeholder="Confirm your password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        required
                    />

                    <button type="submit" disabled={loading}>
                        {loading ? 'Creating Account...' : 'Sign Up'}
                    </button>

                </form>

                <p>
                    Already have an account? <Link to="/login">Login</Link>
                </p>

            </div>

        </div>
    )
}

export default Signup