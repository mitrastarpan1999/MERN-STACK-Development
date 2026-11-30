const bcrypt = require("bcrypt");
const mongoose = require("mongoose");
const task = require("../models/task.model");
const user = require("../models/user.model");

class userApiController {
     async sendError(res, error) {
        try {
            console.error(error);
            if (error.code === 11000) {
                return res.status(409).json({ success: false, message: "Email or mobile is already in use" });
            }
            if (error.name === "ValidationError" || error.name === "CastError") {
                return res.status(400).json({ success: false, message: error.message });
            }
            return res.status(500).json({ success: false, message: "Internal server error" });
        } catch (sendError) {
            console.error(sendError);
            return res.status(500).json({ success: false, message: "Internal server error" });
        }
    }

     async taskFilter(apiUser) {
        try {
            if (apiUser.role === "admin") {
                return {};
            }
            if (apiUser.role === "manager") {
                const team = await user.find({
                    managerId: apiUser._id,
                    role: "user",
                    isDeleted: false
                }).select("_id");
                return {
                    $or: [
                        { assignedBy: apiUser._id },
                        { assignedTo: { $in: team.map(member => member._id) } }
                    ]
                };
            }
            return { assignedTo: apiUser._id };
        } catch (error) {
            throw error;
        }
    }

    async getTest(req, res) {
        try {
            return res.status(200).json({
                success: true,
                message: "API is working"
            });
        } catch (error) {
            return userApiController.sendError(res, error);
        }
    }

    async postTest(req, res) {
        try {
            return res.status(200).json({
                success: true,
                message: "POST request received",
                data: req.body
            });
        } catch (error) {
            return userApiController.sendError(res, error);
        }
    }

    async listUsers(req, res) {
        try {
            const filter = { isDeleted: false };
            if (req.apiUser.role === "manager") {
                filter.managerId = req.apiUser._id;
            } else if (req.apiUser.role === "user") {
                filter._id = req.apiUser._id;
            }

            const users = await user.find(filter).select("-password");
            return res.json({ success: true, data: users });
        } catch (error) {
            return userApiController.sendError(res, error);
        }
    }

    async getUser(req, res) {
        try {
            if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
                return res.status(400).json({ success: false, message: "Invalid user id" });
            }

            const filter = { _id: req.params.id, isDeleted: false };
            if (req.apiUser.role === "manager") {
                filter.managerId = req.apiUser._id;
            } else if (req.apiUser.role === "user") {
                filter._id = req.apiUser._id;
            }

            const foundUser = await user.findOne(filter).select("-password");
            if (!foundUser) {
                return res.status(404).json({ success: false, message: "User not found" });
            }
            return res.json({ success: true, data: foundUser });
        } catch (error) {
            return userApiController.sendError(res, error);
        }
    }

    async createUser(req, res) {
        try {
            const { name, email, mobile, password, role = "user", managerId } = req.body;
            if (!name || !email || !mobile || !password) {
                return res.status(400).json({ success: false, message: "Name, email, mobile, and password are required" });
            }
            if (!["user", "manager", "admin"].includes(role)) {
                return res.status(400).json({ success: false, message: "Invalid role" });
            }

            const mobileNumber = Number(mobile);
            if (!Number.isFinite(mobileNumber)) {
                return res.status(400).json({ success: false, message: "Mobile must be a number" });
            }

            let assignedManager = null;
            if (role === "user" && managerId) {
                if (!mongoose.Types.ObjectId.isValid(managerId)) {
                    return res.status(400).json({ success: false, message: "Invalid manager id" });
                }
                const manager = await user.findOne({
                    _id: managerId,
                    role: "manager",
                    status: true,
                    isDeleted: false
                });
                if (!manager) {
                    return res.status(400).json({ success: false, message: "Manager not found or inactive" });
                }
                assignedManager = manager._id;
            }

            const hashedPassword = await bcrypt.hash(password, 10);
            const newUser = await user.create({
                name,
                email,
                mobile: mobileNumber,
                password: hashedPassword,
                role,
                managerId: assignedManager
            });
            const userData = newUser.toObject();
            delete userData.password;
            return res.status(201).json({ success: true, data: userData });
        } catch (error) {
            return userApiController.sendError(res, error);
        }
    }

    async updateUser(req, res) {
        try {
            if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
                return res.status(400).json({ success: false, message: "Invalid user id" });
            }

            const isAdmin = req.apiUser.role === "admin";
            if (!isAdmin && req.params.id !== req.apiUser._id.toString()) {
                return res.status(403).json({ success: false, message: "You can only update your own profile" });
            }

            const update = {};
            for (const field of ["name", "email", "mobile"]) {
                if (Object.prototype.hasOwnProperty.call(req.body, field)) {
                    update[field] = req.body[field];
                }
            }
            if (Object.prototype.hasOwnProperty.call(update, "mobile")) {
                update.mobile = Number(update.mobile);
                if (!Number.isFinite(update.mobile)) {
                    return res.status(400).json({ success: false, message: "Mobile must be a number" });
                }
            }

            if (isAdmin) {
                if (Object.prototype.hasOwnProperty.call(req.body, "role")) {
                    if (!["user", "manager", "admin"].includes(req.body.role)) {
                        return res.status(400).json({ success: false, message: "Invalid role" });
                    }
                    update.role = req.body.role;
                }
                if (Object.prototype.hasOwnProperty.call(req.body, "managerId") || update.role && update.role !== "user") {
                    const managerId = req.body.managerId;
                    if (update.role && update.role !== "user" || !managerId) {
                        update.managerId = null;
                    } else {
                        if (!mongoose.Types.ObjectId.isValid(managerId)) {
                            return res.status(400).json({ success: false, message: "Invalid manager id" });
                        }
                        const manager = await user.findOne({
                            _id: managerId,
                            role: "manager",
                            status: true,
                            isDeleted: false
                        });
                        if (!manager) {
                            return res.status(400).json({ success: false, message: "Manager not found or inactive" });
                        }
                        update.managerId = manager._id;
                    }
                }
                if (req.body.password) {
                    update.password = await bcrypt.hash(req.body.password, 10);
                }
            }

            if (Object.keys(update).length === 0) {
                return res.status(400).json({ success: false, message: "No editable fields provided" });
            }

            const updatedUser = await user.findOneAndUpdate(
                { _id: req.params.id, isDeleted: false },
                update,
                { new: true, runValidators: true }
            ).select("-password");
            if (!updatedUser) {
                return res.status(404).json({ success: false, message: "User not found" });
            }
            return res.json({ success: true, data: updatedUser });
        } catch (error) {
            return userApiController.sendError(res, error);
        }
    }

    async deleteUser(req, res) {
        try {
            if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
                return res.status(400).json({ success: false, message: "Invalid user id" });
            }
            if (req.params.id === req.apiUser._id.toString()) {
                return res.status(400).json({ success: false, message: "You cannot delete your own account" });
            }

            const deletedUser = await user.findOneAndUpdate(
                { _id: req.params.id, isDeleted: false },
                { isDeleted: true },
                { new: true }
            ).select("-password");
            if (!deletedUser) {
                return res.status(404).json({ success: false, message: "User not found" });
            }
            return res.json({ success: true, message: "User deleted", data: deletedUser });
        } catch (error) {
            return userApiController.sendError(res, error);
        }
    }

    async listTasks(req, res) {
        try {
            const filter = await userApiController.taskFilter(req.apiUser);
            const tasks = await task.find(filter)
                .populate("assignedBy", "name email role")
                .populate("assignedTo", "name email role");
            return res.json({ success: true, data: tasks });
        } catch (error) {
            return userApiController.sendError(res, error);
        }
    }

    async getTask(req, res) {
        try {
            if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
                return res.status(400).json({ success: false, message: "Invalid task id" });
            }
            const filter = await userApiController.taskFilter(req.apiUser);
            filter._id = req.params.id;
            const foundTask = await task.findOne(filter)
                .populate("assignedBy", "name email role")
                .populate("assignedTo", "name email role")
                .populate("comments.user", "name role");
            if (!foundTask) {
                return res.status(404).json({ success: false, message: "Task not found" });
            }
            return res.json({ success: true, data: foundTask });
        } catch (error) {
            return userApiController.sendError(res, error);
        }
    }

    async createTask(req, res) {
        try {
            const { title, description, assignedTo, priority, dueDate } = req.body;
            if (!title || !assignedTo) {
                return res.status(400).json({ success: false, message: "Title and assignedTo are required" });
            }
            if (!mongoose.Types.ObjectId.isValid(assignedTo)) {
                return res.status(400).json({ success: false, message: "Invalid assignedTo id" });
            }

            const assignedUser = await user.findOne({
                _id: assignedTo,
                role: "user",
                status: true,
                isDeleted: false
            });
            if (!assignedUser) {
                return res.status(400).json({ success: false, message: "Assigned user not found or inactive" });
            }
            if (req.apiUser.role === "manager" && assignedUser.managerId?.toString() !== req.apiUser._id.toString()) {
                return res.status(403).json({ success: false, message: "You can only assign tasks to your team" });
            }

            const newTask = await task.create({
                title,
                description,
                assignedTo,
                priority,
                dueDate,
                assignedBy: req.apiUser._id
            });
            const taskData = await newTask.populate([
                { path: "assignedBy", select: "name email role" },
                { path: "assignedTo", select: "name email role" }
            ]);
            return res.status(201).json({ success: true, data: taskData });
        } catch (error) {
            return userApiController.sendError(res, error);
        }
    }

    async updateTask(req, res) {
        try {
            if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
                return res.status(400).json({ success: false, message: "Invalid task id" });
            }
            const accessFilter = await userApiController.taskFilter(req.apiUser);
            accessFilter._id = req.params.id;
            const foundTask = await task.findOne(accessFilter);
            if (!foundTask) {
                return res.status(404).json({ success: false, message: "Task not found" });
            }

            const update = {};
            for (const field of ["title", "description", "priority", "dueDate"]) {
                if (Object.prototype.hasOwnProperty.call(req.body, field)) {
                    update[field] = req.body[field];
                }
            }
            if (Object.prototype.hasOwnProperty.call(req.body, "assignedTo")) {
                if (!mongoose.Types.ObjectId.isValid(req.body.assignedTo)) {
                    return res.status(400).json({ success: false, message: "Invalid assignedTo id" });
                }
                const assignedUser = await user.findOne({
                    _id: req.body.assignedTo,
                    role: "user",
                    status: true,
                    isDeleted: false
                });
                if (!assignedUser) {
                    return res.status(400).json({ success: false, message: "Assigned user not found or inactive" });
                }
                if (req.apiUser.role === "manager" && assignedUser.managerId?.toString() !== req.apiUser._id.toString()) {
                    return res.status(403).json({ success: false, message: "You can only assign tasks to your team" });
                }
                update.assignedTo = assignedUser._id;
            }
            if (Object.keys(update).length === 0) {
                return res.status(400).json({ success: false, message: "No task fields provided" });
            }

            const updatedTask = await task.findByIdAndUpdate(
                req.params.id,
                update,
                { new: true, runValidators: true }
            )
                .populate("assignedBy", "name email role")
                .populate("assignedTo", "name email role");
            return res.json({ success: true, data: updatedTask });
        } catch (error) {
            return userApiController.sendError(res, error);
        }
    }

    async deleteTask(req, res) {
        try {
            if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
                return res.status(400).json({ success: false, message: "Invalid task id" });
            }
            const deletedTask = await task.findByIdAndDelete(req.params.id);
            if (!deletedTask) {
                return res.status(404).json({ success: false, message: "Task not found" });
            }
            return res.json({ success: true, message: "Task deleted", data: deletedTask });
        } catch (error) {
            return userApiController.sendError(res, error);
        }
    }

    async submitTask(req, res) {
        try {
            if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
                return res.status(400).json({ success: false, message: "Invalid task id" });
            }
            const { githubLink, note } = req.body;
            if (!githubLink && !note) {
                return res.status(400).json({ success: false, message: "Provide a githubLink or note" });
            }

            const submittedTask = await task.findOneAndUpdate(
                { _id: req.params.id, assignedTo: req.apiUser._id },
                {
                    $push: { userSubmissions: { githubLink, note } },
                    $set: { status: "Submitted" }
                },
                { new: true, runValidators: true }
            );
            if (!submittedTask) {
                return res.status(404).json({ success: false, message: "Assigned task not found" });
            }
            return res.json({ success: true, message: "Task submitted", data: submittedTask });
        } catch (error) {
            return userApiController.sendError(res, error);
        }
    }
}

module.exports = new userApiController();
