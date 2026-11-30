const express = require("express");
const Router = express.Router();
const taskController = require("../controllers/task.controller");
const AuthCheck = require("../middlewares/Auth");
const authorizeRoles = require("../middlewares/role.middleware");
const { uploadTask } = require("../utils/multer");



Router.get('/tasks/create', AuthCheck, authorizeRoles("admin", "manager"), taskController.createTaskPage)

Router.post('/tasks/create', AuthCheck, authorizeRoles("admin", "manager"), uploadTask.array("attachments", 5), taskController.createTask)

Router.get('/tasks', AuthCheck, taskController.viewTasksPage)

Router.get('/tasks/:id', AuthCheck, taskController.viewSingleTaskPage)

Router.get('/tasks/:id/edit', AuthCheck, authorizeRoles("admin", "manager"), taskController.editTaskPage)

Router.post('/tasks/:id/edit', AuthCheck, authorizeRoles("admin", "manager"),uploadTask.array("attachments", 5), taskController.editTask)

Router.post('/tasks/:id/delete', AuthCheck, authorizeRoles("admin"), taskController.deleteTask)
Router.post('/tasks/:id/status', AuthCheck, taskController.statusChange)

Router.post('/tasks/:id/submit', AuthCheck,uploadTask.single("submissionFile"), taskController.userSubmissions)

Router.post('/tasks/:id/review', AuthCheck,authorizeRoles("admin", "manager"), taskController.feedback)


module.exports = Router