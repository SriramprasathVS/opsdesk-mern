const Ticket = require('../models/Ticket');

exports.getTickets = async (req, res) => {
  const { status, priority, category, q } = req.query;
  const filter = {};

  if (status) filter.status = status;
  if (priority) filter.priority = priority;
  if (category) filter.category = category;
  if (q) {
    filter.$or = [
      { title: { $regex: q, $options: 'i' } },
      { description: { $regex: q, $options: 'i' } }
    ];
  }

  const tickets = await Ticket.find(filter);
  res.json(tickets);
};

exports.getTicketStats = async (req, res) => {
  const total = await Ticket.countDocuments();

  const [statusCounts, overdueOpen] = await Promise.all([
    await Ticket.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]),

    await Ticket.aggregate([
      { $match: { status: 'Open', slaDueAt: { $lt: new Date() } } },
      { $count: 'count' }
    ])
  ]);

  res.json({
    total,
    byStatus: statusCounts.length ? statusCounts.reduce((acc, curr) => {
      acc[curr._id] = curr.count;
      return acc;
    }, {}) : {},
    overdueOpen: overdueOpen.length ? overdueOpen[0].count : 0
  });
};

exports.getTicketById = async (req, res) => {
  const ticket = await Ticket.findById(req.params.id);
  if (!ticket) return res.status(404).json({ message: 'Ticket not found' });
  res.json(ticket);
};

exports.createTicket = async (req, res) => {
  try {
    const ticket = new Ticket(req.validatedBody);
    const saved = await ticket.save();
    res.status(201).json(saved);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.updateTicket = async (req, res) => {
  const { status, ...updateBody } = req.validatedBody;

  const ticket = await Ticket.findById(req.params.id);
  if (!ticket) return res.status(404).json({ message: 'Ticket not found' });

  // If status is becoming Resolved, ensure resolutionNote is provided
  if (status && status === 'Resolved' && !updateBody.resolutionNote) {
    return res.status(400).json({ message: 'resolutionNote is required when status becomes Resolved' });
  }

  // Update status if provided
  if (status) ticket.status = status;

  // Append status change to activityLog
  if (status) {
    ticket.activityLog.push({
      action: `Status changed to ${status}`,
      timestamp: new Date()
    });
  }

  // Apply other updates from body
  Object.keys(updateBody).forEach(key => {
    if (key !== 'status' && key !== 'resolutionNote') {
      ticket[key] = updateBody[key];
    }
  });

  // If status became Resolved, set resolutionNote from body
  if (status === 'Resolved' && updateBody.resolutionNote) {
    ticket.resolutionNote = updateBody.resolutionNote;
  }

  const updated = await ticket.save();
  res.json(updated);
};

exports.deleteTicket = async (req, res) => {
  const ticket = await Ticket.findByIdAndDelete(req.params.id);
  if (!ticket) return res.status(404).json({ message: 'Ticket not found' });
  res.json({ message: 'Ticket deleted' });
};