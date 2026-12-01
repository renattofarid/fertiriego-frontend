import type { ModelComplete } from "@/lib/core.interface";
import type { Links, Meta } from "@/lib/pagination.interface";
import { ShoppingBasket } from "lucide-react";
import type { PurchaseOrderSchema } from "./purchase-order.schema";

const ROUTE = "/ordenes-compra";
const NAME = "Orden de Compra";

export const CURRENCIES = [
  { value: "PEN", label: "S/. Soles", symbol: "S/." },
  { value: "USD", label: "$ Dólares", symbol: "$" },
  { value: "EUR", label: "€ Euros", symbol: "€" },
] as const;

export const PURCHASE_ORDER: ModelComplete<PurchaseOrderSchema> = {
  MODEL: {
    name: NAME,
    description: "Gestión de órdenes de compra del sistema.",
    plural: "Órdenes de Compra",
    gender: false,
  },
  ICON: "ShoppingBasket",
  ICON_REACT: ShoppingBasket,
  ENDPOINT: "/purchaseorder",
  QUERY_KEY: "purchase-orders",
  ROUTE,
  ROUTE_ADD: `${ROUTE}/agregar`,
  ROUTE_UPDATE: `${ROUTE}/actualizar`,
  TITLES: {
    create: {
      title: `Crear ${NAME}`,
      subtitle: `Complete los campos para crear una nueva ${NAME.toLowerCase()}`,
    },
    update: {
      title: `Actualizar ${NAME}`,
      subtitle: `Actualice los campos para modificar la ${NAME.toLowerCase()}`,
    },
    delete: {
      title: `Eliminar ${NAME}`,
      subtitle: `Confirme para eliminar la ${NAME.toLowerCase()}`,
    },
  },
  EMPTY: {
    supplier_id: "",
    warehouse_id: "",
    currency: "PEN",
    apply_igv: false,
    payment_type: "CONTADO" as const,
    days: "",
    issue_date: "",
    expected_date: "",
    observations: "",
    details: [],
  },
};

export interface PurchaseOrderResponse {
  data: PurchaseOrderResource[];
  links: Links;
  meta: Meta;
}

export interface PurchaseOrderResource {
  id: number;
  correlativo: string;
  supplier_id: number;
  apply_igv: number;
  supplier_fullname: string;
  warehouse_id: number;
  warehouse_name?: string;
  user_id: number;
  user_name: string;
  order_number?: string;
  currency?: string;
  payment_type?: string;
  days?: string;
  issue_date: string;
  expected_date: string;
  status: string;
  observations: string;
  total_estimated: string;
  purchase_id?: string;
  purchase_correlativo?: string;
  details: PurchaseOrderDetailResource[];
  created_at: string;
}

export interface PurchaseOrderResourceById {
  data: PurchaseOrderResource;
}

export interface CreatePurchaseOrderRequest {
  supplier_id: number;
  warehouse_id: number;
  currency?: string;
  payment_type: string;
  days?: string | null;
  issue_date: string;
  expected_date: string;
  observations: string | null;
  apply_igv?: boolean;
  total_estimated?: number;
  details: CreatePurchaseOrderDetailRequest[];
}

export interface UpdatePurchaseOrderRequest {
  supplier_id?: number;
  warehouse_id?: number;
  order_number?: string;
  currency?: string;
  payment_type?: string;
  days?: string | null;
  issue_date?: string;
  expected_date?: string;
  observations?: string | null;
  apply_igv?: boolean;
  total_estimated?: number;
  details?: CreatePurchaseOrderDetailRequest[];
}

export interface GetPurchaseOrdersProps {
  params?: Record<string, unknown>;
}

// Purchase Order Detail Interfaces
export interface PurchaseOrderDetailResource {
  id: number;
  correlativo: string;
  purchase_order_id: number;
  purchase_order_correlative: string;
  product_id: number;
  product_name: string;
  quantity_requested: number;
  // Acumulados que envía el backend al elegir la orden en una compra
  quantity_requested_total?: number;
  quantity_purchased_total?: number;
  quantity_pending_total?: number;
  unit_price_estimated: string;
  subtotal_estimated: string;
  created_at: string;
}

export interface PurchaseOrderDetailResponse {
  data: PurchaseOrderDetailResource[];
  links: Links;
  meta: Meta;
}

export interface PurchaseOrderDetailResourceById {
  data: PurchaseOrderDetailResource;
}

export interface CreatePurchaseOrderDetailRequest {
  product_id: number;
  quantity_requested: number;
  unit_price_estimated: number;
  subtotal_estimated?: number;
}

export interface CreatePurchaseOrderDetailRequestFull {
  purchase_order_id: number;
  product_id: number;
  quantity_requested: number;
  unit_price_estimated: number;
  subtotal_estimated: number;
}

export interface UpdatePurchaseOrderDetailRequest {
  product_id?: number;
  quantity_requested?: number;
  unit_price_estimated?: number;
  subtotal_estimated?: number;
}

export interface GetPurchaseOrderDetailsProps {
  purchaseOrderId: number;
  params?: Record<string, unknown>;
}
