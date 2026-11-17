const user = require("../models/user.model")
const login = require("../models/loginHistory.model")
const bcrypt = require('bcrypt')

const jwt = require('jsonwebtoken')
const cloudinary = require("cloudinary").v2;


class managerController {
    async managerCheckAuth(req, res, next) {
        try {
            if (req.manager) {
                next();
            } else {
                console.log("The problem is here manager");

                res.redirect("/login");
            }
        } catch (error) {
            console.log(error);

        }
    }
    async managerLogin(req, res) {
        try {

            const { email, password } = req.body;


            if (!email || !password) {
                console.log("All input is required");
                return res.redirect("/login");
            }
            const findManager = await user.findOne({ email });

            if (!findManager) {
                console.log('Manager is not found');

                return res.redirect("/login")
            }
            if (findManager.role !== "manager") {
                console.log('Youre not manager');

                return res.redirect('/login')
            }
            const isMtached = await bcrypt.compare(password, findManager.password)


            if (!isMtached) {
                console.log("Wrong password");
                return res.render('user/login', {
                    title: "User login page",
                    error: "Incorrect password."
                })
            }

            if (findManager.isActive === "false" || findManager.isActive === false) {
                console.log("The user is not active");
                return res.render('user/login', {
                    title: "User login page",
                    error: "Sorry, your account has been deactivated, contact support team."
                })

            }


            if (findManager && isMtached) {
                const token = await jwt.sign(
                    { userID: findManager._id, name: findManager.name, email: findManager.email, role: findManager.role },
                    process.env.JWTSECRETKEYMANAGER,
                    {
                        expiresIn: "1h",
                    },
                );
                if (token) {
                    res.cookie("managertoken", token);
                    const now = new Date();

                    await login.findOneAndUpdate(
                        { userid: findManager._id },
                        { loginAt: now, logoutAt: null },
                        { upsert: true, new: true }
                    );

                    findManager.loginCount += 1;
                    findManager.lastLoginAt = now;
                    await findManager.save();

                    return res.redirect("/manager/dashboard");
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


    async managerDashboard(req, res) {
        try {
            const id = req.manager.userID
            const managerData = await user.findById(id)
            const loginData = await login.findOne({ userid: managerData._id });

            res.render("manager/dashboard", {
                title: "Manager dashboard",
                user: managerData,
                loginData
            });
        } catch (error) {
            console.log(error);
        }
    }


    async editProfilePage(req, res) {
        try {
            const id = req.manager.userID
            const findUser = await user.findById(id)


            return res.render('manager/editProfile', {
                title: "Manager edit profile",
                error: "",
                user: findUser
            })

        } catch (error) {
            console.log(error);
            return res.redirect('/manager/dashboard')

        }
    }

    async editProfile(req, res) {
        try {
            const { name, email, mobile } = req.body
            const id = req.manager.userID
            if (!name || !email || !mobile) {
                if (req.file) {
                    await cloudinary.uploader.destroy(req.file.filename);
                }
                console.log("All fields are required");
                return res.redirect("/manager/profile/edit");
            }

            const findUserByMobile = await user.findOne({ mobile, _id: { $ne: id } });
            if (findUserByMobile) {
                if (req.file) {
                    const profileImageID = req.file.filename
                    await cloudinary.uploader.destroy(profileImageID);

                }
                console.log("Mobile number is already taken by another user");
                return res.redirect(`/manager/profile/edit/`);
            }

            const findUser = await user.findById(id)
            const oldImageID = findUser ? findUser.profileImageId : null

            const updateProfile = {
                name, email, mobile
            }

            if (req.file) {

                updateProfile.profilePicture = req.file.path
                updateProfile.profileImageId = req.file.filename
            }
            await user.findByIdAndUpdate(
                id,
                updateProfile,
                { new: true }
            )

            if (req.file && oldImageID) {
                console.log("deleted");

                await cloudinary.uploader.destroy(oldImageID);

            }

            return res.redirect("/manager/dashboard")

        } catch (error) {
            console.log(error);
            if (req.file) {
                const profileImageID = req.file.filename
                await cloudinary.uploader.destroy(profileImageID);

            }
            return res.redirect('/manager/profile/edit')
        }
    }

    async changePasswordPage(req, res) {
        try {
            return res.render('manager/changePassword', {
                title: "Manager changePassword page",
                error: ""
            })
        } catch (error) {
            console.log(error);

            return res.redirect('/manager/dashboard')
        }
    }

    async changePassword(req, res) {
        try {
            const { oldPassword, newPassword, confirmPassword } = req.body
            if (!oldPassword || !newPassword || !confirmPassword) {
                return res.redirect('/manager/profile/change-password')
            }

            const id = req.manager.userID
            const findUser = await user.findById(id)

            if (!findUser) {
                console.log("Something went wrong");
                return res.redirect('/manager/profile/change-password')
            }
            const isMtached = await bcrypt.compare(oldPassword, findUser.password)
            if (!isMtached) {
                console.log("Your old password is wrong");
                return res.redirect("/manager/profile/change-password")

            }



            if (newPassword !== confirmPassword) {
                console.log(`Your password doesnt match`);
                return res.redirect("/manager/profile/change-password")
            }

            if (newPassword === confirmPassword) {
                const samePW = await bcrypt.compare(newPassword, findUser.password)
                if (samePW) {
                    console.log(`Your password cannot be the old password`);
                    return res.redirect("/manager/profile/change-password")
                }
            }





            const hasedPW = await bcrypt.hash(newPassword, 10)

            await user.findByIdAndUpdate(id, { password: hasedPW }, { new: true })
            console.log("Manager pw Update successful");
            res.clearCookie("managertoken");
            return res.redirect("/login")

        } catch (error) {
            console.log(error);
            return res.redirect("/manager/profile/change-password")

        }



    }
    async viewUsersPage(req, res) {
        try {

            const users = await user.find({ _id: { $ne: req.manager.userID }, role: { $ne: "admin" } }).select("-password")
            if (users.length === 0) {
                return res.render("manager/manageUser", {
                    title: "Manager view user",
                    error: "There is no user"
                })
            }

            return res.render("manager/viewUser", {
                title: "Manager view user",
                users: users,
                error: ""
            })

        } catch (error) {
            console.log(error);
            return res.redirect("/manager/dashboard")
        }
    }


    async getSingleUser(req, res) {
        try {
            const id = req.params.id
            const findUser = await user.findById(id)

            console.log(findUser);
            if (!findUser) {
                console.log("There is no user");

                return res.redirect("/manager/users")
            }

            return res.render("manager/singleUser", {
                title: "View user page",
                targetUser: findUser
            })

        } catch (error) {
            console.log(error);
            return res.redirect("/manager/users")
        }
    }


    async logout(req, res) {
        try {
            res.clearCookie("managertoken");
            return res.redirect("/login");
        } catch (error) {
            console.log(error);
        }
    }
}

module.exports = new managerController()
