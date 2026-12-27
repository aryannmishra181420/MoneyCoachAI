import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import Sidebar from '../components/Sidebar'
import api from '../services/api'
import './Dashboard.css'
import './Expenses.css'

function Expenses() {

    const navigate = useNavigate()

    const [name, setName] = useState('')
    const [amount, setAmount] = useState('')
    const [category, setCategory] = useState('')
    const [date, setDate] = useState('')

    const [expenses, setExpenses] = useState([])
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [deleting, setDeleting] = useState(null)
    const [error, setError] = useState('')
    const [editingId, setEditingId] = useState(null)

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

    // GET API - Retrieve expenses

    useEffect(() => {

        const fetchExpenses = async () => {

            try {

                const response = await api.get('/expenses')

                setExpenses(response.data.expenses)

            } catch (error) {

                handleApiError(error, 'Failed to retrieve expenses')

            } finally {

                setLoading(false)

            }
        }

        fetchExpenses()

    }, [handleApiError])

    // Reset the expense form

    const resetForm = () => {

        setName('')
        setAmount('')
        setCategory('')
        setDate('')
        setEditingId(null)

    }

    // Fill the form with existing expense details

    const handleEditExpense = (expense) => {

        setEditingId(expense._id)
        setName(expense.name)
        setAmount(expense.amount.toString())
        setCategory(expense.category)
        setDate(expense.date.split('T')[0])
        setError('')

    }

    // Cancel editing

    const handleCancelEdit = () => {

        resetForm()
        setError('')

    }

    // POST and PUT API - Add or update expense

    const handleAddExpense = async (e) => {

        e.preventDefault()

        if (saving || loading || deleting !== null) return

        setError('')

        if (
            !name.trim() ||
            !Number.isFinite(Number(amount)) ||
            Number(amount) < 0.01 ||
            !category ||
            !date
        ) {
            setError('Please enter valid expense details')
            return
        }

        const expenseData = {
            name: name.trim(),
            amount: Number(amount),
            category,
            date
        }

        try {

            setSaving(true)

            if (editingId !== null) {

                // Update existing expense

                const response = await api.put(
                    `/expenses/${editingId}`,
                    expenseData
                )

                setExpenses(prevExpenses =>
                    prevExpenses.map(expense =>
                        expense._id === editingId
                            ? response.data.expense
                            : expense
                    ).sort(
                        (a, b) => new Date(b.date) - new Date(a.date)
                    )
                )

            } else {

                // Add new expense

                const response = await api.post(
                    '/expenses',
                    expenseData
                )

                setExpenses(prevExpenses =>
                    [response.data.expense, ...prevExpenses].sort(
                        (a, b) => new Date(b.date) - new Date(a.date)
                    )
                )

            }

            resetForm()

        } catch (error) {

            handleApiError(
                error,
                editingId !== null
                    ? 'Failed to update expense'
                    : 'Failed to add expense'
            )

        } finally {

            setSaving(false)

        }
    }

    // DELETE API - Delete expense

    const handleDeleteExpense = async (id) => {

        if (deleting !== null || saving) return

        const confirmed = window.confirm(
            'Are you sure you want to delete this expense?'
        )

        if (!confirmed) return

        setError('')

        try {

            setDeleting(id)

            await api.delete(`/expenses/${id}`)

            setExpenses(prevExpenses =>
                prevExpenses.filter(expense => expense._id !== id)
            )

            if (editingId === id) {

                resetForm()

            }

        } catch (error) {

            handleApiError(error, 'Failed to delete expense')

        } finally {

            setDeleting(null)

        }
    }

    // Calculate total expenses

    const totalExpenses = expenses.reduce(
        (total, expense) => total + expense.amount, 0
    )

    return (
        <div className="dashboard">

            <Sidebar />

            <div className="dashboard-content expenses-page">

                <h1>Expense Management</h1>

                <p>Track and manage your daily expenses.</p>

                {error && (
                    <p style={{ color: 'red' }}>{error}</p>
                )}

                <h2>
                    {editingId !== null
                        ? 'Edit Expense'
                        : 'Add New Expense'}
                </h2>

                <form
                    className="expense-form"
                    onSubmit={handleAddExpense}
                >

                    <input
                        type="text"
                        placeholder="Expense Name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        disabled={saving}
                        required
                    />

                    <input
                        type="number"
                        placeholder="Amount (₹)"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        min="0.01"
                        step="0.01"
                        disabled={saving}
                        required
                    />

                    <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        disabled={saving}
                        required
                    >

                        <option value="" disabled>
                            Select Category
                        </option>

                        <option value="Food">Food</option>
                        <option value="Shopping">Shopping</option>
                        <option value="Transport">Transport</option>
                        <option value="Bills">Bills</option>
                        <option value="Others">Others</option>

                    </select>

                    <input
                        type="date"
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        disabled={saving}
                        required
                    />

                    <button
                        type="submit"
                        disabled={
                            saving || loading || deleting !== null
                        }
                    >

                        {saving
                            ? editingId !== null
                                ? 'Updating...'
                                : 'Adding...'
                            : editingId !== null
                                ? 'Update Expense'
                                : 'Add Expense'}

                    </button>

                    {editingId !== null && (

                        <button
                            type="button"
                            onClick={handleCancelEdit}
                            disabled={saving || deleting !== null}
                            style={{ backgroundColor: '#64748b' }}
                        >
                            Cancel
                        </button>

                    )}

                </form>

                <div className="expense-list">

                    <h2>Recent Expenses</h2>

                    {loading && (
                        <p>Loading expenses...</p>
                    )}

                    <table className="expense-table">

                        <thead>
                            <tr>
                                <th>Name</th>
                                <th>Amount</th>
                                <th>Category</th>
                                <th>Date</th>
                                <th>Action</th>
                            </tr>
                        </thead>

                        <tbody>

                            {expenses.map(expense => (

                                <tr key={expense._id}>

                                    <td>{expense.name}</td>

                                    <td>
                                        ₹{expense.amount.toFixed(2)}
                                    </td>

                                    <td>{expense.category}</td>

                                    <td>
                                        {expense.date.split('T')[0]}
                                    </td>

                                    <td>

                                        <button
                                            type="button"
                                            disabled={
                                                saving ||
                                                deleting !== null
                                            }
                                            onClick={() =>
                                                handleEditExpense(expense)
                                            }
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
                                            Edit
                                        </button>

                                        <button
                                            type="button"
                                            className="delete-btn"
                                            disabled={
                                                deleting !== null || saving
                                            }
                                            onClick={() =>
                                                handleDeleteExpense(expense._id)
                                            }
                                        >

                                            {deleting === expense._id
                                                ? 'Deleting...'
                                                : 'Delete'}

                                        </button>

                                    </td>

                                </tr>

                            ))}

                        </tbody>

                    </table>

                    {!loading && !error && expenses.length === 0 && (
                        <p>No expenses added yet.</p>
                    )}

                    <h2 className="total-expenses">

                        Total Expenses: ₹{totalExpenses.toFixed(2)}

                    </h2>

                </div>

            </div>

        </div>
    )
}

export default Expenses