const jwt = require("jsonwebtoken");
const user = require("../models/user.model");

const apiAuth = async (req, res, next) => {
    const authorization = req.headers.authorization;
    const bearerToken = authorization && authorization.match(/^Bearer\s+(.+)$/i);
    const token = bearerToken ? bearerToken[1] : req.cookies && req.cookies.token;

    if (!token) {
        return res.status(401).json({ success: false, message: "Authentication required" });
    }
    if (!process.env.JWTSECRETKEYUSER) {
        return res.status(500).json({ success: false, message: "JWT secret is not configured" });
    }

    let payload;
    try {
        payload = jwt.verify(token, process.env.JWTSECRETKEYUSER);
    } catch (error) {
        return res.status(401).json({ success: false, message: "Invalid or expired token" });
    }

    if (!payload || typeof payload === "string" || !payload.userID) {
        return res.status(401).json({ success: false, message: "Invalid token payload" });
    }

    try {
        const authenticatedUser = await user.findOne({
            _id: payload.userID,
            status: true,
            isDeleted: false
        }).select("_id name email role");

        if (!authenticatedUser) {
            return res.status(401).json({ success: false, message: "User is unavailable" });
        }

        req.apiUser = authenticatedUser;
        req.user = {
            userID: authenticatedUser._id.toString(),
            name: authenticatedUser.name,
            email: authenticatedUser.email,
            role: authenticatedUser.role
        };
        return next();
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Authentication failed" });
    }
};

const apiAuthorizeRoles = (...allowedRoles) => (req, res, next) => {
    if (!allowedRoles.includes(req.apiUser.role)) {
        return res.status(403).json({ success: false, message: "You do not have permission for this action" });
    }
    return next();
};

module.exports = { apiAuth, apiAuthorizeRoles };
