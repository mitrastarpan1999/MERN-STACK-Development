const employee = require("../models/employee.model");

const forcedPWAuth = async (req, res, next) => {
  try {
    const id = req.employee.id;
    const findEmployee = await employee.findById(id);
    if (!findEmployee) {
      return res.status(404).json({
        success: false,
        message: "Employee does not exist",
      });
    }

    const isActive = findEmployee.isActive;
    if (isActive === false) {
      return res.status(403).json({
        success: false,
        message: "This employee is not active.",
      });
    }

    const isFirstLogin = findEmployee.isFirstLogin;

    if (isFirstLogin === true) {
      return res.status(403).json({
        success: false,
        message: "You cannot access anything unless you change your password",
      });
    }

    return next();
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};


module.exports = forcedPWAuth