const express = require('express')

const Router = express.Router()
const userController = require('../controllers/user.controller')

const AuthCheck = require('../middlewares/authEJS')

const upload = require("../utils/multer")

Router.get('/register', userController.registerPage)

Router.post('/register', upload.single("profilePicture"), userController.register)

Router.get('/login', userController.loginPage)

Router.post('/login', userController.login)


Router.get('/user/dashboard', AuthCheck, userController.CheckAuth, userController.dashboard)

Router.get('/logout', AuthCheck, userController.CheckAuth, userController.logout)

Router.get('/profile/changePassword', AuthCheck, userController.CheckAuth, userController.changePasswordPage)

Router.post('/profile/changePassword', AuthCheck, userController.CheckAuth, userController.changePassword)

Router.get('/profile/edit', AuthCheck, userController.CheckAuth, userController.editProfilePage)

Router.post('/profile/edit', AuthCheck, userController.CheckAuth, upload.single("profilePicture"),userController.editProfile)


module.exports = Router


