const user = require("../models/user.model")
const cloudinary = require("cloudinary").v2;
const bcrypt = require('bcrypt')
const task = require("../models/task.model")
const mongoose = require("mongoose")

class userManagementController {
    async viewUsersPage(req, res) {

        try {
            const currentUserId = new mongoose.Types.ObjectId(req.user.userID);
            let query = {
                isDeleted: false,
                _id: { $ne: currentUserId }

            };
            console.log(query);
            if (req.user.role === "manager") {
                query.managerId = req.user.userID;
            }

            const totalTask = await user.aggregate([
                {
                    $match: query
                },
                {
                    $lookup: {
                        from: "tasks",
                        localField: "_id",
                        foreignField: "assignedTo",
                        as: "userTasks"
                    }
                },
                {
                    $addFields: {
                        taskTotal: { $size: "$userTasks" },
                        taskSubmitted: {
                            $size: {
                                $filter: {
                                    input: "$userTasks",
                                    as: "test",
                                    cond: { $in: ["$$test.status", ["Submitted", "Completed"]] }
                                }
                            }
                        }
                    }
                },
                {
                    $project: {
                        userTasks: 0,
                        password: 0
                    }
                }
            ])


            console.log(totalTask);

            const findUsers = await user.find(query);


            const managers = await user.find({ role: "manager" });


            return res.render("admin/users", {
                title: "Users view",
                users: totalTask,
                managers,
                data: req.user,
                error: findUsers.length === 0 ? "There are no users" : ""

            });
        } catch (error) {
            console.log(error);
            return res.redirect("/dashboard");
        }

    }


    async userFormPage(req, res) {
        try {
            const managers = await user.find({ role: "manager", isDeleted: false, status: true });

            return res.render("admin/createUser", {
                title: "User form page",
                data: req.user,
                managers,
                error: ""
            })
        } catch (error) {
            console.log(error);
            return res.redirect("/users");
        }
    }

    async editUserPage(req, res) {
        try {
            const editUser = await user.findById(req.params.id);
            const managers = await user.find({ role: "manager", isDeleted: false, status: true });
            return res.render("admin/editUser", {
                title: "Edit User",
                data: req.user,
                managers,
                editUser,
                error: ""
            });
        } catch (error) {
            console.log(error);
            return res.redirect("/users");
        }

    }

    async updateUser(req, res) {
        const id = req.params.id
        try {
            const { name, email, mobile, role, managerId } = req.body
            

            const findUserByEmail = await user.findOne({ email, _id: { $ne: id } });
            if (findUserByEmail) {
                if (req.file) {
                    await cloudinary.uploader.destroy(req.file.filename);
                }
                console.log("Email is already taken by another user");
                return res.redirect(`/users/edit/${id}`);
            }

            const findUserByMobile = await user.findOne({ mobile, _id: { $ne: id } });
            if (findUserByMobile) {
                if (req.file) {
                    await cloudinary.uploader.destroy(req.file.filename);
                }
                console.log("Mobile number is already taken by another user");
                return res.redirect(`/users/edit/${id}`);
            }


            let manage



            if (managerId === "null" || !managerId || role !== "user") {
                manage = null;
            } else {
                manage = managerId;
            }

            const findUser = await user.findById(id)
            const avatarId = findUser ? findUser.avatarId : null
            // const salt = await bcrypt.genSalt(10);
            // const hasedPW = await bcrypt.hash(password, salt);
            const updateData = {
                name,
                email,
                mobile,
                role,
                managerId: manage

            };
            if (req.file) {

                updateData.avatar = req.file.path
                updateData.avatarId = req.file.filename
            }



            await user.findByIdAndUpdate(id, updateData, { new: true })

            if (req.file && avatarId) {
                console.log("deleted");

                await cloudinary.uploader.destroy(avatarId);

            }

            return res.redirect("/users");

        } catch (error) {
            if (req.file) {
                await cloudinary.uploader.destroy(req.file.filename);
            }
            console.log(error);
            return res.redirect(`/users/edit/${id}`)

        }
    }


    async createUser(req, res) {

        try {
            const { name, email, mobile, password, role, managerId } = req.body
            console.log(req.body);
            if (!name || !email || !mobile || !password) {
                if (req.file) {
                    await cloudinary.uploader.destroy(req.file.filename);
                }
                console.log("All fields are required");
                return res.redirect("/users/create");
            }
            let manage;
            if (managerId === "null" || !managerId || role !== "user") {
                manage = null;
            } else {
                manage = managerId;
            }

            console.log("manager:  ", managerId);


            const findUserByEmail = await user.findOne({ email })
            const findUserByMobile = await user.findOne({ mobile })

            if (findUserByEmail) {
                if (req.file) {
                    await cloudinary.uploader.destroy(req.file.filename);
                }
                console.log("The user already exist");
                return res.redirect("/users/create")

            }
            if (findUserByMobile) {
                if (req.file) {
                    await cloudinary.uploader.destroy(req.file.filename);
                }
                console.log("One user is already exist with the same number, if you want to change his/her role, please go to edit section.");

                return res.redirect("/users/create")

            }


            const salt = await bcrypt.genSalt(10)
            const hasedPW = await bcrypt.hash(password, salt)

            const userData = new user({
                name, email, mobile, password: hasedPW, role, managerId: manage
            })

            if (req.file) {

                userData.avatar = req.file.path
                userData.avatarId = req.file.filename
            }




            const savedUser = await userData.save()

            if (!savedUser) {
                if (req.file) {
                    await cloudinary.uploader.destroy(req.file.filename);
                }
                console.log("Something went wrong, hold on.");
                return res.redirect("/users/create")

            }

            return res.redirect("/users")
        } catch (error) {
            if (req.file) {
                await cloudinary.uploader.destroy(req.file.filename);
            }
            console.log(error);

            return res.redirect("/users/create")

        }


    }

    async status(req, res) {
        try {

            const id = req.params.id

            console.log(id);
            const findUser = await user.findById(id)

            if (!findUser) {
                console.log("There is no user");
                return res.redirect("/users")


            }
            let statusUpdate

            if (findUser.status === true) {
                statusUpdate = await user.findByIdAndUpdate(id, { status: false }, { new: true })

            } else {
                statusUpdate = await user.findByIdAndUpdate(id, { status: true }, { new: true })

            }

            if (statusUpdate) {
                console.log("Updated successfully");
                return res.redirect("/users")
            }
        } catch (error) {
            console.log(error);
            return res.redirect("/users")

        }
    }


    async softDelete(req, res) {
        try {

            const id = req.params.id

            console.log(id);
            const findUser = await user.findById(id)

            if (!findUser) {
                console.log("There is no user");
                return res.redirect("/users")


            }
            let softDelete

            if (findUser.isDeleted === false) {
                softDelete = await user.findByIdAndUpdate(id, { isDeleted: true }, { new: true })

            } else {
                softDelete = await user.findByIdAndUpdate(id, { isDeleted: false }, { new: true })

            }

            if (softDelete) {
                console.log("Updated successfully");
                return res.redirect("/users")
            }
        } catch (error) {
            console.log(error);
            return res.redirect("/users")

        }
    }

}


module.exports = new userManagementController()