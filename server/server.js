const dns = require('node:dns')
const path = require('node:path')
const fs = require('node:fs')

dns.setServers(['8.8.8.8', '8.8.4.4'])

const mongoose = require('mongoose')
const express = require('express')
const cors = require('cors')
const helmet = require('helmet')
const cookieParser = require('cookie-parser')

// Load environment variables

require('dotenv').config()

// Validate environment variables

const validateEnv = require('./config/validateEnv')

validateEnv()

// Environment configuration

const isProduction = process.env.NODE_ENV === 'production'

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

const app = express()

// Disable Express identification

app.disable('x-powered-by')

// HTTP security headers

app.use(helmet())

// Environment-based CORS configuration

const allowedOrigins = process.env.CLIENT_URL
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean)

// Apply CORS validation only to backend API routes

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

// Prevent caching of sensitive API responses

app.use('/api', (req, res, next) => {

    res.setHeader('Cache-Control', 'no-store')

    next()

})

// CSRF protection through strict origin validation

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

// Parse incoming cookies

app.use(cookieParser())

// Limit incoming JSON request size

app.use(express.json({
    limit: '16kb'
}))

// API routes

app.use('/api/auth', authRoutes)

app.use('/api/expenses', expenseRoutes)

app.use('/api/income', incomeRoutes)

app.use('/api/savings', savingsRoutes)

app.use('/api/ai', aiRoutes)

// API status route

app.get('/api/status', (req, res) => {

    res.json({

        success: true,

        message: 'MoneyCoachAI API is working!',

        status: mongoose.connection.readyState === 1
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

// Production frontend configuration

if (isProduction) {

    // Serve compiled React frontend files

    app.use(express.static(clientDistPath, {

        index: false,

        setHeaders: (res, filePath) => {

            if (path.extname(filePath) === '.html') {

                res.setHeader('Cache-Control', 'no-cache')

            }

        }

    }))

    // Support React Router page navigation and refresh

    app.get(/.*/, (req, res, next) => {

        // Do not return HTML for missing static assets

        if (path.extname(req.path)) {

            return next()

        }

        res.setHeader('Cache-Control', 'no-cache')

        return res.sendFile(clientIndexPath)

    })

} else {

    // Development backend home route

    app.get('/', (req, res) => {

        res.send('MoneyCoachAI Backend is Running!')

    })

}

// Handle remaining nonexistent routes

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

// Server port

const PORT = Number(process.env.PORT)

// Initialize database models and indexes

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

        await model.init()

        await model.createIndexes()

        console.log(
            `${model.modelName} indexes initialized successfully`
        )

    }

    console.log('All database indexes initialized successfully')

}

// Connect to MongoDB and start server

const startServer = async () => {

    // Verify frontend build in production

    if (isProduction && !fs.existsSync(clientIndexPath)) {

        console.error(
            'Production frontend build is missing. Build the client before starting the server.'
        )

        process.exit(1)

    }

    try {

        await mongoose.connect(process.env.MONGO_URI)

        console.log('MongoDB connected successfully')

    } catch (error) {

        console.error('MongoDB connection failed.')
        console.error('Error type:', error.name)

        const code = error.code

        console.error(
            'Error code:',
            typeof code === 'number' ||
                (typeof code === 'string' && /^[A-Z0-9_]{1,40}$/.test(code))
                ? code
                : 'Unavailable'
        )

        process.exit(1)

    }

    try {

        await initializeDatabase()

    } catch (error) {

        console.error('Database index initialization failed.')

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

startServer()