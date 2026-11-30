const express = require("express")

const userController = require("../controllers/user.controller")
const userManagementController = require("../controllers/usersManagement.controller")
const Router = express.Router()
const {upload} = require("../utils/multer")

const AuthCheck = require("../middlewares/Auth")

const authorizeRoles = require("../middlewares/role.middleware")

Router.get("/register", userController.registerPage)

Router.post('/register', upload.single("avatar"), userController.register)

Router.get("/login", userController.loginPage)

Router.post("/login", userController.login)

Router.get("/dashboard", AuthCheck, userController.dashboard)

Router.get("/logout", AuthCheck, userController.logout)

Router.get('/profile/edit', AuthCheck, userController.editProfilePage)

Router.post('/profile/edit', AuthCheck,  upload.single("avatar"), userController.editProfile)

Router.get('/profile/changePassword', AuthCheck, userController.changePasswordPage)
Router.post('/profile/changePassword', AuthCheck, userController.changePassword)

Router.get('/users', AuthCheck, authorizeRoles("admin", "manager"), userManagementController.viewUsersPage)

Router.get('/users/create', AuthCheck, authorizeRoles("admin"), userManagementController.userFormPage)

Router.get('/users/edit/:id', AuthCheck, authorizeRoles("admin"), userManagementController.editUserPage)

Router.post('/users/edit/:id', AuthCheck, authorizeRoles("admin"), upload.single("avatar"), userManagementController.updateUser)

Router.post('/users/create', AuthCheck, authorizeRoles("admin"), upload.single("avatar"), userManagementController.createUser)
Router.post('/users/status/:id', AuthCheck, authorizeRoles("admin"), userManagementController.status)

Router.post('/users/delete/:id', AuthCheck, authorizeRoles("admin"), userManagementController.softDelete)



module.exports = Router