import { Router } from 'express';
import * as incidentController from '../controllers/incidentController.js';
import { authenticate } from '../middleware/authenticate.js';
import { validate } from '../middleware/validate.js';
import { idParamsSchema } from '../validation/common.js';
import { createIncidentSchema, listIncidentsSchema } from '../validation/incident.js';

export const incidentRoutes = Router();

incidentRoutes.use(authenticate);

incidentRoutes.get('/', validate({ query: listIncidentsSchema }), incidentController.listIncidents);
incidentRoutes.post('/', validate({ body: createIncidentSchema }), incidentController.createIncident);
incidentRoutes.get('/:id', validate({ params: idParamsSchema }), incidentController.getIncident);
