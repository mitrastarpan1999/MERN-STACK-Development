const employee = require("../models/employee.model");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

class employeeController {
  async login(req, res) {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        return res.status(400).json({
          success: false,
          message: "All fields are required",
        });
      }
      const findEmployee = await employee.findOne({ email });

      if (!findEmployee) {
        return res.status(400).json({
          success: false,
          message: "Email does not exist.",
        });
      }
      if (!findEmployee.isActive) {
        return res.status(403).json({
          success: false,
          message: "Your account is inactive",
        });
      }
      if (findEmployee.lockUntil && findEmployee.lockUntil > new Date()) {
        return res.status(423).json({
          success: false,
          message: "Account is temporarily blocked",
        });
      }
      const isMatch = await bcrypt.compare(password, findEmployee.password);
      if (!isMatch) {
        findEmployee.failedLogin += 1;
        await findEmployee.save();
        console.log(findEmployee.failedLogin);
        if (findEmployee.failedLogin >= 6) {
          const lockUntil = new Date(Date.now() + 1 * 60 * 1000);
          findEmployee.lockUntil = lockUntil;
          await findEmployee.save();
        }
        return res.status(400).json({
          success: false,
          message: "Invalid credentials",
        });
      }
      findEmployee.failedLogin = 0;
      findEmployee.lockUntil = null;

      findEmployee.lastLogin = new Date();
      await findEmployee.save();

      const token = jwt.sign(
        {
          id: findEmployee._id,
          name: findEmployee.name,
          email: findEmployee.email,
          accountStatus:
            findEmployee.isActive === true ? "Active" : "Not active",
        },
        process.env.JWT_EMPLOYEE,
        { expiresIn: "1d" },
      );

      return res.status(200).json({
        success: true,
        message: findEmployee.isFirstLogin
          ? "Please change your password"
          : "Employee logged in successfully",

        isFirstLogin: findEmployee.isFirstLogin,
        employee: {
          id: findEmployee._id,
          name: findEmployee.name,
          email: findEmployee.email,
        },
        token: token,
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  async employeeDashboard(req, res) {
    try {
      const id = req.employee.id;
      const findEmployee = await employee.findById(id);
      if (!findEmployee) {
        return res.status(400).json({
          success: false,
          message: "Email does not exist.",
        });
      }
      return res.status(200).json({
        success: true,
        message: "Welcome to your dashboard",
        employee: {
          name: findEmployee.name,
          email: findEmployee.email,
          Status: findEmployee.isActive === true ? "Active" : "Not active",
          lastLogin: findEmployee.lastLogin,
        },
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  async changePassword(req, res) {
    try {
      console.log(req.employee);
      const id = req.employee.id;
      const { currentPassword, newPassword } = req.body;

      const findEmployee = await employee.findById(id);
      if (!findEmployee) {
        return res.status(400).json({
          success: false,
          message: "Employee does not exist",
        });
      }
      const isMatched = await bcrypt.compare(
        currentPassword,
        findEmployee.password,
      );
      if (!isMatched) {
        return res.status(400).json({
          success: false,
          message: "Your old password is incorrect.",
        });
      }
      if (currentPassword === newPassword) {
        return res.status(400).json({
          success: false,
          message: "Current and new password cannot be same.",
        });
      }
      console.log(newPassword);
      if (!findEmployee.isActive) {
        return res.status(404).json({
          success: false,
          message: "Sorry, your account is inactive by the admin.",
        });
      }

      const salt = await bcrypt.genSalt(10);
      const changedPassword = await bcrypt.hash(newPassword, salt);
      const updatedPassword = await employee.findByIdAndUpdate(
        id,
        { password: changedPassword, isFirstLogin: false },
        { new: true },
      );

      return res.status(200).json({
        success: true,
        message: "Password is changed successfully",
        data: updatedPassword,
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  async updateProfile(req, res) {
    try {
      const { name } = req.body;
      const id = req.employee.id;
      const findEmployee = await employee.findById(id);
      if (!findEmployee) {
        return res.status(404).json({
          success: false,
          message: "Employee does not exist",
        });
      }

      const updateData = { name };
      const finalUpdate = await employee.findByIdAndUpdate(id, updateData, {
        new: true,
      });

      return res.status(200).json({
        success: true,
        message: "Data is updated",
        Employee: {
          name: finalUpdate.name,
          email: finalUpdate.email,
        },
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }
}

module.exports = new employeeController();
