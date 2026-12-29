const dns = require('node:dns')
const path = require('node:path')
const fs = require('node:fs')

// Load environment variables

require('dotenv').config({
    path: path.join(__dirname, '.env')
})

// Identify deployment environment

const isVercel = process.env.VERCEL === '1'

const isServerless =
    isVercel || require.main !== module

const isProduction =
    process.env.NODE_ENV === 'production'

// Preserve existing DNS settings for traditional hosting

if (!isServerless) {
    dns.setServers(['8.8.8.8', '8.8.4.4'])
}

const mongoose = require('mongoose')
const express = require('express')
const cors = require('cors')
const helmet = require('helmet')
const cookieParser = require('cookie-parser')

// Validate environment variables

const validateEnv = require('./config/validateEnv')

validateEnv({
    serverless: isServerless
})

// Initialize indexes explicitly in serverless mode

if (isServerless) {
    mongoose.set('autoIndex', false)
}

// Frontend paths

const clientDistPath = path.join(
    __dirname,
    '..',
    'client',
    'dist'
)

const clientIndexPath = path.join(
    clientDistPath,
    'index.html'
)

// Import database models

const User = require('./models/User')
const Expense = require('./models/Expense')
const Income = require('./models/Income')
const SavingsGoal = require('./models/SavingsGoal')
const RateLimit = require('./models/RateLimit')
const AIRequestLock = require('./models/AIRequestLock')

// Import API routes

const authRoutes = require('./routes/authRoutes')
const expenseRoutes = require('./routes/expenseRoutes')
const incomeRoutes = require('./routes/incomeRoutes')
const savingsRoutes = require('./routes/savingsRoutes')
const aiRoutes = require('./routes/aiRoutes')

// Initialize Express

const app = express()

app.disable('x-powered-by')

// Trust Vercel's reverse proxy

if (isVercel) {
    app.set('trust proxy', 1)
}

// HTTP security headers

app.use(helmet())

// Allowed frontend origins

const allowedOrigins = process.env.CLIENT_URL
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean)

// Prevent caching of sensitive API responses

app.use('/api', (req, res, next) => {

    res.setHeader('Cache-Control', 'no-store')

    next()

})

// CORS configuration

app.use('/api', cors({

    origin: (origin, callback) => {

        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true)
        }

        const error = new Error('Origin not allowed by CORS')

        error.code = 'CORS_NOT_ALLOWED'

        return callback(error)

    },

    credentials: true,

    methods: [
        'GET',
        'POST',
        'PUT',
        'PATCH',
        'DELETE',
        'OPTIONS'
    ],

    allowedHeaders: [
        'Content-Type'
    ]

}))

// CSRF protection

const safeMethods = new Set([
    'GET',
    'HEAD',
    'OPTIONS'
])

app.use('/api', (req, res, next) => {

    if (safeMethods.has(req.method)) {
        return next()
    }

    const origin = req.headers.origin

    if (
        typeof origin !== 'string' ||
        !allowedOrigins.includes(origin)
    ) {

        return res.status(403).json({
            success: false,
            message: 'Request blocked by CSRF protection.'
        })

    }

    next()

})

// Parse cookies

app.use(cookieParser())

// Limit incoming JSON request size

app.use(express.json({
    limit: '16kb'
}))

// Shared MongoDB connection

let databasePromise = null
let indexesInitialized = false

// Initialize database indexes

const initializeDatabase = async () => {

    const models = [
        User,
        Expense,
        Income,
        SavingsGoal,
        RateLimit,
        AIRequestLock
    ]

    for (const model of models) {

        if (!isServerless) {
            await model.init()
        }

        await model.createIndexes()

        console.log(
            `${model.modelName} indexes initialized successfully`
        )

    }

    indexesInitialized = true

    console.log(
        'All database indexes initialized successfully'
    )

}

// Connect to MongoDB and reuse the connection

const connectDatabase = async () => {

    if (
        mongoose.connection.readyState === 1 &&
        indexesInitialized
    ) {
        return
    }

    if (!databasePromise) {

        databasePromise = (async () => {

            if (mongoose.connection.readyState !== 1) {

                const options = isServerless
                    ? {
                        maxPoolSize: 5,
                        serverSelectionTimeoutMS: 10000
                    }
                    : {}

                await mongoose.connect(
                    process.env.MONGO_URI,
                    options
                )

                console.log('MongoDB connected successfully')

            }

            if (!indexesInitialized) {
                await initializeDatabase()
            }

        })().finally(() => {

            databasePromise = null

        })

    }

    await databasePromise

}

// Safe database error logging

const logDatabaseError = (error) => {

    console.error('Database initialization failed.')

    console.error('Error type:', error.name)

    const code = error.code

    console.error(
        'Error code:',
        typeof code === 'number' ||
            (
                typeof code === 'string' &&
                /^[A-Z0-9_]{1,40}$/.test(code)
            )
            ? code
            : 'Unavailable'
    )

}

// Connect to MongoDB before processing serverless API requests

if (isServerless) {

    app.use('/api', async (req, res, next) => {

        try {

            await connectDatabase()

            next()

        } catch (error) {

            logDatabaseError(error)

            return res.status(503).json({

                success: false,

                message: 'Database temporarily unavailable. Please try again.'

            })

        }

    })

}

// API routes

app.use('/api/auth', authRoutes)

app.use('/api/expenses', expenseRoutes)

app.use('/api/income', incomeRoutes)

app.use('/api/savings', savingsRoutes)

app.use('/api/ai', aiRoutes)

// API status route

app.get('/api/status', (req, res) => {

    const connected =
        mongoose.connection.readyState === 1

    return res.status(connected ? 200 : 503).json({

        success: connected,

        message: connected
            ? 'MoneyCoachAI API is working!'
            : 'Database temporarily unavailable.',

        status: connected
            ? 'Connected'
            : 'Disconnected'

    })

})

// Handle nonexistent API routes

app.use('/api', (req, res) => {

    return res.status(404).json({

        success: false,

        message: 'API route not found.'

    })

})

// Serve frontend on traditional production hosting

if (isProduction && !isServerless) {

    app.use(express.static(clientDistPath, {

        index: false,

        setHeaders: (res, filePath) => {

            if (path.extname(filePath) === '.html') {

                res.setHeader('Cache-Control', 'no-cache')

            }

        }

    }))

    // Support React Router navigation and refresh

    app.get(/.*/, (req, res, next) => {

        if (path.extname(req.path)) {
            return next()
        }

        res.setHeader('Cache-Control', 'no-cache')

        return res.sendFile(clientIndexPath)

    })

} else if (!isServerless) {

    // Development backend home route

    app.get('/', (req, res) => {

        res.send('MoneyCoachAI Backend is Running!')

    })

}

// Handle nonexistent resources

app.use((req, res) => {

    return res.status(404).json({

        success: false,

        message: 'Resource not found.'

    })

})

// Global error-handling middleware

app.use((error, req, res, next) => {

    if (res.headersSent) {
        return next(error)
    }

    // Handle unauthorized origins

    if (error.code === 'CORS_NOT_ALLOWED') {

        return res.status(403).json({

            success: false,

            message: 'Origin not allowed.'

        })

    }

    // Handle oversized request bodies

    if (error.type === 'entity.too.large') {

        return res.status(413).json({

            success: false,

            message: 'Request body exceeds the maximum allowed size.'

        })

    }

    // Handle invalid JSON

    if (error.type === 'entity.parse.failed') {

        return res.status(400).json({

            success: false,

            message: 'Invalid JSON request body.'

        })

    }

    // Handle unexpected errors safely

    console.error('Unexpected server error.')

    return res.status(500).json({

        success: false,

        message: 'An unexpected server error occurred.'

    })

})

// Start traditional Express server

const startServer = async () => {

    const PORT = Number(process.env.PORT)

    // Verify production frontend build

    if (
        isProduction &&
        !fs.existsSync(clientIndexPath)
    ) {

        console.error(
            'Production frontend build is missing.'
        )

        process.exit(1)

    }

    try {

        await connectDatabase()

    } catch (error) {

        logDatabaseError(error)

        await mongoose.disconnect().catch(() => { })

        process.exit(1)

    }

    const server = app.listen(PORT, '0.0.0.0', () => {

        console.log(
            `Server is running on port ${PORT}`
        )

        console.log(
            `Environment: ${process.env.NODE_ENV}`
        )

        if (isProduction) {

            console.log(
                'MoneyCoachAI production frontend is being served.'
            )

        }

    })

    server.on('error', async () => {

        console.error('Unable to start HTTP server.')

        await mongoose.disconnect().catch(() => { })

        process.exit(1)

    })

}

// Start a listener only for traditional hosting

if (!isServerless) {

    startServer()

}

// Export Express application for Vercel

module.exports = app