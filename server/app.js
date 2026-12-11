const express = require('express');
const cors = require('cors');
const ticketRoutes = require('./routes/ticketRoutes');

const app = express();

app.use(express.json());
app.use(cors());

app.use('/api/tickets', ticketRoutes);

module.exports = app;