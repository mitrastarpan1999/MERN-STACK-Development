const jwt = require("jsonwebtoken")

const user = require('../models/user.model')
const AuthCheck = async (req, res, next) => {
    try {
        if (!req.cookies || !req.cookies.token) {

            return next();
        }

        const decoded = jwt.verify(req.cookies.token, process.env.JWTSECRETKEYUSER)
        const liveUser = await user.findById(decoded.userID)
        if (!liveUser || liveUser.isActive === false || liveUser.role !== "user") {
            res.clearCookie("token");
            return res.redirect("/login");
        }

        req.user = decoded;
        next()
    } catch (error) {
        console.log(error);
        res.clearCookie("token");
        return res.redirect("/login");

    }

}

module.exports = AuthCheck;