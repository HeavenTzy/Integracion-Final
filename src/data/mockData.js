export const DASHBOARD_METRICS = [
  { id: 'books', label: 'Libros activos', value: '1,284', tone: 'normal' },
  { id: 'users', label: 'Usuarios registrados', value: '438', tone: 'normal' },
  { id: 'loans', label: 'Prestamos activos', value: '92', tone: 'normal' },
  { id: 'overdue', label: 'Vencidos', value: '7', tone: 'danger' },
]

export const DASHBOARD_ACTIVITY = [
  'Se registro el libro "Sapiens".',
  'Nuevo usuario: Laura Cardenas.',
  'Prestamo vencido: #P-0246.',
  'IA sugirio 12 etiquetas para catalogo.',
]

export const DASHBOARD_ALERTS = [
  '3 libros con stock critico.',
  '2 usuarios suspendidos.',
  '1 pedido pendiente de aprobacion.',
]

export const CATALOGO_DATA = [
  { titulo: 'Cien anos de soledad', autor: 'G. G. Marquez', genero: 'Literatura', stock: 5 },
  { titulo: 'El nombre del viento', autor: 'P. Rothfuss', genero: 'Fantasia', stock: 2 },
  { titulo: 'Clean Code', autor: 'R. Martin', genero: 'Tecnologia', stock: 1 },
  { titulo: 'Sapiens', autor: 'Y. N. Harari', genero: 'Historia', stock: 7 },
]

export const INVENTARIO_ITEMS = [
  { titulo: 'Clean Code', disponible: 1, minimo: 2 },
  { titulo: 'El psicoanalista', disponible: 0, minimo: 2 },
  { titulo: 'Sapiens', disponible: 7, minimo: 3 },
  { titulo: 'Don Quijote', disponible: 2, minimo: 2 },
]

export const PEDIDOS_DATA = [
  { id: 'P-1021', usuario: 'Ana Ruiz', libro: 'Sapiens', estado: 'Aprobado' },
  { id: 'P-1022', usuario: 'Juan Lopez', libro: 'Dune', estado: 'Pendiente' },
  { id: 'P-1023', usuario: 'Maria Rojas', libro: '1984', estado: 'Entregado' },
]

export const USUARIOS_DATA = [
  { nombre: 'Ana Ruiz', correo: 'ana@correo.com', estado: 'Activo' },
  { nombre: 'Carlos Perez', correo: 'carlos@correo.com', estado: 'Activo' },
  { nombre: 'Laura Cardenas', correo: 'laura@correo.com', estado: 'Suspendido' },
]

