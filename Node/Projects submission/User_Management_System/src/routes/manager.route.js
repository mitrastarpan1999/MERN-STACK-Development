const express = require('express')

const Router = express.Router()
const managerController = require('../controllers/manager.controller')

const managerAuthCheck = require('../middlewares/managerAuth')
const validation = require("../validation/index")
const AuthValidation  = require("../validation/user.validation")


Router.post('/login',validation.validate(AuthValidation.login), managerController.managerLogin)

Router.get('/manager/dashboard', managerAuthCheck, managerController.managerCheckAuth, managerController.managerDashboard)

Router.get('/manager/profile/changePassword', managerAuthCheck, managerController.managerCheckAuth, managerController.changePasswordPage)

Router.post('/manager/profile/changePassword', managerAuthCheck, managerController.managerCheckAuth, managerController.changePassword)

Router.get('/manager/profile/edit', managerAuthCheck, managerController.managerCheckAuth, managerController.editProfilePage)

Router.post('/manager/profile/edit', managerAuthCheck, managerController.managerCheckAuth, managerController.editProfile)

Router.get('/manager/users', managerAuthCheck, managerController.managerCheckAuth, managerController.viewUsersPage)

Router.get('/manager/users/view/:id', managerAuthCheck, managerController.managerCheckAuth, managerController.getSingleUser)

Router.get('/manager/users/view/:id', managerAuthCheck, managerController.managerCheckAuth, managerController.getSingleUser)

Router.get('/manager/logout', managerAuthCheck, managerController.managerCheckAuth, managerController.logout)


module.exports = Router

