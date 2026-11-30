const user = require("../models/user.model")
const task = require("../models/task.model")
const mongoose = require("mongoose")
const cloudinary = require("cloudinary").v2;
const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')
class userController {
    async registerPage(req, res) {
        try {
            return res.render("user/register", {
                title: "Register page"
            })
        } catch (error) {
            console.log(error);
            return res.redirect("/")

        }
    }


    async register(req, res) {
        try {
            const { name, email, mobile, password, confirmPassword } = req.body;

            if (!name || !email || !mobile || !password || !confirmPassword) {
                if (req.file) {
                    const avatarId = req.file.filename;
                    await cloudinary.uploader.destroy(avatarId);
                }
                return res.redirect('/register');
            }

            if (password !== confirmPassword) {
                if (req.file) {
                    const avatarId = req.file.filename;
                    await cloudinary.uploader.destroy(avatarId);
                }
                return res.redirect('/register');
            }

            const existingUser = await user.findOne({ email });
            if (existingUser) {
                if (req.file) {
                    const avatarId = req.file.filename;
                    await cloudinary.uploader.destroy(avatarId);
                }
                return res.redirect('/register');
            }

            const existingMobile = await user.findOne({ mobile });
            if (existingMobile) {
                if (req.file) {
                    const avatarId = req.file.filename;
                    await cloudinary.uploader.destroy(avatarId);
                }
                return res.redirect('/register');
            }

            const salt = await bcrypt.genSalt(10);
            const hasedPW = await bcrypt.hash(password, salt);

            const userData = new user({
                name,
                email,
                mobile,
                password: hasedPW
            });

            if (req.file) {
                userData.avatar = req.file.path;
                userData.avatarId = req.file.filename;
            }

            await userData.save();

            return res.redirect('/login');

        } catch (error) {
            console.log(error);
            if (req.file) {
                const avatarId = req.file.filename;
                await cloudinary.uploader.destroy(avatarId);
            }
            return res.redirect('/register');
        }
    }

    async loginPage(req, res) {
        try {

            return res.render('user/login', {
                title: "User login page",
                error: ""
            })

        } catch (error) {
            return res.redirect("/register")
        }
    }

    async login(req, res) {
        try {

            const { email, password } = req.body;


            if (!email || !password) {
                console.log("All input is required");
                return res.redirect("/login");
            }
            const userData = await user.findOne({ email });




            if (!userData) {
                console.log('User is not found');
                return res.render('user/login', {
                    title: "User login page",
                    error: "Invalid email id."
                })
            }
            const isMtached = await bcrypt.compare(password, userData.password)

            if (!isMtached) {
                console.log("Wrong password");
                return res.render('user/login', {
                    title: "User login page",
                    error: "Incorrect password."
                })
            }

            if (userData.status === "false" || userData.status === false) {
                console.log("The user is not active");
                return res.render('user/login', {
                    title: "User login page",
                    error: "Sorry, your account has been deactivated, contact support team."
                })

            }



            if (userData && isMtached) {
                const token = await jwt.sign(
                    { userID: userData._id, name: userData.name, email: userData.email, role: userData.role },
                    process.env.JWTSECRETKEYUSER,
                    {
                        expiresIn: "5h",
                    },
                );
                if (token) {
                    res.cookie("token", token);





                    await userData.save();
                    return res.redirect("/dashboard");
                } else {
                    console.log("token may not be valid");
                    return res.redirect("/login");
                }


            }

        } catch (error) {
            console.log(error);
            ;
            return res.redirect("/login");
        }
    }


    async dashboard(req, res) {
    try {
        const id = req.user.userID;
        const userObjId = new mongoose.Types.ObjectId(id);
        const findUser = await user.findById(id).populate("managerId", "name email");;

        if (!findUser) {
            res.clearCookie("token");
            return res.redirect("/login");
        }

        let totalUsers = 0;
        let teamMembers = [];
        let taskFilter = {};
        let teamTaskFilter = {};

        if (findUser.role === "admin") {
            totalUsers = await user.countDocuments({ isDeleted: false });
            taskFilter = {};
        } else if (findUser.role === "manager") {
            teamMembers = await user.find({
                isDeleted: false,
                role: "user",
                managerId: userObjId
            }).select("-password");

            const teamIds = teamMembers.map(member => member._id);

            taskFilter = {
                $or: [
                    { assignedBy: userObjId },
                    { assignedTo: { $in: teamIds } }
                ]
            };
            teamTaskFilter = { assignedTo: { $in: teamIds } };
        } else {
            taskFilter = { assignedTo: userObjId };
        }

        const now = new Date();

        const [
            totalTasks,
            completedTasks,
            pendingTasks,
            teamTasks,
            overdueTasks,
            tasks
        ] = await Promise.all([
            task.countDocuments(taskFilter),
            task.countDocuments({ ...taskFilter, status: "Completed" }),
            task.countDocuments({ ...taskFilter, status: { $in: ["Pending", "In Progress"] } }),
            findUser.role === "manager" ? task.countDocuments(teamTaskFilter) : Promise.resolve(0),
            task.countDocuments({
                ...taskFilter,
                dueDate: { $lt: now },
                status: { $ne: "Completed" }
            }),
            findUser.role === "admin"
                ? Promise.resolve([])
                : task.aggregate([
                    { $match: taskFilter },
                    {
                        $lookup: {
                            from: "users",
                            localField: "assignedTo",
                            foreignField: "_id",
                            pipeline: [{ $project: { name: 1 } }],
                            as: "assignedTo"
                        }
                    },
                    { $unwind: { path: "$assignedTo", preserveNullAndEmptyArrays: true } },
                    {
                        $lookup: {
                            from: "users",
                            localField: "assignedBy",
                            foreignField: "_id",
                            pipeline: [{ $project: { name: 1 } }],
                            as: "assignedBy"
                        }
                    },
                    { $unwind: { path: "$assignedBy", preserveNullAndEmptyArrays: true } },
                    { $sort: { createdAt: -1 } },
                    ...(findUser.role === "manager" ? [{ $limit: 5 }] : [])
                ])
        ]);

        const stats = {
            totalUsers,
            totalTasks,
            completedTasks,
            pendingTasks,
            teamTasks,
            overdueTasks
        };

        return res.render("user/dashboard", {
            title: "User dashboard",
            data: findUser,
            stats,
            teamMembers,
            tasks
        });
    } catch (error) {
        console.log(error);
        return res.redirect("/login");
    }
}
    async logout(req, res) {
        try {
            res.clearCookie("token");
            return res.redirect("/login");
        } catch (error) {
            console.log(error);
        }
    }

    async editProfilePage(req, res) {
        try {
            if (req.user) {
                const id = req.user.userID
                const findUser = await user.findById(id)


                return res.render('user/editProfile', {
                    title: "User edit profile",
                    error: "",
                    data: findUser
                })
            }


        } catch (error) {
            console.log(error);
            return res.redirect('/dashboard')

        }
    }

    async editProfile(req, res) {
        try {
            const { name, email, mobile } = req.body
            const id = req.user.userID
            if (!name || !email || !mobile) {
                if (req.file) {
                    await cloudinary.uploader.destroy(req.file.filename);
                }
                console.log("All fields are required");
                return res.redirect("/profile/edit");
            }
            const findUserByMobile = await user.findOne({ mobile, _id: { $ne: id } });
            if (findUserByMobile) {
                if (req.file) {
                    const avatarId = req.file.filename
                    await cloudinary.uploader.destroy(avatarId);

                }
                console.log("Mobile number is already taken by another user");
                return res.redirect(`/profile/edit`);
            }
            const findUserByEmail = await user.findOne({ email, _id: { $ne: id } });
            if (findUserByEmail) {
                if (req.file) {
                    const avatarId = req.file.filename
                    await cloudinary.uploader.destroy(avatarId);

                }
                console.log("Email is already taken by another user");
                return res.redirect(`/profile/edit`);
            }
            const findUser = await user.findById(id)
            const oldavatarId = findUser ? findUser.avatarId : null


            const updateProfile = {
                name, email, mobile
            }

            if (req.file) {

                updateProfile.avatar = req.file.path
                updateProfile.avatarId = req.file.filename
            }

            await user.findByIdAndUpdate(
                id,
                updateProfile,
                { new: true }
            )

            if (req.file && oldavatarId) {
                console.log("deleted");

                await cloudinary.uploader.destroy(oldavatarId);

            }

            return res.redirect("/dashboard")

        } catch (error) {
            console.log(error);
            if (req.file) {
                const avatarId = req.file.filename
                await cloudinary.uploader.destroy(avatarId);

            }
            return res.redirect('/profile/edit')
        }
    }

    async changePasswordPage(req, res) {
        try {
            return res.render('user/changePassword', {
                title: "changePassword page",
                error: ""
            })
        } catch (error) {
            console.log(error);

            return res.redirect('/profile/edit')
        }
    }

    async changePassword(req, res) {
        try {
            const { currentPassword, newPassword, confirmPassword } = req.body
            if (!currentPassword || !newPassword || !confirmPassword) {
                return res.redirect('/profile/change-password')
            }

            const id = req.user.userI
            const findUser = await user.findById(id)

            if (!findUser) {
                console.log("Something went wrong");
                return res.redirect('/profile/changePassword')
            }
            const isMtached = await bcrypt.compare(currentPassword, findUser.password)
            if (!isMtached) {
                console.log("Your current password is wrong");
                return res.redirect("/profile/changePassword")

            }



            if (newPassword !== confirmPassword) {
                console.log(`Your password doesnt match`);
                return res.redirect("/profile/changePassword")
            }

            if (newPassword === confirmPassword) {
                const samePW = await bcrypt.compare(newPassword, findUser.password)
                if (samePW) {
                    console.log(`Your password cannot be the old password`);
                    return res.redirect("/profile/changePassword")
                }
            }





            const hasedPW = await bcrypt.hash(newPassword, 10)

            await user.findByIdAndUpdate(id, { password: hasedPW }, { new: true })
            console.log("Update successful");
            res.clearCookie("token");
            return res.redirect("/login")

        } catch (error) {
            console.log(error);
            return res.redirect("/profile/changePassword")

        }
    }


}


module.exports = new userController()