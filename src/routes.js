const { Router } = require('express');

const prisma = require('./db');
const { asyncHandler, badRequest } = require('./middleware');
const { nowTime, pick, required, todayIso, toPositiveInt } = require('./utils');

const router = Router();

const visitFields = ['nombre', 'dni', 'empresa', 'destino', 'persona', 'motivo', 'obs'];
const bookingFields = ['sala', 'org', 'fecha', 'inicio', 'fin', 'asistentes', 'desc'];
const spaceFields = ['nombre', 'tipo', 'piso', 'capacidad', 'ocupacion', 'estado'];

async function logActivity(tipo, desc, user) {
  return prisma.activity.create({
    data: { fecha: nowTime(), tipo, desc, user },
  });
}

async function statePayload() {
  const [visits, pendingVisits, rooms, bookings, spaces, activity] = await Promise.all([
    prisma.visit.findMany({ orderBy: { id: 'desc' } }),
    prisma.pendingVisit.findMany({ orderBy: { id: 'asc' } }),
    prisma.room.findMany({ orderBy: { id: 'asc' } }),
    prisma.booking.findMany({ orderBy: { id: 'asc' } }),
    prisma.space.findMany({ orderBy: { id: 'asc' } }),
    prisma.activity.findMany({ orderBy: { createdAt: 'desc' }, take: 50 }),
  ]);

  return { visits, pendingVisits, rooms, bookings, spaces, activity };
}

router.get('/state', asyncHandler(async (_req, res) => {
  res.json(await statePayload());
}));

router.get('/dashboard', asyncHandler(async (_req, res) => {
  const state = await statePayload();
  res.json({
    ...state,
    stats: {
      activeVisits: state.visits.filter((visit) => visit.estado === 'dentro').length,
      availableRooms: state.rooms.filter((room) => room.estado === 'disponible').length,
      totalRooms: state.rooms.length,
      todayBookings: state.bookings.filter((booking) => booking.fecha === 'Hoy').length,
      pendingVisits: state.pendingVisits.length,
    },
  });
}));

router.get('/visits', asyncHandler(async (_req, res) => {
  const visits = await prisma.visit.findMany({ orderBy: { id: 'desc' } });
  res.json(visits);
}));

router.post('/visits', asyncHandler(async (req, res) => {
  const missing = required(req.body, ['nombre', 'dni', 'destino', 'persona', 'motivo']);
  if (missing.length) throw badRequest('Campos obligatorios incompletos', { missing });

  const visit = await prisma.visit.create({
    data: {
      ...pick(req.body, visitFields),
      empresa: req.body.empresa || '-',
      obs: req.body.obs || '',
      entrada: nowTime(),
      salida: null,
      estado: 'dentro',
    },
  });
  await logActivity('visita', `Entrada registrada: ${visit.nombre} -> ${visit.destino}`, 'Recepcion');
  res.status(201).json(visit);
}));

router.patch('/visits/:id/checkout', asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const visit = await prisma.visit.findUnique({ where: { id } });
  if (!visit) return res.status(404).json({ message: 'Visita no encontrada' });

  const updated = await prisma.visit.update({
    where: { id },
    data: { salida: nowTime(), estado: 'salio' },
  });
  await logActivity('visita', `Salida registrada: ${visit.nombre} -> ${visit.destino}`, 'Recepcion');
  res.json(updated);
}));

router.get('/pending-visits', asyncHandler(async (_req, res) => {
  const pendingVisits = await prisma.pendingVisit.findMany({ orderBy: { id: 'asc' } });
  res.json(pendingVisits);
}));

router.patch('/pending-visits/:id/approve', asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const pending = await prisma.pendingVisit.findUnique({ where: { id } });
  if (!pending) return res.status(404).json({ message: 'Visita pendiente no encontrada' });

  const visit = await prisma.$transaction(async (tx) => {
    await tx.pendingVisit.delete({ where: { id } });
    return tx.visit.create({
      data: {
        nombre: pending.nombre,
        dni: '-',
        empresa: pending.empresa,
        destino: pending.destino,
        persona: '-',
        motivo: pending.motivo,
        entrada: nowTime(),
        salida: null,
        estado: 'dentro',
        obs: '',
      },
    });
  });
  await logActivity('visita', `Visita aprobada: ${pending.nombre} -> ${pending.destino}`, 'Recepcion');
  res.json(visit);
}));

router.patch('/pending-visits/:id/reject', asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const pending = await prisma.pendingVisit.findUnique({ where: { id } });
  if (!pending) return res.status(404).json({ message: 'Visita pendiente no encontrada' });

  await prisma.pendingVisit.delete({ where: { id } });
  await logActivity('visita', `Visita rechazada: ${pending.nombre}`, 'Recepcion');
  res.status(204).send();
}));

router.get('/rooms', asyncHandler(async (_req, res) => {
  const rooms = await prisma.room.findMany({ orderBy: { id: 'asc' } });
  res.json(rooms);
}));

router.get('/bookings', asyncHandler(async (_req, res) => {
  const bookings = await prisma.booking.findMany({ orderBy: { id: 'asc' } });
  res.json(bookings);
}));

router.post('/bookings', asyncHandler(async (req, res) => {
  const missing = required(req.body, ['sala', 'org', 'fecha', 'inicio', 'fin']);
  if (missing.length) throw badRequest('Campos obligatorios incompletos', { missing });
  if (req.body.inicio >= req.body.fin) throw badRequest('La hora de inicio debe ser menor que la hora fin');

  const room = await prisma.room.findUnique({ where: { nombre: req.body.sala } });
  if (!room) return res.status(404).json({ message: 'Sala no encontrada' });
  if (room.estado === 'ocupado') throw badRequest('La sala esta ocupada');

  const asistentes = toPositiveInt(req.body.asistentes, 1);
  if (asistentes > room.capacidad) throw badRequest('La cantidad de asistentes supera la capacidad de la sala');

  const dateLabel = req.body.fecha === todayIso() ? 'Hoy' : req.body.fecha;
  const booking = await prisma.$transaction(async (tx) => {
    const created = await tx.booking.create({
      data: {
        ...pick(req.body, bookingFields),
        fecha: dateLabel,
        asistentes,
        desc: req.body.desc || '',
        estado: 'confirmada',
      },
    });
    await tx.room.update({
      where: { id: room.id },
      data: {
        estado: 'reservado',
        ocupante: req.body.org,
        hora: `${req.body.inicio}-${req.body.fin}`,
      },
    });
    return created;
  });

  await logActivity('reserva', `Reserva confirmada: ${booking.sala} - ${booking.org} (${booking.inicio})`, 'Sistema');
  res.status(201).json(booking);
}));

router.delete('/bookings/:id', asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const booking = await prisma.booking.findUnique({ where: { id } });
  if (!booking) return res.status(404).json({ message: 'Reserva no encontrada' });

  await prisma.$transaction(async (tx) => {
    await tx.booking.delete({ where: { id } });
    const room = await tx.room.findUnique({ where: { nombre: booking.sala } });
    if (room && room.estado === 'reservado') {
      await tx.room.update({
        where: { id: room.id },
        data: { estado: 'disponible', ocupante: null, hora: null },
      });
    }
  });

  await logActivity('reserva', `Reserva cancelada: ${booking.sala} - ${booking.org}`, 'Sistema');
  res.status(204).send();
}));

router.get('/spaces', asyncHandler(async (_req, res) => {
  const spaces = await prisma.space.findMany({ orderBy: { id: 'asc' } });
  res.json(spaces);
}));

router.post('/spaces', asyncHandler(async (req, res) => {
  const missing = required(req.body, ['nombre', 'tipo', 'capacidad', 'estado']);
  if (missing.length) throw badRequest('Campos obligatorios incompletos', { missing });

  const space = await prisma.space.create({
    data: {
      ...pick(req.body, spaceFields),
      piso: req.body.piso || '-',
      capacidad: toPositiveInt(req.body.capacidad, 1),
      ocupacion: Number.parseInt(req.body.ocupacion, 10) || 0,
    },
  });
  await logActivity('espacio', `Espacio actualizado: ${space.nombre}`, 'Admin');
  res.status(201).json(space);
}));

router.put('/spaces/:id', asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const space = await prisma.space.findUnique({ where: { id } });
  if (!space) return res.status(404).json({ message: 'Espacio no encontrado' });

  const updated = await prisma.space.update({
    where: { id },
    data: {
      ...pick(req.body, spaceFields),
      capacidad: req.body.capacidad === undefined ? undefined : toPositiveInt(req.body.capacidad, space.capacidad),
      ocupacion: req.body.ocupacion === undefined ? undefined : Number.parseInt(req.body.ocupacion, 10),
    },
  });
  await logActivity('espacio', `Espacio actualizado: ${updated.nombre}`, 'Admin');
  res.json(updated);
}));

router.patch('/spaces/:id/occupancy', asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const occupancy = Number.parseInt(req.body.ocupacion, 10);
  const space = await prisma.space.findUnique({ where: { id } });
  if (!space) return res.status(404).json({ message: 'Espacio no encontrado' });
  if (!Number.isFinite(occupancy) || occupancy < 0 || occupancy > space.capacidad) {
    throw badRequest('La ocupacion debe estar entre 0 y la capacidad del espacio');
  }

  const updated = await prisma.space.update({
    where: { id },
    data: { ocupacion: occupancy },
  });
  await logActivity('espacio', `Ocupacion actualizada: ${space.nombre} -> ${occupancy}/${space.capacidad}`, 'Sistema');
  res.json(updated);
}));

router.get('/activity', asyncHandler(async (_req, res) => {
  const activity = await prisma.activity.findMany({ orderBy: { createdAt: 'desc' }, take: 100 });
  res.json(activity);
}));

module.exports = router;
