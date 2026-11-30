const express = require("express");
const userApiController = require("../controllers/userapicontroller");
const { apiAuth, apiAuthorizeRoles } = require("../middlewares/apiAuth.middleware");

const Router = express.Router();

Router.get("/api/test", userApiController.getTest);
Router.post("/api/test", userApiController.postTest);

Router.use(apiAuth);

Router.get("/api/users", userApiController.listUsers);
Router.get("/api/users/:id", userApiController.getUser);
Router.post("/api/users", apiAuthorizeRoles("admin"), userApiController.createUser);
Router.put("/api/users/:id", userApiController.updateUser);
Router.patch("/api/users/:id", userApiController.updateUser);
Router.delete("/api/users/:id", apiAuthorizeRoles("admin"), userApiController.deleteUser);

Router.get("/api/tasks", userApiController.listTasks);
Router.get("/api/tasks/:id", userApiController.getTask);
Router.post("/api/tasks", apiAuthorizeRoles("admin", "manager"), userApiController.createTask);
Router.put("/api/tasks/:id", apiAuthorizeRoles("admin", "manager"), userApiController.updateTask);
Router.patch("/api/tasks/:id", apiAuthorizeRoles("admin", "manager"), userApiController.updateTask);
Router.delete("/api/tasks/:id", apiAuthorizeRoles("admin"), userApiController.deleteTask);
Router.post("/api/tasks/:id/submit", userApiController.submitTask);

module.exports = Router;
