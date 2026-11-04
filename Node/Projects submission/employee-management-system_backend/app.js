const express = require("express")

require("dotenv").config()

const app = express()
const dbConnection = require('./app/config/dbCon')

dbConnection()

const port = process.env.PORT || 3000


app.use(express.json())

const adminRoute = require('./app/routes/admin.route')

const employeeRoute = require('./app/routes/employee.route')

app.use('/admin',adminRoute)

app.use('/employee', employeeRoute)

app.listen(port, ()=> {
    console.log(`Your server is running on http://localhost:${port}/`);
    
})