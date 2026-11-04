const express = require('express')
const Router = express.Router()

const employeeController = require('../controllers/employee.controller')

const Auth = require("../middlewares/employee.auth")

const forcedPWchange = require("../middlewares/forcedChangedPW.auth")

Router.post("/login", employeeController.login)

Router.get("/dashboard", Auth, forcedPWchange, employeeController.employeeDashboard)

Router.patch("/change-password", Auth, employeeController.changePassword)
Router.put("/profile", Auth, employeeController.updateProfile)

module.exports = Router