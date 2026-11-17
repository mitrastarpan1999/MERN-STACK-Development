const express = require('express')

const Router = express.Router()
const adminController = require('../controllers/admin.controller')

const adminAuthCheck = require('../middlewares/adminAuth')
const upload = require('../utils/multer')
const validation = require("../validation/index")
const AuthValidation  = require("../validation/user.validation")


Router.post('/login', validation.validate(AuthValidation.login), adminController.adminLogin)

Router.get('/admin/dashboard', adminAuthCheck,adminController.AdminCheckAuth ,adminController.adminDashboard)


Router.get('/admin/users', adminAuthCheck, adminController.AdminCheckAuth ,adminController.manageUsersPage)

Router.get('/admin/logout', adminAuthCheck, adminController.AdminCheckAuth ,adminController.logout)

Router.get('/admin/profile/edit', adminAuthCheck, adminController.AdminCheckAuth, adminController.editProfilePage)

Router.post('/admin/profile/edit', adminAuthCheck, adminController.AdminCheckAuth, upload.single("profilePicture"), validation.validate(AuthValidation.editProfile), adminController.editProfile)

Router.get('/admin/profile/changePassword', adminAuthCheck, adminController.AdminCheckAuth, adminController.changePasswordPage)

Router.post('/admin/profile/changepassword', adminAuthCheck, adminController.AdminCheckAuth, validation.validate(AuthValidation.changePassword), adminController.changePassword)

Router.get('/admin/users/create', adminAuthCheck, adminController.AdminCheckAuth ,adminController.createUserPage)

Router.post('/admin/users/create', adminAuthCheck, adminController.AdminCheckAuth, upload.single("profilePicture"),validation.validate(AuthValidation.createUser) ,adminController.createUser)

Router.get('/admin/users/edit/:id', adminAuthCheck, adminController.AdminCheckAuth ,adminController.editUserPage)


Router.post('/admin/users/edit/:id', adminAuthCheck, adminController.AdminCheckAuth, upload.single("profilePicture") ,adminController.updateUser)

Router.post('/admin/users/toggle-status/:id', adminAuthCheck, adminController.AdminCheckAuth ,adminController.toggleStatus)

Router.post('/admin/users/delete/:id', adminAuthCheck, adminController.AdminCheckAuth ,adminController.deleteUser)



module.exports = Router


