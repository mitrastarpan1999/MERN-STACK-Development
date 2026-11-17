const user = require('../models/user.model')
const login = require("../models/loginHistory.model")
const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')
const adminController = require('../controllers/admin.controller')
const managerController = require("../controllers/manager.controller")
const cloudinary = require("cloudinary").v2;
class userController {
    async CheckAuth(req, res, next) {
        try {
            if (req.user) {
                next();
            } else {

                console.log("The problem is here???");

                res.redirect("/login");
            }
        } catch (error) {
            console.log(error);

        }
    }
    async registerPage(req, res) {
        try {
            return res.render('user/register', {
                title: "Register page",
                error: ""
            })

        } catch (error) {
            console.log(error);

        }


    }

    async register(req, res) {
        try {
            const { name, email, mobile, password, confirmPassword } = req.body;

            if (!name || !email || !mobile || !password || !confirmPassword) {
                if (req.file) {
                    const profileImageID = req.file.filename;
                    await cloudinary.uploader.destroy(profileImageID);
                }
                return res.redirect('/register');
            }

            if (password !== confirmPassword) {
                if (req.file) {
                    const profileImageID = req.file.filename;
                    await cloudinary.uploader.destroy(profileImageID);
                }
                return res.redirect('/register');
            }

            const existingUser = await user.findOne({ email });
            if (existingUser) {
                if (req.file) {
                    const profileImageID = req.file.filename;
                    await cloudinary.uploader.destroy(profileImageID);
                }
                return res.redirect('/register');
            }

            const existingMobile = await user.findOne({ mobile });
            if (existingMobile) {
                if (req.file) {
                    const profileImageID = req.file.filename;
                    await cloudinary.uploader.destroy(profileImageID);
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
                userData.profilePicture = req.file.path;
                userData.profileImageId = req.file.filename;
            }

            await userData.save();

            return res.redirect('/login');

        } catch (error) {
            console.log(error);
            if (req.file) {
                const profileImageID = req.file.filename;
                await cloudinary.uploader.destroy(profileImageID);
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

            console.log(userData);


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

            if (userData.isActive === "false" || userData.isActive === false) {
                console.log("The user is not active");
                return res.render('user/login', {
                    title: "User login page",
                    error: "Sorry, your account has been deactivated, contact support team."
                })

            }

            if (userData.role === "admin") {
                return adminController.adminLogin(req, res)
            }

            if (userData.role === "manager") {
                return managerController.managerLogin(req, res)
            }


            if (userData && isMtached) {
                const token = await jwt.sign(
                    { userID: userData._id, name: userData.name, email: userData.email, role: userData.role },
                    process.env.JWTSECRETKEYUSER,
                    {
                        expiresIn: "30m",
                    },
                );
                if (token) {
                    res.cookie("token", token);
                    const now = new Date();

                    await login.findOneAndUpdate(
                        { userid: userData._id },
                        { loginAt: now, logoutAt: null },
                        { upsert: true, new: true }
                    );

                    userData.loginCount += 1;
                    userData.lastLoginAt = now;
                    await userData.save();
                    return res.redirect("/user/dashboard");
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
            const id = req.user.userID
            const userData = await user.findById(id)
            const loginData = await login.findOne({ userid: userData._id });

            res.render("user/dashboard", {
                title: "User dashboard",
                user: userData,
                loginData
            });
        } catch (error) {
            console.log(error);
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

    async changePasswordPage(req, res) {
        try {
            return res.render('user/changePassword', {
                title: "changePassword page",
                error: ""
            })
        } catch (error) {
            console.log(error);

            return res.redirect('/user/dashboard')
        }
    }

    async changePassword(req, res) {
        try {
            const { oldPassword, newPassword, confirmPassword } = req.body
            if (!oldPassword || !newPassword || !confirmPassword) {
                return res.redirect('/profile/change-password')
            }

            const id = req.user.userID
            const findUser = await user.findById(id)

            if (!findUser) {
                console.log("Something went wrong");
                return res.redirect('/profile/change-password')
            }
            const isMtached = await bcrypt.compare(oldPassword, findUser.password)
            if (!isMtached) {
                console.log("Your old password is wrong");
                return res.redirect("/profile/change-password")

            }



            if (newPassword !== confirmPassword) {
                console.log(`Your password doesnt match`);
                return res.redirect("/profile/change-password")
            }

            if (newPassword === confirmPassword) {
                const samePW = await bcrypt.compare(newPassword, findUser.password)
                if (samePW) {
                    console.log(`Your password cannot be the old password`);
                    return res.redirect("/profile/change-password")
                }
            }





            const hasedPW = await bcrypt.hash(newPassword, 10)

            await user.findByIdAndUpdate(id, { password: hasedPW }, { new: true })
            console.log("Update successful");
            res.clearCookie("token");
            return res.redirect("/login")

        } catch (error) {
            console.log(error);
            return res.redirect("/profile/change-password")

        }
    }


    async editProfilePage(req, res) {
        try {
            const id = req.user.userID
            const findUser = await user.findById(id)

            if (findUser.role === "admin") {
                return adminController.editProfilePage(req, res)
            }

            return res.render('user/editProfile', {
                title: "User edit profile",
                error: "",
                user: findUser
            })

        } catch (error) {
            console.log(error);
            return res.redirect('/user/dashboard')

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
                    const profileImageID = req.file.filename
                    await cloudinary.uploader.destroy(profileImageID);

                }
                console.log("Mobile number is already taken by another user");
                return res.redirect(`/profile/edit`);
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

            return res.redirect("/user/dashboard")

        } catch (error) {
            console.log(error);
            if (req.file) {
                const profileImageID = req.file.filename
                await cloudinary.uploader.destroy(profileImageID);

            }
            return res.redirect('/profile/edit')
        }
    }

}


module.exports = new userController()