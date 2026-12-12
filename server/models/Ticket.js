const mongoose = require('mongoose');

const ticketSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    maxlength: 120
  },
  description: {
    type: String,
    required: true
  },
  category: {
    type: String,
    enum: ['Bug', 'Feature', 'Access', 'Infrastructure'],
    required: true
  },
  priority: {
    type: String,
    enum: ['Low', 'Medium', 'High', 'Critical'],
    default: 'Medium'
  },
  status: {
    type: String,
    enum: ['Open', 'In Progress', 'Resolved', 'Closed'],
    default: 'Open'
  },
  assignee: {
    type: String,
    default: 'Unassigned'
  },
  resolutionNote: {
    type: String,
    default: ''
  },
  slaDueAt: {
    type: Date
  },
  activityLog: [
    {
      action: {
        type: String,
        required: true
      },
      timestamp: {
        type: Date,
        default: Date.now
      }
    }
  ]
}, {
  timestamps: true
});

// Compound index: status ascending, priority descending
ticketSchema.index({ status: 1, priority: -1 });
// Calculate slaDueAt before ticket creation
ticketSchema.pre('save', function() {
  if (this.isNew && !this.slaDueAt) {
    const priorityMap = {
      Critical: 4, // hours
      High: 24,
      Medium: 48,
      Low: 72
    };
    const hours = priorityMap[this.priority] || 48;
    this.slaDueAt = new Date(Date.now() + hours * 60 * 60 * 1000);
  }
});

module.exports = mongoose.model('Ticket', ticketSchema);