const z = require('zod');

// --- Schema for creating a ticket (POST /api/tickets) ---
// All fields that the schema defines are required; missing fields will cause
// safeParse to fail with field-level errors. If you want truly optional fields
// in the API, add `.optional()` to the individual definitions.
const createTicketSchema = z.object({
  title: z.string().trim().max(120),
  description: z.string().trim(),
  category: z.enum(['Bug', 'Feature', 'Access', 'Infrastructure']),
  priority: z.enum(['Low', 'Medium', 'High', 'Critical']).optional(),
  status: z.enum(['Open', 'In Progress', 'Resolved', 'Closed']).optional(),
  assignee: z.string().trim().optional(),
  resolutionNote: z.string().trim().optional(),
  slaDueAt: z.coerce.date().optional(),
});

// --- Schema for updating a ticket (PATCH /api/tickets/:id) ---
// All fields are optional for partial update
const updateTicketSchema = z.object({
  title: z.string().trim().max(120).optional(),
  description: z.string().trim().optional(),
  category: z.enum(['Bug', 'Feature', 'Access', 'Infrastructure']).optional(),
  priority: z.enum(['Low', 'Medium', 'High', 'Critical']).optional(),
  status: z.enum(['Open', 'In Progress', 'Resolved', 'Closed']).optional(),
  assignee: z.string().trim().optional(),
  resolutionNote: z.string().trim().optional(),
  slaDueAt: z.date().optional(),
});

/**
 * Zod request validation middleware.
 *
 * - Parses req.body with safeParse.
 * - On validation failure returns 400 with field-level error messages.
 * - On success attaches `req.validatedBody` (the parsed data) and calls next().
 *
 * @param {'create' | 'update'} mode - 'create' uses the strict schema; 'update' makes all fields optional
 */
function validateTicket(mode = 'update') {
  return (req, res, next) => {
    try {
      const schema = mode === 'create' ? createTicketSchema : updateTicketSchema;
      const result = schema.safeParse(req.body);

      if (!result.success) {
        // Zod v4 flatten().fieldErrors gives { field: [messages] }
        const fieldErrors = result.error.flatten().fieldErrors;

        return res.status(400).json({
          message: 'Validation failed',
          errors: fieldErrors,
        });
      }

      // Attach the safe, parsed body
      req.validatedBody = result.data;
      next();
    } catch (err) {
      next(err);
    }
  };
}

module.exports = { validateTicket, createTicketSchema, updateTicketSchema };