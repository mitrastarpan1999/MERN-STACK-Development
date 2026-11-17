const jwt = require("jsonwebtoken")

const user = require('../models/user.model')
const managerAuthCheck = async (req, res, next) => {
    try {
        if (!req.cookies || !req.cookies.managertoken) {

            return next();
        }

        const decoded = jwt.verify(req.cookies.managertoken, process.env.JWTSECRETKEYMANAGER)
        const liveUser = await user.findById(decoded.userID)
        if (!liveUser || liveUser.isActive === false || liveUser.role !== "manager") {
            res.clearCookie("managertoken");
            return res.redirect("/login");
        }

        req.manager = decoded;
        next()
    } catch (error) {
        console.log(error);
        res.clearCookie("managertoken");
        return res.redirect("/login");

    }

}

module.exports = managerAuthCheck;