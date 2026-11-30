const express = require('express')
const cookieParser = require('cookie-parser')
const cloudinary = require("cloudinary").v2;
require('dotenv').config()

const path = require('path')

const app = express()

const dbConnection = require('./src/config/dbCon')

dbConnection()

app.use(cookieParser())


const port = process.env.PORT || 3000;

app.set('view engine', 'ejs')

app.set('views', './src/views')

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

app.use(express.static(path.join(__dirname, "public")))

app.use(express.json())

app.use(express.urlencoded({ extended: true }))
const homeRoute = require('./src/routes/home.route')

const userRoute = require("./src/routes/user.route")
const taskRoute = require("./src/routes/task.route")
const apiRoute = require("./src/routes/api.route")
app.use(homeRoute)

app.use(userRoute)

app.use(taskRoute)

app.use(apiRoute)

app.listen(port, () => {
  console.log(`Your server is running on http://localhost:${port}/`);

})

