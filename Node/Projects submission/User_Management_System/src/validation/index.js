const cloudinary = require("cloudinary").v2;

class Validation {
    static validate(schema) {
        return async (req, res, next) => {
            const { error, value } = schema.validate(req.body, {
                abortEarly: false,
                stripUnknown: true,
            });

            if (error) {
                if (req.file && req.file.filename) {
                    await cloudinary.uploader.destroy(req.file.filename);
                }

                const errorMessages = error.details.map((err) => err.message);
                res.cookie("flash_error", errorMessages[0], { maxAge: 10000 });
                return res.redirect(req.get("Referrer") || "/");
            }

            req.body = value;
            next();
        };
    }
}

module.exports = Validation;