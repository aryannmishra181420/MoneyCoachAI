const COOKIE_NAME = 'moneycoachai_session'

const getCookieOptions = () => {

    return {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        path: '/'
    }

}

const setAuthCookie = (res, token) => {

    res.cookie(COOKIE_NAME, token, {
        ...getCookieOptions(),
        maxAge: 24 * 60 * 60 * 1000
    })

}

const clearAuthCookie = (res) => {

    res.clearCookie(
        COOKIE_NAME,
        getCookieOptions()
    )

}

module.exports = {
    COOKIE_NAME,
    setAuthCookie,
    clearAuthCookie
}