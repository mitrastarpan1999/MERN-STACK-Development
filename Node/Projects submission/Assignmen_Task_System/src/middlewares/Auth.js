const jwt = require("jsonwebtoken");
const user = require("../models/user.model")

const AuthCheck = async (req, res, next) => {
  try {
    if (!req.cookies || !req.cookies.token) {
      return res.redirect("/login");
    }

    const decoded = jwt.verify(req.cookies.token, process.env.JWTSECRETKEYUSER);
    const liveUser = await user.findById(decoded.userID);

    if (!liveUser || liveUser.status === false || liveUser.isDeleted) {
      res.clearCookie("token");
      return res.redirect("/login");
    }

    req.user = {
      ...liveUser.toObject(),
      userID: liveUser._id.toString()
    };
    next();
  } catch (error) {
    res.clearCookie("token");
    return res.redirect("/login");
  }
};

module.exports = AuthCheck;
