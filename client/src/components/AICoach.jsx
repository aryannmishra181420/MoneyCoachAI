import './AICoach.css'
import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import AIResponse from './AIResponse'
import api from '../services/api'

function AICoach() {

    const navigate = useNavigate()

    const [question, setQuestion] = useState('')
    const [response, setResponse] = useState('')
    const [financialSummary, setFinancialSummary] = useState(null)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')
    const [consent, setConsent] = useState(false)

    const requestInProgress = useRef(false)

    // Send question to AI backend

    const handleAsk = async (e) => {

        e.preventDefault()

        const trimmedQuestion = question.trim()

        if (
            !trimmedQuestion ||
            requestInProgress.current
        ) {
            return
        }

        setError('')

        // Validate question length

        if (trimmedQuestion.length > 1000) {

            setError(
                'Question must not exceed 1000 characters.'
            )

            return

        }

        // Check user consent

        if (!consent) {

            setError(
                'Please provide consent before using the AI Financial Coach.'
            )

            return

        }

        requestInProgress.current = true

        setLoading(true)
        setResponse('')
        setFinancialSummary(null)

        try {

            const result = await api.post('/ai/chat', {

                question: trimmedQuestion,
                consent: true

            }, {

                timeout: 120000

            })

            // Store backend figures separately from AI text

            setResponse(result.data.response)

            setFinancialSummary(
                result.data.financialSummary ?? null
            )

            setQuestion('')

        } catch (error) {

            // Handle invalid or expired authentication

            if (error.response?.status === 401) {

                localStorage.removeItem('token')
                localStorage.removeItem('user')

                navigate('/login', {
                    replace: true
                })

                return

            }

            // Handle frontend request timeout

            if (
                error.code === 'ECONNABORTED' ||
                error.code === 'ETIMEDOUT'
            ) {

                setError(
                    'The AI response is taking longer than expected. Please try again.'
                )

            } else {

                setError(

                    error.response?.data?.message ||
                    'Unable to generate AI response. Please try again.'

                )

            }

        } finally {

            setLoading(false)

            requestInProgress.current = false

        }

    }

    return (

        <div className="ai-coach">

            <h2>🤖 AI Financial Coach</h2>

            <p>
                Ask questions about your expenses, savings
                and financial goals.
            </p>

            {/* Financial data consent */}

            <div
                style={{
                    margin: '15px 0',
                    fontSize: '14px',
                    lineHeight: '1.5'
                }}
            >

                <label
                    style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '10px'
                    }}
                >

                    <input
                        type="checkbox"
                        checked={consent}
                        disabled={loading}
                        onChange={(e) => {

                            setConsent(e.target.checked)
                            setError('')

                        }}
                    />

                    <span>

                        I agree to share my question and
                        financial summary, including income,
                        expenses and savings goal information,
                        with Google's Gemini AI to generate
                        personalized responses.

                    </span>

                </label>

                <p
                    style={{
                        fontSize: '12px',
                        marginTop: '8px'
                    }}
                >

                    Use dummy financial data during development.
                    Do not enter passwords, bank credentials
                    or other sensitive information.
                    AI responses may contain mistakes and
                    are for educational purposes.

                </p>

            </div>

            {/* Question input form */}

            <form onSubmit={handleAsk}>

                <input
                    type="text"
                    placeholder="Ask me a financial question..."
                    value={question}
                    onChange={(e) =>
                        setQuestion(e.target.value)
                    }
                    maxLength={1000}
                    disabled={loading}
                    required
                />

                <button
                    type="submit"
                    disabled={
                        loading ||
                        !consent ||
                        !question.trim()
                    }
                >

                    {loading ? 'Thinking...' : 'Ask AI'}

                </button>

            </form>

            {/* Loading indicator */}

            {loading && (

                <div
                    className="ai-response"
                    role="status"
                >

                    <p>
                        🤖 MoneyCoach AI is thinking...
                    </p>

                </div>

            )}

            {/* Error message */}

            {error && (

                <p
                    role="alert"
                    style={{
                        color: '#ef4444',
                        marginTop: '10px'
                    }}
                >

                    {error}

                </p>

            )}

            {/* Formatted AI response and financial summary */}

            {response && (

                <div
                    className="ai-response"
                    aria-live="polite"
                    style={{
                        minWidth: 0,
                        overflowWrap: 'anywhere'
                    }}
                >

                    <AIResponse
                        text={response}
                        financialSummary={financialSummary}
                    />

                </div>

            )}

        </div>

    )

}

export default AICoach