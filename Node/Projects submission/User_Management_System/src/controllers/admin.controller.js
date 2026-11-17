const user = require("../models/user.model")
const login = require("../models/loginHistory.model")
const bcrypt = require('bcrypt')

const jwt = require('jsonwebtoken')
const cloudinary = require("cloudinary").v2;

class adminController {
    async AdminCheckAuth(req, res, next) {
        try {
            if (req.admin) {
                next();
            } else {
                console.log("The problem is here");

                res.redirect("/login");
            }
        } catch (error) {
            console.log(error);

        }
    }
    async adminLogin(req, res) {
        try {

            const { email, password } = req.body;


            if (!email || !password) {
                console.log("All input is required");
                return res.redirect("/login");
            }
            const findAdmin = await user.findOne({ email });

            if (!findAdmin) {
                console.log('Admin is not found');

                return res.redirect("/login")
            }
            if (findAdmin.role !== "admin") {
                console.log('Youre not admin');

                return res.redirect('/login')
            }
            const isMtached = await bcrypt.compare(password, findAdmin.password)


            if (!isMtached) {
                console.log("Wrong password");
                return res.render('user/login', {
                    title: "User login page",
                    error: "Incorrect password."
                })
            }

            if (findAdmin.isActive === "false" || findAdmin.isActive === false) {
                console.log("The user is not active");
                return res.render('user/login', {
                    title: "User login page",
                    error: "Sorry, your account has been deactivated, contact support team."
                })

            }


            if (findAdmin && isMtached) {
                const token = await jwt.sign(
                    { userID: findAdmin._id, name: findAdmin.name, email: findAdmin.email, role: findAdmin.role },
                    process.env.JWTSECRETKEYADMIN,
                    {
                        expiresIn: "2h",
                    },
                );
                if (token) {
                    res.cookie("admintoken", token);
                    const now = new Date();

                    await login.findOneAndUpdate(
                        { userid: findAdmin._id },
                        { loginAt: now, logoutAt: null },
                        { upsert: true, new: true }
                    );

                    findAdmin.loginCount += 1;
                    findAdmin.lastLoginAt = now;
                    await findAdmin.save();

                    return res.redirect("/admin/dashboard");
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
    async adminDashboard(req, res) {
        try {
            const id = req.admin.userID
            const adminData = await user.findById(id)
            const loginData = await login.findOne({ userid: adminData._id });

            res.render("admin/dashboard", {
                title: "Admin dashboard",
                user: adminData,
                loginData
            });
        } catch (error) {
            console.log(error);
        }
    }


    async manageUsersPage(req, res) {
        try {

            const users = await user.find({ _id: { $ne: req.admin.userID } })
            if (!users) {
                return res.render("admin/manageUser", {
                    title: "Admin manage user",
                    error: "There is no user"
                })
            }

            return res.render("admin/manageUser", {
                title: "Admin manage user",
                users: users
            })

        } catch (error) {
            console.log(error);
            return res.redirect("/admin/dashboard")
        }
    }

    async logout(req, res) {
        try {
            res.clearCookie("admintoken");
            return res.redirect("/login");
        } catch (error) {
            console.log(error);
        }
    }

    async editProfilePage(req, res) {
        try {
            const id = req.admin.userID
            const findUser = await user.findById(id)


            return res.render('admin/editProfile', {
                title: "Admin edit profile",
                error: "",
                user: findUser
            })

        } catch (error) {
            console.log(error);
            return res.redirect('/admin/dashboard')

        }
    }


    async editProfile(req, res) {
        try {
            const { name, email, mobile } = req.body
            const id = req.admin.userID
            if (!name || !email || !mobile) {
                if (req.file) {
                    await cloudinary.uploader.destroy(req.file.filename);
                }
                console.log("All fields are required");
                return res.redirect("/admin/profile/edit");
            }
            const findUserByMobile = await user.findOne({ mobile, _id: { $ne: id } });
            if (findUserByMobile) {
                if (req.file) {
                    const profileImageID = req.file.filename
                    await cloudinary.uploader.destroy(profileImageID);

                }
                console.log("Mobile number is already taken by another user");
                return res.redirect(`/admin/profile/edit/`);
            }

            const findUser = await user.findById(id)
            const oldImageID = findUser ? findUser.profileImageId : null

            const updateProfile = {
                name, email, mobile
            }
            if (req.file) {
                console.log(req.file);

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
            return res.redirect("/admin/dashboard")

        } catch (error) {
            console.log(error);
            if (req.file) {
                const profileImageID = req.file.filename
                await cloudinary.uploader.destroy(profileImageID);

            }
            return res.redirect('/admin/profile/edit')
        }
    }

    async changePasswordPage(req, res) {
        try {
            return res.render('admin/changePassword', {
                title: "Admin changePassword page",
                
            })
        } catch (error) {
            console.log(error);

            return res.redirect('/admin/dashboard')
        }
    }

    async changePassword(req, res) {
        try {
            const { oldPassword, newPassword, confirmPassword } = req.body
            if (!oldPassword || !newPassword || !confirmPassword) {
                return res.redirect('/admin/profile/change-password')
            }

            const id = req.admin.userID
            const findUser = await user.findById(id)

            if (!findUser) {
                console.log("Something went wrong");
                return res.redirect('/admin/profile/change-password')
            }
            const isMtached = await bcrypt.compare(oldPassword, findUser.password)
            if (!isMtached) {
                console.log("Your old password is wrong");
                return res.redirect("/admin/profile/change-password")

            }



            if (newPassword !== confirmPassword) {
                console.log(`Your password doesnt match`);
                return res.redirect("/admin/profile/change-password")
            }

            if (newPassword === confirmPassword) {
                const samePW = await bcrypt.compare(newPassword, findUser.password)
                if (samePW) {
                    console.log(`Your password cannot be the old password`);
                    return res.redirect("/admin/profile/change-password")
                }
            }





            const hasedPW = await bcrypt.hash(newPassword, 10)

            await user.findByIdAndUpdate(id, { password: hasedPW }, { new: true })
            console.log("Admin pw Update successful");
            res.clearCookie("admintoken");
            return res.redirect("/login")

        } catch (error) {
            console.log(error);
            return res.redirect("/admin/profile/change-password")

        }
    }


    async createUserPage(req, res) {
        try {
            return res.render("admin/createUser", {
                title: "Create user page",
                error: ""
            })

        } catch (error) {
            console.log(error);
            return res.redirect('/admin/dashboard')

        }
    }

    async createUser(req, res) {

        try {
            const { name, email, mobile, password, role, isActive } = req.body
            console.log(req.body);
            if (!name || !email || !mobile || !password) {
                if (req.file) {
                    await cloudinary.uploader.destroy(req.file.filename);
                }
                console.log("All fields are required");
                return res.redirect("/admin/users/create");
            }
            const status = isActive === true || isActive === "true"

            console.log(status);

            const findUserByEmail = await user.findOne({ email })
            const findUserByMobile = await user.findOne({ mobile })

            if (findUserByEmail) {
                if (req.file) {
                    await cloudinary.uploader.destroy(req.file.filename);
                }
                console.log("The user already exist");
                return res.redirect("/admin/users/create")

            }
            if (findUserByMobile) {
                if (req.file) {
                    await cloudinary.uploader.destroy(req.file.filename);
                }
                console.log("One user is already exist with the same number, if you want to change his/her role, please go to edit section.");

                return res.redirect("/admin/users/create")

            }


            const salt = await bcrypt.genSalt(10)
            const hasedPW = await bcrypt.hash(password, salt)

            const userData = new user({
                name, email, mobile, password: hasedPW, role, isActive: status
            })

            if (req.file) {

                userData.profilePicture = req.file.path
                userData.profileImageId = req.file.filename
            }

            if (!status) {
                console.log("User is creating in inactive state");

            }


            const savedUser = await userData.save()

            if (!savedUser) {
                if (req.file) {
                    await cloudinary.uploader.destroy(req.file.filename);
                }
                console.log("Something went wrong, hold on.");
                return res.redirect("/admin/users/create")

            }

            return res.redirect("/admin/dashboard")
        } catch (error) {
            if (req.file) {
                await cloudinary.uploader.destroy(req.file.filename);
            }
            console.log(error);

            return res.redirect("/admin/users/create")

        }


    }

    async editUserPage(req, res) {
        try {
            const id = req.params.id


            const findUser = await user.findById(id)

            if (!findUser) {
                console.log("There is no user");
                return res.redirect("/admin/users")

            }


            return res.render("admin/editUser", {
                title: "User edit page",
                error: "",
                editUser: findUser
            })


        } catch (error) {
            console.log(error);

            return res.redirect("/admin/users")
        }
    }

    async updateUser(req, res) {
        const id = req.params.id
        try {
            const { name, email, mobile, role, isActive } = req.body
            console.log(role);
            
            const findUserByEmail = await user.findOne({ email, _id: { $ne: id } });
            if (findUserByEmail) {
                if (req.file) {
                    await cloudinary.uploader.destroy(req.file.filename);
                }
                console.log("Email is already taken by another user");
                return res.redirect(`/admin/users/edit/${id}`);
            }

            const findUserByMobile = await user.findOne({ mobile, _id: { $ne: id } });
            if (findUserByMobile) {
                if (req.file) {
                    await cloudinary.uploader.destroy(req.file.filename);
                }
                console.log("Mobile number is already taken by another user");
                return res.redirect(`/admin/users/edit/${id}`);
            }


            const status = isActive === true || isActive === "true"

            const findUser = await user.findById(id)
            const oldImageID = findUser ? findUser.profileImageId : null

            const updateData = {
                name,
                email,
                mobile,
                role,
                isActive: status
            };
            if (req.file) {

                updateData.profilePicture = req.file.path
                updateData.profileImageId = req.file.filename
            }



            await user.findByIdAndUpdate(id, updateData, { new: true })

            if (req.file && oldImageID) {
                console.log("deleted");

                await cloudinary.uploader.destroy(oldImageID);

            }

            return res.redirect("/admin/users");

        } catch (error) {
            if (req.file) {
                await cloudinary.uploader.destroy(req.file.filename);
            }
            console.log(error);
            return res.redirect(`/admin/users/edit/${id}`)

        }
    }

    async toggleStatus(req, res) {
        try {
            const id = req.params.id
            const findUser = await user.findById(id)
            if (!findUser) {
                console.log("The user doesnot exist");

                return res.redirect("/admin/users");
            }


            if (findUser.isActive === false) {
                await user.findByIdAndUpdate(id, { isActive: true }, { new: true })
            } else {
                await user.findByIdAndUpdate(id, { isActive: false }, { new: true })

            }

            return res.redirect("/admin/users")
        } catch (error) {
            console.log(error);
            return res.redirect(`/admin/users`)
        }
    }


    async deleteUser(req, res) {
        try {
            const id = req.params.id
            const findUser = await user.findById(id)
            const oldProfileId = findUser.profileImageId
            if (!findUser) {
                console.log("The user doesnot exist");

                return res.redirect("/admin/users");
            }

            if (id === req.admin.userID) {
                console.log("Admin cannot delete their own account");
                return res.redirect("/admin/users");
            }


            const deleted = await user.findByIdAndDelete(id)


            if (deleted && oldProfileId) {
                await cloudinary.uploader.destroy(oldProfileId)
            }

            console.log("Successfully deleted");
            return res.redirect("/admin/users");

        } catch (error) {
            console.log(error);
            return res.redirect(`/admin/users`)
        }
    }


}



module.exports = new adminController()