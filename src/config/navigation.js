import {
  LayoutDashboard,
  BookOpen,
  Users,
  ShoppingBag,
  Package,
  Bot,
} from 'lucide-react'

export const NAV_ITEMS = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/catalogo', icon: BookOpen, label: 'Catalogo' },
  { to: '/usuarios', icon: Users, label: 'Usuarios' },
  { to: '/pedidos', icon: ShoppingBag, label: 'Pedidos' },
  { to: '/inventario', icon: Package, label: 'Inventario' },
  { to: '/asistente', icon: Bot, label: 'Asistente IA' },
]

export const TITLE_BY_PATH = Object.fromEntries(
  NAV_ITEMS.map((item) => [item.to, item.label]),
)

