import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import Sidebar from '../components/Sidebar'
import AIResponse from '../components/AIResponse'
import api from '../services/api'
import './Dashboard.css'
import './Coach.css'

const initialMessage = {
    id: 1,
    role: 'ai',
    text: 'Hello! I am your AI Financial Coach. How can I help you with your finances today?'
}

function Coach() {

    const navigate = useNavigate()

    const [question, setQuestion] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')
    const [consent, setConsent] = useState(false)

    const [messages, setMessages] = useState([
        initialMessage
    ])

    const chatRef = useRef(null)
    const requestInProgress = useRef(false)

    // Remove old shared chat history

    useEffect(() => {

        localStorage.removeItem('coachMessages')

    }, [])

    // Automatically scroll to latest message

    useEffect(() => {

        if (chatRef.current) {

            chatRef.current.scrollTop =
                chatRef.current.scrollHeight

        }

    }, [messages, loading])

    // Send question to AI backend

    const sendMessage = async (messageText) => {

        const trimmedQuestion = messageText.trim()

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

        // Validate consent

        if (!consent) {

            setError(
                'Please provide consent before using the AI Financial Coach.'
            )

            return

        }

        requestInProgress.current = true

        const userMessage = {

            id: crypto.randomUUID(),
            role: 'user',
            text: trimmedQuestion

        }

        setMessages(previousMessages => [
            ...previousMessages,
            userMessage
        ])

        setQuestion('')
        setLoading(true)

        try {

            const response = await api.post('/ai/chat', {

                question: trimmedQuestion,
                consent: true

            }, {

                timeout: 120000

            })

            // Store AI text and backend financial summary separately

            const aiMessage = {

                id: crypto.randomUUID(),

                role: 'ai',

                text: response.data.response,

                financialSummary:
                    response.data.financialSummary ?? null

            }

            setMessages(previousMessages => [
                ...previousMessages,
                aiMessage
            ])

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

            setQuestion(trimmedQuestion)

        } finally {

            setLoading(false)
            requestInProgress.current = false

        }

    }

    // Handle form submission

    const handleSendMessage = (e) => {

        e.preventDefault()

        sendMessage(question)

    }

    // Clear conversation

    const handleClearConversation = () => {

        if (requestInProgress.current) {
            return
        }

        const confirmed = window.confirm(
            'Are you sure you want to clear your conversation?'
        )

        if (!confirmed) {
            return
        }

        setMessages([
            initialMessage
        ])

        setQuestion('')
        setError('')
        setConsent(false)

    }

    return (

        <div className="dashboard">

            <Sidebar />

            <div className="dashboard-content">

                <h1>AI Financial Coach</h1>

                <p>
                    Your personal assistant for smarter financial decisions.
                </p>

                <div className="chat-container">

                    <div className="chat-header">

                        <div>

                            <h2>🤖 MoneyCoach AI</h2>

                            <p>
                                Your Personal Financial Assistant
                            </p>

                        </div>

                        <button
                            className="clear-chat-btn"
                            onClick={handleClearConversation}
                            disabled={loading}
                        >
                            Clear Conversation
                        </button>

                    </div>

                    <div
                        className="chat-messages"
                        ref={chatRef}
                        aria-live="polite"
                    >

                        {messages.map(message => (

                            <div
                                key={message.id}
                                className={
                                    message.role === 'user'
                                        ? 'user-message'
                                        : 'ai-message'
                                }
                                style={{
                                    whiteSpace: message.role === 'user'
                                        ? 'pre-wrap'
                                        : 'normal',
                                    overflowWrap: 'anywhere',
                                    minWidth: 0
                                }}
                            >

                                {message.role === 'ai' ? (

                                    <AIResponse
                                        text={message.text}
                                        financialSummary={
                                            message.financialSummary
                                        }
                                    />

                                ) : (

                                    message.text

                                )}

                            </div>

                        ))}

                        {loading && (

                            <div className="ai-message">

                                🤖 MoneyCoach AI is thinking...

                            </div>

                        )}

                    </div>

                    <div
                        style={{
                            padding: '12px',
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

                        <p style={{ fontSize: '12px' }}>

                            Use dummy financial data during development.
                            Do not enter passwords, bank credentials
                            or other sensitive information.
                            AI responses may contain mistakes and
                            are for educational purposes.

                        </p>

                    </div>

                    {error && (

                        <p
                            role="alert"
                            style={{
                                color: '#ef4444',
                                padding: '10px'
                            }}
                        >

                            {error}

                        </p>

                    )}

                    <div className="suggested-questions">

                        <button
                            onClick={() =>
                                sendMessage(
                                    'How can I reduce my expenses?'
                                )
                            }
                            disabled={loading || !consent}
                        >

                            How can I reduce my expenses?

                        </button>

                        <button
                            onClick={() =>
                                sendMessage(
                                    'Analyse my spending habits'
                                )
                            }
                            disabled={loading || !consent}
                        >

                            Analyse my spending habits

                        </button>

                        <button
                            onClick={() =>
                                sendMessage(
                                    'How can I improve my savings?'
                                )
                            }
                            disabled={loading || !consent}
                        >

                            How can I improve my savings?

                        </button>

                        <button
                            onClick={() =>
                                sendMessage(
                                    'Help me create a monthly budget'
                                )
                            }
                            disabled={loading || !consent}
                        >

                            Help me create a monthly budget

                        </button>

                    </div>

                    <form
                        className="chat-form"
                        onSubmit={handleSendMessage}
                    >

                        <input
                            type="text"
                            placeholder="Ask me anything about your finances..."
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

                            {loading ? 'Thinking...' : 'Send'}

                        </button>

                    </form>

                </div>

            </div>

        </div>

    )

}

export default Coach