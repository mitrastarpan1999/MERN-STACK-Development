const mongoose = require('mongoose');

const Schema = mongoose.Schema;

const taskSchema = new Schema({
  title: {
    type: String,
    required: [true, "Task title is required"]
  },
  description: {
    type: String
  },
  assignedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'user',
    required: true
  },
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'user',
    required: true
  },
  status: {
    type: String,
    enum: ['Pending', 'In Progress', 'Submitted', 'Completed', 'Rejected'],
    default: 'Pending'
  },
  priority: {
    type: String,
    enum: ['Low', 'Medium', 'High', 'Urgent'],
    default: 'Medium'
  },
  dueDate: {
    type: Date
  },

  attachments: [
    {
      url: {
        type: String,
        required: true
      },
      publicId: {
        type: String,
        required: true
      }
    }
  ],

  userSubmissions: [
    {
      url: {
        type: String
      },
      publicId: {
        type: String
      },
      githubLink: {
        type: String
      },
      note: {
        type: String
      },
      submittedAt: {
        type: Date,
        default: Date.now
      }
    }
  ],


  comments: [
    {
      user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'user',
        required: true
      },
      text: {
        type: String,
        
      },
      evaluation: {
        type: Number,
        min: [0, "Evaluation cannot be less than 0"],
        max: [10, "Evaluation cannot exceed 10"],
        default: null
      },
      createdAt: {
        type: Date,
        default: Date.now
      }
    }
  ]
}, {
  timestamps: true
});

const taskModel = mongoose.model("task", taskSchema);

module.exports = taskModel;