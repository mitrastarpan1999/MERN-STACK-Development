const jwt = require("jsonwebtoken");
const user = require("../models/user.model");

const AdminAuthCheck = async (req, res, next) => {
    try {
        if (!req.cookies || !req.cookies.admintoken) {
            return next();
        }

        const decoded = jwt.verify(req.cookies.admintoken, process.env.JWTSECRETKEYADMIN);
        const liveUser = await user.findById(decoded.userID);

        if (!liveUser || liveUser.isActive === false || liveUser.role !== "admin") {
            res.clearCookie("admintoken");
            return res.redirect("/login");
        }

        req.admin = decoded;
        next();
    } catch (error) {
        res.clearCookie("admintoken");
        return res.redirect("/login");
    }
};

module.exports = AdminAuthCheck;