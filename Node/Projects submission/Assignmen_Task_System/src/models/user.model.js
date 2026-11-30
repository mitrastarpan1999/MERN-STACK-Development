const mongoose = require('mongoose');

const Schema = mongoose.Schema;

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
        required: [true, "Password is required"]
    },
    avatar: {
        type: String,
        default: "https://cdn-icons-png.flaticon.com/256/3135/3135715.png"
    },
    avatarId: {
        type: String,
        default: null
    },
    role: {
        type: String,
        enum: ["user", "manager", "admin"],
        default: "user"
    },
    managerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "user",
        default: null
    },
    status: {
        type: Boolean,
        default: true
    },
    isDeleted: {
        type: Boolean,
        default: false
    }
}, {
    timestamps: true
});

const userModel = mongoose.model('user', userSchema);

module.exports = userModel;