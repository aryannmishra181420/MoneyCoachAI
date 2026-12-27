const { GoogleGenAI } = require('@google/genai')

require('dotenv').config()

// Initialize Gemini AI

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,

    httpOptions: {
        timeout: 90000
    }
})

// Generate AI response

const generateAIResponse = async (prompt) => {

    const response = await ai.models.generateContent({

        model: 'gemini-3.5-flash-lite',

        contents: prompt,

        config: {
            maxOutputTokens: 4096
        }

    })

    // Monitor token usage

    const usage = response.usageMetadata

    const finishReason =
        response.candidates?.[0]?.finishReason

    console.log('----- Gemini Token Usage -----')

    console.log(
        'Input Tokens:',
        usage?.promptTokenCount ?? 'Not reported'
    )

    console.log(
        'Output Tokens:',
        usage?.candidatesTokenCount ?? 'Not reported'
    )

    console.log(
        'Thinking Tokens:',
        usage?.thoughtsTokenCount ?? 'Not reported'
    )

    console.log(
        'Total Tokens:',
        usage?.totalTokenCount ?? 'Not reported'
    )

    console.log(
        'Finish Reason:',
        finishReason ?? 'Not reported'
    )

    console.log('------------------------------')

    // Validate AI response

    if (!response.text) {

        throw new Error('No response received from Gemini')

    }

    // Handle truncated AI responses

    if (finishReason === 'MAX_TOKENS') {

        return response.text +
            '\n\n---\n**Note:** This response reached the output limit. Please ask a more specific follow-up question.'

    }

    return response.text

}

module.exports = { generateAIResponse }