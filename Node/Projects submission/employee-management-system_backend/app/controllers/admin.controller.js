const admin = require("../models/admin.model");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const employee = require("../models/employee.model");
const generator = require("../utils/generatePassword");
const { nanoid } = require("nanoid");
const transporter = require("../services/emailService");
class adminController {
  

  async login(req, res) {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        return res.status(400).json({
          success: false,
          message: "All fields are required",
        });
      }
      const findAdmin = await admin.findOne({ email });
      if (!findAdmin) {
        return res.status(404).json({
          success: false,
          message: "Please check the email",
        });
      }

      const isMatch = await bcrypt.compare(password, findAdmin.password);
      if (!isMatch) {
        return res.status(400).json({
          success: false,
          message: "Invalid credentials",
        });
      }

      if(findAdmin.role !== "admin") {
        return res.status(404).json({
          success: false,
          message: "Youre not admin"
        })
      }


      const token = jwt.sign(
        {
          id: findAdmin._id,
          name: findAdmin.name,
          email: findAdmin.email,
        },
        process.env.JWT_ADMIN,
        { expiresIn: "1d" },
      );

      return res.status(200).json({
        success: true,
        message: "admin logged in successfully",
        admin: {
          id: findAdmin.id,
          name: findAdmin.name,
          email: findAdmin.email,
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

  async createEmployee(req, res) {
    try {
      const createdEmployees = [];
      for (const emp of req.body) {
        console.log(emp);

        const { name, email } = emp;

        if (!name || !email) {
          return res.status(400).json({
            success: false,
            message: "All fields are required",
          });
        }

        const findEmployee = await employee.findOne({ email });
        if (findEmployee) {
          return res.status(403).json({
            success: true,
            message: "Email already exists",
          });
        }

        const id = nanoid();
        const password = generator();
        console.log(password);

        const salt = await bcrypt.genSalt(10);
        const hashedPW = await bcrypt.hash(password, salt);

        const employeeData = new employee({
          employeeId: id,
          name,
          email,
          password: hashedPW,
        });

        const savedEmployee = await employeeData.save();
        await transporter.sendMail({
          from: process.env.SMTP_USER,
          to: email,
          subject: "Welcome to Employee Management System",
          text: `Hey ${name}, congratulations! Your employee account has been created. This is your login email and password below. Please change the auto generated password after successful login. Otherwise you will not be able to access your dashboard. Email: ${email}, Password: ${password}`,
        });

        createdEmployees.push(savedEmployee);
      }

      return res.status(201).json({
        success: true,
        message: "Created",
        data: createdEmployees,
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  async status(req, res) {
    try {
      const id = req.params.id;
      const { isActive } = req.body;
      const findEmployee = await employee.findById(id);
      if (!findEmployee) {
        return res.status(404).json({
          success: false,
          message: "Please check the id",
        });
      }
      let updateData;

      if (Object.keys(req.body).length === 1 && typeof isActive === "boolean") {
        updateData = await employee.findByIdAndUpdate(
          id,
          { isActive },
          {
            new: true,
          },
        );
      } else {
        return res.status(400).json({
          success: false,
          message:
            "Only isActive can be filled or isActive is not boolean value, please check.",
        });
      }
      console.log(updateData);

      return res.status(200).json({
        success: true,
        message: "Updated",
        data: updateData,
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  async getEmployees(req, res) {
    try {
      const getEmployees = await employee.find({}, { password: 0 });

      if (getEmployees.length === 0) {
        return res.status(404).json({
          success: false,
          message: "There is no employee, please add one.",
        });
      }

      return res.status(200).json({
        success: true,
        message: "Data fetched successfully",
        data: getEmployees,
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  async resetPassword(req, res) {
    try {
      const id = req.params.id;
      const findEmployee = await employee.findById(id);

      if (!findEmployee) {
        return res.status(404).json({
          success: false,
          message: "Please check the id",
        });
      }

      const password = generator();
      console.log(password);

      const salt = await bcrypt.genSalt(10);

      const hasedPassword = await bcrypt.hash(password, salt);
      const updatePassword = await employee.findByIdAndUpdate(
        id,
        { password: hasedPassword, isActive: true, isFirstLogin: true },
        { new: true },
      );

      await transporter.sendMail({
        from: process.env.SMTP_USER,
        to: findEmployee.email,
        subject: "Welcome to Employee Management System",
        text: `Hey ${findEmployee.name}, Your employee account password has reset. This is your login email and password below. Please change the auto generated password after successful login. Otherwise you will not be able to access your dashboard. Email: ${findEmployee.email}, Password: ${password}`,
      });

      return res.status(200).json({
        success: true,
        message: "Password Updated",
        data: updatePassword,
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  async deleteEmployee(req, res) {
    try {
      const id = req.params.id;
      const findEmployee = await employee.findById(id);

      if (!findEmployee) {
        return res.status(404).json({
          success: false,
          message: "Please check the id",
        });
      }

      await employee.findByIdAndDelete(id);
      return res.status(200).json({
        success: true,
        message: "Employee is deleted successfully",
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }
}

module.exports = new adminController();
