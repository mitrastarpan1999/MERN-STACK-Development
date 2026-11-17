const mongoose = require('mongoose')

const Schema = mongoose.Schema

const userSchema = new Schema({
    name: {
        type: String,
        required: [true, "Name is required"]

    },

    email: {
        type: String,
        required: [true, "Email is required"],
        unique: true
    },
    mobile: {
        type: Number,
        required: [true, "Phone number is required"],
        unique: true
    },
    password: {
        type: String,
        required: [true, "Password is required"],

    },
    profilePicture: {
        type: String,
        default: "https://cdn-icons-png.flaticon.com/256/3135/3135715.png"
    },

    profileImageId: {
        type: String,
        default: null
    },
    role: {
        type: String,
        enum: ["user", "manager", "admin"],
        default: "user"
    },
    isActive: {
        type: Boolean,
        default: true
    },
    lastLoginAt: {
        type: Date,
        default: null
    },
    loginCount: {
        type: Number,
        default: 0

    },


}, {
    timestamps: true
})


const userModel = mongoose.model('roleBased', userSchema)

module.exports = userModel