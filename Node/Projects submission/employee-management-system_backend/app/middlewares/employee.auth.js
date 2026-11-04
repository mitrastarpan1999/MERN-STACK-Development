const jwt = require("jsonwebtoken");

const Auth = (req, res, next) => {
  const token = req.headers["authorization"];

  if (!token) {
    return res.status(400).json({
      success: false,
      message: "Token is required for authentication",
    });
  }


  const bearerToken = token.split(" ")[1]

  if(!bearerToken) {
    return res.status(404).json({
      success: false,
      message: "Token is not valid",
    });
  }


  try {
    const decode = jwt.verify(bearerToken, process.env.JWT_EMPLOYEE)
    req.employee = decode
  } catch(error) {
    return res.status(400).json({
           success:false,
           message:"invalid token"
       })
  }

  return next()
};


module.exports = Auth