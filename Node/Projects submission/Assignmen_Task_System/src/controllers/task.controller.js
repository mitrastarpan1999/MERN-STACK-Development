const user = require("../models/user.model")
const task = require("../models/task.model")
const cloudinary = require("cloudinary").v2;

const mongoose = require("mongoose")


class userManagementController {

    async createTaskPage(req, res) {
        try {
            const id = req.user.userID
            const findUser = await user.findById(id)


            let employees = [];
            if (req.user.role === "manager") {
                const managerObjectId = new mongoose.Types.ObjectId(id);
                employees = await user.aggregate([
                    { $match: { status: true, isDeleted: false, role: "user", managerId: managerObjectId } }
                ]);
            } else {
                employees = await user.aggregate([
                    { $match: { status: true, isDeleted: false, role: "user" } }
                ]);
            }

            return res.render("admin/createTask", {
                title: "Create task page",
                data: findUser,
                employees: employees,
                error: ""
            })

        } catch (error) {
            console.log(error);
            return res.redirect("/dashboard")


        }
    }

    async createTask(req, res) {
        try {
            const attachments = req.files
            const { title, description, assignedTo, priority, dueDate } = req.body
            if (!title || !assignedTo || !priority) {
                if (attachments && attachments.length > 0) {
                    await Promise.all(
                        attachments.map(file => cloudinary.uploader.destroy(file.filename))
                    );
                }

                console.log("All fields are required");

                return res.redirect("/tasks/create");
            }


            const taskData = new task({
                title, description, assignedTo, priority, dueDate, assignedBy: req.user.userID
            })


            if (attachments && attachments.length > 0) {

                for (const files of attachments) {
                    taskData.attachments.push({
                        url: files.path,
                        publicId: files.filename
                    });
                }
            }

            if (req.user.role === "manager") {
                const emp = await user.findOne({
                    _id: assignedTo,
                    managerId: req.user.userID,
                    status: true,
                    isDeleted: false
                });

                if (!emp) {
                    if (attachments && attachments.length > 0) {
                        await Promise.all(
                            attachments.map(file => cloudinary.uploader.destroy(file.filename))
                        );
                    }
                    console.log("Unauthorized: Employee is not in your team");
                    return res.redirect("/tasks/create");
                }
            }


            const taskSaved = await taskData.save()

            if (taskSaved) {
                console.log("successfully created");
                return res.redirect("/tasks")
            }

        } catch (error) {
            console.log(error);
            if (req.files && req.files.length > 0) {
                await Promise.all(
                    req.files.map(file => cloudinary.uploader.destroy(file.filename))
                );
            }
            return res.redirect("/tasks/create")
        }
    }

    async viewTasksPage(req, res) {
        try {
            const id = req.user.userID;
            const findUser = await user.findById(id)
            const userObjId = new mongoose.Types.ObjectId(id)
            let newObj = {
            }

            if (findUser.role === "manager") {
                const teamMembers = await user.find({
                    managerId: userObjId,
                    role: "user",
                    isDeleted: false,

                }).select("_id")

                console.log(teamMembers);

                const teamId = teamMembers.map(tId => tId._id)

                newObj = {
                    $or: [
                        {
                            assignedBy: userObjId,
                        },
                        {
                            assignedTo: { $in: teamId }
                        }
                    ]
                }
            } else if (findUser.role === "user") {
                newObj = { assignedTo: userObjId }
            }


            const getTask = await task.aggregate([

                { $match: newObj },
                {
                    $lookup: {
                        from: "users",
                        localField: "assignedTo",
                        foreignField: "_id",
                        pipeline: [
                            {
                                $project: { name: 1, email: 1 }
                            }
                        ],
                        as: "assignedTo"
                    }
                },
                {
                    $unwind: {
                        path: "$assignedTo",
                        preserveNullAndEmptyArrays: true

                    }
                },

                {
                    $lookup: {
                        from: "users",
                        localField: "assignedBy",
                        foreignField: "_id",
                        pipeline: [
                            {
                                $project: { name: 1, email: 1 }
                            }
                        ],
                        as: "assignedBy"
                    }
                },
                {
                    $unwind: {
                        path: "$assignedBy",
                        preserveNullAndEmptyArrays: true

                    }
                },
                { $project: { __v: 0, userSubmissions: 0 } }
            ])

            // console.log(getTask);

            return res.render("admin/tasks", {
                title: "View task page",
                data: findUser,
                tasks: getTask
            })


        } catch (error) {
            console.log(error);

            return res.redirect("/dashboard")
        }
    }


    async viewSingleTaskPage(req, res) {
        try {
            const id = req.user.userID
            const findUser = await user.findById(id)
            const userObjId = new mongoose.Types.ObjectId(id);
            const getTaskID = new mongoose.Types.ObjectId(req.params.id)

            let matchQuery = { _id: getTaskID }

            if (findUser.role === "manager") {
                const teams = await user.find({
                    managerId: userObjId,
                    role: "user",
                    isDeleted: false
                }).select("_id")

                console.log(teams);

                const teamsID = teams.map(t => t._id);
                matchQuery.$or = [
                    { assignedBy: userObjId },
                    { assignedTo: { $in: teamsID } }
                ]
            } else if (findUser.role === "user") {
                matchQuery.assignedTo = userObjId

            }

            const findTask = await task.aggregate([
                { $match: matchQuery },
                {
                    $lookup: {
                        from: "users",
                        localField: "assignedTo",
                        foreignField: "_id",
                        pipeline: [{ $project: { name: 1, email: 1 } }],
                        as: "assignedTo"
                    }
                },
                {
                    $unwind: { path: "$assignedTo", preserveNullAndEmptyArrays: true }
                },
                {
                    $lookup: {
                        from: "users",
                        localField: "assignedBy",
                        foreignField: "_id",
                        pipeline: [{ $project: { name: 1, email: 1 } }],
                        as: "assignedBy"
                    }
                },
                {
                    $unwind: { path: "$assignedBy", preserveNullAndEmptyArrays: true }
                }
            ])

            // console.log("wait::  ", findTask);



            if (findTask.length === 0) {
                return res.redirect("/tasks");
            }

            await user.populate(findTask, {
                path: "comments.user",
                select: "name role"
            });

            return res.render("admin/viewTask", {
                title: "View task page",
                data: findUser,
                task: findTask[0]
            });
        } catch (error) {
            console.log(error);

            return res.redirect("/tasks")
        }
    }


    async editTaskPage(req, res) {
        try {
            const id = req.params.id;
            if (!mongoose.Types.ObjectId.isValid(id)) {
                return res.redirect("/tasks");
            }

            const userID = req.user.userID;
            const findUser = await user.findById(userID);

            if (!findUser || findUser.role === "user") {
                return res.redirect("/tasks");
            }

            let taskQuery = { _id: id };
            let userQuery = { role: "user", status: true, isDeleted: false };

            if (findUser.role === "manager") {
                userQuery.managerId = userID;
                const teamMembers = await user.find({
                    managerId: userID,
                    role: "user",
                    isDeleted: false
                }).select("_id");

                const teamIds = teamMembers.map(t => t._id);
                taskQuery.$or = [
                    { assignedBy: userID },
                    { assignedTo: { $in: teamIds } }
                ];
            }

            const [findTask, usersList] = await Promise.all([
                task.findOne(taskQuery),
                user.find(userQuery).select("name email")
            ]);

            if (!findTask) {
                return res.redirect("/tasks");
            }

            return res.render("admin/editTask", {
                title: "Edit task page",
                data: findUser,
                task: findTask,
                users: usersList
            });
        } catch (error) {
            console.log(error);
            return res.redirect("/tasks");
        }
    }


    async editTask(req, res) {
        const id = req.params.id;
        try {
            const { title, description, assignedTo, priority, dueDate, removeAttachments } = req.body;

            const findTask = await task.findById(id);
            if (!findTask) {
                if (req.files && req.files.length > 0) {
                    await Promise.all(req.files.map(file => cloudinary.uploader.destroy(file.filename)));
                }
                return res.redirect("/tasks");
            }




            if (!title || !description || !assignedTo || !priority || !dueDate) {
                if (req.files && req.files.length > 0) {
                    await Promise.all(req.files.map(file => cloudinary.uploader.destroy(file.filename)));
                }

                console.log("All fields are required");

                return res.redirect(`/tasks/${id}/edit`);
            }

            let toRemove = [];
            if (removeAttachments) {
                if (Array.isArray(removeAttachments)) {
                    toRemove = removeAttachments;
                } else {
                    toRemove = [removeAttachments];
                }
            }

            let updatedAttachments = findTask.attachments.filter(
                att => !toRemove.includes(att.publicId)
            );

            if (req.files && req.files.length > 0) {
                const newFiles = req.files.map(file => ({
                    url: file.path,
                    publicId: file.filename
                }));
                updatedAttachments.push(...newFiles);
            }

            await task.findByIdAndUpdate(
                id,
                {
                    title,
                    description,
                    assignedTo,
                    priority,
                    dueDate,
                    attachments: updatedAttachments
                },
                { runValidators: true }
            );

            if (toRemove.length > 0) {
                await Promise.all(toRemove.map(publicId => cloudinary.uploader.destroy(publicId)));
            }

            return res.redirect(`/tasks/${id}`);
        } catch (error) {
            if (req.files && req.files.length > 0) {
                await Promise.all(req.files.map(file => cloudinary.uploader.destroy(file.filename)));
            }
            console.log(error);
            return res.redirect("/tasks");
        }
    }

    async deleteTask(req, res) {
        const id = req.params.id
        try {
            const findTask = await task.findById(id)

            if (!findTask) {
                return res.redirect("/tasks");
            }

            if (req.user.role === "admin") {
                const deleteTask = await task.findByIdAndDelete(id)

                if (deleteTask) {
                    await Promise.all(findTask.attachments.map(file => cloudinary.uploader.destroy(file.publicId)));
                }

                return res.redirect("/tasks");
            } else {
                console.log("Youre not admin bro.");

            }



        } catch (error) {
            console.log(error);
            return res.redirect("/tasks");
        }
    }

    async statusChange(req, res) {
        const id = req.user.userID
        const taskId = req.params.id
        try {

            // const findUser = await user.findById(id)

            const findTask = await task.findById(taskId)

            console.log(findTask);

            if (!findTask) {
                console.log("Task not found");

                return res.redirect("/tasks");
            }

            if (findTask.assignedTo.toString() !== id) {
                console.log("Unauthorized: This task is not assigned to you");
                return res.redirect(`/tasks/${taskId}`);
            }
            if (findTask.status !== "Pending") {
                console.log("Sorry, the task is not in pending stage");
                return res.redirect(`/tasks/${id}`);

            }

            const updateStatus = await task.findByIdAndUpdate(taskId, { status: "In Progress" }, { runValidators: true })
            if (updateStatus) {
                console.log("Task status updated successfully");
                return res.redirect(`/tasks/${taskId}`);
            }

        } catch (error) {
            console.log(error);
            return res.redirect(`/tasks/${taskId}`);
        }
    }


    async userSubmissions(req, res) {
        const id = req.user.userID
        const taskId = req.params.id
        try {

            const { githubLink, note } = req.body
            const findTask = await task.findById(taskId)
            console.log(req.body);

            console.log(req.file);

            if (!findTask) {
                if (req.file) {
                    await cloudinary.uploader.destroy(req.file.filename);
                }
                console.log("Task not found");
                return res.redirect("/tasks");

            }

            if (findTask.assignedTo.toString() !== id) {

                console.log("Unauthorized: This task is not assigned to you");
                return res.redirect(`/tasks/${taskId}`);
            }
            const updateSubmission = {
                githubLink: githubLink,
                note: note
            }
            if (req.file) {
                updateSubmission.url = req.file.path
                updateSubmission.publicId = req.file.filename
            }

            const update = await task.findByIdAndUpdate(taskId, {
                $push: { userSubmissions: updateSubmission }, status: "Submitted"
            }, { runValidators: true }
            )

            if (update) {
                console.log("Task submitted successfully");
                return res.redirect(`/tasks/${taskId}`);
            }



        } catch (error) {
            if (req.file) {
                await cloudinary.uploader.destroy(req.file.filename);
            }
            console.log(error);
            return res.redirect(`/tasks/${taskId}`);
        }
    }

    async feedback(req, res) {
        const id = req.user.userID
        const taskId = req.params.id
        try {
            if (req.user.role !== "admin" && req.user.role !== "manager") {
                console.log("Unauthorized: Only admins and managers can review tasks");
                return res.redirect(`/tasks/${taskId}`);
            }
            const { status, evaluation, text } = req.body
            const findTask = await task.findById(taskId)
            console.log(req.body);

            if (!findTask) {

                console.log("Task not found");
                return res.redirect("/tasks");

            }

           
            const updateFeedback = {
                user: id,

                text: text,
                evaluation: evaluation
            }

            const update = await task.findByIdAndUpdate(taskId, {
                $push: { comments: updateFeedback }, status: status
            }, { runValidators: true }
            )

            if (update) {
                console.log("Task submitted successfully");
                return res.redirect(`/tasks/${taskId}`);
            }


        } catch (error) {
            console.log(error);
            return res.redirect(`/tasks/${taskId}`);
        }
    }

}


module.exports = new userManagementController()