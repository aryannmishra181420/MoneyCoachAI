import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import Sidebar from '../components/Sidebar'
import api from '../services/api'
import './Dashboard.css'
import './Expenses.css'

function Income() {

    const navigate = useNavigate()

    const [source, setSource] = useState('')
    const [amount, setAmount] = useState('')
    const [category, setCategory] = useState('')
    const [date, setDate] = useState('')

    const [incomes, setIncomes] = useState([])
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

    // GET API - Retrieve income records

    useEffect(() => {

        const fetchIncomes = async () => {

            try {

                const response = await api.get('/income')

                setIncomes(response.data.incomes)

            } catch (error) {

                handleApiError(error, 'Failed to retrieve income')

            } finally {

                setLoading(false)

            }
        }

        fetchIncomes()

    }, [handleApiError])

    // Reset the income form

    const resetForm = () => {

        setSource('')
        setAmount('')
        setCategory('')
        setDate('')
        setEditingId(null)

    }

    // Fill the form with existing income details

    const handleEditIncome = (income) => {

        setEditingId(income._id)
        setSource(income.source)
        setAmount(income.amount.toString())
        setCategory(income.category)
        setDate(income.date.split('T')[0])
        setError('')

    }

    // Cancel editing

    const handleCancelEdit = () => {

        resetForm()
        setError('')

    }

    // POST and PUT API - Add or update income

    const handleAddIncome = async (e) => {

        e.preventDefault()

        if (saving || loading || deleting !== null) return

        setError('')

        if (
            !source.trim() ||
            !Number.isFinite(Number(amount)) ||
            Number(amount) < 0.01 ||
            !category ||
            !date
        ) {

            setError('Please enter valid income details')
            return

        }

        const incomeData = {

            source: source.trim(),
            amount: Number(amount),
            category,
            date

        }

        try {

            setSaving(true)

            if (editingId !== null) {

                // Update existing income

                const response = await api.put(
                    `/income/${editingId}`,
                    incomeData
                )

                setIncomes(prevIncomes =>
                    prevIncomes.map(income =>
                        income._id === editingId
                            ? response.data.income
                            : income
                    ).sort(
                        (a, b) => new Date(b.date) - new Date(a.date)
                    )
                )

            } else {

                // Add new income

                const response = await api.post(
                    '/income',
                    incomeData
                )

                setIncomes(prevIncomes =>
                    [response.data.income, ...prevIncomes].sort(
                        (a, b) => new Date(b.date) - new Date(a.date)
                    )
                )

            }

            resetForm()

        } catch (error) {

            handleApiError(
                error,
                editingId !== null
                    ? 'Failed to update income'
                    : 'Failed to add income'
            )

        } finally {

            setSaving(false)

        }
    }

    // DELETE API - Delete income

    const handleDeleteIncome = async (id) => {

        if (deleting !== null || saving) return

        const confirmed = window.confirm(
            'Are you sure you want to delete this income?'
        )

        if (!confirmed) return

        setError('')

        try {

            setDeleting(id)

            await api.delete(`/income/${id}`)

            setIncomes(prevIncomes =>
                prevIncomes.filter(income => income._id !== id)
            )

            if (editingId === id) {

                resetForm()

            }

        } catch (error) {

            handleApiError(error, 'Failed to delete income')

        } finally {

            setDeleting(null)

        }
    }

    // Calculate total income

    const totalIncome = incomes.reduce(
        (total, income) => total + income.amount, 0
    )

    return (
        <div className="dashboard">

            <Sidebar />

            <div className="dashboard-content">

                <h1>Income Management</h1>

                <p>Track and manage your income sources.</p>

                {error && (
                    <p style={{ color: 'red' }}>{error}</p>
                )}

                <h2>
                    {editingId !== null
                        ? 'Edit Income'
                        : 'Add New Income'}
                </h2>

                <form
                    className="expense-form"
                    onSubmit={handleAddIncome}
                >

                    <input
                        type="text"
                        placeholder="Income Source"
                        value={source}
                        onChange={(e) => setSource(e.target.value)}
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

                        <option value="Salary">Salary</option>
                        <option value="Freelancing">Freelancing</option>
                        <option value="Business">Business</option>
                        <option value="Investments">Investments</option>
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
                                ? 'Update Income'
                                : 'Add Income'}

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

                    <h2>Recent Income</h2>

                    {loading && (
                        <p>Loading income records...</p>
                    )}

                    <table className="expense-table">

                        <thead>
                            <tr>
                                <th>Source</th>
                                <th>Amount</th>
                                <th>Category</th>
                                <th>Date</th>
                                <th>Action</th>
                            </tr>
                        </thead>

                        <tbody>

                            {incomes.map(income => (

                                <tr key={income._id}>

                                    <td>{income.source}</td>

                                    <td>
                                        ₹{income.amount.toFixed(2)}
                                    </td>

                                    <td>{income.category}</td>

                                    <td>
                                        {income.date.split('T')[0]}
                                    </td>

                                    <td>

                                        <button
                                            type="button"
                                            disabled={
                                                saving ||
                                                deleting !== null
                                            }
                                            onClick={() =>
                                                handleEditIncome(income)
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
                                                handleDeleteIncome(income._id)
                                            }
                                        >

                                            {deleting === income._id
                                                ? 'Deleting...'
                                                : 'Delete'}

                                        </button>

                                    </td>

                                </tr>

                            ))}

                        </tbody>

                    </table>

                    {!loading && !error && incomes.length === 0 && (
                        <p>No income added yet.</p>
                    )}

                    <h2 className="total-expenses">

                        Total Income: ₹{totalIncome.toFixed(2)}

                    </h2>

                </div>

            </div>

        </div>
    )
}

export default Income