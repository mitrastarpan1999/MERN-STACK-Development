const mongoose = require("mongoose")

const Schema = mongoose.Schema


const loginHistorySchema = new Schema({
    userid: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'roleBased', required: true

    },
    loginAt: {
        type: Date
    },
    logoutAt: {
        type: Date,
        default: null
    },
    ipAddress: {
        type: String,
        default: "0.0.0.0"
    },
    userAgent: {
        type: String,
        default: "Chrome"
    },

}, {
    timestamps: true
})


const loginModel = mongoose.model("login", loginHistorySchema)

module.exports = loginModel