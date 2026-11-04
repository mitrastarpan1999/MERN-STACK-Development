const express = require('express')
const Router = express.Router()

const adminController = require('../controllers/admin.controller')

const adminAuth = require("../middlewares/admin.auth")

// Router.post('/create', adminController.create)

Router.post('/login', adminController.login)


Router.post('/create-employee',adminAuth, adminController.createEmployee)

Router.patch('/employee/:id/status', adminAuth, adminController.status)
Router.get('/employees', adminAuth, adminController.getEmployees)

Router.post('/reset-password/:id', adminAuth, adminController.resetPassword)

Router.delete('/delete/:id',adminAuth, adminController.deleteEmployee)


module.exports = Router