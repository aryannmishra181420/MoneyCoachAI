const validateEnv = ({ serverless = false } = {}) => {

    const errors = []

    // Required environment variables

    const requiredVariables = [
        'MONGO_URI',
        'JWT_SECRET',
        'GEMINI_API_KEY',
        'CLIENT_URL',
        'NODE_ENV'
    ]

    // PORT is required only for traditional server hosting

    if (!serverless) {

        requiredVariables.push('PORT')

    }

    requiredVariables.forEach((variable) => {

        if (!process.env[variable]?.trim()) {

            errors.push(`${variable} is required.`)

        }

    })

    // Validate server port when required or explicitly provided

    if (!serverless || process.env.PORT !== undefined) {

        const port = Number(process.env.PORT)

        if (
            !Number.isInteger(port) ||
            port < 1 ||
            port > 65535
        ) {

            errors.push('PORT must be a valid port number.')

        }

    }

    // Validate application environment

    const allowedEnvironments = [
        'development',
        'production',
        'test'
    ]

    if (!allowedEnvironments.includes(process.env.NODE_ENV)) {

        errors.push('NODE_ENV must be development, production or test.')

    }

    // Validate MongoDB URI format

    if (
        process.env.MONGO_URI &&
        !/^mongodb(\+srv)?:\/\//.test(process.env.MONGO_URI)
    ) {

        errors.push('MONGO_URI must be a valid MongoDB connection string.')

    }

    // Validate JWT secret length

    if (
        process.env.JWT_SECRET &&
        Buffer.byteLength(process.env.JWT_SECRET, 'utf8') < 32
    ) {

        errors.push('JWT_SECRET must contain at least 32 bytes.')

    }

    // Reject example credential placeholders

    const placeholders = {
        MONGO_URI: 'your_mongodb_connection_string',
        JWT_SECRET: 'your_secure_random_jwt_secret',
        GEMINI_API_KEY: 'your_gemini_api_key'
    }

    Object.entries(placeholders).forEach(([key, value]) => {

        if (process.env[key]?.trim() === value) {

            errors.push(`${key} must not contain an example placeholder.`)

        }

    })

    // Validate allowed frontend origins

    const clientUrls = (process.env.CLIENT_URL || '')
        .split(',')
        .map(url => url.trim())
        .filter(Boolean)

    if (clientUrls.length === 0) {

        errors.push('At least one CLIENT_URL is required.')

    }

    clientUrls.forEach((url) => {

        try {

            const parsedUrl = new URL(url)

            if (
                !['http:', 'https:'].includes(parsedUrl.protocol) ||
                parsedUrl.origin !== url
            ) {

                errors.push('CLIENT_URL must contain valid HTTP or HTTPS origins.')

            }

            if (
                process.env.NODE_ENV === 'production' &&
                parsedUrl.protocol !== 'https:'
            ) {

                errors.push('Production CLIENT_URL must use HTTPS.')

            }

        } catch {

            errors.push('CLIENT_URL contains an invalid URL.')

        }

    })

    // Handle invalid environment configuration

    if (errors.length > 0) {

        console.error('Environment configuration validation failed:')

        errors.forEach((error) => {

            console.error(`- ${error}`)

        })

        // Do not terminate the serverless runtime directly

        if (serverless) {

            throw new Error('Invalid environment configuration.')

        }

        // Stop traditional server startup

        process.exit(1)

    }

    console.log('Environment configuration validated successfully.')

}

module.exports = validateEnv