import { Router } from 'express';
import * as applicationController from '../controllers/applicationController.js';
import { protect } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import {
  createApplicationSchema,
  idParamSchema,
  listQuerySchema,
  updateApplicationSchema,
} from '../validators/applicationSchemas.js';

const router = Router();

router.use(protect);

router.get('/', validate({ query: listQuerySchema }), applicationController.list);
router.get('/stats', applicationController.stats);
router.post('/', validate({ body: createApplicationSchema }), applicationController.create);
router.get('/:id', validate({ params: idParamSchema }), applicationController.getOne);
router.patch('/:id', validate({ params: idParamSchema, body: updateApplicationSchema }), applicationController.update);
router.delete('/:id', validate({ params: idParamSchema }), applicationController.remove);

export default router;
