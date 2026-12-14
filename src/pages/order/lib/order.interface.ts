// ============================================
// ORDER - Interfaces, Types & Routes
// ============================================

// Valores tal como los envía el backend
export const ORDER_STATUS_OPTIONS = [
  { value: "PENDIENTE", label: "Pendiente" },
  { value: "PROCESADA", label: "Procesada" },
  { value: "CANCELADA", label: "Cancelada" },
];

// ===== API RESOURCES =====

export interface OrderDetailResource {
  id: number;
  order_id: number;
  product_id: number;
  product: {
    id: number;
    observations: string | null;
    is_igv: number;
    name: string;
    category_id: number;
    brand_id: number;
    unit_id: number;
    product_type: string | null;
    technical_sheet: string | null;
    created_at: string;
    product_type_id: number;
  };
  is_igv: boolean;
  quantity: string;
  unit_price: string;
  unit_price_igv: string;
  purchase_price: string;
  subtotal: string;
  tax: string;
  total: string;
  stock: number;
  is_stock: boolean;
  created_at: string;
}

export interface OrderResource {
  id: number;
  order_number: string;
  order_date: string;
  tipo_cambio?: number;
  order_expiry_date: string;
  order_delivery_date: string;
  currency: string;
  address: string;
  warehouse_id: number;
  warehouse: {
    id: number;
    name: string;
    address: string;
    status: string;
    capacity: number;
    responsible_id: number;
    branch_id: number;
    phone: string;
    email: string;
    branch?: {
      has_igv?: number | string | boolean;
    };
    created_at: string;
  };
  user_id: number;
  user: {
    id: number;
    name: string;
    username: string;
    status: string;
    person_id: number;
    rol_id: number;
    created_at: string | null;
    updated_at: string;
    deleted_at: string | null;
  };
  observations: string;
  order_purchase?: string | null;
  status: string;
  quotation_id: number | null;
  quotation: {
    id: number;
    quotation_number: string;
  } | null;
  customer_id: number;
  customer: {
    id: number;
    type_document: string;
    type_person: string;
    number_document: string;
    names: string;
    father_surname: string;
    mother_surname: string;
    business_name: string;
    address: string;
    phone: string;
    email: string;
    ocupation: string;
    status: string;
    gender: string | null;
    birth_date: string | null;
    commercial_name: string | null;
    full_name: string;
  };
  order_details: OrderDetailResource[];
  created_at: string;
}

export interface OrderResourceById {
  data: OrderResource;
}

// ===== PENDING DETAILS =====

export interface PendingDetailResource {
  id: number;
  product_id: number;
  product_name: string;
  product_code: string;
  quantity_total: number;
  quantity_shipped: number;
  quantity_pending: number;
  unit_price: string;
  purchase_price: string;
  subtotal: string;
  tax: string;
  total: string;
  is_igv: boolean;
}

export interface ShippingProgress {
  total_quantity: number;
  shipped_quantity: number;
  pending_quantity: number;
  progress_percentage: number;
  is_fully_shipped: boolean;
}

export interface OrderPendingReportEntry {
  order: {
    id: number;
    order_number: string;
    order_date: string;
    status: string;
    observations?: string | null;
    customer: {
      id: number;
      name: string;
      document_number: string;
    };
    warehouse: {
      id: number;
      name: string;
    };
  };
  pending_details: PendingDetailResource[];
  shipping_progress: ShippingProgress;
  has_pending_items: boolean;
}

export interface PendingDetailsResponse {
  message: string;
  data: OrderPendingReportEntry;
}

// ===== REPORTE DE ENTREGAS PENDIENTES (rango de fechas) =====
// GET /order/all-pending-details?startDate=&endDate=&page=&per_page=
// Devuelve los pedidos con productos pendientes de entrega en el rango,
// paginados en { data, meta, links }.

export interface AllPendingOrderDetailsParams {
  from: string;
  to: string;
  customer_id?: string;
  page?: number;
  per_page?: number;
}

export interface AllPendingOrderDetailsResponse {
  message: string;
  data: {
    data: OrderPendingReportEntry[];
    meta: Pick<Meta, "current_page" | "from" | "last_page" | "per_page" | "to" | "total">;
    links: Links;
  };
}

// ===== API RESPONSES =====

export interface OrderResponse {
  data: OrderResource[];
  meta: Meta;
  links: Links;
}

// ===== CREATE/UPDATE REQUESTS =====

export interface CreateOrderDetailRequest {
  product_id: number;
  is_igv: boolean;
  quantity: number;
  unit_price: number;
  unit_price_igv: number;
  purchase_price: number;
  subtotal?: number;
  tax?: number;
  total?: number;
}

export interface CreateOrderRequest {
  order_date: string;
  order_expiry_date: string;
  order_delivery_date: string;
  currency: string;
  address: string;
  warehouse_id: number;
  user_id: number;
  observations: string;
  order_purchase?: string;
  quotation_id?: number;
  customer_id: number;
  tipo_cambio?: number;
  order_details: CreateOrderDetailRequest[];
}

export interface UpdateOrderRequest {
  order_date?: string;
  order_expiry_date?: string;
  order_delivery_date?: string;
  currency?: string;
  address?: string;
  warehouse_id?: number;
  observations?: string;
  order_purchase?: string;
  quotation_id?: number;
  customer_id?: number;
  tipo_cambio?: number;
  order_details?: CreateOrderDetailRequest[];
}

// ===== CONSTANTS =====

export const ORDER_ENDPOINT = "/order";
export const ORDER_QUERY_KEY = "orders";
export const ORDER_DETAIL_QUERY_KEY = "order-details";
export const ALL_PENDING_DETAILS_ENDPOINT = "/order/all-pending-details";

// ===== ROUTES =====

export const OrderRoute = "/pedidos";
export const OrderAddRoute = "/pedidos/agregar";
export const OrderEditRoute = "/pedidos/actualizar/:id";
export const OrderDetailRoute = "/pedidos/:id";
// Vista independiente de Pedidos: tiene su propio permiso (ruta "entregas-pendientes").
export const OrderPendingReportRoute = "/entregas-pendientes";

// ===== STATUS & TYPE OPTIONS =====

export const CURRENCIES = [
  { value: "PEN", label: "S/. Soles" },
  { value: "USD", label: "$ Dólares" },
  { value: "EUR", label: "€ Euros" },
] as const;

export const ORDER_STATUSES = [
  { value: "Pendiente", label: "Pendiente" },
  { value: "En Proceso", label: "En Proceso" },
  { value: "Completado", label: "Completado" },
  { value: "Cancelado", label: "Cancelado" },
  { value: "Entregado", label: "Entregado" },
] as const;

// ===== MODEL COMPLETE =====

import type { ModelComplete } from "@/lib/core.interface";
import type { Links, Meta } from "@/lib/pagination.interface";
import { ShoppingCart } from "lucide-react";

const NAME = "Pedido";
const NAME_DETAIL = "Detalle de Pedido";

export const ORDER: ModelComplete<any> = {
  MODEL: {
    name: NAME,
    description: "Gestión de pedidos del sistema.",
    plural: "Pedidos",
    gender: false,
  },
  ICON: "ShoppingCart",
  ICON_REACT: ShoppingCart,
  ENDPOINT: ORDER_ENDPOINT,
  QUERY_KEY: ORDER_QUERY_KEY,
  ROUTE: OrderRoute,
  ROUTE_ADD: OrderAddRoute,
  ROUTE_UPDATE: OrderEditRoute,
  TITLES: {
    create: {
      title: `Crear ${NAME}`,
      subtitle: `Complete los campos para crear un nuevo ${NAME.toLowerCase()}`,
    },
    update: {
      title: `Actualizar ${NAME}`,
      subtitle: `Actualice los campos para modificar el ${NAME.toLowerCase()}`,
    },
    delete: {
      title: `Eliminar ${NAME}`,
      subtitle: `Confirme para eliminar el ${NAME.toLowerCase()}`,
    },
  },
  EMPTY: {} as any,
};

export const ORDER_DETAIL: ModelComplete<any> = {
  MODEL: {
    name: NAME_DETAIL,
    description: "Gestión de detalles de pedido.",
    plural: "Detalles de Pedido",
    gender: false,
  },
  ICON: "ShoppingCart",
  ICON_REACT: ShoppingCart,
  ENDPOINT: ORDER_ENDPOINT,
  QUERY_KEY: ORDER_DETAIL_QUERY_KEY,
  ROUTE: OrderRoute,
  ROUTE_ADD: OrderRoute,
  ROUTE_UPDATE: OrderRoute,
  TITLES: {
    create: {
      title: `Crear ${NAME_DETAIL}`,
      subtitle: `Complete los campos para crear un nuevo detalle`,
    },
    update: {
      title: `Actualizar ${NAME_DETAIL}`,
      subtitle: `Actualice los campos para modificar el detalle`,
    },
    delete: {
      title: `Eliminar ${NAME_DETAIL}`,
      subtitle: `Confirme para eliminar el detalle`,
    },
  },
  EMPTY: {} as any,
};
