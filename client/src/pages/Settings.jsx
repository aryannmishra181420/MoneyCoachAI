import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import Sidebar from '../components/Sidebar'
import api from '../services/api'
import './Dashboard.css'
import './Settings.css'

function Settings() {

    const navigate = useNavigate()

    // Profile states

    const [profile, setProfile] = useState(null)
    const [name, setName] = useState('')
    const [email, setEmail] = useState('')
    const [emailPassword, setEmailPassword] = useState('')

    // Preferences states

    const [preferences, setPreferences] = useState({
        currency: 'INR',
        notifications: true,
        reminders: true
    })

    // Password states

    const [showPasswordForm, setShowPasswordForm] = useState(false)

    const [currentPassword, setCurrentPassword] = useState('')
    const [newPassword, setNewPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')

    // Loading and message states

    const [loading, setLoading] = useState(true)
    const [savingProfile, setSavingProfile] = useState(false)
    const [savingPreferences, setSavingPreferences] = useState(false)
    const [changingPassword, setChangingPassword] = useState(false)

    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')

    const busy =
        savingProfile ||
        savingPreferences ||
        changingPassword


    // Secure redirection to login

    const redirectToLogin = useCallback((message) => {

        localStorage.removeItem('token')
        localStorage.removeItem('user')

        setEmailPassword('')
        setCurrentPassword('')
        setNewPassword('')
        setConfirmPassword('')

        if (message) {
            window.alert(message)
        }

        navigate('/login', { replace: true })

    }, [navigate])


    // Handle API errors

    const handleApiError = useCallback((error, message) => {

        if (error.response?.status === 401) {

            redirectToLogin(
                'Your session is no longer valid. Please log in again.'
            )

            return
        }

        setError(
            error.response?.data?.message || message
        )

    }, [redirectToLogin])


    // Retrieve profile from MongoDB

    useEffect(() => {

        const fetchProfile = async () => {

            try {

                setLoading(true)
                setError('')

                const response = await api.get('/auth/profile')

                const user = response.data.user

                setProfile(user)
                setName(user.name)
                setEmail(user.email)

                setPreferences({
                    currency: user.preferences?.currency ?? 'INR',
                    notifications: user.preferences?.notifications ?? true,
                    reminders: user.preferences?.reminders ?? true
                })

            } catch (error) {

                handleApiError(
                    error,
                    'Failed to load user profile'
                )

            } finally {

                setLoading(false)

            }

        }

        fetchProfile()

    }, [handleApiError])


    // Check whether email is being changed

    const emailChanged =
        profile !== null &&
        email.trim().toLowerCase() !== profile.email


    // Update profile

    const handleSaveProfile = async (e) => {

        e.preventDefault()

        if (busy || loading || !profile) return

        setError('')
        setSuccess('')

        if (!name.trim() || !email.trim()) {

            setError('Please enter all profile details.')

            return
        }

        if (emailChanged && !emailPassword) {

            setError(
                'Enter your current password to change your email.'
            )

            return
        }

        try {

            setSavingProfile(true)

            const payload = {
                name: name.trim(),
                email: email.trim().toLowerCase()
            }

            if (emailChanged) {
                payload.currentPassword = emailPassword
            }

            const response = await api.put(
                '/auth/profile',
                payload
            )

            setEmailPassword('')

            // Email changes invalidate existing JWTs

            if (response.data.requiresLogin === true || emailChanged) {

                redirectToLogin(
                    response.data.message ||
                    'Email updated successfully. Please log in again using your new email.'
                )

                return

            }

            // Normal profile updates preserve the session

            const updatedUser = response.data.user

            setProfile(updatedUser)
            setName(updatedUser.name)
            setEmail(updatedUser.email)

            localStorage.setItem(
                'user',
                JSON.stringify({
                    id: updatedUser._id,
                    name: updatedUser.name,
                    email: updatedUser.email
                })
            )

            setSuccess(response.data.message)

        } catch (error) {

            handleApiError(
                error,
                'Failed to update profile'
            )

        } finally {

            setSavingProfile(false)

        }

    }


    // Save preferences automatically

    const handlePreferenceChange = async (field, value) => {

        if (busy || loading || !profile) return

        setError('')
        setSuccess('')

        const updatedPreferences = {
            ...preferences,
            [field]: value
        }

        try {

            setSavingPreferences(true)

            const response = await api.patch(
                '/auth/preferences',
                updatedPreferences
            )

            setPreferences(response.data.preferences)

            setSuccess(response.data.message)

        } catch (error) {

            handleApiError(
                error,
                'Failed to update preferences'
            )

        } finally {

            setSavingPreferences(false)

        }

    }


    // Reset password form

    const resetPasswordForm = () => {

        setCurrentPassword('')
        setNewPassword('')
        setConfirmPassword('')
        setShowPasswordForm(false)

    }


    // Change password

    const handleChangePassword = async (e) => {

        e.preventDefault()

        if (busy || loading || !profile) return

        setError('')
        setSuccess('')

        if (
            !currentPassword ||
            !newPassword ||
            !confirmPassword
        ) {

            setError('Please fill in all password fields.')

            return
        }

        if (
            newPassword.length < 8 ||
            new TextEncoder().encode(newPassword).length > 72
        ) {

            setError(
                'New password must have at least 8 characters and at most 72 bytes.'
            )

            return
        }

        if (newPassword !== confirmPassword) {

            setError('New passwords do not match.')

            return
        }

        if (currentPassword === newPassword) {

            setError(
                'New password must be different from current password.'
            )

            return
        }

        try {

            setChangingPassword(true)

            const response = await api.patch(
                '/auth/change-password',
                {
                    currentPassword,
                    newPassword
                }
            )

            resetPasswordForm()

            // Password changes invalidate existing JWTs

            redirectToLogin(
                response.data.message ||
                'Password changed successfully. Please log in again.'
            )

        } catch (error) {

            handleApiError(
                error,
                'Failed to change password'
            )

        } finally {

            setChangingPassword(false)

        }

    }


    return (
        <div className="dashboard">

            <Sidebar />

            <div className="dashboard-content">

                <h1>Settings</h1>

                <p>
                    Manage your account and application preferences.
                </p>

                {loading && (
                    <p>Loading your account settings...</p>
                )}

                {error && (

                    <p style={{ color: 'red' }} role="alert">
                        {error}
                    </p>

                )}

                {success && (

                    <p style={{ color: 'green' }} role="status">
                        {success}
                    </p>

                )}

                {!loading && profile && (

                    <>

                        {/* PROFILE SETTINGS */}

                        <div className="settings-card">

                            <h2>👤 Profile Settings</h2>

                            <form
                                className="settings-form"
                                onSubmit={handleSaveProfile}
                            >

                                <label>Full Name</label>

                                <input
                                    type="text"
                                    placeholder="Enter your full name"
                                    value={name}
                                    onChange={(e) =>
                                        setName(e.target.value)
                                    }
                                    disabled={busy}
                                    required
                                />

                                <label>Email Address</label>

                                <input
                                    type="email"
                                    placeholder="Enter your email"
                                    value={email}
                                    onChange={(e) => {
                                        setEmail(e.target.value)
                                        setEmailPassword('')
                                    }}
                                    disabled={busy}
                                    required
                                />

                                {emailChanged && (

                                    <>

                                        <label>
                                            Current Password
                                        </label>

                                        <input
                                            type="password"
                                            placeholder="Enter current password to change email"
                                            value={emailPassword}
                                            onChange={(e) =>
                                                setEmailPassword(e.target.value)
                                            }
                                            autoComplete="current-password"
                                            disabled={busy}
                                            required
                                        />

                                        <p>
                                            Your current password is required
                                            to change your email address.
                                            Changing your email will log you
                                            out from all existing sessions.
                                        </p>

                                    </>

                                )}

                                <button
                                    type="submit"
                                    disabled={busy}
                                >

                                    {savingProfile
                                        ? 'Saving Profile...'
                                        : 'Save Profile'}

                                </button>

                            </form>

                        </div>


                        {/* USER PREFERENCES */}

                        <div className="settings-card">

                            <h2>⚙️ Preferences</h2>

                            <div className="settings-option">

                                <span>Currency Preference</span>

                                <select
                                    value={preferences.currency}
                                    onChange={(e) =>
                                        handlePreferenceChange(
                                            'currency',
                                            e.target.value
                                        )
                                    }
                                    disabled={busy}
                                >

                                    <option value="INR">INR (₹)</option>
                                    <option value="USD">USD ($)</option>
                                    <option value="EUR">EUR (€)</option>

                                </select>

                            </div>

                            <div className="settings-option">

                                <span>Financial Notifications</span>

                                <input
                                    type="checkbox"
                                    checked={preferences.notifications}
                                    onChange={(e) =>
                                        handlePreferenceChange(
                                            'notifications',
                                            e.target.checked
                                        )
                                    }
                                    disabled={busy}
                                />

                            </div>

                            <div className="settings-option">

                                <span>Savings Reminders</span>

                                <input
                                    type="checkbox"
                                    checked={preferences.reminders}
                                    onChange={(e) =>
                                        handlePreferenceChange(
                                            'reminders',
                                            e.target.checked
                                        )
                                    }
                                    disabled={busy}
                                />

                            </div>

                            <p>

                                {savingPreferences
                                    ? 'Saving preferences...'
                                    : 'Preferences are saved automatically to your account.'}

                            </p>

                            <p>
                                Currency conversion, notifications and
                                automatic reminders are not active yet.
                            </p>

                        </div>


                        {/* ACCOUNT SECURITY */}

                        <div className="settings-card">

                            <h2>🔒 Account Security</h2>

                            {!showPasswordForm && (

                                <button
                                    className="security-btn"
                                    disabled={busy}
                                    onClick={() => {

                                        setError('')
                                        setSuccess('')
                                        setShowPasswordForm(true)

                                    }}
                                >
                                    Change Password
                                </button>

                            )}

                            {showPasswordForm && (

                                <form
                                    className="settings-form"
                                    onSubmit={handleChangePassword}
                                >

                                    <label>Current Password</label>

                                    <input
                                        type="password"
                                        placeholder="Enter current password"
                                        value={currentPassword}
                                        onChange={(e) =>
                                            setCurrentPassword(e.target.value)
                                        }
                                        autoComplete="current-password"
                                        disabled={busy}
                                        required
                                    />

                                    <label>New Password</label>

                                    <input
                                        type="password"
                                        placeholder="Enter new password"
                                        value={newPassword}
                                        onChange={(e) =>
                                            setNewPassword(e.target.value)
                                        }
                                        autoComplete="new-password"
                                        minLength={8}
                                        disabled={busy}
                                        required
                                    />

                                    <label>Confirm New Password</label>

                                    <input
                                        type="password"
                                        placeholder="Confirm new password"
                                        value={confirmPassword}
                                        onChange={(e) =>
                                            setConfirmPassword(e.target.value)
                                        }
                                        autoComplete="new-password"
                                        minLength={8}
                                        disabled={busy}
                                        required
                                    />

                                    <button
                                        type="submit"
                                        disabled={busy}
                                    >

                                        {changingPassword
                                            ? 'Changing Password...'
                                            : 'Update Password'}

                                    </button>

                                    <button
                                        type="button"
                                        disabled={busy}
                                        style={{ backgroundColor: '#64748b' }}
                                        onClick={() => {

                                            resetPasswordForm()
                                            setError('')
                                            setSuccess('')

                                        }}
                                    >
                                        Cancel
                                    </button>

                                </form>

                            )}

                            <p>
                                Keep your account secure by using
                                a strong password.
                            </p>

                            <p>
                                Changing your password will log you
                                out from all existing sessions.
                            </p>

                        </div>

                    </>

                )}


                {/* ABOUT APPLICATION */}

                <div className="settings-card">

                    <h2>About MoneyCoachAI</h2>

                    <p>Version: 1.0.0</p>

                    <p>
                        AI-Powered Personal Finance Management System
                    </p>

                </div>

            </div>

        </div>
    )
}

export default Settings