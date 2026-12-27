import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import Sidebar from '../components/Sidebar'
import api from '../services/api'
import './Dashboard.css'
import './Expenses.css'
import './Savings.css'

function Savings() {

    const navigate = useNavigate()

    const [name, setName] = useState('')
    const [target, setTarget] = useState('')
    const [date, setDate] = useState('')

    const [goals, setGoals] = useState([])
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [deleting, setDeleting] = useState(null)
    const [addingSavings, setAddingSavings] = useState(null)
    const [editingId, setEditingId] = useState(null)
    const [error, setError] = useState('')

    const busy =
        saving || deleting !== null || addingSavings !== null

    // Handle API errors

    const handleApiError = useCallback((error, message) => {

        if (error.response?.status === 401) {

            localStorage.removeItem('token')
            localStorage.removeItem('user')

            navigate('/login', { replace: true })

            return
        }

        setError(error.response?.data?.message || message)

    }, [navigate])

    // GET API - Retrieve savings goals

    useEffect(() => {

        const fetchGoals = async () => {

            try {

                const response = await api.get('/savings')

                setGoals(response.data.goals)

            } catch (error) {

                handleApiError(
                    error,
                    'Failed to retrieve savings goals'
                )

            } finally {

                setLoading(false)

            }
        }

        fetchGoals()

    }, [handleApiError])

    // Reset the form

    const resetForm = () => {

        setName('')
        setTarget('')
        setDate('')
        setEditingId(null)

    }

    // Fill the form with existing goal details

    const handleEditGoal = (goal) => {

        setEditingId(goal._id)
        setName(goal.name)
        setTarget(goal.target.toString())
        setDate(goal.date.split('T')[0])
        setError('')

    }

    // Cancel editing

    const handleCancelEdit = () => {

        resetForm()
        setError('')

    }

    // POST and PUT API - Create or update a goal

    const handleCreateGoal = async (e) => {

        e.preventDefault()

        if (busy || loading) return

        setError('')

        if (
            !name.trim() ||
            !Number.isFinite(Number(target)) ||
            Number(target) < 0.01 ||
            !date
        ) {

            setError('Please enter valid savings goal details')
            return

        }

        if (editingId !== null) {

            const selectedGoal = goals.find(
                goal => goal._id === editingId
            )

            if (!selectedGoal) {

                setError('Savings goal not found')
                return

            }

            if (Number(target) < selectedGoal.saved) {

                setError(
                    'Target cannot be less than the amount already saved'
                )

                return

            }
        }

        const goalData = {

            name: name.trim(),
            target: Number(target),
            date

        }

        try {

            setSaving(true)

            if (editingId !== null) {

                // Update existing goal

                const response = await api.put(
                    `/savings/${editingId}`,
                    goalData
                )

                setGoals(prevGoals =>
                    prevGoals.map(goal =>
                        goal._id === editingId
                            ? response.data.goal
                            : goal
                    ).sort(
                        (a, b) => new Date(a.date) - new Date(b.date)
                    )
                )

            } else {

                // Create new goal

                const response = await api.post(
                    '/savings',
                    goalData
                )

                setGoals(prevGoals =>
                    [...prevGoals, response.data.goal].sort(
                        (a, b) => new Date(a.date) - new Date(b.date)
                    )
                )

            }

            resetForm()

        } catch (error) {

            handleApiError(
                error,
                editingId !== null
                    ? 'Failed to update savings goal'
                    : 'Failed to create savings goal'
            )

        } finally {

            setSaving(false)

        }
    }

    // PATCH API - Add savings to a goal

    const handleAddSavings = async (id) => {

        if (busy) return

        const selectedGoal = goals.find(
            goal => goal._id === id
        )

        if (!selectedGoal) return

        const amount = window.prompt(
            'Enter the savings amount (₹):'
        )

        if (amount === null) return

        setError('')

        const savingsAmount = Number(amount)

        if (
            !Number.isFinite(savingsAmount) ||
            savingsAmount < 0.01
        ) {

            setError('Please enter a valid savings amount')
            return

        }

        if (
            selectedGoal.saved + savingsAmount >
            selectedGoal.target
        ) {

            setError('Savings cannot exceed the target amount')
            return

        }

        try {

            setAddingSavings(id)

            const response = await api.patch(
                `/savings/${id}/add`,
                {
                    amount: savingsAmount
                }
            )

            setGoals(prevGoals =>
                prevGoals.map(goal =>
                    goal._id === id
                        ? response.data.goal
                        : goal
                )
            )

        } catch (error) {

            handleApiError(
                error,
                'Failed to add savings amount'
            )

        } finally {

            setAddingSavings(null)

        }
    }

    // DELETE API - Delete savings goal

    const handleDeleteGoal = async (id) => {

        if (busy) return

        const confirmed = window.confirm(
            'Are you sure you want to delete this savings goal?'
        )

        if (!confirmed) return

        setError('')

        try {

            setDeleting(id)

            await api.delete(`/savings/${id}`)

            setGoals(prevGoals =>
                prevGoals.filter(goal => goal._id !== id)
            )

            if (editingId === id) {

                resetForm()

            }

        } catch (error) {

            handleApiError(
                error,
                'Failed to delete savings goal'
            )

        } finally {

            setDeleting(null)

        }
    }

    return (
        <div className="dashboard">

            <Sidebar />

            <div className="dashboard-content">

                <h1>Savings Goals</h1>

                <p>
                    Set financial goals and track your savings progress.
                </p>

                {error && (
                    <p style={{ color: 'red' }}>{error}</p>
                )}

                <h2>
                    {editingId !== null
                        ? 'Edit Savings Goal'
                        : 'Create New Goal'}
                </h2>

                <form
                    className="expense-form"
                    onSubmit={handleCreateGoal}
                >

                    <input
                        type="text"
                        placeholder="Goal Name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        disabled={busy}
                        required
                    />

                    <input
                        type="number"
                        placeholder="Target Amount (₹)"
                        value={target}
                        onChange={(e) => setTarget(e.target.value)}
                        min="0.01"
                        step="0.01"
                        disabled={busy}
                        required
                    />

                    <input
                        type="date"
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        disabled={busy}
                        required
                    />

                    <button
                        type="submit"
                        disabled={busy || loading}
                    >

                        {saving
                            ? editingId !== null
                                ? 'Updating...'
                                : 'Creating...'
                            : editingId !== null
                                ? 'Update Goal'
                                : 'Create Goal'}

                    </button>

                    {editingId !== null && (

                        <button
                            type="button"
                            onClick={handleCancelEdit}
                            disabled={busy}
                            style={{ backgroundColor: '#64748b' }}
                        >
                            Cancel
                        </button>

                    )}

                </form>

                <div className="savings-section">

                    <h2>My Savings Goals</h2>

                    {loading && (
                        <p>Loading savings goals...</p>
                    )}

                    {!loading && !error && goals.length === 0 && (
                        <p>No savings goals created yet.</p>
                    )}

                    <div className="goals-grid">

                        {goals.map(goal => {

                            const progress = Math.min(
                                (goal.saved / goal.target) * 100,
                                100
                            )

                            return (

                                <div
                                    className="goal-card"
                                    key={goal._id}
                                >

                                    <h3>{goal.name}</h3>

                                    <p>
                                        Target: ₹{goal.target.toFixed(2)}
                                    </p>

                                    <p>
                                        Saved: ₹{goal.saved.toFixed(2)}
                                    </p>

                                    <p>
                                        Remaining: ₹{
                                            Math.max(
                                                goal.target - goal.saved,
                                                0
                                            ).toFixed(2)
                                        }
                                    </p>

                                    <p>
                                        Target Date: {
                                            goal.date.split('T')[0]
                                        }
                                    </p>

                                    <div className="progress-bar">

                                        <div
                                            className="progress-fill"
                                            style={{
                                                width: `${progress}%`
                                            }}
                                        />

                                    </div>

                                    <h4>
                                        {progress.toFixed(1)}% Completed
                                    </h4>

                                    <button
                                        type="button"
                                        className="add-savings-btn"
                                        onClick={() =>
                                            handleAddSavings(goal._id)
                                        }
                                        disabled={
                                            busy ||
                                            goal.saved >= goal.target
                                        }
                                    >

                                        {addingSavings === goal._id
                                            ? 'Adding...'
                                            : goal.saved >= goal.target
                                                ? 'Goal Achieved!'
                                                : 'Add Savings'}

                                    </button>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            handleEditGoal(goal)
                                        }
                                        disabled={busy}
                                        style={{
                                            backgroundColor: '#2563eb',
                                            color: 'white',
                                            border: 'none',
                                            padding: '8px 12px',
                                            borderRadius: '5px',
                                            cursor: 'pointer',
                                            marginRight: '8px'
                                        }}
                                    >
                                        Edit Goal
                                    </button>

                                    <button
                                        type="button"
                                        className="delete-btn"
                                        onClick={() =>
                                            handleDeleteGoal(goal._id)
                                        }
                                        disabled={busy}
                                    >

                                        {deleting === goal._id
                                            ? 'Deleting...'
                                            : 'Delete Goal'}

                                    </button>

                                </div>

                            )
                        })}

                    </div>

                </div>

            </div>

        </div>
    )
}

export default Savings