import './Login.css'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../services/api'

function Login() {

    const navigate = useNavigate()

    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')

    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)

    const handleLogin = async (e) => {

        e.preventDefault()

        if (loading) return

        setError('')
        setLoading(true)

        try {

            // Remove any legacy authentication data

            localStorage.removeItem('token')
            localStorage.removeItem('user')

            // Login using HttpOnly cookie authentication

            const response = await api.post('/auth/login', {
                email: email.trim(),
                password
            })

            // Store only non-token user information

            localStorage.setItem(
                'user',
                JSON.stringify(response.data.user)
            )

            // Clear password from component state

            setPassword('')

            // Navigate to dashboard

            navigate('/dashboard', { replace: true })

        } catch (error) {

            setError(
                error.response?.data?.message ||
                'Login failed. Please try again.'
            )

        } finally {

            setLoading(false)

        }
    }

    return (
        <div className="login-page">

            <div className="login-card">

                <h2>Welcome Back</h2>

                <p>Login to your MoneyCoachAI account</p>

                {error && (
                    <p style={{ color: 'red' }}>{error}</p>
                )}

                <form onSubmit={handleLogin}>

                    <label>Email Address</label>
                    <input
                        type="email"
                        placeholder="Enter your email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        autoComplete="email"
                        required
                    />

                    <label>Password</label>
                    <input
                        type="password"
                        placeholder="Enter your password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        autoComplete="current-password"
                        required
                    />

                    <button type="submit" disabled={loading}>
                        {loading ? 'Logging in...' : 'Login'}
                    </button>

                </form>

                <p>
                    Don't have an account? <Link to="/signup">Sign Up</Link>
                </p>

            </div>

        </div>
    )
}

export default Login