const Joi = require("joi");

class AuthValidation {
    static signup = Joi.object({
        name: Joi.string().min(2).max(50).required().messages({
            "string.empty": "Name is required",
            "string.min": "Name must be at least 2 characters",
            "any.required": "Name is required",
        }),
        email: Joi.string().email().lowercase().required().messages({
            "string.email": "Please provide a valid email address",
            "string.empty": "Email is required",
            "any.required": "Email is required",
        }),
        mobile: Joi.string()
            .pattern(/^[6-9]\d{9}$/)
            .required()
            .messages({
                "string.pattern.base": "Please provide a valid 10-digit mobile number",
                "string.empty": "Mobile number is required",
                "any.required": "Mobile number is required",
            }),
        password: Joi.string().min(7).max(15).required().messages({
            "string.empty": "Password is required",
            "string.min": "Password must be at least 7 characters",
            "string.max": "Password cannot exceed 15 characters",
            "any.required": "Password is required",
        }),
        confirmPassword: Joi.string().valid(Joi.ref("password")).required().messages({
            "any.only": "Passwords do not match",
            "string.empty": "Confirm password is required",
            "any.required": "Confirm password is required",
        }),
    });

    static login = Joi.object({
        email: Joi.string().email().lowercase().required().messages({
            "string.email": "Please provide a valid email address",
            "string.empty": "Email is required",
            "any.required": "Email is required",
        }),
        password: Joi.string().required().messages({
            "string.empty": "Password is required",
            "any.required": "Password is required",
        }),
    });
    static changePassword = Joi.object({
        oldPassword: Joi.string().required().messages({
            "string.empty": "Current password is required",
            "any.required": "Current password is required",
        }),
        newPassword: Joi.string().min(7).max(15).required().messages({
            "string.empty": "New password is required",
            "string.min": "New password must be at least 7 characters",
            "string.max": "New password cannot exceed 15 characters",
            "any.required": "New password is required",
        }),
        confirmPassword: Joi.string().valid(Joi.ref("newPassword")).required().messages({
            "any.only": "Passwords do not match",
            "string.empty": "Confirm password is required",
            "any.required": "Confirm password is required",
        }),
    });
    static editProfile = Joi.object({
        name: Joi.string().min(2).max(50).required().messages({
            "string.empty": "Name is required",
            "string.min": "Name must be at least 2 characters",
            "any.required": "Name is required",
        }),
        email: Joi.string().email().lowercase().required().messages({
            "string.email": "Please provide a valid email address",
            "string.empty": "Email is required",
            "any.required": "Email is required",
        }),
        mobile: Joi.string()
            .pattern(/^[6-9]\d{9}$/)
            .required()
            .messages({
                "string.pattern.base": "Please provide a valid 10-digit mobile number",
                "string.empty": "Mobile number is required",
                "any.required": "Mobile number is required",
            }),
    });

    static createUser = Joi.object({
        name: Joi.string().min(2).max(50).required().messages({
            "string.empty": "Name is required",
            "string.min": "Name must be at least 2 characters",
            "any.required": "Name is required",
        }),
        email: Joi.string().email().lowercase().required().messages({
            "string.email": "Please provide a valid email address",
            "string.empty": "Email is required",
            "any.required": "Email is required",
        }),
        mobile: Joi.string()
            .pattern(/^[6-9]\d{9}$/)
            .required()
            .messages({
                "string.pattern.base": "Please provide a valid 10-digit mobile number",
                "string.empty": "Mobile number is required",
                "any.required": "Mobile number is required",
            }),
        password: Joi.string().min(6).max(15).required().messages({
            "string.empty": "Password is required",
            "string.min": "Password must be at least 6 characters",
            "string.max": "Password cannot exceed 15 characters",
            "any.required": "Password is required",
        }),
        role: Joi.string().valid("user", "manager", "admin").required(),
        isActive: Joi.any().optional(),
    });

    static updateUser = Joi.object({
        name: Joi.string().min(2).max(50).required().messages({
            "string.empty": "Name is required",
            "string.min": "Name must be at least 2 characters",
            "any.required": "Name is required",
        }),
        email: Joi.string().email().lowercase().required().messages({
            "string.email": "Please provide a valid email address",
            "string.empty": "Email is required",
            "any.required": "Email is required",
        }),
        mobile: Joi.string()
            .pattern(/^[6-9]\d{9}$/)
            .required()
            .messages({
                "string.pattern.base": "Please provide a valid 10-digit mobile number",
                "string.empty": "Mobile number is required",
                "any.required": "Mobile number is required",
            }),
        role: Joi.string().valid("user", "manager", "admin").required(),
        isActive: Joi.any().optional(),
    });
}

module.exports = AuthValidation;