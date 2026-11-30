const cloudinary = require("cloudinary").v2;
const multer = require("multer");
const { CloudinaryStorage } = require("multer-storage-cloudinary-v2");

const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: "avatar_images",
  },
});

const taskStorage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: "task_attachments",
    resource_type: "auto",
    
    public_id: (req, file) => `${Date.now()}-${file.originalname}`,
  },
});

const upload = multer({ storage: storage })
const uploadTask = multer({ storage: taskStorage })

module.exports = { upload, uploadTask }