const express = require('express');
const router = express.Router();
const ticketController = require('../controllers/ticketController');
const { validateTicket } = require('../middleware/validateTicket');

router.get('/', ticketController.getTickets);
router.get('/stats', ticketController.getTicketStats);
router.get('/:id', ticketController.getTicketById);
router.post('/', validateTicket('create'), ticketController.createTicket);
router.patch('/:id', validateTicket('update'), ticketController.updateTicket);
router.delete('/:id', ticketController.deleteTicket);

module.exports = router;