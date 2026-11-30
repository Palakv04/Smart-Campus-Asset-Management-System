let ioInstance = null;

export function setSocketIO(io) {
  ioInstance = io;
}

export function getSocketIO() {
  return ioInstance;
}

export function emitToUser(userId, event, payload) {
  if (ioInstance && userId) {
    ioInstance.to(`user:${userId}`).emit(event, payload);
  }
}

export function emitToDepartment(deptId, event, payload) {
  if (ioInstance && deptId) {
    ioInstance.to(`department:${deptId}`).emit(event, payload);
    ioInstance.to('institution-wide').emit(event, payload);
  }
}

export function emitToAll(event, payload) {
  if (ioInstance) {
    ioInstance.to('institution-wide').emit(event, payload);
    ioInstance.emit(event, payload);
  }
}
