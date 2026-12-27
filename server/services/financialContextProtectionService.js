const MAX_FINANCIAL_CONTEXT_LENGTH = 10000

const protectFinancialContext = (financialContext) => {

    // Create a copy of the financial context

    const protectedContext = {
        ...financialContext,
        savingsGoals: [...financialContext.savingsGoals]
    }

    // Convert the financial context into JSON

    let serializedContext = JSON.stringify(
        protectedContext,
        null,
        2
    )

    // Reduce optional savings goal details if necessary

    while (
        serializedContext.length > MAX_FINANCIAL_CONTEXT_LENGTH &&
        protectedContext.savingsGoals.length > 0
    ) {

        // Remove the last detailed savings goal

        protectedContext.savingsGoals.pop()

        // Update the included goals count

        protectedContext.includedSavingsGoalCount =
            protectedContext.savingsGoals.length

        // Update the omitted goals count

        protectedContext.omittedSavingsGoalCount =
            protectedContext.savingsGoalCount -
            protectedContext.includedSavingsGoalCount

        // Update the truncation status

        protectedContext.savingsGoalsTruncated =
            protectedContext.omittedSavingsGoalCount > 0

        // Serialize the updated financial context

        serializedContext = JSON.stringify(
            protectedContext,
            null,
            2
        )

    }

    // Reject the context if it is still too large

    if (
        serializedContext.length >
        MAX_FINANCIAL_CONTEXT_LENGTH
    ) {

        const error = new Error(
            'Financial context exceeds the maximum allowed size'
        )

        error.code = 'FINANCIAL_CONTEXT_TOO_LARGE'

        throw error

    }

    // Return the protected financial context

    return {
        financialContext: protectedContext,
        serializedContext,
        contextLength: serializedContext.length
    }

}

module.exports = {
    protectFinancialContext,
    MAX_FINANCIAL_CONTEXT_LENGTH
}