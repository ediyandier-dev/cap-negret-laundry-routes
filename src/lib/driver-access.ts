export function isDriverSection(path: string) {
  return path === '/chofer' || path.startsWith('/ruta-chofer/') || path.startsWith('/parada/') || path === '/mis-nominas';
}
export function driverRoutes<T extends { chofer_id: string; estado: string }>(routes: T[], userId: string) {
  return routes.filter(route => route.chofer_id === userId && route.estado !== 'borrador');
}
export function loginDestination(section: 'admin' | 'chofer') {
  return section === 'chofer' ? '/chofer' : '/admin';
}