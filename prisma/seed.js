require('dotenv').config();

const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  await prisma.activity.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.visit.deleteMany();
  await prisma.pendingVisit.deleteMany();
  await prisma.space.deleteMany();
  await prisma.room.deleteMany();

  await prisma.visit.createMany({
    data: [
      { id: 1, nombre: 'Luis Quispe', dni: '45678901', empresa: 'TechPe SAC', destino: 'Piso 3 - Gerencia', persona: 'Maria Torres', motivo: 'Reunion de negocios', entrada: '08:32', salida: null, estado: 'dentro', obs: '' },
      { id: 2, nombre: 'Ana Flores', dni: '32109876', empresa: '-', destino: 'Piso 4 - RRHH', persona: 'Pedro Salas', motivo: 'Entrevista', entrada: '09:15', salida: null, estado: 'dentro', obs: '' },
      { id: 3, nombre: 'Carlos Ramos', dni: '56789012', empresa: 'MegaCorp', destino: 'Piso 2 - Administracion', persona: 'Rosa Diaz', motivo: 'Entrega de documentos', entrada: '09:45', salida: '10:10', estado: 'salio', obs: '' },
    ],
  });

  await prisma.pendingVisit.createMany({
    data: [
      { id: 4, nombre: 'Jorge Lara', empresa: 'LogiPe', destino: 'Piso 5 - TI', fecha: 'Hoy 11:00', motivo: 'Soporte tecnico' },
      { id: 5, nombre: 'Sofia Chavez', empresa: '-', destino: 'Piso 3 - Gerencia', fecha: 'Hoy 14:30', motivo: 'Reunion de negocios' },
    ],
  });

  await prisma.room.createMany({
    data: [
      { id: 1, nombre: 'Sala Libertad', piso: 'Piso 2', capacidad: 8, estado: 'disponible', ocupante: null, hora: null, desc: 'Proyector 4K, videoconferencia' },
      { id: 2, nombre: 'Sala Inca', piso: 'Piso 2', capacidad: 12, estado: 'ocupado', ocupante: 'Gerencia General', hora: '09:00-11:00', desc: 'TV 65", pizarron' },
      { id: 3, nombre: 'Sala Miraflores', piso: 'Piso 3', capacidad: 6, estado: 'reservado', ocupante: 'Dept. RRHH', hora: '11:00-12:00', desc: 'Videoconferencia' },
      { id: 4, nombre: 'Sala Amazonas', piso: 'Piso 3', capacidad: 20, estado: 'disponible', ocupante: null, hora: null, desc: 'Auditorio, microfono, proyector doble' },
      { id: 5, nombre: 'Sala Lima', piso: 'Piso 4', capacidad: 4, estado: 'disponible', ocupante: null, hora: null, desc: 'Reuniones pequenas, TV 43"' },
      { id: 6, nombre: 'Sala Andina', piso: 'Piso 4', capacidad: 10, estado: 'mantenimiento', ocupante: null, hora: null, desc: 'En mantenimiento hasta 18:00' },
    ],
  });

  await prisma.booking.createMany({
    data: [
      { id: 1, sala: 'Sala Inca', org: 'Gerencia General', fecha: 'Hoy', inicio: '09:00', fin: '11:00', asistentes: 10, estado: 'en curso', desc: '' },
      { id: 2, sala: 'Sala Miraflores', org: 'Dept. RRHH', fecha: 'Hoy', inicio: '11:00', fin: '12:00', asistentes: 4, estado: 'confirmada', desc: '' },
      { id: 3, sala: 'Sala Libertad', org: 'Juan Perez', fecha: 'Hoy', inicio: '14:00', fin: '15:30', asistentes: 6, estado: 'confirmada', desc: '' },
      { id: 4, sala: 'Sala Lima', org: 'Ana Lopez', fecha: 'Manana', inicio: '09:00', fin: '10:00', asistentes: 3, estado: 'confirmada', desc: '' },
    ],
  });

  await prisma.space.createMany({
    data: [
      { id: 1, nombre: 'Lobby Principal', tipo: 'Lobby', piso: 'Piso 1', capacidad: 40, ocupacion: 12, estado: 'disponible' },
      { id: 2, nombre: 'Cafeteria', tipo: 'Cafeteria', piso: 'Piso 1', capacidad: 60, ocupacion: 35, estado: 'disponible' },
      { id: 3, nombre: 'Estacionamiento', tipo: 'Estacionamiento', piso: 'Sotano', capacidad: 50, ocupacion: 42, estado: 'disponible' },
      { id: 4, nombre: 'Gimnasio', tipo: 'Gimnasio', piso: 'Piso 5', capacidad: 25, ocupacion: 8, estado: 'disponible' },
      { id: 5, nombre: 'Terraza', tipo: 'Terraza', piso: 'Azotea', capacidad: 30, ocupacion: 0, estado: 'cerrado' },
      { id: 6, nombre: 'Sala de espera', tipo: 'Sala de espera', piso: 'Piso 2', capacidad: 15, ocupacion: 5, estado: 'disponible' },
    ],
  });

  await prisma.activity.createMany({
    data: [
      { fecha: '10:12', tipo: 'visita', desc: 'Entrada registrada: Luis Quispe -> Piso 3', user: 'Recepcion' },
      { fecha: '09:45', tipo: 'reserva', desc: 'Reserva confirmada: Sala Libertad - Juan Perez (14:00)', user: 'Sistema' },
      { fecha: '09:15', tipo: 'visita', desc: 'Entrada registrada: Ana Flores -> Piso 4', user: 'Recepcion' },
      { fecha: '08:32', tipo: 'visita', desc: 'Entrada registrada: Luis Quispe -> Piso 3', user: 'Recepcion' },
    ],
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
