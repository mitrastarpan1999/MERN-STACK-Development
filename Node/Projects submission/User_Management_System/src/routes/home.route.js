const express = require('express')

const Router = express.Router()
const homeController = require('../controllers/home.controller')

Router.get('/',  homeController.home)

module.exports = Router


