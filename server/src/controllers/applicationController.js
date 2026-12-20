import * as applicationService from '../services/applicationService.js';

export async function list(req, res) {
  const result = await applicationService.listApplications(req.user._id, req.validated.query);
  res.json({ success: true, data: result.items, pagination: result.pagination });
}

export async function stats(req, res) {
  const data = await applicationService.getStats(req.user._id);
  res.json({ success: true, data });
}

export async function getOne(req, res) {
  const data = await applicationService.getApplication(req.user._id, req.validated.params.id);
  res.json({ success: true, data });
}

export async function create(req, res) {
  const data = await applicationService.createApplication(req.user._id, req.validated.body);
  res.status(201).json({ success: true, data });
}

export async function update(req, res) {
  const data = await applicationService.updateApplication(req.user._id, req.validated.params.id, req.validated.body);
  res.json({ success: true, data });
}

export async function remove(req, res) {
  await applicationService.deleteApplication(req.user._id, req.validated.params.id);
  res.status(204).end();
}
