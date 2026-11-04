const jwt = require("jsonwebtoken");
const { status } = require("../controllers/admin.controller");

const Auth = (req, res, next) => {
  const token = req.headers["authorization"];
  if (!token) {
    return res.status(400).json({
      success: false,
      message: "Token is required for authorization",
    });
  }

  const bearerToken = token.split(" ")[1];

  if (!bearerToken) {
    return (
      res,
      status(404).json({
        success: false,
        message: "Token is not valid",
      })
    );
  }

  try {
    const decode = jwt.verify(bearerToken, process.env.JWT_ADMIN);
    req.admin = decode;
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }

  return next();
};


module.exports = Auth