import { useState, useEffect } from 'react'
import { Navigate } from 'react-router-dom'
import api from '../services/api'

function ProtectedRoute({ children }) {

    const [authenticated, setAuthenticated] = useState(false)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [retryCount, setRetryCount] = useState(0)

    useEffect(() => {

        const controller = new AbortController()

        const verifyUser = async () => {

            setLoading(true)
            setError('')
            setAuthenticated(false)

            try {

                // Remove any previously stored JWT

                localStorage.removeItem('token')

                // Verify session through HttpOnly cookie

                await api.get('/auth/profile', {
                    signal: controller.signal,
                    timeout: 15000
                })

                if (!controller.signal.aborted) {

                    setAuthenticated(true)

                }

            } catch (error) {

                if (controller.signal.aborted) return

                if (
                    error.response?.status === 401 ||
                    error.response?.status === 404
                ) {

                    localStorage.removeItem('token')
                    localStorage.removeItem('user')

                } else {

                    setError(
                        'Unable to verify your session. Please try again.'
                    )

                }

                setAuthenticated(false)

            } finally {

                if (!controller.signal.aborted) {

                    setLoading(false)

                }

            }
        }

        verifyUser()

        return () => {

            controller.abort()

        }

    }, [retryCount])

    if (loading) {

        return <p>Verifying your session...</p>

    }

    if (error) {

        return (
            <div>

                <p>{error}</p>

                <button
                    onClick={() =>
                        setRetryCount(count => count + 1)
                    }
                >
                    Retry
                </button>

            </div>
        )

    }

    if (!authenticated) {

        return <Navigate to="/login" replace />

    }

    return children
}

export default ProtectedRoute