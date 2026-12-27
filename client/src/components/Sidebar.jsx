import './Sidebar.css'
import { useState, useRef } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import api from '../services/api'

function Sidebar() {

    const navigate = useNavigate()

    const [isLoggingOut, setIsLoggingOut] = useState(false)

    const logoutInProgress = useRef(false)

    const handleLogout = async (e) => {

        e.preventDefault()

        if (logoutInProgress.current) {
            return
        }

        logoutInProgress.current = true
        setIsLoggingOut(true)

        let logoutConfirmed = false

        try {

            // Revoke all existing sessions and clear cookie

            await api.post('/auth/logout', {}, {
                timeout: 15000
            })

            logoutConfirmed = true

        } catch (error) {

            if (error.response?.status === 401) {

                // Current session is already invalid

                logoutConfirmed = true

            } else {

                // Do not report successful logout if unconfirmed

                window.alert(
                    'Unable to confirm secure logout. ' +
                    'Your session may still be active. ' +
                    'Please try again.'
                )

            }

        } finally {

            logoutInProgress.current = false
            setIsLoggingOut(false)

        }

        // Redirect only when logout or session invalidity is confirmed

        if (logoutConfirmed) {

            localStorage.removeItem('token')
            localStorage.removeItem('user')

            navigate('/login', { replace: true })

        }

    }

    return (
        <aside className="sidebar">

            <h2>MoneyCoachAI</h2>

            <ul className="sidebar-links">

                <li>
                    <NavLink to="/dashboard">Dashboard</NavLink>
                </li>

                <li>
                    <NavLink to="/income">Income</NavLink>
                </li>

                <li>
                    <NavLink to="/expenses">Expenses</NavLink>
                </li>

                <li>
                    <NavLink to="/savings">Savings Goals</NavLink>
                </li>

                <li>
                    <NavLink to="/analytics">Analytics</NavLink>
                </li>

                <li>
                    <NavLink to="/coach">AI Coach</NavLink>
                </li>

                <li>
                    <NavLink to="/settings">Settings</NavLink>
                </li>

            </ul>

            <Link
                to="/login"
                className="logout-btn"
                onClick={handleLogout}
                aria-disabled={isLoggingOut}
                aria-busy={isLoggingOut}
                style={{
                    pointerEvents: isLoggingOut ? 'none' : 'auto',
                    opacity: isLoggingOut ? 0.6 : 1
                }}
            >
                {isLoggingOut ? 'Logging out...' : 'Logout'}
            </Link>

        </aside>
    )
}

export default Sidebar